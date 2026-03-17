import { useQuery } from "@tanstack/react-query";
import { detectStage } from "@/lib/funnel-utils";
export interface DateRange {
  since?: string; // YYYY-MM-DD
  until?: string; // YYYY-MM-DD
}

export interface MetaFilters {
  dateRange?: DateRange;
  datePreset?: string;
  campaignName?: string;
  campaignStage?: string;
  /** Semantic stage key for metric visibility rules */
  stageKey?: "aquecimento" | "captacao" | "vendas";
  adsetName?: string;
  adName?: string;
  /** Edição do Evento filter (Looker dimension) */
  edicaoDoEvento?: string;
  /** Edição do Evento de Pré-Inscrição filter (Looker dimension) */
  edicaoDoEventoPreInscricao?: string;
  /** Auto-derived: utm_campaign values linked to the selected edition (from Looker) */
  edicaoCampaigns?: string[];
}

/**
 * Stage-based metric visibility rules:
 * - Aquecimento: awareness only (spend, impressions, clicks, CTR) — no leads, revenue, ROAS, CPA
 * - Captação: + leads, CPL — no revenue, ROAS, CPA, purchases
 * - Vendas: + purchases, CPA, revenue, ROAS — no leads, CPL
 */
function applyStageRules(data: Record<string, any>, stageKey?: string) {
  if (!stageKey || !data) return data;
  const d = { ...data };
  if (stageKey === "aquecimento") {
    d.leads = 0; d.cpl = 0; d.revenue = 0; d.roas = 0;
    d.conversions = 0; d.purchases = 0; d.cpa = 0;
  } else if (stageKey === "captacao") {
    d.revenue = 0; d.roas = 0; d.conversions = 0; d.purchases = 0; d.cpa = 0;
  } else if (stageKey === "vendas") {
    d.leads = 0; d.cpl = 0;
  }
  return d;
}

interface MetaInsight {
  spend: string;
  impressions: string;
  clicks: string;
  ctr: string;
  cpm: string;
  cpc: string;
  actions?: Array<{ action_type: string; value: string }>;
  action_values?: Array<{ action_type: string; value: string }>;
  cost_per_action_type?: Array<{ action_type: string; value: string }>;
  campaign_name?: string;
  date_start?: string;
  date_stop?: string;
}

interface CampaignData {
  id: string;
  name: string;
  status: string;
  insights?: { data: MetaInsight[] };
}

function getActionValue(actions: Array<{ action_type: string; value: string }> | undefined, type: string): number {
  if (!actions) return 0;
  const action = actions.find(a => a.action_type === type);
  return action ? parseFloat(action.value) : 0;
}

type StageNormalizedMetrics = {
  leads: number;
  purchases: number;
  revenue: number;
};

function normalizeByCampaignStage(campaignName: string | undefined, metrics: StageNormalizedMetrics): StageNormalizedMetrics {
  const stage = campaignName ? detectStage(campaignName) : null;

  if (stage === "aquecimento") {
    return { ...metrics, leads: 0, purchases: 0, revenue: 0 };
  }

  if (stage === "captacao") {
    return { ...metrics, purchases: 0, revenue: 0 };
  }

  if (stage === "vendas") {
    return { ...metrics, leads: 0 };
  }

  return metrics;
}

/** Filter out non-GTM and BAU campaigns from raw insights, optionally restrict to edition-linked campaigns */
function filterGtmOnly(insights: MetaInsight[], edicaoCampaigns?: string[]): MetaInsight[] {
  if (!insights?.length) return [];
  let filtered = insights.filter(d => {
    const lower = (d.campaign_name || "").toLowerCase();
    return lower.includes("gtm") && !lower.includes("bau");
  });
  // If edition-linked campaigns are provided, further filter to only matching ones
  if (edicaoCampaigns?.length) {
    const edicaoSet = new Set(edicaoCampaigns.map(c => c.toLowerCase()));
    filtered = filtered.filter(d => {
      const cName = (d.campaign_name || "").toLowerCase();
      // Match if the Meta campaign name is contained in any Looker utm_campaign or vice-versa
      return edicaoCampaigns.some(ec => {
        const ecLower = ec.toLowerCase();
        return cName.includes(ecLower) || ecLower.includes(cName);
      }) || edicaoSet.has(cName);
    });
  }
  return filtered;
}

