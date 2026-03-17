import { useMemo } from "react";
import { Eye, Users, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/mock-data";
import { useCombinedOverview } from "@/hooks/useCombinedMetrics";
import type { MetaFilters } from "@/hooks/useMetaAds";

interface TemperatureComparisionProps {
  filters: MetaFilters;
}

const STAGES = [
  { key: "aquecimento", label: "Aquecimento", description: "Reconhecimento e engajamento", icon: Eye, stageKeyword: "Aquecimento", color: "text-blue-400", bg: "bg-blue-400/10" },
  { key: "captacao", label: "Captação", description: "Geração de leads", icon: Users, stageKeyword: "Captacao", color: "text-warning", bg: "bg-warning/10" },
  { key: "vendas", label: "Vendas", description: "Conversão e receita", icon: ShoppingCart, stageKeyword: "_Vendas_", color: "text-destructive", bg: "bg-destructive/10" },
];

const TemperatureComparison = ({ filters }: TemperatureComparisionProps) => {
  // Fetch data for each temperature stage
  const aquecFilters = useMemo<MetaFilters>(() => ({
    ...filters,
    campaignStage: "Aquecimento",
    stageKey: "aquecimento",
  }), [filters]);

  const captacaoFilters = useMemo<MetaFilters>(() => ({
    ...filters,
    campaignStage: "Captacao",
    stageKey: "captacao",
  }), [filters]);

  const vendasFilters = useMemo<MetaFilters>(() => ({
    ...filters,
    campaignStage: "_Vendas_",
    stageKey: "vendas",
  }), [filters]);

  const { data: aquecData } = useCombinedOverview(aquecFilters);
  const { data: captacaoData } = useCombinedOverview(captacaoFilters);
  const { data: vendasData } = useCombinedOverview(vendasFilters);

  const stageData = [aquecData, captacaoData, vendasData];
  const hasAnyData = stageData.some(d => d && (d.totalSpend > 0 || d.impressions > 0));

  if (!hasAnyData) return null;

  // Find which stage has best metrics for highlighting
  const spends = stageData.map(d => d?.totalSpend || 0);
  const totalSpend = spends.reduce((a, b) => a + b, 0);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5">
        <h3 className="text-lg font-semibold font-display text-foreground">Comparativo por Etapa do Funil</h3>
        <p className="text-sm text-muted-foreground">Performance por etapa: Aquecimento → Captação → Vendas</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {STAGES.map((stage, i) => {
          const data = stageData[i];
          const spend = data?.totalSpend || 0;
          const allocPct = totalSpend > 0 ? (spend / totalSpend) * 100 : 0;
          const Icon = stage.icon;

          return (
            <div key={stage.key} className={cn("rounded-lg border border-border p-4 space-y-3", stage.bg)}>
              <div className="flex items-center gap-2">
                <Icon className={cn("h-4 w-4", stage.color)} />
                <div>
                  <span className={cn("text-sm font-semibold", stage.color)}>{stage.label}</span>
                  <p className="text-[10px] text-muted-foreground leading-tight">{stage.description}</p>
                </div>
              </div>

              {/* Budget allocation */}
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{formatCurrency(spend)}</span>
                <span className="ml-1">({allocPct.toFixed(0)}% do budget)</span>
              </div>

              {/* Key metrics */}
              <div className="space-y-1.5">
                <MetricRow label="Impressões" value={formatNumber(data?.impressions || 0)} />
                <MetricRow label="Cliques" value={formatNumber(data?.clicks || 0)} />
                <MetricRow label="CTR" value={formatPercent(data?.ctr || 0)} />
                {stage.key === "captacao" && (
                  <>
                    <MetricRow label="Leads" value={formatNumber(data?.leads || 0)} highlight />
                    <MetricRow label="CPL" value={formatCurrency(data?.cpl || 0)} highlight />
                  </>
                )}
                {stage.key === "vendas" && (
                  <>
                    <MetricRow label="Vendas" value={formatNumber(data?.conversions || 0)} highlight />
                    <MetricRow label="CPA" value={formatCurrency(data?.cpa || 0)} highlight />
                    <MetricRow label="ROAS" value={`${(data?.roas || 0).toFixed(2)}x`} highlight />
                    <MetricRow label="Receita" value={formatCurrency(data?.revenue || 0)} highlight />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

function MetricRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium", highlight ? "text-foreground" : "text-secondary-foreground")}>{value}</span>
    </div>
  );
}

export default TemperatureComparison;
