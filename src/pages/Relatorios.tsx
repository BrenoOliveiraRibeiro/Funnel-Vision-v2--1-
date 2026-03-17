import { AppLayout } from "@/components/layout/AppLayout";
import { FileBarChart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Relatorios() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground">Relatórios</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Tabelas consolidadas e exportações de dados
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileBarChart className="h-4 w-4 text-primary/60" />
              Relatórios consolidados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Os relatórios consolidados serão conectados ao backend na próxima fase.
              Por enquanto, explore os dados de cada lançamento individualmente.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
