import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const LOOKER_BASE_URL = "https://g4educacao.cloud.looker.com";

type LookerQueryParams = {
  model: string;
  view: string;
  fields: string[];
  filters?: Record<string, string>;
  sorts?: string[];
  limit?: string;
};

const AUTH_ERROR_PATTERNS = [
  "oauth session has expired",
  "log in required",
  "login required",
  "token expired",
  "invalid token",
];

function isLookerAuthError(status: number, responseText: string) {
  if (status === 401) return true;
  if (status !== 400) return false;
  const normalized = responseText.toLowerCase();
  return AUTH_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern));
}

function getSupabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

// In-memory deduplication: only ONE login at a time per instance
let pendingLogin: Promise<string> | null = null;

/**
 * Get a valid Looker token using a DB-based lock to prevent
 * concurrent instances from invalidating each other's tokens.
 */
async function getLookerToken(): Promise<string> {
  const sb = getSupabaseAdmin();

  // 1. Check DB cache first
  const { data: cached } = await sb
    .from("looker_token_cache")
    .select("access_token, expires_at")
    .eq("id", "default")
    .maybeSingle();

  if (cached && new Date(cached.expires_at).getTime() > Date.now() + 60_000) {
    console.log("Using cached Looker token from DB");
    return cached.access_token;
  }

  // 2. In-memory dedup for same instance
  if (pendingLogin) {
    console.log("Waiting for in-flight login to complete...");
    return pendingLogin;
  }

  // 3. Cross-instance dedup: check if another instance is currently logging in
  // by checking if there's a very recent token (created < 10s ago)
  if (cached && cached.access_token) {
    const cacheAge = Date.now() - new Date(cached.expires_at).getTime() + 3600_000;
    if (cacheAge < 10_000) {
      // Token was created less than 10s ago by another instance, use it
      console.log("Using recently created token from another instance");
      return cached.access_token;
    }
  }

  // 4. Add random jitter to prevent thundering herd
  const jitter = Math.random() * 1500;
  console.log(`Adding ${Math.round(jitter)}ms jitter before login...`);
  await new Promise(r => setTimeout(r, jitter));

  // 5. Re-check DB cache after jitter (another instance may have logged in)
  const { data: rechecked } = await sb
    .from("looker_token_cache")
    .select("access_token, expires_at")
    .eq("id", "default")
    .maybeSingle();

  if (rechecked && new Date(rechecked.expires_at).getTime() > Date.now() + 60_000) {
    console.log("Another instance refreshed the token while we waited");
    return rechecked.access_token;
  }

  // 6. Do login
  pendingLogin = doLookerLogin(sb);
  try {
    return await pendingLogin;
  } finally {
    pendingLogin = null;
  }
}

async function doLookerLogin(sb: ReturnType<typeof createClient>): Promise<string> {
  console.log("Performing Looker login...");
  const clientId = Deno.env.get("LOOKER_CLIENT_ID");
  const clientSecret = Deno.env.get("LOOKER_CLIENT_SECRET");

  if (!clientId || !clientSecret) {
    throw new Error("LOOKER_CLIENT_ID or LOOKER_CLIENT_SECRET not configured");
  }

  const loginUrl = `${LOOKER_BASE_URL}/api/4.0/login`;

  const res = await fetch(loginUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}`,
  });

  console.log("Looker login response status:", res.status);

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Looker login failed [${res.status}]: ${text.substring(0, 200)}`);
  }

  const data = await res.json();
  const expiresIn = data.expires_in || 3600;
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
  console.log("Looker login success, token length:", data.access_token?.length);

  // Diagnostic: verify token works immediately
  const verifyRes = await fetch(`${LOOKER_BASE_URL}/api/4.0/user`, {
    headers: { Authorization: `token ${data.access_token}` },
  });
  const verifyText = await verifyRes.text();
  console.log("Token verify /api/4.0/user status:", verifyRes.status, "body preview:", verifyText.substring(0, 100));

  // Store in DB (upsert)
  await sb
    .from("looker_token_cache")
    .upsert({
      id: "default",
      access_token: data.access_token,
      expires_at: expiresAt,
    });

  // Small delay to let DB propagate before returning
  await new Promise(r => setTimeout(r, 200));

  return data.access_token;
}

/** Invalidate the DB-cached token */
async function invalidateToken() {
  const sb = getSupabaseAdmin();
  await sb.from("looker_token_cache").delete().eq("id", "default");
  console.log("DB token cache invalidated");
}

/** Run an inline query against a Looker Explore */
async function runInlineQuery(token: string, params: LookerQueryParams) {
  const body = {
    model: params.model,
    view: params.view,
    fields: params.fields,
    filters: params.filters || {},
    sorts: params.sorts || [],
    limit: params.limit || "500",
  };

  const queryUrl = `${LOOKER_BASE_URL}/api/4.0/queries/run/json`;
  console.log("Looker query URL:", queryUrl);
  console.log("Looker query body:", JSON.stringify(body));

  const res = await fetch(queryUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  console.log("Looker query response status:", res.status);

  if (res.ok) {
    return res.json();
  }

  const text = await res.text();
  console.error("Looker query error (first 200 chars):", text.substring(0, 200));

  if (isLookerAuthError(res.status, text)) {
    throw new Error(`LOOKER_AUTH_EXPIRED:${text.substring(0, 200)}`);
  }

  throw new Error(`Looker query failed [${res.status}]: ${text.substring(0, 200)}`);
}

async function executeLookerQueryWithRetry(params: LookerQueryParams, retries = 2): Promise<unknown> {
  let token = await getLookerToken();

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await runInlineQuery(token, params);
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("LOOKER_AUTH_EXPIRED:") && attempt < retries) {
        console.log(`Token inválido (tentativa ${attempt + 1}/${retries + 1}), aguardando e tentando novo login...`);
        // Wait a bit to let other concurrent logins settle
        await new Promise(r => setTimeout(r, 1000 + Math.random() * 2000));
        await invalidateToken();
        token = await getLookerToken();
        continue;
      }
      throw e;
    }
  }
  throw new Error("Exhausted retries");
}