function parseOverview(insights: MetaInsight[], edicaoCampaigns?: string[]) {
  insights = filterGtmOnly(insights, edicaoCampaigns);
  if (!insights?.length) return null;

  const totals = insights.reduce(
    (acc, d) => {
      const spend = parseFloat(d.spend || "0");
      const impressions = parseInt(d.impressions || "0");
      const clicks = parseInt(d.clicks || "0");
      const rawLeads = getActionValue(d.actions, "lead") || getActionValue(d.actions, "offsite_conversion.fb_pixel_lead");
      const rawPurchases = getActionValue(d.actions, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.actions, "purchase");
      const rawRevenue = getActionValue(d.action_values, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.action_values, "purchase");

      const normalized = normalizeByCampaignStage(d.campaign_name, {
        leads: rawLeads,
        purchases: rawPurchases,
        revenue: rawRevenue,
      });

      acc.spend += spend;
      acc.impressions += impressions;
      acc.clicks += clicks;
      acc.leads += normalized.leads;
      acc.purchases += normalized.purchases;
      acc.revenue += normalized.revenue;

      return acc;
    },
    { spend: 0, impressions: 0, clicks: 0, leads: 0, purchases: 0, revenue: 0 }
  );

  const ctr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
  const cpm = totals.impressions > 0 ? (totals.spend / totals.impressions) * 1000 : 0;
  const cpc = totals.clicks > 0 ? totals.spend / totals.clicks : 0;
  const cpl = totals.leads > 0 ? totals.spend / totals.leads : 0;
  const cpa = totals.purchases > 0 ? totals.spend / totals.purchases : 0;
  const roas = totals.spend > 0 ? totals.revenue / totals.spend : 0;

  return {
    totalSpend: totals.spend,
    impressions: totals.impressions,
    clicks: totals.clicks,
    ctr,
    cpm,
    cpc,
    leads: totals.leads,
    cpl,
    cpa,
    roas,
    revenue: totals.revenue,
    conversions: totals.purchases,
    totalSpendChange: 0,
    impressionsChange: 0,
    clicksChange: 0,
    ctrChange: 0,
    leadsChange: 0,
    cplChange: 0,
    cpaChange: 0,
    roasChange: 0,
    revenueChange: 0,
    conversionsChange: 0,
  };
}

function parseDailyData(insights: MetaInsight[], edicaoCampaigns?: string[]) {
  insights = filterGtmOnly(insights, edicaoCampaigns);
  if (!insights?.length) return [];

  const byDate = new Map<string, { date: string; spend: number; revenue: number; leads: number; purchases: number }>();

  for (const d of insights) {
    if (!d.date_start) continue;

    const spend = parseFloat(d.spend || "0");
    const rawLeads = getActionValue(d.actions, "lead") || getActionValue(d.actions, "offsite_conversion.fb_pixel_lead");
    const rawPurchases = getActionValue(d.actions, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.actions, "purchase");
    const rawRevenue = getActionValue(d.action_values, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.action_values, "purchase");
    const normalized = normalizeByCampaignStage(d.campaign_name, { leads: rawLeads, purchases: rawPurchases, revenue: rawRevenue });

    const key = d.date_start;
    if (!byDate.has(key)) {
      byDate.set(key, {
        date: new Date(key).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        spend: 0,
        revenue: 0,
        leads: 0,
        purchases: 0,
      });
    }

    const item = byDate.get(key)!;
    item.spend += spend;
    item.revenue += normalized.revenue;
    item.leads += normalized.leads;
    item.purchases += normalized.purchases;
  }

  return [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, value]) => ({
      ...value,
      roas: value.spend > 0 ? value.revenue / value.spend : 0,
      cpl: value.leads > 0 ? value.spend / value.leads : 0,
      cpa: value.purchases > 0 ? value.spend / value.purchases : 0,
    }));
}

