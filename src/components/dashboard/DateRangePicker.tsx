import { useState } from "react";
import { format, subDays, startOfMonth, endOfMonth, subMonths, startOfWeek, endOfWeek, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

interface DateRangePickerProps {
  preset: string;
  fromDate?: Date;
  toDate?: Date;
  onApply: (preset: string, from?: Date, to?: Date) => void;
}

const PRESETS = [
  { value: "today", label: "Hoje" },
  { value: "yesterday", label: "Ontem" },
  { value: "last_7d", label: "Últimos 7 dias" },
  { value: "last_14d", label: "Últimos 14 dias" },
  { value: "last_28d", label: "Últimos 28 dias" },
  { value: "last_30d", label: "Últimos 30 dias" },
  { value: "this_week", label: "Esta semana" },
  { value: "last_week", label: "Semana passada" },
  { value: "this_month", label: "Este mês" },
  { value: "last_month", label: "Mês passado" },
];

function getPresetRange(preset: string): { from: Date; to: Date } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday": {
      const y = subDays(today, 1);
      return { from: y, to: y };
    }
    case "last_7d":
      return { from: subDays(today, 6), to: today };
    case "last_14d":
      return { from: subDays(today, 13), to: today };
    case "last_28d":
      return { from: subDays(today, 27), to: today };
    case "last_30d":
      return { from: subDays(today, 29), to: today };
    case "this_week":
      return { from: startOfWeek(today, { weekStartsOn: 0 }), to: today };
    case "last_week": {
      const lastWeekEnd = subDays(startOfWeek(today, { weekStartsOn: 0 }), 1);
      return { from: startOfWeek(lastWeekEnd, { weekStartsOn: 0 }), to: lastWeekEnd };
    }
    case "this_month":
      return { from: startOfMonth(today), to: today };
    case "last_month": {
      const lm = subMonths(today, 1);
      return { from: startOfMonth(lm), to: endOfMonth(lm) };
    }
    default:
      return { from: subDays(today, 13), to: today };
  }
}

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function MiniCalendar({
  month,
  year,
  selectedFrom,
  selectedTo,
  onDayClick,
  onMonthChange,
  showNav,
  navDirection,
}: {
  month: number;
  year: number;
  selectedFrom?: Date;
  selectedTo?: Date;
  onDayClick: (date: Date) => void;
  onMonthChange: (delta: number) => void;
  showNav: boolean;
  navDirection: "left" | "right";
}) {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDay = firstDay.getDay();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monthName = format(firstDay, "MMM", { locale: ptBR });
  const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  const isInRange = (date: Date) => {
    if (!selectedFrom || !selectedTo) return false;
    return date >= selectedFrom && date <= selectedTo;
  };

  const isStart = (date: Date) => selectedFrom && date.getTime() === selectedFrom.getTime();
  const isEnd = (date: Date) => selectedTo && date.getTime() === selectedTo.getTime();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  return (
    <div className="w-[280px]">
      <div className="flex items-center justify-between mb-3 px-1">
        {showNav && navDirection === "left" ? (
          <button
            onClick={() => onMonthChange(-1)}
            className="p-1 rounded hover:bg-muted text-muted-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : <div className="w-6" />}
        <span className="text-sm font-medium text-foreground">
          {capitalizedMonth} {year}
        </span>
        {showNav && navDirection === "right" ? (
          <button
            onClick={() => onMonthChange(1)}
            className="p-1 rounded hover:bg-muted text-muted-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : <div className="w-6" />}
      </div>
      <div className="grid grid-cols-7 gap-0">
        {DAYS.map((d) => (
          <div key={d} className="text-center text-[11px] font-medium text-muted-foreground pb-2">
            {d}
          </div>
        ))}
        {cells.map((date, idx) => {
          if (!date) {
            return <div key={`empty-${idx}`} className="h-8" />;
          }
          const isFuture = date > today;
          const inRange = isInRange(date);
          const start = isStart(date);
          const end = isEnd(date);
          const isToday = date.getTime() === today.getTime();

          return (
            <button
              key={date.toISOString()}
              disabled={isFuture}
              onClick={() => onDayClick(date)}
              className={cn(
                "h-8 text-xs rounded-none transition-colors relative",
                isFuture && "text-muted-foreground/30 cursor-not-allowed",
                !isFuture && !inRange && "hover:bg-muted text-foreground",
                inRange && !start && !end && "bg-primary/10 text-foreground",
                (start || end) && "bg-primary text-primary-foreground font-semibold",
                start && "rounded-l-md",
                end && "rounded-r-md",
                isToday && !start && !end && "font-bold text-primary",
              )}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DateRangePicker({ preset: initialPreset, fromDate: initialFrom, toDate: initialTo, onApply }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [tempPreset, setTempPreset] = useState(initialPreset);
  const [tempFrom, setTempFrom] = useState<Date | undefined>(initialFrom);
  const [tempTo, setTempTo] = useState<Date | undefined>(initialTo);
  const [selectingStart, setSelectingStart] = useState(true);
  const [baseMonth, setBaseMonth] = useState(() => {
    const ref = initialTo || initialFrom || new Date();
    return new Date(ref.getFullYear(), ref.getMonth(), 1);
  });

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setTempPreset(initialPreset);
      setTempFrom(initialFrom);
      setTempTo(initialTo);
      setSelectingStart(true);
      const ref = initialTo || initialFrom || new Date();
      setBaseMonth(new Date(ref.getFullYear(), ref.getMonth(), 1));
    }
    setOpen(isOpen);
  };

  const handlePresetClick = (value: string) => {
    setTempPreset(value);
    const range = getPresetRange(value);
    setTempFrom(range.from);
    setTempTo(range.to);
    setSelectingStart(true);
    setBaseMonth(new Date(range.to.getFullYear(), range.to.getMonth(), 1));
  };

  const handleDayClick = (date: Date) => {
    setTempPreset("custom");
    if (selectingStart) {
      setTempFrom(date);
      setTempTo(undefined);
      setSelectingStart(false);
    } else {
      if (tempFrom && date < tempFrom) {
        setTempTo(tempFrom);
        setTempFrom(date);
      } else {
        setTempTo(date);
      }
      setSelectingStart(true);
    }
  };

  const handleApply = () => {
    onApply(tempPreset, tempFrom, tempTo);
    setOpen(false);
  };

  const handleCancel = () => {
    setOpen(false);
  };

  const handleMonthChange = (delta: number) => {
    setBaseMonth((prev) => addMonths(prev, delta));
  };

  const leftMonth = baseMonth.getMonth();
  const leftYear = baseMonth.getFullYear();
  const rightDate = addMonths(baseMonth, 1);
  const rightMonth = rightDate.getMonth();
  const rightYear = rightDate.getFullYear();

  // Display label
  const displayLabel = (() => {
    const found = PRESETS.find((p) => p.value === initialPreset);
    if (found && initialPreset !== "custom") return found.label;
    if (initialFrom && initialTo) {
      return `${format(initialFrom, "dd/MM/yyyy")} – ${format(initialTo, "dd/MM/yyyy")}`;
    }
    return "Selecionar período";
  })();

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        Período
      </label>
      <Popover open={open} onOpenChange={handleOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-[220px] justify-start text-left font-normal bg-secondary border-border"
          >
            <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
            <span className="truncate">{displayLabel}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-0"
          align="start"
          side="bottom"
          sideOffset={8}
        >
          <div className="flex">
            {/* Left sidebar: presets */}
            <div className="w-[160px] border-r border-border py-2 max-h-[400px] overflow-y-auto">
              {PRESETS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => handlePresetClick(p.value)}
                  className={cn(
                    "w-full text-left px-4 py-2 text-sm transition-colors",
                    tempPreset === p.value
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Right: calendars + actions */}
            <div className="flex flex-col">
              <div className="flex gap-4 p-4">
                <MiniCalendar
                  month={leftMonth}
                  year={leftYear}
                  selectedFrom={tempFrom}
                  selectedTo={tempTo}
                  onDayClick={handleDayClick}
                  onMonthChange={handleMonthChange}
                  showNav
                  navDirection="left"
                />
                <MiniCalendar
                  month={rightMonth}
                  year={rightYear}
                  selectedFrom={tempFrom}
                  selectedTo={tempTo}
                  onDayClick={handleDayClick}
                  onMonthChange={handleMonthChange}
                  showNav
                  navDirection="right"
                />
              </div>

              {/* Range display */}
              <div className="px-4 pb-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="flex-1 rounded border border-border bg-secondary px-3 py-1.5 text-foreground text-center">
                    {tempFrom ? format(tempFrom, "dd MMM yyyy", { locale: ptBR }) : "–"}
                  </div>
                  <span>–</span>
                  <div className="flex-1 rounded border border-border bg-secondary px-3 py-1.5 text-foreground text-center">
                    {tempTo ? format(tempTo, "dd MMM yyyy", { locale: ptBR }) : "–"}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Actions */}
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-xs text-muted-foreground">
                  Horário de São Paulo
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCancel}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleApply}
                    disabled={!tempFrom || !tempTo}
                  >
                    Aplicar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
