import { useState, useMemo } from "react";
import {
  DollarSign,
  Eye,
  Users,
  Target,
  TrendingUp,
  Percent,
  Zap,
  ShoppingCart,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import KpiCard from "@/components/dashboard/KpiCard";
import SpendRevenueChart from "@/components/dashboard/SpendRevenueChart";
import RoasChart from "@/components/dashboard/RoasChart";
import CampaignTable from "@/components/dashboard/CampaignTable";
import DashboardFilters from "@/components/dashboard/DashboardFilters";
import FunnelPacing from "@/components/dashboard/FunnelPacing";
import ConversionFunnel from "@/components/dashboard/ConversionFunnel";
import FunnelScorecard from "@/components/dashboard/FunnelScorecard";
import TemperatureComparison from "@/components/dashboard/TemperatureComparison";
import UnitEconomics from "@/components/dashboard/UnitEconomics";
import LeadsCplChart from "@/components/dashboard/LeadsCplChart";
import SalesCpaChart from "@/components/dashboard/SalesCpaChart";
import { kpiData as mockKpi, formatCurrency, formatNumber, formatPercent } from "@/lib/mock-data";
import { type MetaFilters } from "@/hooks/useMetaAds";
import { useCombinedOverview } from "@/hooks/useCombinedMetrics";
import { useFunnelGoalByName } from "@/hooks/useFunnelGoals";

const emptyKpi = {
  totalSpend: 0, totalSpendChange: 0, impressions: 0, impressionsChange: 0,
  clicks: 0, clicksChange: 0, ctr: 0, ctrChange: 0, cpm: 0, cpmChange: 0,
  cpc: 0, cpcChange: 0, leads: 0, leadsChange: 0, cpl: 0, cplChange: 0,
  cpa: 0, cpaChange: 0, roas: 0, roasChange: 0, revenue: 0, revenueChange: 0,
  conversions: 0, conversionsChange: 0,
};

/** Calculate days elapsed and total days from filters */
function computePeriodDays(filters: MetaFilters): { daysElapsed: number; totalDays: number } {
  const now = new Date();
  if (filters.dateRange?.since && filters.dateRange?.until) {
    const since = new Date(filters.dateRange.since);
    const until = new Date(filters.dateRange.until);
    const total = Math.max(Math.ceil((until.getTime() - since.getTime()) / 86400000) + 1, 1);
    const elapsed = Math.max(Math.ceil((Math.min(now.getTime(), until.getTime()) - since.getTime()) / 86400000) + 1, 0);
    return { daysElapsed: Math.min(elapsed, total), totalDays: total };
  }
  // Preset-based
  const presetDays: Record<string, number> = {
    today: 1, yesterday: 1, last_7d: 7, last_14d: 14, last_30d: 30, this_month: new Date().getDate(), last_month: new Date(now.getFullYear(), now.getMonth(), 0).getDate(),
  };
  const total = presetDays[filters.datePreset || "last_14d"] || 14;
  const elapsed = filters.datePreset === "yesterday" || filters.datePreset === "last_month" ? total : Math.min(new Date().getDate(), total);
  return { daysElapsed: elapsed, totalDays: total };
}

const Index = () => {
  const [filters, setFilters] = useState<MetaFilters>({ datePreset: "last_14d" });
  const { data: liveKpi, isLoading, isError } = useCombinedOverview(filters);
  const goal = useFunnelGoalByName(filters.campaignName, filters.stageKey);
  const kpi = isError ? mockKpi : (liveKpi || emptyKpi);
  const { daysElapsed, totalDays } = useMemo(() => computePeriodDays(filters), [filters]);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold font-display text-foreground">
              Dashboard GTM
            </h1>
            {isLoading && (
              <span className="text-xs text-muted-foreground animate-pulse">Carregando dados reais...</span>
            )}
            {isError && (
              <span className="text-xs text-destructive">Erro na API — usando dados mock</span>
            )}
            {liveKpi && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                Dados reais
              </span>
            )}
          </div>
          <p className="text-muted-foreground mt-1">
            Visão geral da performance de aquisição
          </p>
        </div>

        {/* Filters */}
        <DashboardFilters filters={filters} onFiltersChange={setFilters} />

        {/* Pacing (only when goal is set) */}
        <FunnelPacing kpi={kpi} goal={goal} daysElapsed={daysElapsed} totalDays={totalDays} />

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard title="Investimento Total" value={formatCurrency(kpi.totalSpend)} change={kpi.totalSpendChange} icon={<DollarSign className="h-4 w-4" />} goal={goal?.spend_goal} goalLabel={goal?.spend_goal ? formatCurrency(goal.spend_goal) : undefined} currentValue={kpi.totalSpend} />
          <KpiCard title="Receita" value={formatCurrency(kpi.revenue)} change={kpi.revenueChange} icon={<TrendingUp className="h-4 w-4" />} goal={goal?.revenue_goal} goalLabel={goal?.revenue_goal ? formatCurrency(goal.revenue_goal) : undefined} currentValue={kpi.revenue} />
          <KpiCard title="ROAS" value={`${kpi.roas.toFixed(2)}x`} change={kpi.roasChange} icon={<Zap className="h-4 w-4" />} goal={goal?.revenue_goal && goal?.spend_goal ? goal.revenue_goal / goal.spend_goal : null} goalLabel={goal?.revenue_goal && goal?.spend_goal ? `${(goal.revenue_goal / goal.spend_goal).toFixed(1)}x` : undefined} currentValue={kpi.roas} />
          <KpiCard title="Vendas" value={formatNumber(kpi.conversions)} change={kpi.conversionsChange} icon={<ShoppingCart className="h-4 w-4" />} goal={goal?.sales_goal} goalLabel={goal?.sales_goal ? formatNumber(goal.sales_goal) : undefined} currentValue={kpi.conversions} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <KpiCard title="Leads" value={formatNumber(kpi.leads)} change={kpi.leadsChange} icon={<Users className="h-4 w-4" />} goal={goal?.leads_goal} goalLabel={goal?.leads_goal ? formatNumber(goal.leads_goal) : undefined} currentValue={kpi.leads} />
          <KpiCard title="CPL" value={formatCurrency(kpi.cpl)} change={kpi.cplChange} icon={<Target className="h-4 w-4" />} goal={goal?.cpl_goal} goalLabel={goal?.cpl_goal ? formatCurrency(goal.cpl_goal) : undefined} currentValue={kpi.cpl} inverse />
          <KpiCard title="CPA" value={formatCurrency(kpi.cpa)} change={kpi.cpaChange} icon={<DollarSign className="h-4 w-4" />} goal={goal?.cpa_goal} goalLabel={goal?.cpa_goal ? formatCurrency(goal.cpa_goal) : undefined} currentValue={kpi.cpa} inverse />
          <KpiCard title="CTR" value={formatPercent(kpi.ctr)} change={kpi.ctrChange} icon={<Percent className="h-4 w-4" />} />
          <KpiCard title="Impressões" value={formatNumber(kpi.impressions)} change={kpi.impressionsChange} icon={<Eye className="h-4 w-4" />} />
        </div>

        {/* Strategic Section: Scorecard + Funnel + Unit Economics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <FunnelScorecard kpi={kpi} goal={goal} funnelLabel={filters.campaignName} />
          <ConversionFunnel
            impressions={kpi.impressions}
            clicks={kpi.clicks}
            leads={kpi.leads}
            conversions={kpi.conversions}
          />
          <UnitEconomics
            revenue={kpi.revenue}
            conversions={kpi.conversions}
            spend={kpi.totalSpend}
            cpa={kpi.cpa}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <SpendRevenueChart filters={filters} />
          <RoasChart filters={filters} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <LeadsCplChart filters={filters} />
          <SalesCpaChart filters={filters} />
        </div>

        {/* Temperature Comparison */}
        <div className="mb-6">
          <TemperatureComparison filters={filters} />
        </div>

        {/* Campaign Table */}
        <CampaignTable filters={filters} />
      </main>
    </div>
  );
};

export default Index;
