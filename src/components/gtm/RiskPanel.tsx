import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Risk } from "@/types/gtm";
import { cn } from "@/lib/utils";

interface RiskPanelProps {
  risks: Risk[];
}

const SEVERITY_STYLES: Record<string, string> = {
  BAIXA: "bg-muted text-muted-foreground",
  MEDIA: "bg-warning/10 text-warning",
  ALTA: "bg-destructive/10 text-destructive",
  CRITICA: "bg-destructive text-destructive-foreground",
};

const STATUS_LABEL: Record<string, string> = {
  ABERTO: "Aberto",
  MITIGADO: "Mitigado",
  RESOLVIDO: "Resolvido",
};

export function RiskPanel({ risks }: RiskPanelProps) {
  if (risks.length === 0) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Riscos</h3>
        <p className="text-sm text-muted-foreground">Nenhum risco registrado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Riscos</h3>
      <div className="space-y-2">
        {risks.map((risk) => (
          <div
            key={risk.id}
            className="flex items-start gap-3 rounded-lg border border-border p-3"
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 text-warning shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-foreground">{risk.title}</span>
                <Badge variant="outline" className={cn("text-[10px]", SEVERITY_STYLES[risk.severity])}>
                  {risk.severity}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {STATUS_LABEL[risk.status]}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{risk.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
