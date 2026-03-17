import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useMetaCampaigns, useMetaAdsets, useMetaAdsLevel, type MetaFilters } from "@/hooks/useMetaAds";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/mock-data";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Trophy } from "lucide-react";
import AdPreviewDialog from "./AdPreviewDialog";

interface CampaignTableProps {
  filters?: MetaFilters;
}

type GranularityLevel = "campaigns" | "adsets" | "ads";

const COLUMNS = [
  { key: "name", label: "Nome", align: "left" as const },
  { key: "spend", label: "Investimento", align: "right" as const },
  { key: "impressions", label: "Impressões", align: "right" as const },
  { key: "clicks", label: "Cliques", align: "right" as const },
  { key: "ctr", label: "CTR", align: "right" as const },
  { key: "cpl", label: "CPL", align: "right" as const },
  { key: "leads", label: "Leads", align: "right" as const },
  { key: "cpa", label: "CPA", align: "right" as const },
  { key: "purchases", label: "Vendas", align: "right" as const },
  { key: "revenue", label: "Receita", align: "right" as const },
  { key: "roas", label: "ROAS", align: "right" as const },
];

const CampaignTable = ({ filters = {} }: CampaignTableProps) => {
  const [level, setLevel] = useState<GranularityLevel>("campaigns");
  const [selectedAd, setSelectedAd] = useState<any>(null);
  const [showTop5, setShowTop5] = useState(false);
  const { data: liveCampaigns, isLoading: campaignsLoading } = useMetaCampaigns(filters);
  const { data: liveAdsets, isLoading: adsetsLoading } = useMetaAdsets(filters);
  const { data: liveAds, isLoading: adsLoading } = useMetaAdsLevel(filters);

  const campaigns = liveCampaigns || [];
  const adsets = liveAdsets || [];
  const ads = liveAds || [];

  const stageKey = filters.stageKey;

  const top5Ads = useMemo(() => {
    if (!showTop5 || !ads.length) return null;

    // 1) Agrupar anúncios por identificação (prefixo numérico, ex: _51_) e fallback por nome
    const grouped = new Map<string, any>();
    for (const ad of ads) {
      const rawName = ((ad as any).name || "").trim();
      if (!rawName) continue;

      const idMatch = rawName.match(/^_?(\d{1,4})_/);
      const identity = idMatch?.[1] ? `id:${idMatch[1]}` : `name:${rawName.toLowerCase()}`;

      if (!grouped.has(identity)) {
        grouped.set(identity, {
          id: identity,
          name: rawName,
          thumbnailUrl: (ad as any).thumbnailUrl || "",
          imageUrl: (ad as any).imageUrl || "",
          videoUrl: (ad as any).videoUrl || "",
          previewUrl: (ad as any).previewUrl || "",
          body: (ad as any).body || "",
          creativeTitle: (ad as any).creativeTitle || "",
          _repSpend: (ad as any).spend || 0,
          spend: 0,
          impressions: 0,
          clicks: 0,
          leads: 0,
          purchases: 0,
          revenue: 0,
        });
      }

      const g = grouped.get(identity)!;
      g.spend += (ad as any).spend || 0;
      g.impressions += (ad as any).impressions || 0;
      g.clicks += (ad as any).clicks || 0;
      g.leads += (ad as any).leads || 0;
      g.purchases += (ad as any).purchases || 0;
      g.revenue += (ad as any).revenue || 0;

      // Atualizar representante (nome + dados visuais) pelo maior gasto individual
      const currentSpend = (ad as any).spend || 0;
      if (currentSpend > (g._repSpend || 0)) {
        g._repSpend = currentSpend;
        g.name = rawName;
        g.thumbnailUrl = (ad as any).thumbnailUrl || g.thumbnailUrl;
        g.imageUrl = (ad as any).imageUrl || g.imageUrl;
        g.videoUrl = (ad as any).videoUrl || g.videoUrl;
        g.previewUrl = (ad as any).previewUrl || g.previewUrl;
        g.body = (ad as any).body || g.body;
        g.creativeTitle = (ad as any).creativeTitle || g.creativeTitle;
      }
    }

    // Recalcular métricas derivadas
    const aggregated = [...grouped.values()].map((g) => ({
      ...g,
      ctr: g.impressions > 0 ? (g.clicks / g.impressions) * 100 : 0,
      cpl: g.leads > 0 ? g.spend / g.leads : 0,
      cpa: g.purchases > 0 ? g.spend / g.purchases : 0,
      roas: g.spend > 0 ? g.revenue / g.spend : 0,
    }));

    const validAds = aggregated.filter((a) => a.spend > 0);

    if (stageKey === "captacao") {
      const withLeads = validAds.filter((a) => a.leads > 0);
      if (!withLeads.length) return [];

      // Filtro anti-ruído por volume de resultado (evita outliers com 1 lead)
      const maxLeads = Math.max(...withLeads.map((a) => a.leads));
      const minLeadsThreshold = Math.max(2, Math.floor(maxLeads * 0.03));
      const qualified = withLeads.filter((a) => a.leads >= minLeadsThreshold);
      if (!qualified.length) return [];

      const maxSpend = Math.max(...qualified.map((a) => a.spend));
      const minCpl = Math.min(...qualified.map((a) => a.cpl));
      const maxCpl = Math.max(...qualified.map((a) => a.cpl));

      return [...qualified]
        .map((a) => {
          const leadsScore = maxLeads > 0 ? a.leads / maxLeads : 0;
          const spendScore = maxSpend > 0 ? a.spend / maxSpend : 0;
          const cplScore = maxCpl === minCpl ? 1 : (maxCpl - a.cpl) / (maxCpl - minCpl);
          const rankScore = leadsScore * 0.75 + cplScore * 0.15 + spendScore * 0.1;
          return { ...a, rankScore };
        })
        .sort((a, b) => b.rankScore - a.rankScore || b.leads - a.leads || b.spend - a.spend)
        .slice(0, 5);
    }

    if (stageKey === "vendas") {
      const withSales = validAds.filter((a) => a.purchases > 0 && a.revenue > 0);
      if (!withSales.length) return [];

      // Filtro anti-ruído por volume de vendas
      const maxPurchases = Math.max(...withSales.map((a) => a.purchases));
      const minPurchasesThreshold = Math.max(1, Math.floor(maxPurchases * 0.03));
      const qualified = withSales.filter((a) => a.purchases >= minPurchasesThreshold);
      if (!qualified.length) return [];

      const maxRevenue = Math.max(...qualified.map((a) => a.revenue));
      const maxSpend = Math.max(...qualified.map((a) => a.spend));
      const minCpa = Math.min(...qualified.map((a) => a.cpa));
      const maxCpa = Math.max(...qualified.map((a) => a.cpa));

      return [...qualified]
        .map((a) => {
          const revenueScore = maxRevenue > 0 ? a.revenue / maxRevenue : 0;
          const purchasesScore = maxPurchases > 0 ? a.purchases / maxPurchases : 0;
          const spendScore = maxSpend > 0 ? a.spend / maxSpend : 0;
          const cpaScore = maxCpa === minCpa ? 1 : (maxCpa - a.cpa) / (maxCpa - minCpa);
          const rankScore = revenueScore * 0.6 + purchasesScore * 0.25 + cpaScore * 0.1 + spendScore * 0.05;
          return { ...a, rankScore };
        })
        .sort((a, b) => b.rankScore - a.rankScore || b.revenue - a.revenue || b.purchases - a.purchases)
        .slice(0, 5);
    }

    return null;
  }, [showTop5, ads, stageKey]);

  const rows = level === "campaigns" ? campaigns : level === "adsets" ? adsets : (showTop5 && top5Ads ? top5Ads : ads);
  const isLoading = level === "campaigns" ? campaignsLoading : level === "adsets" ? adsetsLoading : adsLoading;

  const levelLabels: Record<GranularityLevel, { title: string; subtitle: string }> = {
    campaigns: { title: "Campanhas", subtitle: "Performance por campanha (utm_campaign)" },
    adsets: { title: "Conjuntos", subtitle: "Performance por conjunto de anúncios (utm_term)" },
    ads: { title: "Anúncios", subtitle: "Performance por anúncio (utm_content)" },
  };

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold font-display text-foreground">
            {showTop5 && top5Ads ? `🏆 Top 5 Anúncios` : levelLabels[level].title}
          </h3>
          <p className="text-sm text-muted-foreground">
            {showTop5 && top5Ads
              ? stageKey === "captacao"
                ? "Ranking por menor CPL e maior volume de leads"
                : "Ranking por menor CPA e maior receita"
              : levelLabels[level].subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {level === "ads" && (stageKey === "captacao" || stageKey === "vendas") && (
            <Button
              variant={showTop5 ? "default" : "outline"}
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => setShowTop5(!showTop5)}
            >
              <Trophy className="h-3.5 w-3.5" />
              {showTop5 ? "Ver todos" : "Top 5 Anúncios"}
            </Button>
          )}
          <Tabs value={level} onValueChange={(v) => { setLevel(v as GranularityLevel); setShowTop5(false); }}>
            <TabsList className="bg-secondary">
              <TabsTrigger value="campaigns" className="text-xs">Campanha</TabsTrigger>
              <TabsTrigger value="adsets" className="text-xs">Conjunto</TabsTrigger>
              <TabsTrigger value="ads" className="text-xs">Anúncio</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {level === "campaigns" && (
                <th className="py-3 px-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
              )}
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "py-3 px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider",
                    col.align === "right" ? "text-right" : "text-left"
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={COLUMNS.length + (level === "campaigns" ? 1 : 0)} className="py-8 text-center text-muted-foreground">
                  Carregando dados...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length + (level === "campaigns" ? 1 : 0)} className="py-8 text-center text-muted-foreground">
                  Nenhum dado encontrado
                </td>
              </tr>
            ) : (
              rows.map((row: any) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-b border-border/50 hover:bg-secondary/30 transition-colors",
                    level === "ads" && "cursor-pointer"
                  )}
                  onClick={() => level === "ads" && setSelectedAd(row)}
                >
                  {level === "campaigns" && (
                    <td className="py-3 px-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                          row.status === "active"
                            ? "bg-success/10 text-success"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            row.status === "active"
                              ? "bg-success animate-pulse"
                              : "bg-muted-foreground"
                          )}
                        />
                        {row.status === "active" ? "Ativo" : "Pausado"}
                      </span>
                    </td>
                  )}
                  <td className="py-3 px-3 font-medium text-foreground max-w-[280px]">
                    <div className="flex items-center gap-3">
                      {level === "ads" && row.thumbnailUrl && (
                        <img
                          src={row.thumbnailUrl}
                          alt={row.name}
                          className="h-10 w-10 rounded object-cover flex-shrink-0 border border-border"
                        />
                      )}
                      <span className="truncate">{row.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right text-foreground">
                    {formatCurrency(row.spend)}
                  </td>
                  <td className="py-3 px-3 text-right text-muted-foreground">
                    {formatNumber(row.impressions)}
                  </td>
                  <td className="py-3 px-3 text-right text-muted-foreground">
                    {formatNumber(row.clicks)}
                  </td>
                  <td className="py-3 px-3 text-right text-muted-foreground">
                    {formatPercent(row.ctr)}
                  </td>
                  <td className="py-3 px-3 text-right text-foreground font-medium">
                    {row.cpl > 0 ? formatCurrency(row.cpl) : "—"}
                  </td>
                  <td className="py-3 px-3 text-right text-foreground font-medium">
                    {row.leads > 0 ? formatNumber(row.leads) : "—"}
                  </td>
                  <td className="py-3 px-3 text-right text-foreground font-medium">
                    {row.cpa > 0 ? formatCurrency(row.cpa) : "—"}
                  </td>
                  <td className="py-3 px-3 text-right text-foreground font-medium">
                    {(row.purchases || 0) > 0 ? formatNumber(row.purchases || 0) : "—"}
                  </td>
                  <td className="py-3 px-3 text-right text-foreground font-medium">
                    {formatCurrency(row.revenue || 0)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <span
                      className={cn(
                        "font-semibold",
                        row.roas >= 5
                          ? "text-success"
                          : row.roas >= 4
                          ? "text-primary"
                          : "text-warning"
                      )}
                    >
                      {row.roas.toFixed(2)}x
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <AdPreviewDialog
        ad={selectedAd}
        open={!!selectedAd}
        onOpenChange={(open) => !open && setSelectedAd(null)}
      />
    </div>
  );
};

export default CampaignTable;
