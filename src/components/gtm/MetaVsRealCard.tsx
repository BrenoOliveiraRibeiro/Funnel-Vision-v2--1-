import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface MetaVsRealCardProps {
  label: string;
  meta: number;
  realizado: number;
  prefix?: string;
  suffix?: string;
}

export function MetaVsRealCard({ label, meta, realizado, prefix = "", suffix = "" }: MetaVsRealCardProps) {
  const pct = meta > 0 ? (realizado / meta) * 100 : 0;
  const isGood = pct >= 100;
  const isWarning = pct >= 80 && pct < 100;

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-3">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <div className="flex items-end justify-between">
        <p className="text-2xl font-bold text-foreground">
          {prefix}{realizado.toLocaleString("pt-BR")}{suffix}
        </p>
        <span
          className={cn(
            "text-xs font-semibold px-2 py-0.5 rounded-full",
            isGood && "bg-success/10 text-success",
            isWarning && "bg-accent/20 text-accent-foreground",
            !isGood && !isWarning && "bg-destructive/10 text-destructive",
          )}
        >
          {pct.toFixed(0)}%
        </span>
      </div>
      <Progress
        value={Math.min(pct, 100)}
        className={cn(
          "h-2",
          isGood && "[&>div]:bg-success",
          isWarning && "[&>div]:bg-accent",
        )}
      />
      <p className="text-xs text-muted-foreground">
        Meta: {prefix}{meta.toLocaleString("pt-BR")}{suffix}
      </p>
    </div>
  );
}
