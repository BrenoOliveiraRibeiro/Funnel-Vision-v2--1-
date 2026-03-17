import { useQuery } from "@tanstack/react-query";
import type { MetaFilters } from "@/hooks/useMetaAds";

const LOOKER_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/looker-query`;
const META_ADS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/meta-ads`;

function getHeaders() {
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  return {
    Authorization: `Bearer ${key}`,
    apikey: key,
    "Content-Type": "application/json",
  };
}

async function fetchMetaCampaignNames(): Promise<string[]> {
  const params = new URLSearchParams({ endpoint: "campaigns", date_preset: "last_30d" });
  const res = await fetch(`${META_ADS_URL}?${params.toString()}`, {
    method: "GET",
    headers: getHeaders(),
  });

  if (!res.ok) {
    throw new Error("Meta campaign list failed");
  }

  const data = await res.json();
  return (data.campaigns || [])
    .map((campaign: { name?: string }) => campaign.name)
    .filter(isNonEmptyString);
}

/** Convert dashboard date filters to Looker date filter syntax */
function toLookerDate(filters: MetaFilters): string {
  if (filters.dateRange?.since && filters.dateRange?.until) {
    return `${filters.dateRange.since} to ${filters.dateRange.until}`;
  }
  const map: Record<string, string> = {
    today: "today",
    yesterday: "yesterday",
    last_7d: "7 days",
    last_14d: "14 days",
    last_30d: "30 days",
    this_month: "this month",
    last_month: "last month",
  };
  return map[filters.datePreset || "last_14d"] || "14 days";
}

/**
 * Build Looker utm_campaign filter from dashboard filters.
 * Combines funnel name patterns with optional stage keyword.
 * Returns Looker-style comma-separated CONTAINS patterns (OR).
 */
function buildLookerUtmFilter(filters: MetaFilters): string | undefined {
  // When edition-linked campaigns are available, use those exact utm_campaign values
  // (they come directly from Looker, so they match perfectly)
  if (filters.edicaoCampaigns?.length) {
    const campaigns = filters.edicaoCampaigns;
    if (filters.campaignStage) {
      // Further filter by stage keyword
      const stageKeyword = filters.campaignStage.replace(/_/g, "").toLowerCase();
      const filtered = campaigns.filter(c => c.toLowerCase().includes(stageKeyword));
      if (filtered.length > 0) {
        return filtered.map(c => `%${c}%`).join(",");
      }
    }
    return campaigns.map(c => `%${c}%`).join(",");
  }

  const patterns: string[] = [];

  if (filters.campaignName) {
    const funnelPatterns = filters.campaignName.split("|");
    for (const p of funnelPatterns) {
      if (filters.campaignStage) {
        patterns.push(`%${p}%${filters.campaignStage.replace(/_/g, "")}%`);
      } else {
        patterns.push(`%${p}%`);
      }
    }
  } else if (filters.campaignStage) {
    patterns.push(`%${filters.campaignStage.replace(/_/g, "")}%`);
  }

  return patterns.length > 0 ? patterns.join(",") : undefined;
}

export async function queryLooker(body: any) {
  const res = await fetch(LOOKER_URL, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Looker query failed" }));
    throw new Error(err.error || "Looker query failed");
  }
  return res.json();
}

// ─── Aggregate KPI ───

export interface LookerKpi {
  leads: number;
  sals: number;
  opps: number;
  sales: number;
  revenue: number;
}

