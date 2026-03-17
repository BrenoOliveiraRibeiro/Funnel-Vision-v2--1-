import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FolderKanban, Rocket } from "lucide-react";

const MOCK_PROJECTS = [
  {
    id: "p1",
    name: "Lançamento Expert Q2 2026",
    status: "EM_EXECUCAO" as const,
    launches: [
      { id: "l1", name: "Pré-inscrição Abril", type: "PRE_INSCRICAO" },
      { id: "l2", name: "Evento Presencial Maio", type: "EVENTO_PRESENCIAL" },
    ],
  },
  {
    id: "p2",
    name: "GTM Mentoria Premium",
    status: "PLANEJAMENTO" as const,
    launches: [
      { id: "l3", name: "Captação Leads Junho", type: "PRE_INSCRICAO" },
    ],
  },
];

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  EM_EXECUCAO: { label: "Em Execução", className: "bg-primary text-primary-foreground" },
  PLANEJAMENTO: { label: "Planejamento", className: "bg-muted text-muted-foreground" },
  CONCLUIDO: { label: "Concluído", className: "bg-success text-success-foreground" },
};

export default function ProjectSelector() {
  const navigate = useNavigate();

  const handleSelect = () => {
    navigate("/dashboard/executive");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Projetos</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Selecione um projeto e lançamento para visualizar os dashboards
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {MOCK_PROJECTS.map((project) => {
          const status = STATUS_MAP[project.status];
          return (
            <Card key={project.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <FolderKanban className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base">{project.name}</CardTitle>
                  </div>
                  <Badge className={status.className}>{status.label}</Badge>
                </div>
                <CardDescription>
                  {project.launches.length} lançamento{project.launches.length > 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {project.launches.map((launch) => (
                  <Button
                    key={launch.id}
                    variant="outline"
                    className="w-full justify-start gap-2 text-sm"
                    onClick={handleSelect}
                  >
                    <Rocket className="h-4 w-4 text-primary" />
                    {launch.name}
                    <Badge variant="secondary" className="ml-auto text-[10px]">
                      {launch.type === "PRE_INSCRICAO" ? "Pré-inscrição" : "Evento"}
                    </Badge>
                  </Button>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
