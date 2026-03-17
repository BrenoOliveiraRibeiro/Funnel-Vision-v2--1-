import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, TrendingDown, DollarSign, Eye, Target, BarChart3, Users, ShoppingCart, Ticket, Banknote } from "lucide-react";
import { MetaVsRealCard } from "@/components/gtm/MetaVsRealCard";
import { ChannelBreakdown } from "@/components/gtm/ChannelBreakdown";
import { LoteBreakdown } from "@/components/gtm/LoteBreakdown";
import { AreaProjecaoGrid } from "@/components/gtm/AreaProjecaoGrid";
import { launches } from "@/lib/mock-gtm-data";
import type { Launch, ChannelMetric } from "@/types/gtm";

// Pega lançamentos por tipo
const preInscLaunch = launches.find((l) => l.type === "PRE_INSCRICAO" && l.status === "ATIVO")!;
const eventoLaunch = launches.find((l) => l.type === "EVENTO_PRESENCIAL")!;
const ingressosLaunch = launches.find((l) => l.type === "INGRESSOS")!;

/* ── PRE_INSCRICAO View ── */
function PreInscricaoView({ launch }: { launch: Launch }) {
  const k = launch.kpis;
  const canais = (k.canais ?? []) as ChannelMetric[];

  const kpiCards = [
    { label: "Investimento", value: `R$ ${(k.investimento ?? 0).toLocaleString("pt-BR")}`, icon: DollarSign, change: "+12%", up: true },
    { label: "PageViews", value: (k.pageViews ?? 0).toLocaleString("pt-BR"), icon: Eye, change: "+18%", up: true },
    { label: "CPL", value: `R$ ${(k.cpl ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, icon: Target, change: "-8%", up: true },
    { label: "ROAS", value: `${(k.roas ?? 0).toFixed(2)}x`, icon: BarChart3, change: "+15%", up: true },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <kpi.icon className="h-4 w-4 text-muted-foreground" />
                <Badge variant="secondary" className={kpi.up ? "text-success" : "text-destructive"}>
                  {kpi.up ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                  {kpi.change}
                </Badge>
              </div>
              <p className="text-lg font-bold text-foreground">{kpi.value}</p>
              <p className="text-xs text-muted-foreground">{kpi.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <MetaVsRealCard label="Pré-inscritos (Total)" meta={k.preInscritosMeta ?? 0} realizado={k.preInscritos ?? 0} />
        <MetaVsRealCard label="Pré-inscritos (MTD)" meta={k.preInscritosMetaMtd ?? 0} realizado={k.preInscritosMtd ?? 0} />
      </div>

      {canais.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          <ChannelBreakdown title="Pré-inscritos por Canal" channels={canais} />
          <ChannelBreakdown title="Pré-inscritos por Canal (MTD)" channels={canais} mtd />
        </div>
      )}
    </div>
  );
}

/* ── EVENTO_PRESENCIAL View ── */
function EventoView({ launch }: { launch: Launch }) {
  const k = launch.kpis;

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <MetaVsRealCard label="Ingressos (Total)" meta={k.ingressosMeta ?? 0} realizado={k.inscritos ?? 0} />
        <MetaVsRealCard label="Ingressos (MTD)" meta={k.ingressosMetaMtd ?? 0} realizado={k.ingressosMtd ?? 0} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Projeção Presentes", value: (k.projecaoPresentes ?? 0).toLocaleString("pt-BR") },
          { label: "MQL", value: (k.mql ?? 0).toLocaleString("pt-BR") },
          { label: "Forecast", value: `R$ ${(k.forecast ?? 0).toLocaleString("pt-BR")}` },
          { label: "Receita", value: `R$ ${(k.receita ?? 0).toLocaleString("pt-BR")}` },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
              <p className="text-lg font-bold text-foreground">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ── INGRESSOS View ── */
function IngressosView({ launch }: { launch: Launch }) {
  const k = launch.kpis;
  const lotes = k.lotes ?? [];
  const areas = k.projecaoPorArea ?? [];

  return (
    <div className="space-y-6">
      {/* Ingressos Total × Meta + Receita × Meta */}
      <div className="grid md:grid-cols-2 gap-4">
        <MetaVsRealCard label="Ingressos Total × Meta" meta={k.ingressosMeta ?? 0} realizado={k.inscritos ?? 0} />
        <MetaVsRealCard label="Receita de Ingressos × Meta" meta={k.receitaIngressosMeta ?? 0} realizado={k.receitaIngressos ?? 0} prefix="R$ " />
      </div>

      {/* Ingressos por Lote */}
      {lotes.length > 0 && <LoteBreakdown title="Ingressos por Lote" lotes={lotes} />}

      {/* Projeção de Presentes por Área */}
      {areas.length > 0 && <AreaProjecaoGrid title="Projeção de Presentes por Área" areas={areas} />}
    </div>
  );
}

/* ── OVERVIEW View ── */
function OverviewView() {
  const pre = preInscLaunch?.kpis ?? {};
  const evento = eventoLaunch?.kpis ?? {};
  const ing = ingressosLaunch?.kpis ?? {};

  const overviewKpis = [
    { label: "Investimento", value: `R$ ${((pre.investimento ?? 0) + (evento.custoEvento ?? 0)).toLocaleString("pt-BR")}`, icon: DollarSign },
    { label: "Pré-inscritos", value: (pre.preInscritos ?? 0).toLocaleString("pt-BR"), icon: Users },
    { label: "Ingressos", value: (ing.inscritos ?? 0).toLocaleString("pt-BR"), icon: Ticket },
    { label: "Receita de Ingressos", value: `R$ ${(ing.receitaIngressos ?? 0).toLocaleString("pt-BR")}`, icon: Banknote },
    { label: "Presentes", value: (evento.presentes ?? 0).toLocaleString("pt-BR"), icon: Eye },
    { label: "Receita de Produtos", value: `R$ ${(evento.receita ?? 0).toLocaleString("pt-BR")}`, icon: BarChart3 },
    { label: "Vendas", value: (pre.won ?? 0).toLocaleString("pt-BR"), icon: ShoppingCart },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {overviewKpis.map((kpi) => (
        <Card key={kpi.label}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <kpi.icon className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{kpi.label}</p>
            </div>
            <p className="text-lg font-bold text-foreground">{kpi.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/* ── Dashboard Executivo ── */
export default function DashboardExecutive() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard Executivo</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Métricas por tipo de lançamento
        </p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="pre-inscricao">Pré-inscrição</TabsTrigger>
          <TabsTrigger value="evento">Evento Presencial</TabsTrigger>
          <TabsTrigger value="ingressos">Ingressos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <OverviewView />
        </TabsContent>

        <TabsContent value="pre-inscricao" className="mt-4">
          <PreInscricaoView launch={preInscLaunch} />
        </TabsContent>

        <TabsContent value="evento" className="mt-4">
          <EventoView launch={eventoLaunch} />
        </TabsContent>

        <TabsContent value="ingressos" className="mt-4">
          <IngressosView launch={ingressosLaunch} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