/**
 * Predefined explore configurations.
 * Add new explores here as they become available.
 */
const EXPLORE_CONFIGS: Record<
  string,
  {
    model: string;
    view: string;
    fields: string[];
    defaultSorts?: string[];
  }
> = {
  cancelamentos: {
    model: "databricks",
    view: "cancelamentos_events",
    fields: [
      "cancelamentos_events.arr_perdido",
      "cancelamentos_events.arr_retido",
      "cancelamentos_events.comp_date",
    ],
    defaultSorts: ["cancelamentos_events.comp_date desc"],
  },
  funil_comercial: {
    model: "databricks",
    view: "funil_comercial",
    fields: [
      "funil_comercial.event_timestamp_date",
      "funil_comercial.event",
      "funil_comercial.deal_id",
      "funil_comercial.pipeline_name",
      "funil_comercial.status_do_deal",
      "funil_comercial.revenue",
      "funil_comercial.linha_de_receita_vigente",
      "funil_comercial.grupo_de_receita",
      "funil_comercial.nome_do_evento",
      "funil_comercial.edicao_do_evento",
      "funil_comercial.perfil",
      "funil_comercial.utm_source",
      "funil_comercial.utm_medium",
      "funil_comercial.utm_campaign",
      "funil_comercial.realizado_mqls_gerados",
      "funil_comercial.realizado_sals_gerados",
      "funil_comercial.realizado_opps_geradas",
      "funil_comercial.realizado_deals_won",
      "funil_comercial.realizado_negociacoes",
      "funil_comercial.meta_mqls_gerados",
      "funil_comercial.meta_sals_gerados",
      "funil_comercial.meta_opps_gerados",
      "funil_comercial.meta_deals_won",
      "funil_comercial.meta_receita_vendas",
      "funil_comercial.conv_mql_em_sal",
      "funil_comercial.conv_sal_em_opp",
      "funil_comercial.conv_opp_em_won",
      "funil_comercial.tm_won",
    ],
    defaultSorts: ["funil_comercial.event_timestamp_date desc"],
  },
  funil_marketing: {
    model: "databricks",
    view: "funil_marketing",
    fields: [
      "funil_marketing.event_date",
      "funil_marketing.event",
      "funil_marketing.camada_funil",
      "funil_marketing.deal_id",
      "funil_marketing.event_value",
      "funil_marketing.product_name",
      "funil_marketing.linha_de_receita_vigente",
      "funil_marketing.utm_source",
      "funil_marketing.utm_medium",
      "funil_marketing.utm_campaign",
      "funil_marketing.utm_content",
      "funil_marketing.realizado_deals_mql",
      "funil_marketing.realizado_sals_gerados",
      "funil_marketing.realizado_deals_opp",
      "funil_marketing.realizado_deals_won",
      "funil_marketing.spend",
      "funil_marketing.clicks",
      "funil_marketing.impressions_account_paid",
      "funil_marketing.reach_paid",
      "funil_marketing.ctr_paid",
      "funil_marketing.cpc_paid",
      "funil_marketing.roas",
      "funil_marketing.custo_por_mql_total",
      "funil_marketing.goal_mql",
      "funil_marketing.goal_sal",
      "funil_marketing.goal_opp",
      "funil_marketing.goal_won",
      "funil_marketing.goal_revenue",
    ],
    defaultSorts: ["funil_marketing.event_date desc"],
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const explore = url.searchParams.get("explore");
    const limit = url.searchParams.get("limit") || "500";

    // Collect filters from query params (filter_xxx=value)
    const filters: Record<string, string> = {};
    for (const [key, value] of url.searchParams.entries()) {
      if (key.startsWith("filter_")) {
        const filterField = key.replace("filter_", "").replace(/__/g, ".");
        filters[filterField] = value;
      }
    }

    // Support custom query via POST body
    if (req.method === "POST") {
      const body = await req.json();
      const queryParams = {
        model: body.model || "databricks",
        view: body.view,
        fields: body.fields,
        filters: body.filters || {},
        sorts: body.sorts || [],
        limit: body.limit || "500",
      };

      const result = await executeLookerQueryWithRetry(queryParams);
      return new Response(JSON.stringify({ rows: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // GET: use predefined explores
    if (!explore || !EXPLORE_CONFIGS[explore]) {
      return new Response(
        JSON.stringify({
          error: `Invalid explore. Available: ${Object.keys(EXPLORE_CONFIGS).join(", ")}`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const config = EXPLORE_CONFIGS[explore];
    const result = await executeLookerQueryWithRetry({
      model: config.model,
      view: config.view,
      fields: config.fields,
      filters,
      sorts: config.defaultSorts || [],
      limit,
    });

    return new Response(
      JSON.stringify({ explore, rows: result }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Looker query error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