function parseCampaignInsights(insights: MetaInsight[], edicaoCampaigns?: string[]) {
  insights = filterGtmOnly(insights, edicaoCampaigns);
  if (!insights?.length) return [];

  // Group by campaign_name to aggregate
  const byCampaign = new Map<string, { spend: number; impressions: number; clicks: number; leads: number; purchases: number; revenue: number }>();

  for (const d of insights) {
    const name = d.campaign_name || "—";
    if (!byCampaign.has(name)) {
      byCampaign.set(name, { spend: 0, impressions: 0, clicks: 0, leads: 0, purchases: 0, revenue: 0 });
    }
    const acc = byCampaign.get(name)!;
    acc.spend += parseFloat(d.spend || "0");
    acc.impressions += parseInt(d.impressions || "0");
    acc.clicks += parseInt(d.clicks || "0");

    const rawLeads = getActionValue(d.actions, "lead") || getActionValue(d.actions, "offsite_conversion.fb_pixel_lead");
    const rawPurchases = getActionValue(d.actions, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.actions, "purchase");
    const rawRevenue = getActionValue(d.action_values, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.action_values, "purchase");

    const normalized = normalizeByCampaignStage(name, { leads: rawLeads, purchases: rawPurchases, revenue: rawRevenue });
    acc.leads += normalized.leads;
    acc.purchases += normalized.purchases;
    acc.revenue += normalized.revenue;
  }

  return [...byCampaign.entries()].map(([name, t], i) => {
    const ctr = t.impressions > 0 ? (t.clicks / t.impressions) * 100 : 0;
    const cpl = t.leads > 0 ? t.spend / t.leads : 0;
    const cpa = t.purchases > 0 ? t.spend / t.purchases : 0;
    const roas = t.spend > 0 ? t.revenue / t.spend : 0;

    return {
      id: i + 1,
      name,
      status: "active" as const,
      spend: t.spend,
      impressions: t.impressions,
      clicks: t.clicks,
      ctr,
      cpl,
      leads: t.leads,
      purchases: t.purchases,
      revenue: t.revenue,
      cpa,
      roas,
    };
  }).sort((a, b) => b.spend - a.spend);
}

function parseAdsets(insights: any[], edicaoCampaigns?: string[]) {
  if (!insights?.length) return [];
  insights = filterGtmOnly(insights as MetaInsight[], edicaoCampaigns) as any[];
  if (!insights.length) return [];
  return insights.map((d, i) => {
    const spend = parseFloat(d.spend || "0");
    const impressions = parseInt(d.impressions || "0");
    const clicks = parseInt(d.clicks || "0");
    const ctr = parseFloat(d.ctr || "0");
    const rawLeads = getActionValue(d.actions, "lead") || getActionValue(d.actions, "offsite_conversion.fb_pixel_lead");
    const rawPurchases = getActionValue(d.actions, "purchase") || getActionValue(d.actions, "offsite_conversion.fb_pixel_purchase");
    const rawRevenue = getActionValue(d.action_values, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.action_values, "purchase");

    const normalized = normalizeByCampaignStage(d.campaign_name, {
      leads: rawLeads,
      purchases: rawPurchases,
      revenue: rawRevenue,
    });

    const leads = normalized.leads;
    const purchases = normalized.purchases;
    const revenue = normalized.revenue;
    const cpl = leads > 0 ? spend / leads : 0;
    const cpa = purchases > 0 ? spend / purchases : 0;
    const roas = spend > 0 ? revenue / spend : 0;

    return {
      id: i + 1,
      name: d.adset_name || "—",
      spend,
      impressions,
      clicks,
      ctr,
      cpl,
      leads,
      purchases,
      revenue,
      cpa,
      roas,
    };
  });
}

function parseAds(insights: any[], edicaoCampaigns?: string[]) {
  if (!insights?.length) return [];
  insights = filterGtmOnly(insights as MetaInsight[], edicaoCampaigns) as any[];
  if (!insights.length) return [];
  return insights.map((d, i) => {
    const spend = parseFloat(d.spend || "0");
    const impressions = parseInt(d.impressions || "0");
    const clicks = parseInt(d.clicks || "0");
    const ctr = parseFloat(d.ctr || "0");
    const rawLeads = getActionValue(d.actions, "lead") || getActionValue(d.actions, "offsite_conversion.fb_pixel_lead");
    const rawPurchases = getActionValue(d.actions, "purchase") || getActionValue(d.actions, "offsite_conversion.fb_pixel_purchase");
    const rawRevenue = getActionValue(d.action_values, "offsite_conversion.fb_pixel_purchase") || getActionValue(d.action_values, "purchase");

    const normalized = normalizeByCampaignStage(d.campaign_name, {
      leads: rawLeads,
      purchases: rawPurchases,
      revenue: rawRevenue,
    });

    const leads = normalized.leads;
    const purchases = normalized.purchases;
    const revenue = normalized.revenue;
    const cpl = leads > 0 ? spend / leads : 0;
    const cpa = purchases > 0 ? spend / purchases : 0;
    const roas = spend > 0 ? revenue / spend : 0;

    return {
      id: i + 1,
      name: d.ad_name || "—",
      adsetName: d.adset_name || "—",
      thumbnailUrl: d.thumbnail_url || "",
      imageUrl: d.image_url || "",
      videoUrl: d.video_url || "",
      previewUrl: d.preview_url || "",
      body: d.body || "",
      creativeTitle: d.creative_title || "",
      spend,
      impressions,
      clicks,
      ctr,
      cpl,
      leads,
      purchases,
      revenue,
      cpa,
      roas,
    };
  });
}

