import { useState, useMemo } from "react";
import { Save, Trash2 } from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMetaCampaigns, type MetaFilters } from "@/hooks/useMetaAds";
import { extractFunnels } from "@/lib/funnel-utils";
import {
  useFunnelGoals,
  useUpsertFunnelGoal,
  useDeleteFunnelGoal,
  type FunnelGoal,
} from "@/hooks/useFunnelGoals";
import { toast } from "sonner";

type GoalField = "spend_goal" | "leads_goal" | "cpl_goal" | "sales_goal" | "cpa_goal" | "revenue_goal";

const METRIC_FIELDS: { key: GoalField; label: string; prefix?: string }[] = [
  { key: "spend_goal", label: "Investimento", prefix: "R$" },
  { key: "leads_goal", label: "Leads" },
  { key: "cpl_goal", label: "CPL", prefix: "R$" },
  { key: "sales_goal", label: "Vendas" },
  { key: "cpa_goal", label: "CPA", prefix: "R$" },
  { key: "revenue_goal", label: "Receita", prefix: "R$" },
];

const STAGE_OPTIONS = [
  { value: "__none__", label: "Geral (todas as etapas)" },
  { value: "aquecimento", label: "Aquecimento" },
  { value: "captacao", label: "Captação" },
  { value: "vendas", label: "Vendas" },
];

const stageDbValue = (uiValue: string) => (uiValue === "__none__" ? "" : uiValue);
const stageUiValue = (dbValue: string) => (dbValue === "" ? "__none__" : dbValue);

const emptyGoal = (funnelName: string, stage: string): Omit<FunnelGoal, "id"> => ({
  funnel_name: funnelName,
  stage,
  spend_goal: null,
  leads_goal: null,
  cpl_goal: null,
  sales_goal: null,
  cpa_goal: null,
  revenue_goal: null,
});

