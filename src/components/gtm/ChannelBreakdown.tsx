import type { ChannelMetric } from "@/types/gtm";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface ChannelBreakdownProps {
  title: string;
  channels: ChannelMetric[];
  mtd?: boolean;
}

export function ChannelBreakdown({ title, channels, mtd = false }: ChannelBreakdownProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <div className="space-y-3">
        {channels.map((ch) => {
          const meta = mtd ? ch.metaMtd : ch.meta;
          const real = mtd ? ch.realizadoMtd : ch.realizado;
          const pct = meta > 0 ? (real / meta) * 100 : 0;
          const isGood = pct >= 100;
          const isWarning = pct >= 80 && pct < 100;

          return (
            <div key={ch.canal} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground font-medium">{ch.canal}</span>
                <span className="text-muted-foreground">
                  {real.toLocaleString("pt-BR")} / {meta.toLocaleString("pt-BR")}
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
