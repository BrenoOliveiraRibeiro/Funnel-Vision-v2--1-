import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Shield, Users, FolderKanban, Settings } from "lucide-react";

const SECTIONS = [
  { title: "Usuários", description: "Gerenciar usuários e permissões", icon: Users },
  { title: "Projetos", description: "CRUD de projetos GTM", icon: FolderKanban },
  { title: "Roles", description: "Configurar papéis e acessos", icon: Shield },
  { title: "Integrações", description: "Meta Ads, Looker, CRM", icon: Settings },
];

export default function Admin() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Administração</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Área administrativa — funcionalidades em desenvolvimento
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SECTIONS.map((section) => (
          <Card key={section.title} className="opacity-60 cursor-not-allowed">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                  <section.icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <CardTitle className="text-base">{section.title}</CardTitle>
                  <CardDescription>{section.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground italic">Em breve</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
