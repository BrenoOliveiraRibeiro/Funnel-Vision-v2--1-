import { CalendarDays, User } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GtmProject } from "@/types/gtm";
import { cn } from "@/lib/utils";

interface ProjectCardProps {
  project: GtmProject;
}

const STATUS_VARIANT: Record<string, { label: string; className: string }> = {
  PLANEJAMENTO: { label: "Planejamento", className: "bg-muted text-muted-foreground" },
  EM_EXECUCAO: { label: "Em Execução", className: "bg-primary/10 text-primary" },
  CONCLUIDO: { label: "Concluído", className: "bg-success/10 text-success" },
  CANCELADO: { label: "Cancelado", className: "bg-destructive/10 text-destructive" },
};

export function ProjectCard({ project }: ProjectCardProps) {
  const status = STATUS_VARIANT[project.status] ?? STATUS_VARIANT.PLANEJAMENTO;

  return (
    <Link to={`/projetos/${project.id}`}>
      <Card className="hover:border-primary/30 hover:shadow-md transition-all cursor-pointer">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <CardTitle className="text-base">{project.name}</CardTitle>
            <Badge variant="outline" className={cn("text-xs", status.className)}>
              {status.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {project.description}
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <User className="h-3 w-3" /> {project.owner}
            </span>
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3" />
              {new Date(project.startDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
              {" — "}
              {new Date(project.endDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
            </span>
            <span>{project.launchIds.length} lançamento(s)</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
