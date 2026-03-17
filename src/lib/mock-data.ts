export const kpiData = {
  totalSpend: 187432.50,
  totalSpendChange: 12.4,
  impressions: 4832100,
  impressionsChange: 8.2,
  clicks: 142350,
  clicksChange: 15.1,
  ctr: 2.95,
  ctrChange: 6.3,
  cpm: 38.78,
  cpmChange: -3.8,
  cpc: 1.32,
  cpcChange: -5.2,
  leads: 3847,
  leadsChange: 22.1,
  cpl: 48.72,
  cplChange: -8.4,
  cpa: 312.45,
  cpaChange: -11.2,
  roas: 4.82,
  roasChange: 14.7,
  revenue: 903024.00,
  revenueChange: 28.3,
  conversions: 600,
  conversionsChange: 18.5,
};

export const dailySpendData = [
  { date: "01/02", spend: 5200, revenue: 24800, roas: 4.77 },
  { date: "02/02", spend: 6100, revenue: 31100, roas: 5.10 },
  { date: "03/02", spend: 5800, revenue: 27200, roas: 4.69 },
  { date: "04/02", spend: 7200, revenue: 35800, roas: 4.97 },
  { date: "05/02", spend: 6500, revenue: 30100, roas: 4.63 },
  { date: "06/02", spend: 8100, revenue: 42300, roas: 5.22 },
  { date: "07/02", spend: 7800, revenue: 38900, roas: 4.99 },
  { date: "08/02", spend: 6900, revenue: 33500, roas: 4.86 },
  { date: "09/02", spend: 7400, revenue: 36200, roas: 4.89 },
  { date: "10/02", spend: 8500, revenue: 44100, roas: 5.19 },
  { date: "11/02", spend: 6200, revenue: 28700, roas: 4.63 },
  { date: "12/02", spend: 7100, revenue: 34800, roas: 4.90 },
  { date: "13/02", spend: 8800, revenue: 46200, roas: 5.25 },
  { date: "14/02", spend: 7600, revenue: 37100, roas: 4.88 },
];

export const campaignData = [
  {
    id: 1,
    name: "G4 Educação - Gestão & Resultados",
    status: "active" as const,
    spend: 42300,
    impressions: 1230000,
    clicks: 38200,
    ctr: 3.11,
    cpl: 42.30,
    leads: 1000,
    purchases: 120,
    revenue: 221724,
    roas: 5.24,
  },
  {
    id: 2,
    name: "G4 Skills - Liderança",
    status: "active" as const,
    spend: 35800,
    impressions: 980000,
    clicks: 28100,
    ctr: 2.87,
    cpl: 51.14,
    leads: 700,
    purchases: 85,
    revenue: 167186,
    roas: 4.67,
  },
  {
    id: 3,
    name: "G4 Educação - Remarketing Quente",
    status: "active" as const,
    spend: 28500,
    impressions: 620000,
    clicks: 22400,
    ctr: 3.61,
    cpl: 38.00,
    leads: 750,
    purchases: 95,
    revenue: 174420,
    roas: 6.12,
  },
  {
    id: 4,
    name: "G4 Educação - Lookalike Top 5%",
    status: "active" as const,
    spend: 31200,
    impressions: 1102000,
    clicks: 29800,
    ctr: 2.70,
    cpl: 52.00,
    leads: 600,
    purchases: 70,
    revenue: 135720,
    roas: 4.35,
  },
  {
    id: 5,
    name: "G4 Skills - Vendas B2B",
    status: "paused" as const,
    spend: 18400,
    impressions: 520000,
    clicks: 12100,
    ctr: 2.33,
    cpl: 61.33,
    leads: 300,
    purchases: 30,
    revenue: 58512,
    roas: 3.18,
  },
  {
    id: 6,
    name: "G4 Educação - Broad Interests",
    status: "active" as const,
    spend: 31232,
    impressions: 380100,
    clicks: 11750,
    ctr: 3.09,
    cpl: 62.46,
    leads: 500,
    purchases: 65,
    revenue: 125240,
    roas: 4.01,
  },
];

export const funnelData = [
  { stage: "Impressões", value: 4832100, color: "hsl(38, 72%, 56%)" },
  { stage: "Cliques", value: 142350, color: "hsl(38, 72%, 50%)" },
  { stage: "Leads", value: 3847, color: "hsl(38, 72%, 44%)" },
  { stage: "Oportunidades", value: 1230, color: "hsl(38, 72%, 38%)" },
  { stage: "Vendas", value: 600, color: "hsl(38, 72%, 32%)" },
];

export const adAccountId = "1368034456891155";

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatNumber(value: number): string {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return value.toLocaleString("pt-BR");
}

export function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`;
}
