import { useState, useMemo, useEffect } from "react";
import { format } from "date-fns";
import { Search, X, Filter, ChevronsUpDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import DateRangePicker from "@/components/dashboard/DateRangePicker";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { MetaFilters } from "@/hooks/useMetaAds";
import { useMetaCampaignList } from "@/hooks/useMetaAds";
import { useLookerEdicoes, useLookerUtmByEdicao, useLookerEdicoesPreInscricao, useLookerUtmByEdicaoPreInscricao } from "@/hooks/useLookerMetrics";
import { extractFunnels, extractAvailableStages, getFunnelApiPatterns, type FunnelOption, type StageOption } from "@/lib/funnel-utils";

interface DashboardFiltersProps {
  filters: MetaFilters;
  onFiltersChange: (filters: MetaFilters) => void;
}

// Presets are now in DateRangePicker

const MENTORS = [
  { value: "Alfredo", label: "Alfredo" },
  { value: "Nardon", label: "Nardon" },
  { value: "TG", label: "TG" },
];

const DashboardFilters = ({ filters, onFiltersChange }: DashboardFiltersProps) => {
  const [preset, setPreset] = useState(
    filters.dateRange?.since ? "custom" : (filters.datePreset || "last_14d")
  );
  const [fromDate, setFromDate] = useState<Date | undefined>(
    filters.dateRange?.since ? new Date(filters.dateRange.since) : undefined
  );
  const [toDate, setToDate] = useState<Date | undefined>(
    filters.dateRange?.until ? new Date(filters.dateRange.until) : undefined
  );
  const [campaignSearch, setCampaignSearch] = useState(filters.campaignName || "");
  const [adsetSearch, setAdsetSearch] = useState(filters.adsetName || "");
  const [adSearch, setAdSearch] = useState(filters.adName || "");
  const [selectedFunnels, setSelectedFunnels] = useState<string[]>([]);
  const [funnelOpen, setFunnelOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [selectedEdicao, setSelectedEdicao] = useState<string>("all");
  const [edicaoOpen, setEdicaoOpen] = useState(false);
  const [selectedEdicaoPreInscricao, setSelectedEdicaoPreInscricao] = useState<string>("all");
  const [edicaoPreInscricaoOpen, setEdicaoPreInscricaoOpen] = useState(false);

  // Fetch full campaign master list (independent of date filters) for funnel/stage dropdowns
  const { data: campaignNames } = useMetaCampaignList();
  const { data: edicoes } = useLookerEdicoes();
  const { data: edicaoCampaigns } = useLookerUtmByEdicao(
    selectedEdicao !== "all" ? selectedEdicao : undefined
  );
  const { data: edicoesPreInscricao } = useLookerEdicoesPreInscricao();
  const { data: edicaoPreInscricaoCampaigns } = useLookerUtmByEdicaoPreInscricao(
    selectedEdicaoPreInscricao !== "all" ? selectedEdicaoPreInscricao : undefined
  );

  // Auto-update filters with edition-linked campaigns when they load
  useEffect(() => {
    // Merge campaigns from both edition filters
    const allCampaigns: string[] = [];
    if (selectedEdicao !== "all" && edicaoCampaigns?.length) {
      allCampaigns.push(...edicaoCampaigns);
    }
    if (selectedEdicaoPreInscricao !== "all" && edicaoPreInscricaoCampaigns?.length) {
      allCampaigns.push(...edicaoPreInscricaoCampaigns);
    }

    if (allCampaigns.length > 0) {
      const unique = [...new Set(allCampaigns)];
      onFiltersChange({ ...filters, edicaoCampaigns: unique });
    } else if (selectedEdicao === "all" && selectedEdicaoPreInscricao === "all") {
      if (filters.edicaoCampaigns) {
        onFiltersChange({ ...filters, edicaoCampaigns: undefined });
      }
    }
  }, [edicaoCampaigns, edicaoPreInscricaoCampaigns, selectedEdicao, selectedEdicaoPreInscricao]);

  const funnelOptions = useMemo<FunnelOption[]>(() => {
    if (!campaignNames?.length) return [];
    return extractFunnels(campaignNames);
  }, [campaignNames]);

  const stageOptions = useMemo<StageOption[]>(() => {
    if (!campaignNames?.length) return [];
    return extractAvailableStages(campaignNames);
  }, [campaignNames]);

  const handleDateRangeApply = (newPreset: string, from?: Date, to?: Date) => {
    setPreset(newPreset);
    setFromDate(from);
    setToDate(to);
    if (newPreset !== "custom" && from && to) {
      // For named presets, pass both preset name and date range
      onFiltersChange({
        ...filters,
        datePreset: newPreset,
        dateRange: {
          since: format(from, "yyyy-MM-dd"),
          until: format(to, "yyyy-MM-dd"),
        },
      });
    } else if (from && to) {
      onFiltersChange({
        ...filters,
        datePreset: undefined,
        dateRange: {
          since: format(from, "yyyy-MM-dd"),
          until: format(to, "yyyy-MM-dd"),
        },
      });
    }
  };

  const handleFunnelToggle = (slug: string) => {
    setSelectedFunnels((prev) => {
      const next = prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : [...prev, slug];
      // Build combined campaign name filter from all selected funnels
      if (next.length === 0) {
        setCampaignSearch("");
        onFiltersChange({ ...filters, campaignName: undefined });
      } else {
        const allPatterns = next.flatMap((s) => getFunnelApiPatterns(s));
        const apiValue = allPatterns.join("|");
        setCampaignSearch(apiValue);
        onFiltersChange({ ...filters, campaignName: apiValue });
      }
      return next;
    });
  };

  const clearFunnels = () => {
    setSelectedFunnels([]);
    setCampaignSearch("");
    onFiltersChange({ ...filters, campaignName: undefined });
  };

  // Map stage keys to the actual campaign name keyword used in Meta API CONTAIN filter
  const STAGE_API_KEYWORDS: Record<string, string> = {
    aquecimento: "Aquecimento",
    captacao: "Captacao",
    vendas: "_Vendas_",
  };

  const handleStageChange = (value: string) => {
    setSelectedStage(value);
    const stageVal = value !== "all" ? STAGE_API_KEYWORDS[value] || value : undefined;
    const stageKey = value !== "all" ? value as "aquecimento" | "captacao" | "vendas" : undefined;
    onFiltersChange({ ...filters, campaignStage: stageVal, stageKey });
  };

  const handleEdicaoChange = (value: string) => {
    setSelectedEdicao(value);
    onFiltersChange({ ...filters, edicaoDoEvento: value !== "all" ? value : undefined });
  };

  const handleEdicaoPreInscricaoChange = (value: string) => {
    setSelectedEdicaoPreInscricao(value);
    onFiltersChange({ ...filters, edicaoDoEventoPreInscricao: value !== "all" ? value : undefined });
  };

  const handleApplyFilters = () => {
    onFiltersChange({
      ...filters,
      campaignName: campaignSearch || undefined,
      adsetName: adsetSearch || undefined,
      adName: adSearch || undefined,
    });
  };

  const handleClearAll = () => {
    setCampaignSearch("");
    setAdsetSearch("");
    setAdSearch("");
    setSelectedFunnels([]);
    setSelectedStage("all");
    setSelectedEdicao("all");
    setSelectedEdicaoPreInscricao("all");
    onFiltersChange({
      ...filters,
      campaignName: undefined,
      campaignStage: undefined,
      stageKey: undefined,
      adsetName: undefined,
      adName: undefined,
      edicaoDoEvento: undefined,
      edicaoDoEventoPreInscricao: undefined,
      edicaoCampaigns: undefined,
    });
  };

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4 mb-6">
      {/* Date range picker */}
      <DateRangePicker
        preset={preset}
        fromDate={fromDate}
        toDate={toDate}
        onApply={handleDateRangeApply}
      />

      {/* Funnel multi-select combobox */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Funil
        </label>
        <Popover open={funnelOpen} onOpenChange={setFunnelOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={funnelOpen}
              className="w-[220px] justify-between bg-secondary border-border font-normal"
            >
              <Filter className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {selectedFunnels.length === 0
                  ? "Todos os funis"
                  : selectedFunnels.length === 1
                    ? funnelOptions.find((f) => f.slug === selectedFunnels[0])?.label || selectedFunnels[0]
                    : `${selectedFunnels.length} funis`}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[280px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar funil..." />
              <CommandList>
                <CommandEmpty>Nenhum funil encontrado.</CommandEmpty>
                <CommandGroup>
                  {selectedFunnels.length > 0 && (
                    <CommandItem onSelect={clearFunnels} className="text-muted-foreground">
                      <X className="mr-2 h-4 w-4" />
                      Limpar seleção
                    </CommandItem>
                  )}
                  {funnelOptions.map((f) => (
                    <CommandItem
                      key={f.slug}
                      value={f.label}
                      onSelect={() => handleFunnelToggle(f.slug)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedFunnels.includes(f.slug) ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {f.label} ({f.campaignCount})
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Stage selector */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Etapa
        </label>
        <Select value={selectedStage} onValueChange={handleStageChange}>
          <SelectTrigger className="w-[180px] bg-secondary border-border">
            <SelectValue placeholder="Todas as etapas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as etapas</SelectItem>
            {stageOptions.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Edição do Evento combobox */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Edição
        </label>
        <Popover open={edicaoOpen} onOpenChange={setEdicaoOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={edicaoOpen}
              className="w-[220px] justify-between bg-secondary border-border font-normal"
            >
              <span className="truncate">
                {selectedEdicao === "all"
                  ? "Todas as edições"
                  : selectedEdicao}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[260px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar edição..." />
              <CommandList>
                <CommandEmpty>Nenhuma edição encontrada.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all"
                    onSelect={() => {
                      handleEdicaoChange("all");
                      setEdicaoOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedEdicao === "all" ? "opacity-100" : "opacity-0"
                      )}
                    />
                    Todas as edições
                  </CommandItem>
                  {(edicoes || []).map((e: string) => (
                    <CommandItem
                      key={e}
                      value={e}
                      onSelect={() => {
                        handleEdicaoChange(e);
                        setEdicaoOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedEdicao === e ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {e}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Edição do Evento de Pré-Inscrição combobox */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Pré-Inscrição
        </label>
        <Popover open={edicaoPreInscricaoOpen} onOpenChange={setEdicaoPreInscricaoOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={edicaoPreInscricaoOpen}
              className="w-[220px] justify-between bg-secondary border-border font-normal"
            >
              <span className="truncate">
                {selectedEdicaoPreInscricao === "all"
                  ? "Todas as edições"
                  : selectedEdicaoPreInscricao}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[280px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar pré-inscrição..." />
              <CommandList>
                <CommandEmpty>Nenhuma edição encontrada.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all-pre"
                    onSelect={() => {
                      handleEdicaoPreInscricaoChange("all");
                      setEdicaoPreInscricaoOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedEdicaoPreInscricao === "all" ? "opacity-100" : "opacity-0"
                      )}
                    />
                    Todas as edições
                  </CommandItem>
                  {(edicoesPreInscricao || []).map((e: string) => (
                    <CommandItem
                      key={e}
                      value={e}
                      onSelect={() => {
                        handleEdicaoPreInscricaoChange(e);
                        setEdicaoPreInscricaoOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedEdicaoPreInscricao === e ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {e}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Divider */}
      <div className="hidden sm:block h-10 w-px bg-border self-end" />

      {/* Campaign search */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Campanha
        </label>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="utm_campaign..."
            value={campaignSearch}
            onChange={(e) => setCampaignSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleApplyFilters()}
            className="pl-9 w-[180px] bg-secondary border-border"
          />
        </div>
      </div>

      {/* Adset search (utm_term) */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Conjunto
        </label>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="utm_term..."
            value={adsetSearch}
            onChange={(e) => setAdsetSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleApplyFilters()}
            className="pl-9 w-[180px] bg-secondary border-border"
          />
        </div>
      </div>

      {/* Mentor filter (utm_content) */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Mentor
        </label>
        <div className="flex gap-1.5">
          {MENTORS.map((m) => (
            <Button
              key={m.value}
              variant={adSearch === m.value ? "default" : "outline"}
              size="sm"
              className={cn(
                "bg-secondary border-border text-xs",
                adSearch === m.value && "bg-primary text-primary-foreground border-primary"
              )}
              onClick={() => {
                const newVal = adSearch === m.value ? "" : m.value;
                setAdSearch(newVal);
                onFiltersChange({
                  ...filters,
                  adName: newVal || undefined,
                  campaignName: campaignSearch || undefined,
                  adsetName: adsetSearch || undefined,
                });
              }}
            >
              {m.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 self-end">
        <Button onClick={handleApplyFilters} size="default">
          Filtrar
        </Button>
        {(campaignSearch || adsetSearch || adSearch) && (
          <Button onClick={handleClearAll} variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default DashboardFilters;
