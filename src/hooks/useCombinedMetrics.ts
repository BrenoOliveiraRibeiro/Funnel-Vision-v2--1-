import { useMemo } from "react";
import { useMetaOverview, useMetaDaily, type MetaFilters } from "@/hooks/useMetaAds";
import { useLookerKpi, useLookerDaily } from "@/hooks/useLookerMetrics";

/**
 * Stage-based metric visibility rules.
 * Applied AFTER merging Meta media + Looker performance data.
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

/**
 * Combined overview: Meta media metrics + Looker performance metrics.
 *
 * Meta Ads → spend, impressions, clicks, CTR, CPM, CPC
 * Looker/Databricks → leads (MQL), sales (Won), revenue
 * Computed → ROAS, CPL, CPA
 */
export function useCombinedOverview(filters: MetaFilters = {}) {
  const meta = useMetaOverview(filters);
  const looker = useLookerKpi(filters);

  const combined = useMemo(() => {
    if (!meta.data) return null;

    const m = meta.data;
    const l = looker.data;

    const spend = m.totalSpend || 0;
    const leads = l?.leads || 0;
    const sales = l?.sales || 0;
    const revenue = l?.revenue || 0;

    const result = {
      totalSpend: spend,
      totalSpendChange: m.totalSpendChange || 0,
      impressions: m.impressions || 0,
      impressionsChange: m.impressionsChange || 0,
      clicks: m.clicks || 0,
      clicksChange: m.clicksChange || 0,
      ctr: m.ctr || 0,
      ctrChange: m.ctrChange || 0,
      cpm: m.cpm || 0,
      cpc: m.cpc || 0,
      // Performance metrics from Looker
      leads,
      leadsChange: 0,
      conversions: sales,
      conversionsChange: 0,
      revenue,
      revenueChange: 0,
      // Computed ratios
      roas: spend > 0 ? revenue / spend : 0,
      roasChange: 0,
      cpl: leads > 0 ? spend / leads : 0,
      cplChange: 0,
      cpa: sales > 0 ? spend / sales : 0,
      cpaChange: 0,
    };

    return applyStageRules(result, filters.stageKey);
  }, [meta.data, looker.data, filters.stageKey]);

  return {
    data: combined,
    isLoading: meta.isLoading || looker.isLoading,
    isError: meta.isError && !looker.data,
  };
}

/**
 * Combined daily data: Meta daily spend + Looker daily leads/sales/revenue.
 * Returns data in the same shape as the previous useMetaDaily output.
 */
export function useCombinedDaily(filters: MetaFilters = {}) {
  const { data: metaDaily } = useMetaDaily(filters);
  const { data: lookerDaily } = useLookerDaily(filters);

  const combined = useMemo(() => {
    if (!metaDaily?.length) return metaDaily || [];

    // Build lookup from Looker daily by display date ("DD/MM")
    const lookerMap = new Map<string, { leads: number; sales: number; revenue: number }>();
    if (lookerDaily) {
      for (const row of lookerDaily) {
        lookerMap.set(row.date, { leads: row.leads, sales: row.sales, revenue: row.revenue });
      }
    }

    return metaDaily.map((m) => {
      const l = lookerMap.get(m.date);
      const spend = m.spend || 0;
      const leads = l?.leads || 0;
      const sales = l?.sales || 0;
      const revenue = l?.revenue || 0;

      const result = {
        ...m,
        leads,
        purchases: sales,
        revenue,
        roas: spend > 0 ? revenue / spend : 0,
        cpl: leads > 0 ? spend / leads : 0,
        cpa: sales > 0 ? spend / sales : 0,
      };

      return filters.stageKey ? applyStageRules(result, filters.stageKey) : result;
    });
  }, [metaDaily, lookerDaily, filters.stageKey]);

  return { data: combined };
}
