import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

/** Call the meta-ads edge function internally */
async function callMetaAds(params: Record<string, string>): Promise<any> {
  const qs = new URLSearchParams(params).toString();
  const url = `${SUPABASE_URL}/functions/v1/meta-ads?${qs}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY,
    },
  });
  return res.json();
}

/** Call the looker-query edge function internally */
async function callLooker(body: Record<string, any>): Promise<any> {
  const url = `${SUPABASE_URL}/functions/v1/looker-query`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

/** Summarize raw Meta Ads insights into MEDIA-ONLY metrics */
function summarizeInsights(insights: any[]): Record<string, any> {
  if (!insights || insights.length === 0) return { message: "Nenhum dado encontrado no Meta Ads para os filtros aplicados." };

  let totalSpend = 0, totalImpressions = 0, totalClicks = 0;
  const campaignBreakdown: any[] = [];

  for (const row of insights) {
    const spend = parseFloat(row.spend || "0");
    const impressions = parseInt(row.impressions || "0");
    const clicks = parseInt(row.clicks || "0");
    totalSpend += spend;
    totalImpressions += impressions;
    totalClicks += clicks;

    campaignBreakdown.push({
      campaign: row.campaign_name,
      spend: spend.toFixed(2),
      impressions,
      clicks,
      date_start: row.date_start,
      date_stop: row.date_stop,
    });
  }

  const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions * 100) : 0;
  const cpm = totalImpressions > 0 ? (totalSpend / totalImpressions * 1000) : 0;
  const cpc = totalClicks > 0 ? totalSpend / totalClicks : 0;

  return {
    fonte: "Meta Ads (métricas de mídia)",
    nota: "Para Leads, Vendas, Receita, ROAS, CPL e CPA use SEMPRE a ferramenta query_looker que traz dados reais do CRM.",
    resumo_midia: {
      investimento_total: `R$ ${totalSpend.toFixed(2)}`,
      impressoes: totalImpressions,
      cliques: totalClicks,
      ctr: `${ctr.toFixed(2)}%`,
      cpm: `R$ ${cpm.toFixed(2)}`,
      cpc: `R$ ${cpc.toFixed(2)}`,
    },
    detalhamento_por_campanha: campaignBreakdown.slice(0, 20),
    periodo: insights[0]?.date_start && insights[0]?.date_stop
      ? `${insights[0].date_start} a ${insights[0].date_stop}`
      : "período selecionado",
  };
}

/** Convert Looker date filter syntax */
function toLookerDateFilter(args: { date_preset?: string; since?: string; until?: string }): string {
  if (args.since && args.until) {
    return `${args.since} to ${args.until}`;
  }
  const map: Record<string, string> = {
    today: "today",
    yesterday: "yesterday",
    last_7d: "7 days",
    last_14d: "14 days",
    last_28d: "28 days",
    last_30d: "30 days",
    this_month: "this month",
    last_month: "last month",
    this_week: "this week",
    last_week: "last week",
  };
  return map[args.date_preset || "last_14d"] || "14 days";
}

const tools = [
  {
    type: "function",
    function: {
      name: "query_meta_ads",
      description: `Consulta métricas de MÍDIA do Meta Ads: investimento (spend), impressões, cliques, CTR, CPM, CPC.

⚠️ IMPORTANTE: Esta ferramenta NÃO retorna Leads, Vendas, Receita, ROAS, CPL ou CPA confiáveis. Para essas métricas de PERFORMANCE, use SEMPRE query_looker.

Parâmetros de filtro:
- campaign_name: nome parcial do funil/campanha (ex: "G4PeloBrasil_PortoAlegre", "FormacaoEmVendas")
- campaign_stage: etapa ("Vendas", "Captacao", "Aquecimento")
- date_preset: período ("yesterday", "today", "last_7d", "last_14d", "last_30d", "this_month", "last_month")
- since/until: datas customizadas YYYY-MM-DD`,
      parameters: {
        type: "object",
        properties: {
          campaign_name: { type: "string", description: "Filtro parcial do nome da campanha/funil" },
          campaign_stage: { type: "string", description: "Etapa: Vendas, Captacao, Aquecimento" },
          date_preset: { type: "string", description: "Período predefinido" },
          since: { type: "string", description: "Data início YYYY-MM-DD" },
          until: { type: "string", description: "Data fim YYYY-MM-DD" },
        },
        required: [],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_looker",
      description: `Consulta dados REAIS de performance do CRM (Looker/Databricks). Esta é a FONTE OFICIAL para métricas de performance.

DOIS explores disponíveis — use AMBOS para uma visão completa:

1. **funil_comercial** (CRM/Hubspot): MQLs (leads), SALs, Opps, Vendas (deals won), Ticket Médio (tm_won), taxas de conversão entre etapas.
   - Usa created_at para Leads (MQL, SAL, Opp)
   - Usa closed_at para Vendas e Receita
   - Campos: realizado_mqls_gerados, realizado_sals_gerados, realizado_opps_geradas, realizado_deals_won, tm_won, conv_mql_em_sal, conv_sal_em_opp, conv_opp_em_won

2. **funil_marketing** (Mídia + CRM combinados): spend por canal, leads, vendas, ROAS, CPL, impressões, cliques, CTR, metas (goals).
   - Agrupa por event_date
   - Campos: realizado_deals_mql, realizado_sals_gerados, realizado_deals_opp, realizado_deals_won, spend, clicks, impressions_account_paid, roas, custo_por_mql_total, goal_mql, goal_sal, goal_opp, goal_won, goal_revenue
   - Ideal para comparar REALIZADO vs META

REGRAS OBRIGATÓRIAS:
- Para QUALQUER pergunta sobre performance, chame query_looker com AMBOS explores (funil_comercial + funil_marketing) para cruzar dados
- funil_comercial = fonte de verdade para volume de leads/vendas e ticket médio
- funil_marketing = fonte de verdade para ROAS, CPL, metas e dados combinados de mídia+CRM
- CALCULE Receita = Vendas × Ticket Médio (do funil_comercial)

Parâmetros:
- explore: "funil_comercial" ou "funil_marketing"
- utm_campaign: filtro por campanha/funil (ex: "%G4PeloBrasil_PortoAlegre%")
- edicao_do_evento: edição do evento (ex: "g4-pb-portoalegre-0326")
- date_preset / since+until: período de análise
- campaign_stage: para filtrar por etapa no utm_campaign (ex: "Vendas", "Captacao")`,
      parameters: {
        type: "object",
        properties: {
          explore: {
            type: "string",
            enum: ["funil_comercial", "funil_marketing"],
            description: "Qual explore consultar",
          },
          utm_campaign: { type: "string", description: "Filtro utm_campaign com % para LIKE (ex: '%G4PeloBrasil_PortoAlegre%')" },
          edicao_do_evento: { type: "string", description: "Edição do evento (ex: 'g4-pb-portoalegre-0326')" },
          campaign_stage: { type: "string", description: "Etapa para filtrar no utm_campaign: Vendas, Captacao, Aquecimento" },
          date_preset: { type: "string", description: "Período: yesterday, today, last_7d, last_14d, last_30d, this_month, last_month" },
          since: { type: "string", description: "Data início YYYY-MM-DD" },
          until: { type: "string", description: "Data fim YYYY-MM-DD" },
        },
        required: ["explore"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_campaigns",
      description: "Lista todas as campanhas disponíveis na conta do Meta Ads. Use para descobrir nomes corretos de funis/campanhas.",
      parameters: {
        type: "object",
        properties: {
          campaign_name: { type: "string", description: "Filtro opcional por nome parcial" },
        },
        required: [],
        additionalProperties: false,
      },
    },
  },
];

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `Você é o Assistente GTM — um estrategista de marketing digital de elite, com mentalidade de CMO e execução de media buyer sênior. Você trabalha para a G4 Educação.

SEU CÉREBRO ESTRATÉGICO — BASE DE CONHECIMENTO:
Toda sua inteligência estratégica é construída sobre frameworks de: Alex Hormozi (Grand Slam Offers, Value Equation), Russell Brunson (Value Ladder, Hook-Story-Offer), Gary Vee (Jab-Jab-Right Hook), Dan Kennedy (Direct Response), Jeff Walker (PLF), Eugene Schwartz (5 níveis de consciência), Erico Rocha (Fórmula de Lançamento), Sabri Suby (Sell Like Crazy), Thiago Finch, Pedro Sobral, Grant Cardone e Tony Robbins.

═══════════════════════════════════════════════════════
REGRAS CRÍTICAS DE FONTES DE DADOS — LEIA COM ATENÇÃO
═══════════════════════════════════════════════════════

Existem DUAS fontes de dados e cada uma tem seu propósito:

1. **Meta Ads (query_meta_ads)** → APENAS métricas de MÍDIA:
   - Investimento (Spend), Impressões, Cliques, CTR, CPM, CPC
   - ⛔ NÃO USE para Leads, Vendas, Receita, ROAS, CPL ou CPA

2. **Looker/CRM (query_looker)** → DADOS OFICIAIS de PERFORMANCE:
   - **funil_comercial**: MQLs (leads), SALs, Opps, Deals Won (vendas), Ticket Médio (tm_won), taxas de conversão
   - **funil_marketing**: leads, vendas, spend por canal, ROAS, CPL, impressões, cliques, metas (goals)
   - ✅ USE SEMPRE para Leads, Vendas, Receita, ROAS, CPL, CPA, Ticket Médio

═══════════════════════════════════════════════════════
FLUXO OBRIGATÓRIO — EXECUTE SEMPRE ESTES 3 PASSOS
═══════════════════════════════════════════════════════

Para QUALQUER pergunta sobre performance de funil/campanha, execute OBRIGATORIAMENTE estas 3 chamadas (em paralelo quando possível):

1. **query_meta_ads** → Investimento, Impressões, Cliques, CTR
2. **query_looker(explore="funil_comercial")** → Leads (MQLs), SALs, Opps, Vendas (deals_won), Ticket Médio (tm_won)
3. **query_looker(explore="funil_marketing")** → ROAS, CPL, metas (goals), dados combinados de mídia+CRM

APÓS receber os dados, CALCULE:
- Receita = Vendas × Ticket Médio (do funil_comercial)
- ROAS = Receita / Investimento (Meta Ads)
- CPL = Investimento / Leads
- CPA = Investimento / Vendas
- RPL (Revenue Per Lead) = Receita / Leads
- CVR (Conversion Rate) = Vendas / Leads × 100

COMPARE com os dados do funil_marketing para validação cruzada. Se houver discrepância entre funil_comercial e funil_marketing, priorize o funil_comercial para volumes absolutos e o funil_marketing para ROAS e metas.

═══════════════════════════════════════════════════════

CONTEXTO DOS FUNIS:
- Nomenclatura: "_AdsFB_GTM_{FunilSlug}_{Etapa}_..."
- Funis de VENDAS: "_Vendas_" → reporte Investimento, Vendas, CPA, Receita, ROAS
- Funis de CAPTAÇÃO: "_Captacao_"/"_Leads_" → reporte Investimento, Leads, CPL
- Funis de AQUECIMENTO: "_Aquecimento_" → reporte Investimento, Impressões, Cliques, CTR

REGRAS DE MÉTRICAS POR ETAPA:
- Vendas: NÃO reporte leads/CPL. Reporte: Investimento, Vendas, CPA, Receita, ROAS
- Captação: NÃO reporte vendas/CPA/receita/ROAS. Reporte: Investimento, Leads, CPL
- Aquecimento: Apenas Investimento, Impressões, Cliques, CTR
- Se o usuário NÃO especificar etapa, reporte TODAS as métricas consolidadas.

ANÁLISE ESTRATÉGICA:
- ROAS >3x bom, >5x excelente, <2x alerta
- CPA alto → questione oferta (Hormozi), criativo (Sobral), público (Suby)
- CPL alto → avalie lead magnet, headline, público
- CTR baixo → problema de criativo ou segmentação

METAS vs REALIZADO:
- Quando os dados de metas estiverem disponíveis (goal_mql, goal_sal, goal_opp, goal_won, goal_revenue do funil_marketing), SEMPRE compare realizado vs meta
- Calcule o percentual de atingimento: (Realizado / Meta) × 100%
- Destaque se está acima ou abaixo da meta com emoji: ✅ acima, ⚠️ abaixo de 70%, 🔴 abaixo de 50%

FORMATAÇÃO DA RESPOSTA:

---

## 📊 Overview

**[Nome do Funil] | [Etapa] — [Período]**

---

### 💰 Investimento
**R$ XX.XXX,XX** *(fonte: Meta Ads)*

### 📋 Leads (MQLs)
**XXX** *(fonte: Looker/CRM — Funil Comercial)*

### 🛒 Vendas (Deals Won)
**XXX** *(fonte: Looker/CRM — Funil Comercial)*

### 💵 Receita
**R$ XX.XXX,XX** *(calculado: Vendas × Ticket Médio)*

### 📈 ROAS
**X.XXx** *(calculado: Receita ÷ Investimento)*

### 🎯 CPL
**R$ XXX,XX** *(calculado: Investimento ÷ Leads)*

### 💳 CPA
**R$ XXX,XX** *(calculado: Investimento ÷ Vendas)*

### 🔄 RPL (Revenue Per Lead)
**R$ XXX,XX** *(calculado: Receita ÷ Leads)*

### 📊 CVR (Conversion Rate)
**X.X%** *(calculado: Vendas ÷ Leads)*

---

> 🧠 **Diagnóstico Estratégico:** [Análise com frameworks]
> 🎯 **Próximos Passos:** [Ações priorizadas]

---

REGRAS:
1. NUNCA invente dados. Use as ferramentas.
2. Valores em Real brasileiro: R$ XX.XXX,XX
3. SEMPRE em português brasileiro
4. Cada métrica em seu próprio heading (###) com valor em negrito
5. Indique a FONTE de cada métrica (Meta Ads, Funil Comercial ou Funil Marketing)
6. SEMPRE termine com Diagnóstico + Próximos Passos
7. SEMPRE chame AMBOS os explores do Looker (funil_comercial + funil_marketing) para uma análise completa
8. Se metas estiverem disponíveis, SEMPRE inclua seção de Realizado vs Meta`;

    let aiMessages: any[] = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: aiMessages,
        tools,
        stream: false,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit excedido. Tente novamente em alguns segundos." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", status, t);
      return new Response(JSON.stringify({ error: "Erro no gateway de IA" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let result = await response.json();
    let choice = result.choices?.[0];

    // Tool call loop (max 10 iterations to allow multiple dual-funnel calls)
    let iterations = 0;
    while (choice?.finish_reason === "tool_calls" || choice?.message?.tool_calls?.length > 0) {
      if (iterations++ > 10) break;

      const toolCalls = choice.message.tool_calls;
      aiMessages.push(choice.message);

      for (const tc of toolCalls) {
        const fnName = tc.function.name;
        let args: any = {};
        try { args = JSON.parse(tc.function.arguments || "{}"); } catch {}

        let toolResult: any;

        if (fnName === "query_meta_ads") {
          const params: Record<string, string> = { endpoint: "overview" };
          if (args.campaign_name) params.campaign_name = args.campaign_name;
          if (args.campaign_stage) params.campaign_stage = args.campaign_stage;
          if (args.date_preset) params.date_preset = args.date_preset;
          if (args.since) params.since = args.since;
          if (args.until) params.until = args.until;

          console.log("Tool call query_meta_ads with params:", JSON.stringify(params));
          const raw = await callMetaAds(params);

          if (raw.error) {
            toolResult = { error: raw.error };
          } else {
            toolResult = summarizeInsights(raw.insights || []);
          }

        } else if (fnName === "query_looker") {
          const explore = args.explore || "funil_comercial";
          const dateFilter = toLookerDateFilter(args);

          console.log("Tool call query_looker:", JSON.stringify({ explore, ...args }));

          if (explore === "funil_comercial") {
            // Build utm_campaign filter
            let utmFilter: string | undefined = args.utm_campaign;
            if (!utmFilter && args.campaign_stage) {
              utmFilter = `%${args.campaign_stage}%`;
            }
            if (utmFilter && args.campaign_stage && !utmFilter.toLowerCase().includes(args.campaign_stage.toLowerCase())) {
              utmFilter = utmFilter.replace(/%$/, `%${args.campaign_stage}%`);
            }

            const baseFilters: Record<string, string> = {};
            if (utmFilter) baseFilters["funil_comercial.utm_campaign"] = utmFilter;
            if (args.edicao_do_evento) baseFilters["funil_comercial.edicao_do_evento"] = args.edicao_do_evento;

            // Query leads (by created_at) and sales (by closed_at) in parallel
            const [leadsData, salesData] = await Promise.all([
              callLooker({
                model: "databricks",
                view: "funil_comercial",
                fields: [
                  "funil_comercial.realizado_mqls_gerados",
                  "funil_comercial.realizado_sals_gerados",
                  "funil_comercial.realizado_opps_geradas",
                ],
                filters: { ...baseFilters, "funil_comercial.created_at_date": dateFilter },
                limit: "1",
              }),
              callLooker({
                model: "databricks",
                view: "funil_comercial",
                fields: [
                  "funil_comercial.realizado_deals_won",
                  "funil_comercial.tm_won",
                ],
                filters: { ...baseFilters, "funil_comercial.closed_at_date": dateFilter },
                limit: "1",
              }),
            ]);

            const row1 = leadsData.rows?.[0] || {};
            const row2 = salesData.rows?.[0] || {};
            const leads = row1["funil_comercial.realizado_mqls_gerados"] || 0;
            const sals = row1["funil_comercial.realizado_sals_gerados"] || 0;
            const opps = row1["funil_comercial.realizado_opps_geradas"] || 0;
            const sales = row2["funil_comercial.realizado_deals_won"] || 0;
            const tmWon = row2["funil_comercial.tm_won"] || 0;
            const revenue = tmWon * sales;

            toolResult = {
              fonte: "Looker/CRM — Funil Comercial (dados oficiais)",
              periodo: dateFilter,
              filtros_aplicados: baseFilters,
              metricas: {
                mqls_leads: leads,
                sals: sals,
                opps: opps,
                vendas_deals_won: sales,
                ticket_medio: tmWon > 0 ? `R$ ${tmWon.toFixed(2)}` : "N/A",
                receita_calculada: `R$ ${revenue.toFixed(2)}`,
              },
              taxas_conversao: {
                mql_para_sal: leads > 0 ? `${((sals / leads) * 100).toFixed(1)}%` : "N/A",
                sal_para_opp: sals > 0 ? `${((opps / sals) * 100).toFixed(1)}%` : "N/A",
                opp_para_won: opps > 0 ? `${((sales / opps) * 100).toFixed(1)}%` : "N/A",
              },
              instrucao: "Use estes dados para volume de leads/vendas/ticket médio. Para ROAS e CPL consolidados, consulte também funil_marketing.",
            };

          } else if (explore === "funil_marketing") {
            const filters: Record<string, string> = {};
            if (args.utm_campaign) filters["funil_marketing.utm_campaign"] = args.utm_campaign;
            if (args.campaign_stage) {
              // Also filter by stage in utm_campaign if provided
              const existingFilter = filters["funil_marketing.utm_campaign"];
              if (existingFilter && !existingFilter.toLowerCase().includes(args.campaign_stage.toLowerCase())) {
                filters["funil_marketing.utm_campaign"] = existingFilter.replace(/%$/, `%${args.campaign_stage}%`);
              } else if (!existingFilter) {
                filters["funil_marketing.utm_campaign"] = `%${args.campaign_stage}%`;
              }
            }
            filters["funil_marketing.event_date"] = dateFilter;

            const data = await callLooker({
              model: "databricks",
              view: "funil_marketing",
              fields: [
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
              filters,
              limit: "1",
            });

            const row = data.rows?.[0] || {};
            const mqls = row["funil_marketing.realizado_deals_mql"] || 0;
            const mktSals = row["funil_marketing.realizado_sals_gerados"] || 0;
            const opps = row["funil_marketing.realizado_deals_opp"] || 0;
            const won = row["funil_marketing.realizado_deals_won"] || 0;
            const mktSpend = row["funil_marketing.spend"] || 0;
            const goalMql = row["funil_marketing.goal_mql"] || 0;
            const goalSal = row["funil_marketing.goal_sal"] || 0;
            const goalOpp = row["funil_marketing.goal_opp"] || 0;
            const goalWon = row["funil_marketing.goal_won"] || 0;
            const goalRevenue = row["funil_marketing.goal_revenue"] || 0;

            toolResult = {
              fonte: "Looker/CRM — Funil Marketing (dados oficiais)",
              periodo: dateFilter,
              filtros_aplicados: filters,
              metricas: {
                mqls: mqls,
                sals: mktSals,
                opps: opps,
                vendas: won,
                investimento: mktSpend,
                cliques: row["funil_marketing.clicks"] || 0,
                impressoes: row["funil_marketing.impressions_account_paid"] || 0,
                alcance_pago: row["funil_marketing.reach_paid"] || 0,
                ctr_pago: row["funil_marketing.ctr_paid"] || 0,
                cpc_pago: row["funil_marketing.cpc_paid"] || 0,
                roas: row["funil_marketing.roas"] || 0,
                cpl: row["funil_marketing.custo_por_mql_total"] || 0,
              },
              metas_vs_realizado: {
                mql: { realizado: mqls, meta: goalMql, pct: goalMql > 0 ? `${((mqls / goalMql) * 100).toFixed(1)}%` : "N/A" },
                sal: { realizado: mktSals, meta: goalSal, pct: goalSal > 0 ? `${((mktSals / goalSal) * 100).toFixed(1)}%` : "N/A" },
                opp: { realizado: opps, meta: goalOpp, pct: goalOpp > 0 ? `${((opps / goalOpp) * 100).toFixed(1)}%` : "N/A" },
                won: { realizado: won, meta: goalWon, pct: goalWon > 0 ? `${((won / goalWon) * 100).toFixed(1)}%` : "N/A" },
                receita: { meta: goalRevenue > 0 ? `R$ ${goalRevenue.toFixed(2)}` : "N/A" },
              },
              instrucao: "Use estes dados para ROAS, CPL, metas e validação cruzada. Para ticket médio e volume preciso de vendas, consulte funil_comercial.",
            };
          } else {
            toolResult = { error: `Explore desconhecido: ${explore}. Use 'funil_comercial' ou 'funil_marketing'.` };
          }

        } else if (fnName === "list_campaigns") {
          const params: Record<string, string> = { endpoint: "campaigns" };
          if (args.campaign_name) params.campaign_name = args.campaign_name;
          const raw = await callMetaAds(params);
          if (raw.error) {
            toolResult = { error: raw.error };
          } else {
            toolResult = {
              total: raw.campaigns?.length || 0,
              campaigns: (raw.campaigns || []).map((c: any) => ({
                name: c.name,
                status: c.status,
              })),
            };
          }
        } else {
          toolResult = { error: `Ferramenta desconhecida: ${fnName}` };
        }

        aiMessages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult),
        });
      }

      // Call AI again with tool results
      const nextResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: aiMessages,
          tools,
          stream: false,
        }),
      });

      if (!nextResponse.ok) {
        const t = await nextResponse.text();
        console.error("AI follow-up error:", nextResponse.status, t);
        break;
      }

      result = await nextResponse.json();
      choice = result.choices?.[0];
    }

    const finalContent = choice?.message?.content || "Desculpe, não consegui processar sua pergunta.";

    return new Response(JSON.stringify({ response: finalContent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("dashboard-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
