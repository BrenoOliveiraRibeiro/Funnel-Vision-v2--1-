import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, AlertTriangle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { GanttChart, type GanttTask } from "@/components/gtm/GanttChart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// ── Mock data ──

interface TaskItem extends GanttTask {
  // inherits id, label, assignee, team, status, startDate, endDate
}

interface RiskItem {
  id: string;
  description: string;
  severity: "ALTA" | "MEDIA" | "BAIXA";
  riskStatus: string;
  assignee: string;
  team: string;
}

const CHECKLIST: TaskItem[] = [
  { id: "1", label: "Criar página de captura", status: "CONCLUIDO", assignee: "Carlos", team: "Design", startDate: "2026-03-01", endDate: "2026-03-05" },
  { id: "2", label: "Configurar pixel Meta", status: "CONCLUIDO", assignee: "Ana", team: "Mídia", startDate: "2026-03-02", endDate: "2026-03-04" },
  { id: "3", label: "Gravar VSL principal", status: "CONCLUIDO", assignee: "Rafael", team: "Conteúdo", startDate: "2026-03-03", endDate: "2026-03-10" },
  { id: "4", label: "Configurar automações de email", status: "PENDENTE", assignee: "Juliana", team: "CRM", startDate: "2026-03-08", endDate: "2026-03-14" },
  { id: "5", label: "Setup UTMs e tracking", status: "PENDENTE", assignee: "Carlos", team: "BI", startDate: "2026-03-10", endDate: "2026-03-12" },
  { id: "6", label: "Teste A/B headline", status: "PENDENTE", assignee: "Ana", team: "Mídia", startDate: "2026-03-12", endDate: "2026-03-18" },
  { id: "7", label: "Configurar CRM de vendas", status: "PENDENTE", assignee: "Juliana", team: "CRM", startDate: "2026-03-14", endDate: "2026-03-20" },
  { id: "8", label: "Review de criativos", status: "CONCLUIDO", assignee: "Rafael", team: "Design", startDate: "2026-03-01", endDate: "2026-03-03" },
];

const RISKS: RiskItem[] = [
  { id: "r1", description: "CPL acima da meta nos primeiros 3 dias", severity: "MEDIA", riskStatus: "MONITORANDO", assignee: "Ana", team: "Mídia" },
  { id: "r2", description: "Taxa de abertura de email abaixo de 15%", severity: "ALTA", riskStatus: "ACAO_NECESSARIA", assignee: "Juliana", team: "CRM" },
  { id: "r3", description: "Prazo de entrega do VSL de remarketing", severity: "BAIXA", riskStatus: "RESOLVIDO", assignee: "Rafael", team: "Conteúdo" },
  { id: "r4", description: "Budget de mídia pode ser insuficiente", severity: "ALTA", riskStatus: "MONITORANDO", assignee: "Carlos", team: "BI" },
];

const SEVERITY_MAP: Record<string, { label: string; className: string }> = {
  ALTA: { label: "Alta", className: "bg-destructive text-destructive-foreground" },
  MEDIA: { label: "Média", className: "bg-warning text-warning-foreground" },
  BAIXA: { label: "Baixa", className: "bg-muted text-muted-foreground" },
};

const RISK_STATUS_MAP: Record<string, { label: string; icon: typeof Clock }> = {
  MONITORANDO: { label: "Monitorando", icon: Clock },
  ACAO_NECESSARIA: { label: "Ação Necessária", icon: AlertTriangle },
  RESOLVIDO: { label: "Resolvido", icon: CheckCircle2 },
};

const ALL = "__all__";

export default function DashboardOperational() {
  const [teamFilter, setTeamFilter] = useState(ALL);
  const [driFilter, setDriFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);

  // Unique values for filters
  const teams = useMemo(() => [...new Set([...CHECKLIST.map((i) => i.team), ...RISKS.map((r) => r.team)])].sort(), []);
  const dris = useMemo(() => [...new Set([...CHECKLIST.map((i) => i.assignee), ...RISKS.map((r) => r.assignee)])].sort(), []);
  const statuses = useMemo(() => [...new Set(CHECKLIST.map((i) => i.status))].sort(), []);

  // Filtered data
  const filteredChecklist = useMemo(() => {
    return CHECKLIST.filter((item) => {
      if (teamFilter !== ALL && item.team !== teamFilter) return false;
      if (driFilter !== ALL && item.assignee !== driFilter) return false;
      if (statusFilter !== ALL && item.status !== statusFilter) return false;
      return true;
    });
  }, [teamFilter, driFilter, statusFilter]);

  const filteredRisks = useMemo(() => {
    return RISKS.filter((risk) => {
      if (teamFilter !== ALL && risk.team !== teamFilter) return false;
      if (driFilter !== ALL && risk.assignee !== driFilter) return false;
      // Status filter applies to risk status too
      if (statusFilter !== ALL) {
        if (statusFilter === "CONCLUIDO" && risk.riskStatus !== "RESOLVIDO") return false;
        if (statusFilter === "PENDENTE" && risk.riskStatus === "RESOLVIDO") return false;
      }
      return true;
    });
  }, [teamFilter, driFilter, statusFilter]);

  const done = filteredChecklist.filter((i) => i.status === "CONCLUIDO").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard Operacional</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Gantt, checklist, riscos e tarefas do lançamento
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Select value={teamFilter} onValueChange={setTeamFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Time" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os times</SelectItem>
            {teams.map((t) => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={driFilter} onValueChange={setDriFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="DRI" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os DRIs</SelectItem>
            {dris.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os status</SelectItem>
            {statuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s === "CONCLUIDO" ? "Concluído" : "Pendente"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Gantt Chart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Gantt — Linha do Tempo</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <GanttChart tasks={filteredChecklist} />
        </CardContent>
      </Card>

      {/* Checklist + Risks */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Checklist</CardTitle>
              <span className="text-xs text-muted-foreground">
                {done}/{filteredChecklist.length} concluídos
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {filteredChecklist.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma tarefa encontrada.</p>
            ) : (
              <ul className="space-y-2">
                {filteredChecklist.map((item) => {
                  const isDone = item.status === "CONCLUIDO";
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                        isDone ? "text-muted-foreground" : "text-foreground"
                      )}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                      <span className={cn(isDone && "line-through")}>{item.label}</span>
                      <div className="ml-auto flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">{item.team}</Badge>
                        <span className="text-xs text-muted-foreground">{item.assignee}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Riscos</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredRisks.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum risco encontrado.</p>
            ) : (
              <div className="space-y-3">
                {filteredRisks.map((risk) => {
                  const severity = SEVERITY_MAP[risk.severity];
                  const status = RISK_STATUS_MAP[risk.riskStatus];
                  const StatusIcon = status.icon;
                  return (
                    <div
                      key={risk.id}
                      className="flex items-start gap-3 rounded-md border border-border p-3"
                    >
                      <StatusIcon className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground">{risk.description}</p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <Badge className={severity.className}>{severity.label}</Badge>
                          <Badge variant="outline" className="text-[10px]">{risk.team}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {status.label} · {risk.assignee}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
