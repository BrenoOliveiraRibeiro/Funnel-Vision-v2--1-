import { useParams, Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CalendarDays, User, Rocket } from "lucide-react";
import { getProjectById, getLaunchesByProject } from "@/lib/mock-gtm-data";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  PLANEJAMENTO: "Planejamento",
  EM_EXECUCAO: "Em Execução",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
  RASCUNHO: "Rascunho",
  ATIVO: "Ativo",
  PAUSADO: "Pausado",
  FINALIZADO: "Finalizado",
};

const LAUNCH_STATUS_STYLES: Record<string, string> = {
  RASCUNHO: "bg-muted text-muted-foreground",
  ATIVO: "bg-primary/10 text-primary",
  PAUSADO: "bg-warning/10 text-warning",
  FINALIZADO: "bg-success/10 text-success",
};

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const project = getProjectById(id ?? "");
  const launches = getLaunchesByProject(id ?? "");

  if (!project) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-muted-foreground">Projeto não encontrado.</p>
          <Link to="/projetos" className="text-primary text-sm mt-2 hover:underline">
            ← Voltar para projetos
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <Link to="/projetos">
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
            <ArrowLeft className="h-4 w-4" /> Projetos
          </Button>
        </Link>

        {/* Header */}
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-display text-foreground">{project.name}</h1>
            <Badge variant="outline">{STATUS_LABEL[project.status]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{project.description}</p>
          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><User className="h-3 w-3" /> {project.owner}</span>
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3" />
              {new Date(project.startDate).toLocaleDateString("pt-BR")} — {new Date(project.endDate).toLocaleDateString("pt-BR")}
            </span>
          </div>
        </div>

        {/* Launches */}
        <div>
          <h2 className="text-lg font-semibold font-display text-foreground mb-3">
            Lançamentos ({launches.length})
          </h2>
          {launches.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum lançamento cadastrado.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {launches.map((launch) => (
                <Link key={launch.id} to={`/projetos/${project.id}/lancamentos/${launch.id}`}>
                  <Card className="hover:border-primary/20 transition-colors cursor-pointer">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Rocket className="h-4 w-4 text-primary/60" />
                          {launch.name}
                        </CardTitle>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={cn("text-[10px]", LAUNCH_STATUS_STYLES[launch.status])}>
                            {STATUS_LABEL[launch.status]}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            {launch.type === "PRE_INSCRICAO" ? "Pré-inscrição" : "Evento"}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>
                          {new Date(launch.startDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                          {" — "}
                          {new Date(launch.endDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                        </span>
                        <span>
                          {launch.checklistItems.filter((c) => c.status === "CONCLUIDO").length}/{launch.checklistItems.length} tarefas
                        </span>
                        <span>{launch.risks.length} riscos</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
