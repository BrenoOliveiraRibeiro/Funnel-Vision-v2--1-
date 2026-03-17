import { cn } from "@/lib/utils";
import type { LaunchType, LaunchKpis } from "@/types/gtm";
import { FUNNEL_STAGES } from "@/types/gtm";

interface FunnelChartProps {
  type: LaunchType;
  kpis: LaunchKpis;
}

/** Funil horizontal com barras proporcionais ao primeiro estágio */
export function FunnelChart({ type, kpis }: FunnelChartProps) {
  const stages = FUNNEL_STAGES[type];
  const values = stages.map((s) => (kpis[s.key] as number) ?? 0);
  const maxVal = Math.max(...values, 1);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Funil</h3>
      <div className="space-y-2">
        {stages.map((stage, i) => {
          const val = values[i];
          const pct = (val / maxVal) * 100;
          // Conversão entre estágios
          const convRate = i > 0 && values[i - 1] > 0
            ? ((val / values[i - 1]) * 100).toFixed(1)
            : null;

          return (
            <div key={stage.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{stage.label}</span>
                <span className="font-medium text-foreground">
                  {val.toLocaleString("pt-BR")}
                  {convRate && (
                    <span className="ml-2 text-muted-foreground">({convRate}%)</span>
                  )}
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    i === 0 ? "bg-primary" : "bg-primary/70"
                  )}
                  style={{ width: `${Math.max(pct, 1)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
