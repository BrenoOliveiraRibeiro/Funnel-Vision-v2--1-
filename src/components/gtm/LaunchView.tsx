import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FunnelChart } from "./FunnelChart";
import { ChecklistPanel } from "./ChecklistPanel";
import { RiskPanel } from "./RiskPanel";
import KpiCard from "@/components/dashboard/KpiCard";
import type { Launch } from "@/types/gtm";
import { KPI_CONFIG } from "@/types/gtm";
import { cn } from "@/lib/utils";
import {
  Eye, Users, Target, UserCheck, ShoppingCart,
  Radio, Ticket, CheckCircle2, MapPin, Star, DollarSign, BarChart3,
} from "lucide-react";

/** Ícones por key de KPI — reutilizáveis */
const KPI_ICONS: Record<string, React.ReactNode> = {
  visitas: <Eye className="h-4 w-4" />,
  preInscritos: <UserCheck className="h-4 w-4" />,
  mql: <Users className="h-4 w-4" />,
  sal: <Target className="h-4 w-4" />,
  opp: <CheckCircle2 className="h-4 w-4" />,
  won: <ShoppingCart className="h-4 w-4" />,
  cpl: <DollarSign className="h-4 w-4" />,
  roas: <BarChart3 className="h-4 w-4" />,
  investimento: <DollarSign className="h-4 w-4" />,
  pageViews: <Eye className="h-4 w-4" />,
  projecaoPresentes: <MapPin className="h-4 w-4" />,
  forecast: <DollarSign className="h-4 w-4" />,
  receita: <DollarSign className="h-4 w-4" />,
  taxaConvLead: <Target className="h-4 w-4" />,
  conversaoFinal: <Target className="h-4 w-4" />,
  alcance: <Radio className="h-4 w-4" />,
  inscritos: <Ticket className="h-4 w-4" />,
  confirmados: <CheckCircle2 className="h-4 w-4" />,
  presentes: <MapPin className="h-4 w-4" />,
  showRate: <Target className="h-4 w-4" />,
  custoEvento: <DollarSign className="h-4 w-4" />,
  cacEvento: <DollarSign className="h-4 w-4" />,
  nps: <Star className="h-4 w-4" />,
};

const STATUS_STYLES: Record<string, string> = {
  RASCUNHO: "bg-muted text-muted-foreground",
  ATIVO: "bg-primary/10 text-primary",
  PAUSADO: "bg-warning/10 text-warning",
  FINALIZADO: "bg-success/10 text-success",
};

interface LaunchViewProps {
  launch: Launch;
}

/** Componente inteligente: renderiza KPIs, funil e checklist conforme tipo */
export function LaunchView({ launch }: LaunchViewProps) {
  const kpiConfig = KPI_CONFIG[launch.type];

  function formatValue(val: number | undefined, prefix?: string, suffix?: string): string {
    if (val == null) return "—";
    const formatted = prefix === "R$"
      ? val.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : val.toLocaleString("pt-BR");
    return `${prefix ?? ""}${formatted}${suffix ?? ""}`;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold font-display text-foreground">
          {launch.name}
        </h2>
        <Badge variant="outline" className={cn("text-xs", STATUS_STYLES[launch.status])}>
          {launch.status}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {launch.type === "PRE_INSCRICAO" ? "Pré-inscrição" : "Evento Presencial"}
        </Badge>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpiConfig.map((cfg) => {
          const val = launch.kpis[cfg.key] as number | undefined;
          return (
            <KpiCard
              key={cfg.key}
              title={cfg.label}
              value={formatValue(val, cfg.prefix, cfg.suffix)}
              change={0}
              icon={KPI_ICONS[cfg.key] ?? <Target className="h-4 w-4" />}
              inverse={cfg.inverse}
            />
          );
        })}
      </div>

      {/* Funil + Checklist + Riscos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardContent className="pt-6">
            <FunnelChart type={launch.type} kpis={launch.kpis} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <ChecklistPanel items={launch.checklistItems} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <RiskPanel risks={launch.risks} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
