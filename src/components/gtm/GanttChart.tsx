import { cn } from "@/lib/utils";
import { useMemo, useRef } from "react";
import { Badge } from "@/components/ui/badge";

export interface GanttTask {
  id: string;
  label: string;
  assignee: string;
  team: string;
  status: string;
  startDate: string;
  endDate: string;
}

interface GanttChartProps {
  tasks: GanttTask[];
}

function diffDays(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function formatDay(d: Date) {
  return d.getDate().toString();
}

const STATUS_COLOR: Record<string, string> = {
  CONCLUIDO: "bg-success",
  PENDENTE: "bg-primary",
};

export function GanttChart({ tasks }: GanttChartProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const { rangeStart, days, todayIdx, weeks } = useMemo(() => {
    if (tasks.length === 0)
      return { rangeStart: new Date(), days: [], todayIdx: -1, weeks: [] };

    const allDates = tasks.flatMap((t) => [
      new Date(t.startDate),
      new Date(t.endDate),
    ]);
    const min = new Date(Math.min(...allDates.map((d) => d.getTime())));
    const max = new Date(Math.max(...allDates.map((d) => d.getTime())));

    // pad 3 days each side
    const rangeStart = new Date(min);
    rangeStart.setDate(rangeStart.getDate() - 3);
    const rangeEnd = new Date(max);
    rangeEnd.setDate(rangeEnd.getDate() + 3);

    const totalDays = diffDays(rangeStart, rangeEnd) + 1;
    const days: Date[] = [];
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(rangeStart);
      d.setDate(d.getDate() + i);
      days.push(d);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIdx = days.findIndex(
      (d) => d.toDateString() === today.toDateString()
    );

    // Week groups for header
    const weeks: { label: string; startIdx: number; span: number }[] = [];
    let currentWeekLabel = "";
    let currentStart = 0;
    let currentSpan = 0;

    days.forEach((d, i) => {
      const weekLabel = `${d.toLocaleDateString("pt-BR", { month: "short" })} — Sem ${Math.ceil(d.getDate() / 7)}`;
      if (weekLabel !== currentWeekLabel) {
        if (currentSpan > 0) {
          weeks.push({ label: currentWeekLabel, startIdx: currentStart, span: currentSpan });
        }
        currentWeekLabel = weekLabel;
        currentStart = i;
        currentSpan = 1;
      } else {
        currentSpan++;
      }
    });
    if (currentSpan > 0) {
      weeks.push({ label: currentWeekLabel, startIdx: currentStart, span: currentSpan });
    }

    return { rangeStart, days, todayIdx, weeks };
  }, [tasks]);

  if (tasks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        Nenhuma tarefa encontrada.
      </p>
    );
  }

  const COL_W = 40; // px per day
  const ROW_H = 40; // px per row
  const timelineWidth = days.length * COL_W;

  return (
    <div className="flex border border-border rounded-lg overflow-hidden bg-card">
      {/* Left table panel */}
      <div className="shrink-0 border-r border-border min-w-[240px]">
        {/* Header */}
        <div
          className="flex items-center px-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider border-b border-border bg-muted/40"
          style={{ height: `${ROW_H}px` }}
        >
          <span className="flex-1">Tarefa</span>
          <span className="w-16 text-center">DRI</span>
          <span className="w-16 text-center">Time</span>
        </div>

        {/* Rows */}
        {tasks.map((task, i) => {
          const isDone = task.status === "CONCLUIDO";
          return (
            <div
              key={task.id}
              className={cn(
                "flex items-center px-3 border-b border-border text-sm",
                i % 2 === 0 ? "bg-card" : "bg-muted/20"
              )}
              style={{ height: `${ROW_H}px` }}
            >
              <span
                className={cn(
                  "flex-1 truncate",
                  isDone ? "text-muted-foreground line-through" : "text-foreground"
                )}
              >
                {task.label}
              </span>
              <span className="w-16 text-center text-xs text-muted-foreground truncate">
                {task.assignee}
              </span>
              <span className="w-16 text-center">
                <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                  {task.team}
                </Badge>
              </span>
            </div>
          );
        })}
      </div>

      {/* Right timeline panel */}
      <div ref={scrollRef} className="flex-1 overflow-x-auto">
        <div style={{ width: `${timelineWidth}px` }}>
          {/* Date header */}
          <div
            className="flex border-b border-border bg-muted/40"
            style={{ height: `${ROW_H}px` }}
          >
            {days.map((d, i) => {
              const isToday = i === todayIdx;
              const isWeekend = d.getDay() === 0 || d.getDay() === 6;
              const isFirstOfMonth = d.getDate() === 1;
              return (
                <div
                  key={i}
                  className={cn(
                    "shrink-0 flex flex-col items-center justify-center text-[10px] border-r border-border/40",
                    isToday && "bg-primary/10 font-bold text-primary",
                    isWeekend && !isToday && "text-muted-foreground/50",
                    !isWeekend && !isToday && "text-muted-foreground"
                  )}
                  style={{ width: `${COL_W}px` }}
                >
                  {isFirstOfMonth && (
                    <span className="text-[9px] uppercase font-semibold text-foreground">
                      {d.toLocaleDateString("pt-BR", { month: "short" })}
                    </span>
                  )}
                  <span>{formatDay(d)}</span>
                  <span className="text-[8px]">
                    {d.toLocaleDateString("pt-BR", { weekday: "narrow" })}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Task rows / bars */}
          {tasks.map((task, i) => {
            const start = new Date(task.startDate);
            const end = new Date(task.endDate);
            const startIdx = diffDays(rangeStart, start);
            const duration = diffDays(start, end) + 1;
            const barColor = STATUS_COLOR[task.status] ?? "bg-muted-foreground/30";

            return (
              <div
                key={task.id}
                className={cn(
                  "relative border-b border-border/40",
                  i % 2 === 0 ? "bg-card" : "bg-muted/20"
                )}
                style={{ height: `${ROW_H}px` }}
              >
                {/* Grid columns */}
                {days.map((d, di) => {
                  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <div
                      key={di}
                      className={cn(
                        "absolute top-0 bottom-0 border-r border-border/20",
                        isWeekend && "bg-muted/30",
                        di === todayIdx && "bg-primary/5"
                      )}
                      style={{ left: `${di * COL_W}px`, width: `${COL_W}px` }}
                    />
                  );
                })}

                {/* Today marker */}
                {todayIdx >= 0 && (
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-primary/60 z-20"
                    style={{ left: `${todayIdx * COL_W + COL_W / 2}px` }}
                  />
                )}

                {/* Bar */}
                <div
                  className={cn(
                    "absolute top-2 h-6 rounded-md z-10 shadow-sm transition-all",
                    barColor,
                    task.status === "CONCLUIDO" ? "opacity-80" : "opacity-90"
                  )}
                  style={{
                    left: `${startIdx * COL_W + 2}px`,
                    width: `${Math.max(duration * COL_W - 4, 8)}px`,
                  }}
                  title={`${task.label} — ${start.toLocaleDateString("pt-BR")} a ${end.toLocaleDateString("pt-BR")}`}
                >
                  <span className="text-[10px] text-primary-foreground font-medium px-2 truncate block leading-6">
                    {duration > 2 ? task.label : ""}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
