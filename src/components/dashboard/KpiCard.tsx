import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface KpiCardProps {
  title: string;
  value: string;
  change: number;
  icon: React.ReactNode;
  prefix?: string;
  goal?: number | null;
  goalLabel?: string;
  currentValue?: number;
  /** true for metrics where lower is better (CPL, CPA) */
  inverse?: boolean;
}

const KpiCard = ({ title, value, change, icon, goal, goalLabel, currentValue, inverse }: KpiCardProps) => {
  const isPositive = change >= 0;
  const hasGoal = goal != null && goal > 0 && currentValue != null;

  // For inverse metrics (CPL/CPA): being below goal is great
  // We show how much "savings" we achieved relative to goal
  let pctDisplay = 0;
  let progressValue = 0;
  let isGoodResult = false;

  if (hasGoal) {
    if (inverse) {
      // Lower is better: 19.58 vs 60 goal = 67% savings = excellent
      const savingsPct = ((goal! - currentValue!) / goal!) * 100;
      pctDisplay = Math.max(savingsPct, -100); // can go negative if over budget
      progressValue = Math.max(Math.min(savingsPct, 100), 0);
      isGoodResult = currentValue! <= goal!;
    } else {
      pctDisplay = (currentValue! / goal!) * 100;
      progressValue = Math.min(pctDisplay, 100);
      isGoodResult = pctDisplay >= 100;
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground">{title}</span>
        <div className="text-primary/70">{icon}</div>
      </div>
      <div className="flex items-end justify-between">
        <p className="text-2xl font-bold font-display tracking-tight text-foreground">
          {value}
        </p>
        <div
          className={cn(
            "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
            isPositive
              ? "bg-success/10 text-success"
              : "bg-destructive/10 text-destructive"
          )}
        >
          {isPositive ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {Math.abs(change)}%
        </div>
      </div>
      {hasGoal && (
        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Meta: {goalLabel}</span>
            {inverse ? (
              <span
                className={cn(
                  "font-semibold",
                  isGoodResult ? "text-success" : "text-destructive"
                )}
              >
                {isGoodResult
                  ? `${pctDisplay.toFixed(0)}% abaixo`
                  : `${Math.abs(pctDisplay).toFixed(0)}% acima`}
              </span>
            ) : (
              <span
                className={cn(
                  "font-semibold",
                  pctDisplay >= 100 ? "text-success" : pctDisplay >= 70 ? "text-accent-foreground" : "text-destructive"
                )}
              >
                {pctDisplay.toFixed(0)}%
              </span>
            )}
          </div>
          <Progress
            value={progressValue}
            className={cn("h-1.5", inverse && isGoodResult && "[&>div]:bg-success")}
          />
        </div>
      )}
    </div>
  );
};

export default KpiCard;
