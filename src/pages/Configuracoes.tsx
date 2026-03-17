import { AppLayout } from "@/components/layout/AppLayout";
import { Settings } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const integrations = [
  {
    name: "Looker / Databricks",
    description: "Dados de CRM: funil comercial, funil de marketing e cancelamentos",
    status: "connected" as const,
    account: "g4educacao.cloud.looker.com",
  },
  {
    name: "Meta Ads",
    description: "API de campanhas, conjuntos e anúncios com métricas de mídia paga",
    status: "pending" as const,
    account: "A conectar",
  },
];

export default function Configuracoes() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground">Configurações</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie integrações, RBAC e preferências da plataforma
          </p>
        </div>

        {/* Placeholder: RBAC */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Controle de Acesso (RBAC)</CardTitle>
            <CardDescription>Gestão de roles e permissões será configurada na fase de backend.</CardDescription>
          </CardHeader>
        </Card>

        {/* Integrations */}
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-5">
            <Settings className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold font-display text-foreground">Integrações</h2>
          </div>
          <div className="space-y-3">
            {integrations.map((int) => (
              <div key={int.name} className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border/50">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-foreground">{int.name}</span>
                    <Badge variant="outline" className={int.status === "connected" ? "text-success border-success/30 bg-success/10 text-[10px]" : "text-muted-foreground text-[10px]"}>
                      {int.status === "connected" ? "Conectado" : "Pendente"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{int.description}</p>
                  <p className="text-xs font-mono text-muted-foreground mt-1">{int.account}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
