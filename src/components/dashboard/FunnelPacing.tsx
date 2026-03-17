import { useMemo } from "react";
import { Timer, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, formatNumber } from "@/lib/mock-data";

interface PacingMetric {
  label: string;
  current: number;
  goal: number;
  format: (v: number) => string;
  /** true = lower is better (CPL, CPA) */
  inverse?: boolean;
}

interface FunnelPacingProps {
  kpi: Record<string, any>;
  goal: Record<string, any> | null;
  /** Number of days elapsed in the selected period */
  daysElapsed: number;
  /** Total days in the selected period */
  totalDays: number;
}

const FunnelPacing = ({ kpi, goal, daysElapsed, totalDays }: FunnelPacingProps) => {
  const timePct = totalDays > 0 ? (daysElapsed / totalDays) * 100 : 0;
  const daysRemaining = Math.max(totalDays - daysElapsed, 0);

  const metrics = useMemo<PacingMetric[]>(() => {
    if (!goal) return [];
    const m: PacingMetric[] = [];
    if (goal.spend_goal) m.push({ label: "Investimento", current: kpi.totalSpend || 0, goal: goal.spend_goal, format: formatCurrency });
    if (goal.leads_goal) m.push({ label: "Leads", current: kpi.leads || 0, goal: goal.leads_goal, format: formatNumber });
    if (goal.sales_goal) m.push({ label: "Vendas", current: kpi.conversions || 0, goal: goal.sales_goal, format: formatNumber });
    if (goal.revenue_goal) m.push({ label: "Receita", current: kpi.revenue || 0, goal: goal.revenue_goal, format: formatCurrency });
    if (goal.cpl_goal) m.push({ label: "CPL", current: kpi.cpl || 0, goal: goal.cpl_goal, format: formatCurrency, inverse: true });
    if (goal.cpa_goal) m.push({ label: "CPA", current: kpi.cpa || 0, goal: goal.cpa_goal, format: formatCurrency, inverse: true });
    return m;
  }, [kpi, goal]);

  if (!goal || metrics.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-card p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Timer className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold font-display text-foreground">Pacing & Projeção</h3>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>Dia {daysElapsed} de {totalDays}</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary">{daysRemaining}d restantes</span>
        </div>
      </div>

      {/* Time progress */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
          <span>Tempo decorrido</span>
          <span>{timePct.toFixed(0)}%</span>
        </div>
        <Progress value={Math.min(timePct, 100)} className="h-1.5" />
      </div>

      {/* Metric pacing rows */}
      <div className="space-y-4">
        {metrics.map((m) => {
          const achievedPct = m.goal > 0 ? (m.current / m.goal) * 100 : 0;
          // Projection: at current pace, where will we end up?
          const projected = timePct > 0 ? (m.current / timePct) * 100 : 0;
          const projectedPct = m.goal > 0 ? (projected / m.goal) * 100 : 0;

          // For inverse metrics (CPL/CPA), being below goal is good
          const isOnTrack = m.inverse
            ? m.current <= m.goal
            : projectedPct >= 90;

          const isAhead = m.inverse
            ? m.current < m.goal * 0.8
            : projectedPct >= 110;

          const statusColor = isAhead
            ? "text-success"
            : isOnTrack
              ? "text-primary"
              : "text-destructive";

          const StatusIcon = isAhead
            ? CheckCircle2
            : isOnTrack
              ? TrendingUp
              : AlertTriangle;

          return (
            <div key={m.label}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <StatusIcon className={cn("h-3.5 w-3.5", statusColor)} />
                  <span className="text-sm font-medium text-foreground">{m.label}</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-muted-foreground">
                    {m.format(m.current)} / {m.format(m.goal)}
                  </span>
                  {m.inverse ? (
                    <span className={cn("font-semibold", statusColor)}>
                      {m.current > 0
                        ? isAhead
                          ? `${((1 - m.current / m.goal) * 100).toFixed(0)}% abaixo da meta ✓`
                          : isOnTrack
                            ? "Dentro da meta"
                            : `${((m.current / m.goal - 1) * 100).toFixed(0)}% acima da meta`
                        : "—"}
                    </span>
                  ) : (
                    <span className={cn("font-semibold", statusColor)}>
                      Projeção: {m.format(projected)}
                    </span>
                  )}
                </div>
              </div>
              <div className="relative">
                <Progress
                  value={m.inverse
                    ? (m.current <= m.goal ? Math.min(((m.goal - m.current) / m.goal) * 100, 100) : Math.max(0, (1 - (m.current - m.goal) / m.goal) * 100))
                    : Math.min(achievedPct, 100)
                  }
                  className={cn("h-2", m.inverse && isOnTrack && "[&>div]:bg-success")}
                />
                {/* Time marker */}
                {!m.inverse && (
                  <div
                    className="absolute top-0 h-2 w-0.5 bg-foreground/40"
                    style={{ left: `${Math.min(timePct, 100)}%` }}
                    title={`Deveria estar em ${timePct.toFixed(0)}%`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FunnelPacing;
