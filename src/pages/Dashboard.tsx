import {
  FolderKanban,
  Rocket,
  AlertTriangle,
  ListChecks,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AppLayout } from "@/components/layout/AppLayout";
import { projects, launches, getDashboardStats } from "@/lib/mock-gtm-data";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  PLANEJAMENTO: "bg-muted text-muted-foreground",
  EM_EXECUCAO: "bg-primary/10 text-primary",
  CONCLUIDO: "bg-success/10 text-success",
  CANCELADO: "bg-destructive/10 text-destructive",
};

const STATUS_LABEL: Record<string, string> = {
  PLANEJAMENTO: "Planejamento",
  EM_EXECUCAO: "Em Execução",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

export default function Dashboard() {
  const stats = getDashboardStats();

  const summaryCards = [
    { label: "Projetos Ativos", value: stats.activeProjects, icon: FolderKanban },
    { label: "Lançamentos Ativos", value: stats.activeLaunches, icon: Rocket },
    { label: "Riscos Abertos", value: stats.totalRisksOpen, icon: AlertTriangle, alert: stats.totalRisksOpen > 0 },
    { label: "Tarefas Pendentes", value: stats.pendingChecklist, icon: ListChecks },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground">Dashboard GTM</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visão executiva dos projetos de Go-to-Market
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryCards.map((card) => (
            <Card key={card.label} className="hover:border-primary/20 transition-colors">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">{card.label}</span>
                  <card.icon className={cn("h-4 w-4", card.alert ? "text-warning" : "text-primary/70")} />
                </div>
                <p className="text-2xl font-bold font-display text-foreground">{card.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent Projects */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold font-display text-foreground">Projetos Recentes</h2>
            <Link to="/projetos" className="text-sm text-primary hover:underline">
              Ver todos →
            </Link>
          </div>
          <div className="space-y-2">
            {projects.slice(0, 5).map((proj) => (
              <Link key={proj.id} to={`/projetos/${proj.id}`}>
                <Card className="hover:border-primary/20 transition-colors cursor-pointer">
                  <CardContent className="py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FolderKanban className="h-4 w-4 text-primary/60" />
                      <div>
                        <span className="text-sm font-medium text-foreground">{proj.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">{proj.owner}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {proj.launchIds.length} lançamento(s)
                      </span>
                      <Badge variant="outline" className={cn("text-xs", STATUS_STYLES[proj.status])}>
                        {STATUS_LABEL[proj.status]}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Active Launches */}
        <div>
          <h2 className="text-lg font-semibold font-display text-foreground mb-3">Lançamentos Ativos</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {launches
              .filter((l) => l.status === "ATIVO")
              .map((launch) => (
                <Link key={launch.id} to={`/projetos/${launch.projectId}/lancamentos/${launch.id}`}>
                  <Card className="hover:border-primary/20 transition-colors cursor-pointer">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">{launch.name}</CardTitle>
                        <Badge variant="outline" className="text-[10px]">
                          {launch.type === "PRE_INSCRICAO" ? "Pré-inscrição" : "Evento"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{launch.checklistItems.filter((c) => c.status === "CONCLUIDO").length}/{launch.checklistItems.length} tarefas</span>
                        <span>{launch.risks.filter((r) => r.status === "ABERTO").length} riscos abertos</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
