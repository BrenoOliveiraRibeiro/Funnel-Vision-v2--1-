import type { AreaProjecao } from "@/types/gtm";
import { Card, CardContent } from "@/components/ui/card";
import { Users } from "lucide-react";

interface AreaProjecaoGridProps {
  title: string;
  areas: AreaProjecao[];
}

export function AreaProjecaoGrid({ title, areas }: AreaProjecaoGridProps) {
  const total = areas.reduce((acc, a) => acc + a.projecao, 0);

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <span className="text-xs text-muted-foreground">
          Total: {total.toLocaleString("pt-BR")}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {areas.map((area) => (
          <Card key={area.area} className="bg-muted/50">
            <CardContent className="p-3 flex items-center gap-3">
              <Users className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{area.area}</p>
                <p className="text-sm font-bold text-foreground">
                  {area.projecao.toLocaleString("pt-BR")}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
