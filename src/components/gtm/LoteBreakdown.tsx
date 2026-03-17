import type { LoteMetric } from "@/types/gtm";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface LoteBreakdownProps {
  title: string;
  lotes: LoteMetric[];
}

export function LoteBreakdown({ title, lotes }: LoteBreakdownProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <div className="space-y-3">
        {lotes.map((lote) => {
          const pct = lote.meta > 0 ? (lote.realizado / lote.meta) * 100 : 0;
          const isGood = pct >= 100;
          const isWarning = pct >= 80 && pct < 100;

          return (
            <div key={lote.lote} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground font-medium">{lote.lote}</span>
                <span className="text-muted-foreground">
                  {lote.realizado.toLocaleString("pt-BR")} / {lote.meta.toLocaleString("pt-BR")}
                  <span
                    className={cn(
                      "ml-2 text-xs font-semibold",
                      isGood && "text-success",
                      isWarning && "text-accent-foreground",
                      !isGood && !isWarning && "text-destructive",
                    )}
                  >
                    ({pct.toFixed(0)}%)
                  </span>
                </span>
              </div>
              <Progress
                value={Math.min(pct, 100)}
                className={cn(
                  "h-1.5",
                  isGood && "[&>div]:bg-success",
                  isWarning && "[&>div]:bg-accent",
                )}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
