import { formatNumber, formatPercent } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface ConversionFunnelProps {
  impressions: number;
  clicks: number;
  leads: number;
  conversions: number;
}

const STEPS = [
  { key: "impressions" as const, label: "Impressões", color: "bg-primary/30" },
  { key: "clicks" as const, label: "Cliques", color: "bg-primary/50" },
  { key: "leads" as const, label: "Leads", color: "bg-primary/70" },
  { key: "conversions" as const, label: "Vendas", color: "bg-primary" },
];

const ConversionFunnel = ({ impressions, clicks, leads, conversions }: ConversionFunnelProps) => {
  const values: Record<string, number> = { impressions, clicks, leads, conversions };
  const maxVal = impressions || 1;

  // Conversion rates between consecutive steps
  const rates = [
    impressions > 0 ? (clicks / impressions) * 100 : 0,    // CTR
    clicks > 0 ? (leads / clicks) * 100 : 0,               // Click→Lead
    leads > 0 ? (conversions / leads) * 100 : 0,            // Lead→Sale
  ];

  const rateLabels = ["CTR", "Clique→Lead", "Lead→Venda"];

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5">
        <h3 className="text-lg font-semibold font-display text-foreground">Funil de Conversão</h3>
        <p className="text-sm text-muted-foreground">Taxa de conversão entre etapas</p>
      </div>

      <div className="space-y-2">
        {STEPS.map((step, i) => {
          const val = values[step.key];
          const widthPct = maxVal > 0 ? Math.max((val / maxVal) * 100, 8) : 8;

          return (
            <div key={step.key}>
              {/* Conversion rate arrow between steps */}
              {i > 0 && (
                <div className="flex items-center justify-center gap-2 py-1">
                  <div className="h-px flex-1 bg-border" />
                  <span className={cn(
                    "text-xs font-semibold px-2 py-0.5 rounded-full",
                    rates[i - 1] >= 5 ? "bg-success/10 text-success" :
                    rates[i - 1] >= 1 ? "bg-primary/10 text-primary" :
                    "bg-destructive/10 text-destructive"
                  )}>
                    {rateLabels[i - 1]}: {formatPercent(rates[i - 1])}
                  </span>
                  <div className="h-px flex-1 bg-border" />
                </div>
              )}

              {/* Funnel bar */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-20 text-right shrink-0">{step.label}</span>
                <div className="flex-1 relative">
                  <div
                    className={cn("h-9 rounded-md flex items-center justify-end pr-3 transition-all", step.color)}
                    style={{ width: `${widthPct}%`, minWidth: "80px" }}
                  >
                    <span className="text-xs font-bold text-foreground">
                      {formatNumber(val)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Overall conversion */}
      {impressions > 0 && conversions > 0 && (
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Conversão total (Impressão→Venda)</span>
          <span className="text-sm font-bold text-primary">
            {((conversions / impressions) * 100).toFixed(4)}%
          </span>
        </div>
      )}
    </div>
  );
};

export default ConversionFunnel;
