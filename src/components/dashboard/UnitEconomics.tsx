import { DollarSign, TrendingUp, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/mock-data";

interface UnitEconomicsProps {
  revenue: number;
  conversions: number;
  spend: number;
  cpa: number;
}

const UnitEconomics = ({ revenue, conversions, spend, cpa }: UnitEconomicsProps) => {
  if (conversions === 0 || spend === 0) return null;

  const ticketMedio = revenue / conversions;
  const cac = cpa > 0 ? cpa : spend / conversions;
  const ltvCacRatio = cac > 0 ? ticketMedio / cac : 0;
  const roiPerSale = ticketMedio - cac;
  const marginPct = ticketMedio > 0 ? (roiPerSale / ticketMedio) * 100 : 0;

  const isHealthy = ltvCacRatio >= 3;
  const isAcceptable = ltvCacRatio >= 1.5;

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <DollarSign className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold font-display text-foreground">Unit Economics</h3>
      </div>

      {/* Main ratio */}
      <div className="flex items-center gap-4 mb-5">
        <div className={cn(
          "text-4xl font-bold font-display",
          isHealthy ? "text-success" : isAcceptable ? "text-warning" : "text-destructive"
        )}>
          {ltvCacRatio.toFixed(1)}x
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">LTV:CAC</p>
          <p className="text-xs text-muted-foreground">
            {isHealthy ? "Saudável (≥3x)" : isAcceptable ? "Aceitável (1.5-3x)" : "Perigoso (<1.5x)"}
          </p>
        </div>
      </div>

      {/* Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 rounded-md bg-secondary/50">
          <div>
            <p className="text-xs text-muted-foreground">Ticket Médio (LTV proxy)</p>
            <p className="text-lg font-bold text-foreground">{formatCurrency(ticketMedio)}</p>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <div className="text-right">
            <p className="text-xs text-muted-foreground">CAC (CPA)</p>
            <p className="text-lg font-bold text-foreground">{formatCurrency(cac)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-md bg-secondary/50">
            <p className="text-xs text-muted-foreground">ROI por Venda</p>
            <p className={cn(
              "text-lg font-bold",
              roiPerSale > 0 ? "text-success" : "text-destructive"
            )}>
              {formatCurrency(roiPerSale)}
            </p>
          </div>
          <div className="p-3 rounded-md bg-secondary/50">
            <p className="text-xs text-muted-foreground">Margem</p>
            <p className={cn(
              "text-lg font-bold",
              marginPct > 0 ? "text-success" : "text-destructive"
            )}>
              {marginPct.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnitEconomics;
