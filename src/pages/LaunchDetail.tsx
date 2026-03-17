import { useParams, Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { LaunchView } from "@/components/gtm/LaunchView";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { getLaunchById, getProjectById } from "@/lib/mock-gtm-data";

export default function LaunchDetail() {
  const { id, launchId } = useParams<{ id: string; launchId: string }>();
  const project = getProjectById(id ?? "");
  const launch = getLaunchById(launchId ?? "");

  if (!launch || !project) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-muted-foreground">Lançamento não encontrado.</p>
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
        <Link to={`/projetos/${project.id}`}>
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
            <ArrowLeft className="h-4 w-4" /> {project.name}
          </Button>
        </Link>

        <LaunchView launch={launch} />
      </div>
    </AppLayout>
  );
}