export function useLookerKpi(filters: MetaFilters = {}) {
  return useQuery({
    queryKey: ["looker-kpi", filters],
    queryFn: async (): Promise<LookerKpi> => {
      const dateFilter = toLookerDate(filters);
      const utmFilter = buildLookerUtmFilter(filters);
      const isPreInscricao = !!filters.edicaoDoEventoPreInscricao;
  const leadsField = isPreInscricao
    ? "funil_marketing.qtd_pre_inscricao"
    : "funil_marketing.realizado_deals_mql";

      // ── Marketing funnel filters (leads source of truth) ──
      const mktFilters: Record<string, string> = {};
      if (utmFilter) mktFilters["funil_marketing.utm_campaign"] = utmFilter;
      mktFilters["funil_marketing.event_date"] = dateFilter;

      // ── Commercial funnel filters (sales/revenue source of truth) ──
      const comFilters: Record<string, string> = {};
      if (utmFilter) comFilters["funil_comercial.utm_campaign"] = utmFilter;
      if (filters.edicaoDoEvento) comFilters["funil_comercial.edicao_do_evento"] = filters.edicaoDoEvento;
      comFilters["funil_comercial.closed_at_date"] = dateFilter;

      const [leadsData, salesData] = await Promise.all([
        // Leads from funil_marketing (source of truth for MQL/SAL/Opp)
        queryLooker({
          model: "databricks",
          view: "funil_marketing",
          fields: [
            leadsField,
            "funil_marketing.realizado_sals_gerados",
            "funil_marketing.realizado_deals_opp",
          ],
          filters: mktFilters,
          limit: "1",
        }),
        // Sales + Revenue from funil_comercial
        queryLooker({
          model: "databricks",
          view: "funil_comercial",
          fields: [
            "funil_comercial.realizado_deals_won",
            "funil_comercial.tm_won",
          ],
          filters: comFilters,
          limit: "1",
        }),
      ]);

      const row1 = leadsData.rows?.[0] || {};
      const row2 = salesData.rows?.[0] || {};

      const leads = row1[leadsField] || 0;
      const sals = row1["funil_marketing.realizado_sals_gerados"] || 0;
      const opps = row1["funil_marketing.realizado_deals_opp"] || 0;
      const sales = row2["funil_comercial.realizado_deals_won"] || 0;
      const tmWon = row2["funil_comercial.tm_won"] || 0;
      const revenue = tmWon * sales;

      return { leads, sals, opps, sales, revenue };
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

// ─── Daily breakdown ───

export interface LookerDailyRow {
  rawDate: string;
  date: string;
  leads: number;
  sales: number;
  revenue: number;
}

export function useLookerDaily(filters: MetaFilters = {}) {
  return useQuery({
    queryKey: ["looker-daily", filters],
    queryFn: async (): Promise<LookerDailyRow[]> => {
      const dateFilter = toLookerDate(filters);
      const utmFilter = buildLookerUtmFilter(filters);
      const isPreInscricao = !!filters.edicaoDoEventoPreInscricao;
      const leadsField = isPreInscricao
        ? "funil_marketing.qtd_pre_inscricao"
        : "funil_marketing.realizado_deals_mql";

      // Marketing funnel filters for leads
      const mktFilters: Record<string, string> = {};
      if (utmFilter) mktFilters["funil_marketing.utm_campaign"] = utmFilter;
      mktFilters["funil_marketing.event_date"] = dateFilter;

      // Commercial funnel filters for sales
      const comFilters: Record<string, string> = {};
      if (utmFilter) comFilters["funil_comercial.utm_campaign"] = utmFilter;
      if (filters.edicaoDoEvento) comFilters["funil_comercial.edicao_do_evento"] = filters.edicaoDoEvento;
      comFilters["funil_comercial.closed_at_date"] = dateFilter;

      const [leadsData, salesData] = await Promise.all([
        // Leads from funil_marketing
        queryLooker({
          model: "databricks",
          view: "funil_marketing",
          fields: [
            "funil_marketing.event_date",
            leadsField,
          ],
          filters: mktFilters,
          sorts: ["funil_marketing.event_date asc"],
          limit: "500",
        }),
        // Sales from funil_comercial
        queryLooker({
          model: "databricks",
          view: "funil_comercial",
          fields: [
            "funil_comercial.closed_at_date",
            "funil_comercial.realizado_deals_won",
            "funil_comercial.tm_won",
          ],
          filters: comFilters,
          sorts: ["funil_comercial.closed_at_date asc"],
          limit: "500",
        }),
      ]);

      const byDate = new Map<string, LookerDailyRow>();

      const fmt = (iso: string) =>
        new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

      for (const row of leadsData.rows || []) {
        const raw = row["funil_marketing.event_date"];
        if (!raw) continue;
        if (!byDate.has(raw)) byDate.set(raw, { rawDate: raw, date: fmt(raw), leads: 0, sales: 0, revenue: 0 });
        byDate.get(raw)!.leads = row[leadsField] || 0;
      }

      for (const row of salesData.rows || []) {
        const raw = row["funil_comercial.closed_at_date"];
        if (!raw) continue;
        if (!byDate.has(raw)) byDate.set(raw, { rawDate: raw, date: fmt(raw), leads: 0, sales: 0, revenue: 0 });
        const entry = byDate.get(raw)!;
        const won = row["funil_comercial.realizado_deals_won"] || 0;
        const tm = row["funil_comercial.tm_won"] || 0;
        entry.sales = won;
        entry.revenue = tm * won;
      }

      return [...byDate.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([, v]) => v);
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

// ─── Edição do Evento list (for filter dropdown) ───

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export function useLookerEdicoes() {
  return useQuery<string[]>({
    queryKey: ["looker-edicoes"],
    queryFn: async (): Promise<string[]> => {
      const getFallbackEdicoes = async () => {
        const campaigns = await fetchMetaCampaignNames();
        const editions = campaigns.map(extractEventEdition).filter(isNonEmptyString);
        return [...new Set(editions)].sort((a, b) => b.localeCompare(a));
      };

      try {
        const data = await queryLooker({
          model: "databricks",
          view: "funil_comercial",
          fields: ["funil_comercial.edicao_do_evento"],
          filters: { "funil_comercial.edicao_do_evento": "-NULL" },
          sorts: ["funil_comercial.edicao_do_evento asc"],
          limit: "5000",
        });

        const lookerEdicoes = (data.rows || [])
          .map((r: any) => r["funil_comercial.edicao_do_evento"])
          .filter(isNonEmptyString);

        if (lookerEdicoes.length > 0) return lookerEdicoes;
      } catch {
        // fallback below
      }

      return getFallbackEdicoes();
    },
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}

// ─── Edição de Pré-Inscrição list (derived from funil_marketing.utm_campaign) ───

function normalizeCampaignValue(raw: string): string {
  try {
    return decodeURIComponent(raw).toLowerCase().trim();
  } catch {
    return raw.toLowerCase().trim();
  }
}

function extractEventEdition(rawCampaign: string): string | null {
  const normalized = normalizeCampaignValue(rawCampaign);

  const canonicalMatch = normalized.match(/g4[-_]([a-z0-9]+)[-_](\d{4})/);
  if (canonicalMatch) return `g4-${canonicalMatch[1]}-${canonicalMatch[2]}`;

  const superLancMatch = normalized.match(/super[_-]?lanc[_-]?([a-z0-9]+)[-_](\d{4})/);
  if (superLancMatch) return `g4-${superLancMatch[1]}-${superLancMatch[2]}`;

  const peloBrasilMatch = normalized.match(/g4pelobrasil[_-]([a-z0-9]+)/);
  if (peloBrasilMatch) return `g4-${peloBrasilMatch[1]}`;

  return null;
}

function extractPreInscricaoEdition(rawCampaign: string): string | null {
  const normalized = normalizeCampaignValue(rawCampaign);

  const canonicalMatch = normalized.match(/g4[-_]([a-z0-9]+)[-_](\d{4})/);
  if (canonicalMatch) return `g4-${canonicalMatch[1]}-${canonicalMatch[2]}`;

  const superLancMatch = normalized.match(/super[_-]?lanc[_-]?([a-z0-9]+)[-_](\d{4})/);
  if (superLancMatch) return `g4-${superLancMatch[1]}-${superLancMatch[2]}`;

  return null;
}

function buildPreInscricaoLookupPatterns(edicao: string): string[] {
  const normalized = edicao.toLowerCase().trim();
  const patterns = new Set<string>([normalized]);

  const canonicalMatch = normalized.match(/^g4[-_]([a-z0-9]+)[-_](\d{4})$/);
  if (canonicalMatch) {
    const base = `${canonicalMatch[1]}_${canonicalMatch[2]}`;
    patterns.add(base);
    patterns.add(`${canonicalMatch[1]}-${canonicalMatch[2]}`);
    patterns.add(`super_lanc_${base}`);
    patterns.add(`gtm_super_lanc_${base}`);
  }

  return [...patterns];
}

function buildGenericEditionLookupPatterns(edicao: string): string[] {
  const normalized = normalizeCampaignValue(edicao);
  const patterns = new Set<string>([
    normalized,
    normalized.replace(/-/g, "_"),
    normalized.replace(/_/g, "-"),
    normalized.replace(/^g4[-_]/, ""),
  ]);

  return [...patterns].filter((pattern) => pattern.length > 0);
}

export function useLookerEdicoesPreInscricao() {
  return useQuery<string[]>({
    queryKey: ["looker-edicoes-pre-inscricao"],
    queryFn: async (): Promise<string[]> => {
      const getFallbackEdicoes = async () => {
        const campaigns = await fetchMetaCampaignNames();
        const editions = campaigns
          .map(extractPreInscricaoEdition)
          .filter(isNonEmptyString);

        return [...new Set(editions)].sort((a, b) => b.localeCompare(a));
      };

      try {
        const [preInscricaoData, superLancData] = await Promise.all([
          queryLooker({
            model: "databricks",
            view: "funil_marketing",
            fields: ["funil_marketing.utm_campaign"],
            filters: { "funil_marketing.utm_campaign": "%lppreinscricao%" },
            sorts: ["funil_marketing.utm_campaign asc"],
            limit: "10000",
          }),
          queryLooker({
            model: "databricks",
            view: "funil_marketing",
            fields: ["funil_marketing.utm_campaign"],
            filters: { "funil_marketing.utm_campaign": "%super_lanc%" },
            sorts: ["funil_marketing.utm_campaign asc"],
            limit: "10000",
          }),
        ]);

        const campaigns = [
          ...(preInscricaoData.rows || []).map((r: any) => r["funil_marketing.utm_campaign"]),
          ...(superLancData.rows || []).map((r: any) => r["funil_marketing.utm_campaign"]),
        ].filter(isNonEmptyString);

        const editions = campaigns
          .map(extractPreInscricaoEdition)
          .filter(isNonEmptyString);

        if (editions.length > 0) {
          return [...new Set(editions)].sort((a, b) => b.localeCompare(a));
        }
      } catch {
        // fallback below
      }

      return getFallbackEdicoes();
    },
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}

// ─── UTM campaigns linked to a specific Pré-Inscrição edition ───

export function useLookerUtmByEdicaoPreInscricao(edicao?: string) {
  return useQuery<string[]>({
    queryKey: ["looker-utm-by-edicao-pre-inscricao", edicao],
    queryFn: async (): Promise<string[]> => {
      if (!edicao) return [];

      const lookupPatterns = buildPreInscricaoLookupPatterns(edicao);

      try {
        const data = await queryLooker({
          model: "databricks",
          view: "funil_marketing",
          fields: ["funil_marketing.utm_campaign"],
          filters: {
            "funil_marketing.utm_campaign": lookupPatterns.map((p) => `%${p}%`).join(","),
          },
          sorts: ["funil_marketing.utm_campaign asc"],
          limit: "2000",
        });

        const campaigns: string[] = (data.rows || [])
          .map((r: any) => r["funil_marketing.utm_campaign"])
          .filter(isNonEmptyString);

        if (campaigns.length > 0) {
          return Array.from(new Set<string>(campaigns));
        }
      } catch {
        // fallback below
      }

      const fallbackCampaigns = await fetchMetaCampaignNames();
      const filtered = fallbackCampaigns.filter((campaign) => {
        const normalized = normalizeCampaignValue(campaign);
        return lookupPatterns.some((pattern) => normalized.includes(normalizeCampaignValue(pattern)));
      });

      return Array.from(new Set<string>(filtered));
    },
    enabled: !!edicao,
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}

// ─── UTM campaigns linked to a specific Edição do Evento ───

export function useLookerUtmByEdicao(edicao?: string) {
  return useQuery<string[]>({
    queryKey: ["looker-utm-by-edicao", edicao],
    queryFn: async (): Promise<string[]> => {
      if (!edicao) return [];

      try {
        const data = await queryLooker({
          model: "databricks",
          view: "funil_comercial",
          fields: ["funil_comercial.utm_campaign"],
          filters: {
            "funil_comercial.edicao_do_evento": edicao,
            "funil_comercial.utm_campaign": "-NULL",
          },
          sorts: ["funil_comercial.utm_campaign asc"],
          limit: "500",
        });

        const campaigns = (data.rows || [])
          .map((r: any) => r["funil_comercial.utm_campaign"])
          .filter(isNonEmptyString);

        if (campaigns.length > 0) return campaigns;
      } catch {
        // fallback below
      }

      const lookupPatterns = buildGenericEditionLookupPatterns(edicao);
      const fallbackCampaigns = await fetchMetaCampaignNames();

      return fallbackCampaigns.filter((campaign) => {
        const normalized = normalizeCampaignValue(campaign);
        return lookupPatterns.some((pattern) => normalized.includes(normalizeCampaignValue(pattern)));
      });
    },
    enabled: !!edicao,
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}