function buildQueryParams(filters: MetaFilters): string {
  const params = new URLSearchParams();
  if (filters.dateRange?.since && filters.dateRange?.until) {
    params.set("since", filters.dateRange.since);
    params.set("until", filters.dateRange.until);
  } else if (filters.datePreset) {
    params.set("date_preset", filters.datePreset);
  } else {
    params.set("date_preset", "last_14d");
  }
  if (filters.campaignName) params.set("campaign_name", filters.campaignName);
  if (filters.campaignStage) params.set("campaign_stage", filters.campaignStage);
  if (filters.adsetName) params.set("adset_name", filters.adsetName);
  if (filters.adName) params.set("ad_name", filters.adName);
  return params.toString();
}

async function fetchMetaAds(endpoint: string, filters: MetaFilters = {}) {
  const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const qp = buildQueryParams(filters);
  const res = await fetch(
    `https://${projectId}.supabase.co/functions/v1/meta-ads?endpoint=${endpoint}&${qp}`,
    { headers: { 'Authorization': `Bearer ${anonKey}`, 'apikey': anonKey } }
  );
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to fetch Meta Ads data");
  }
  return res.json();
}

export function useMetaOverview(filters: MetaFilters = {}) {
  return useQuery({
    queryKey: ["meta-ads", "overview", filters],
    queryFn: async () => {
      const data = await fetchMetaAds("overview", filters);
      const overview = parseOverview(data.insights, filters.edicaoCampaigns);
      return overview ? applyStageRules(overview, filters.stageKey) : null;
    },
    staleTime: 5 * 60 * 1000, retry: 1,
  });
}

export function useMetaDaily(filters: MetaFilters = {}) {
  return useQuery({
    queryKey: ["meta-ads", "daily", filters],
    queryFn: async () => {
      const data = await fetchMetaAds("daily", filters);
      const daily = parseDailyData(data.insights, filters.edicaoCampaigns);
      if (!filters.stageKey) return daily;
      return daily.map(d => applyStageRules(d, filters.stageKey));
    },
    staleTime: 5 * 60 * 1000, retry: 1,
  });
}

export function useMetaCampaigns(filters: MetaFilters = {}) {
  return useQuery({
    queryKey: ["meta-ads", "campaigns", filters],
    queryFn: async () => {
      const data = await fetchMetaAds("overview", filters);
      const campaigns = parseCampaignInsights(data.insights, filters.edicaoCampaigns);
      if (!filters.stageKey) return campaigns;
      return campaigns.map(c => applyStageRules(c, filters.stageKey));
    },
    staleTime: 5 * 60 * 1000, retry: 1,
  });
}

/** Fetches the full campaign list (names only) for populating filter dropdowns */
export function useMetaCampaignList() {
  return useQuery({
    queryKey: ["meta-ads", "campaign-list"],
    queryFn: async () => {
      const data = await fetchMetaAds("campaigns", {});
      return (data.campaigns || []).map((c: CampaignData) => c.name);
    },
    staleTime: 10 * 60 * 1000, retry: 1,
  });
}

export function useMetaAdsets(filters: MetaFilters = {}) {
  return useQuery({
    queryKey: ["meta-ads", "adsets", filters],
    queryFn: async () => {
      const data = await fetchMetaAds("adsets", filters);
      const adsets = parseAdsets(data.insights, filters.edicaoCampaigns);
      if (!filters.stageKey) return adsets;
      return adsets.map(a => applyStageRules(a, filters.stageKey));
    },
    staleTime: 5 * 60 * 1000, retry: 1,
  });
}

export function useMetaAdsLevel(filters: MetaFilters = {}) {
  return useQuery({
    queryKey: ["meta-ads", "ads", filters],
    queryFn: async () => {
      const data = await fetchMetaAds("ads", filters);
      const ads = parseAds(data.insights, filters.edicaoCampaigns);
      if (!filters.stageKey) return ads;
      return ads.map(a => applyStageRules(a, filters.stageKey));
    },
    staleTime: 5 * 60 * 1000, retry: 1,
  });
}
