import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProjectCard } from "@/components/gtm/ProjectCard";
import { projects } from "@/lib/mock-gtm-data";
import { Button } from "@/components/ui/button";
import type { ProjectStatus } from "@/types/gtm";

const FILTERS: { label: string; value: ProjectStatus | "TODOS" }[] = [
  { label: "Todos", value: "TODOS" },
  { label: "Planejamento", value: "PLANEJAMENTO" },
  { label: "Em Execução", value: "EM_EXECUCAO" },
  { label: "Concluído", value: "CONCLUIDO" },
];

export default function Projects() {
  const [filter, setFilter] = useState<ProjectStatus | "TODOS">("TODOS");

  const filtered = filter === "TODOS"
    ? projects
    : projects.filter((p) => p.status === filter);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground">Projetos GTM</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie seus projetos de Go-to-Market
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <Button
              key={f.value}
              variant={filter === f.value ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </Button>
          ))}
        </div>

        {/* Project list */}
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Nenhum projeto encontrado com este filtro.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
