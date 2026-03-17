import { cn } from "@/lib/utils";
import { Activity } from "lucide-react";

interface FunnelScorecardProps {
  kpi: Record<string, any>;
  goal: Record<string, any> | null;
  funnelLabel?: string;
}

function computeScore(kpi: Record<string, any>, goal: Record<string, any>): { score: number; breakdown: { label: string; score: number; weight: number }[] } {
  const breakdown: { label: string; score: number; weight: number }[] = [];

  const add = (label: string, current: number, target: number, weight: number, inverse = false) => {
    if (!target || target === 0) return;
    let ratio = current / target;
    if (inverse) ratio = ratio > 0 ? target / current : 0; // lower = better
    const score = Math.min(ratio * 100, 100); // cap at 100
    breakdown.push({ label, score, weight });
  };

  add("Investimento", kpi.totalSpend || 0, goal.spend_goal, 1);
  add("Leads", kpi.leads || 0, goal.leads_goal, 2);
  add("Vendas", kpi.conversions || 0, goal.sales_goal, 3);
  add("Receita", kpi.revenue || 0, goal.revenue_goal, 3);
  add("CPL", kpi.cpl || 0, goal.cpl_goal, 1.5, true);
  add("CPA", kpi.cpa || 0, goal.cpa_goal, 1.5, true);

  if (breakdown.length === 0) return { score: 0, breakdown };

  const totalWeight = breakdown.reduce((s, b) => s + b.weight, 0);
  const weightedScore = breakdown.reduce((s, b) => s + b.score * b.weight, 0) / totalWeight;

  return { score: Math.round(Math.min(weightedScore, 100)), breakdown };
}

function getScoreConfig(score: number) {
  if (score >= 85) return { color: "text-success", bg: "bg-success/10", ring: "ring-success/30", label: "Excelente", emoji: "🔥" };
  if (score >= 70) return { color: "text-primary", bg: "bg-primary/10", ring: "ring-primary/30", label: "No caminho", emoji: "✅" };
  if (score >= 50) return { color: "text-warning", bg: "bg-warning/10", ring: "ring-warning/30", label: "Atenção", emoji: "⚠️" };
  return { color: "text-destructive", bg: "bg-destructive/10", ring: "ring-destructive/30", label: "Crítico", emoji: "🚨" };
}

const FunnelScorecard = ({ kpi, goal, funnelLabel }: FunnelScorecardProps) => {
  if (!goal) return null;

  const { score, breakdown } = computeScore(kpi, goal);
  const config = getScoreConfig(score);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold font-display text-foreground">Saúde do Funil</h3>
      </div>

      {/* Big score */}
      <div className="flex items-center gap-5 mb-5">
        <div className={cn(
          "w-20 h-20 rounded-full flex items-center justify-center ring-4",
          config.bg, config.ring
        )}>
          <span className={cn("text-3xl font-bold font-display", config.color)}>{score}</span>
        </div>
        <div>
          <p className={cn("text-lg font-semibold", config.color)}>
            {config.emoji} {config.label}
          </p>
          {funnelLabel && (
            <p className="text-sm text-muted-foreground">{funnelLabel}</p>
          )}
        </div>
      </div>

      {/* Breakdown */}
      <div className="space-y-2">
        {breakdown.map((b) => {
          const bConfig = getScoreConfig(b.score);
          return (
            <div key={b.label} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{b.label}</span>
              <div className="flex items-center gap-2">
                <div className="w-24 bg-secondary rounded-full h-1.5">
                  <div
                    className={cn("h-1.5 rounded-full", b.score >= 85 ? "bg-success" : b.score >= 70 ? "bg-primary" : b.score >= 50 ? "bg-warning" : "bg-destructive")}
                    style={{ width: `${Math.min(b.score, 100)}%` }}
                  />
                </div>
                <span className={cn("text-xs font-semibold w-8 text-right", bConfig.color)}>
                  {b.score.toFixed(0)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FunnelScorecard;