const Goals = () => {
  const baseFilters: MetaFilters = { datePreset: "last_30d" };
  const { data: campaigns } = useMetaCampaigns(baseFilters);
  const { data: savedGoals } = useFunnelGoals();
  const upsert = useUpsertFunnelGoal();
  const remove = useDeleteFunnelGoal();

  const funnelOptions = useMemo(() => {
    if (!campaigns?.length) return [];
    return extractFunnels(campaigns.map((c: any) => c.name));
  }, [campaigns]);

  const [selectedFunnel, setSelectedFunnel] = useState<string>("");
  const [selectedStage, setSelectedStage] = useState<string>("__none__");
  const [draft, setDraft] = useState<Omit<FunnelGoal, "id"> | null>(null);

  const handleSelectFunnel = (slug: string) => {
    setSelectedFunnel(slug);
    loadDraft(slug, stageDbValue(selectedStage));
  };

  const handleSelectStage = (val: string) => {
    setSelectedStage(val);
    if (selectedFunnel) loadDraft(selectedFunnel, stageDbValue(val));
  };

  const loadDraft = (funnel: string, stage: string) => {
    const existing = savedGoals?.find(
      (g) =>
        g.funnel_name.toLowerCase() === funnel.toLowerCase() &&
        g.stage === stage
    );
    if (existing) {
      const { id, ...rest } = existing;
      setDraft(rest);
    } else {
      setDraft(emptyGoal(funnel, stage));
    }
  };

  const handleFieldChange = (key: GoalField, val: string) => {
    if (!draft) return;
    setDraft({ ...draft, [key]: val === "" ? null : parseFloat(val) });
  };

  const handleSave = async () => {
    if (!draft) return;
    try {
      await upsert.mutateAsync(draft);
      toast.success("Metas salvas com sucesso!");
    } catch {
      toast.error("Erro ao salvar metas");
    }
  };

  const handleDelete = async () => {
    if (!selectedFunnel) return;
    try {
      await remove.mutateAsync({ funnelName: selectedFunnel, stage: stageDbValue(selectedStage) });
      setDraft(null);
      toast.success("Metas removidas");
    } catch {
      toast.error("Erro ao remover metas");
    }
  };

  const hasExisting = savedGoals?.some(
    (g) =>
      g.funnel_name.toLowerCase() === selectedFunnel.toLowerCase() &&
      g.stage === stageDbValue(selectedStage)
  );

  const stageLabel = (s: string) =>
    STAGE_OPTIONS.find((o) => o.value === stageUiValue(s))?.label ?? (s || "Geral");

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold font-display text-foreground">Metas por Funil</h1>
          <p className="text-muted-foreground mt-1">
            Configure metas por funil e por etapa (Aquecimento, Captação, Vendas)
          </p>
        </div>

        {/* Selectors */}
        <div className="rounded-lg border border-border bg-card p-5 mb-6 flex flex-wrap gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Funil</label>
            <Select value={selectedFunnel} onValueChange={handleSelectFunnel}>
              <SelectTrigger className="w-[280px] bg-secondary border-border">
                <SelectValue placeholder="Escolha um funil..." />
              </SelectTrigger>
              <SelectContent>
                {funnelOptions.map((f) => (
                  <SelectItem key={f.slug} value={f.slug}>
                    {f.label} ({f.campaignCount} campanhas)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Etapa</label>
            <Select value={selectedStage} onValueChange={handleSelectStage}>
              <SelectTrigger className="w-[220px] bg-secondary border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAGE_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Goal form */}
        {draft && (
          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-lg font-semibold font-display text-foreground mb-4">
              Metas — {funnelOptions.find((f) => f.slug === selectedFunnel)?.label || selectedFunnel}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({stageLabel(stageDbValue(selectedStage))})
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {METRIC_FIELDS.map((field) => (
                <div key={field.key} className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-muted-foreground">{field.label}</label>
                  <div className="relative">
                    {field.prefix && (
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        {field.prefix}
                      </span>
                    )}
                    <Input
                      type="number"
                      step="any"
                      placeholder="Sem meta"
                      value={draft[field.key] ?? ""}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                      className={`bg-secondary border-border ${field.prefix ? "pl-10" : ""}`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3 mt-6">
              <Button onClick={handleSave} disabled={upsert.isPending}>
                <Save className="mr-2 h-4 w-4" />
                Salvar Metas
              </Button>
              {hasExisting && (
                <Button
                  variant="outline"
                  onClick={handleDelete}
                  disabled={remove.isPending}
                  className="text-destructive border-destructive/30 hover:bg-destructive/10"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Remover
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Saved goals overview */}
        {savedGoals && savedGoals.length > 0 && (
          <div className="mt-6 rounded-lg border border-border bg-card p-5">
            <h2 className="text-lg font-semibold font-display text-foreground mb-4">Metas Configuradas</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left py-2 pr-4">Funil</th>
                    <th className="text-left py-2 pr-4">Etapa</th>
                    {METRIC_FIELDS.map((f) => (
                      <th key={f.key} className="text-right py-2 px-3">{f.label}</th>
                    ))}
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {savedGoals.map((g) => (
                    <tr
                      key={g.id}
                      className="border-b border-border/50 hover:bg-secondary/30 cursor-pointer"
                      onClick={() => {
                        setSelectedFunnel(g.funnel_name);
                        setSelectedStage(stageUiValue(g.stage));
                        loadDraft(g.funnel_name, g.stage);
                      }}
                    >
                      <td className="py-2 pr-4 font-medium text-foreground">{g.funnel_name}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{stageLabel(g.stage)}</td>
                      {METRIC_FIELDS.map((f) => (
                        <td key={f.key} className="text-right py-2 px-3 text-foreground">
                          {g[f.key] != null
                            ? `${f.prefix || ""}${Number(g[f.key]).toLocaleString("pt-BR")}`
                            : "—"}
                        </td>
                      ))}
                      <td className="py-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            remove.mutate({ funnelName: g.funnel_name, stage: g.stage });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Goals;
