import { CheckCircle2, Circle } from "lucide-react";
import type { ChecklistItem } from "@/types/gtm";
import { cn } from "@/lib/utils";

interface ChecklistPanelProps {
  items: ChecklistItem[];
}

export function ChecklistPanel({ items }: ChecklistPanelProps) {
  const done = items.filter((i) => i.status === "CONCLUIDO").length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Checklist</h3>
        <span className="text-xs text-muted-foreground">
          {done}/{items.length} concluídos
        </span>
      </div>
      <ul className="space-y-1.5">
        {items.map((item) => {
          const isDone = item.status === "CONCLUIDO";
          return (
            <li
              key={item.id}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                isDone ? "text-muted-foreground" : "text-foreground"
              )}
            >
              {isDone ? (
                <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <span className={cn(isDone && "line-through")}>{item.label}</span>
              {item.assignee && (
                <span className="ml-auto text-xs text-muted-foreground">{item.assignee}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
