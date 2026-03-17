import { useState, useMemo } from "react";
import { DollarSign, Users, ShoppingCart, TrendingUp, Zap, Target } from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardFilters from "@/components/dashboard/DashboardFilters";
import ConversionFunnel from "@/components/dashboard/ConversionFunnel";
import FunnelScorecard from "@/components/dashboard/FunnelScorecard";
import UnitEconomics from "@/components/dashboard/UnitEconomics";
import FunnelPacing from "@/components/dashboard/FunnelPacing";
import KpiCard from "@/components/dashboard/KpiCard";
import LeadsCplChart from "@/components/dashboard/LeadsCplChart";
import SalesCpaChart from "@/components/dashboard/SalesCpaChart";
import { type MetaFilters } from "@/hooks/useMetaAds";
import { useCombinedOverview } from "@/hooks/useCombinedMetrics";
import { useFunnelGoalByName } from "@/hooks/useFunnelGoals";
import { formatCurrency, formatNumber } from "@/lib/mock-data";

function computePeriodDays(filters: MetaFilters) {
  const now = new Date();
  if (filters.dateRange?.since && filters.dateRange?.until) {
    const since = new Date(filters.dateRange.since);
    const until = new Date(filters.dateRange.until);
    const total = Math.max(Math.ceil((until.getTime() - since.getTime()) / 86400000) + 1, 1);
    const elapsed = Math.max(Math.ceil((Math.min(now.getTime(), until.getTime()) - since.getTime()) / 86400000) + 1, 0);
    return { daysElapsed: Math.min(elapsed, total), totalDays: total };
  }
  const presetDays: Record<string, number> = {
    today: 1, yesterday: 1, last_7d: 7, last_14d: 14, last_30d: 30,
    this_month: new Date().getDate(),
    last_month: new Date(now.getFullYear(), now.getMonth(), 0).getDate(),
  };
  const total = presetDays[filters.datePreset || "last_14d"] || 14;
  const elapsed = filters.datePreset === "yesterday" || filters.datePreset === "last_month" ? total : Math.min(new Date().getDate(), total);
  return { daysElapsed: elapsed, totalDays: total };
}

const Funil = () => {
  const [filters, setFilters] = useState<MetaFilters>({ datePreset: "last_14d" });
  const { data: kpi, isLoading } = useCombinedOverview(filters);
  const goal = useFunnelGoalByName(filters.campaignName, filters.stageKey);
  const { daysElapsed, totalDays } = useMemo(() => computePeriodDays(filters), [filters]);

  const k = kpi || {
    totalSpend: 0, impressions: 0, clicks: 0, leads: 0, conversions: 0,
    revenue: 0, cpl: 0, cpa: 0, roas: 0, totalSpendChange: 0, leadsChange: 0,
    conversionsChange: 0, revenueChange: 0, cplChange: 0, cpaChange: 0, roasChange: 0,
    impressionsChange: 0, clicksChange: 0, ctrChange: 0, cpmChange: 0, cpcChange: 0, ctr: 0, cpm: 0, cpc: 0,
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold font-display text-foreground">Funil de Aquisição</h1>
          <p className="text-muted-foreground mt-1">
            Visualização completa do funil: Impressões → Cliques → Leads → Vendas
          </p>
        </div>

        <DashboardFilters filters={filters} onFiltersChange={setFilters} />

        <FunnelPacing kpi={k} goal={goal} daysElapsed={daysElapsed} totalDays={totalDays} />

        {/* Key funnel KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard title="Leads" value={formatNumber(k.leads)} change={k.leadsChange} icon={<Users className="h-4 w-4" />}
            goal={goal?.leads_goal} goalLabel={goal?.leads_goal ? formatNumber(goal.leads_goal) : undefined} currentValue={k.leads} />
          <KpiCard title="Vendas" value={formatNumber(k.conversions)} change={k.conversionsChange} icon={<ShoppingCart className="h-4 w-4" />}
            goal={goal?.sales_goal} goalLabel={goal?.sales_goal ? formatNumber(goal.sales_goal) : undefined} currentValue={k.conversions} />
          <KpiCard title="CPL" value={formatCurrency(k.cpl)} change={k.cplChange} icon={<Target className="h-4 w-4" />}
            goal={goal?.cpl_goal} goalLabel={goal?.cpl_goal ? formatCurrency(goal.cpl_goal) : undefined} currentValue={k.cpl} inverse />
          <KpiCard title="CPA" value={formatCurrency(k.cpa)} change={k.cpaChange} icon={<DollarSign className="h-4 w-4" />}
            goal={goal?.cpa_goal} goalLabel={goal?.cpa_goal ? formatCurrency(goal.cpa_goal) : undefined} currentValue={k.cpa} inverse />
        </div>

        {/* Funnel visualization + Scorecard + Unit Economics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <FunnelScorecard kpi={k} goal={goal} funnelLabel={filters.campaignName} />
          <ConversionFunnel impressions={k.impressions} clicks={k.clicks} leads={k.leads} conversions={k.conversions} />
          <UnitEconomics revenue={k.revenue} conversions={k.conversions} spend={k.totalSpend} cpa={k.cpa} />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LeadsCplChart filters={filters} />
          <SalesCpaChart filters={filters} />
        </div>
      </main>
    </div>
  );
};

export default Funil;
