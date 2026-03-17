// ── GTM Platform Types ──
// Tipos centrais do domínio GTM

export type LaunchType = "PRE_INSCRICAO" | "EVENTO_PRESENCIAL" | "INGRESSOS";

export type ProjectStatus = "PLANEJAMENTO" | "EM_EXECUCAO" | "CONCLUIDO" | "CANCELADO";

export type LaunchStatus = "RASCUNHO" | "ATIVO" | "PAUSADO" | "FINALIZADO";

export type RiskSeverity = "BAIXA" | "MEDIA" | "ALTA" | "CRITICA";

export type RiskStatus = "ABERTO" | "MITIGADO" | "RESOLVIDO";

export type ChecklistItemStatus = "PENDENTE" | "CONCLUIDO";

export interface Organization {
  id: string;
  name: string;
  slug: string;
}

export interface GtmProject {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  owner: string;
  startDate: string;
  endDate: string;
  launchIds: string[];
}

export interface Launch {
  id: string;
  projectId: string;
  name: string;
  type: LaunchType;
  status: LaunchStatus;
  startDate: string;
  endDate: string;
  kpis: LaunchKpis;
  checklistItems: ChecklistItem[];
  risks: Risk[];
}

/** KPIs variam conforme o tipo de lançamento */
export interface LaunchKpis {
  // PRE_INSCRICAO
  investimento?: number;
  pageViews?: number;
  visitas?: number;
  preInscritos?: number;
  preInscritosMeta?: number;
  preInscritosMtd?: number;
  preInscritosMetaMtd?: number;
  mql?: number;
  sal?: number;
  opp?: number;
  won?: number;
  cpl?: number;
  roas?: number;
  taxaConvLead?: number;
  conversaoFinal?: number;
  canais?: ChannelMetric[];
  // EVENTO_PRESENCIAL
  alcance?: number;
  inscritos?: number;
  ingressosMeta?: number;
  ingressosMtd?: number;
  ingressosMetaMtd?: number;
  confirmados?: number;
  presentes?: number;
  projecaoPresentes?: number;
  showRate?: number;
  custoEvento?: number;
  cacEvento?: number;
  nps?: number;
  forecast?: number;
  receita?: number;
  // INGRESSOS
  receitaIngressos?: number;
  receitaIngressosMeta?: number;
  lotes?: LoteMetric[];
  projecaoPorArea?: AreaProjecao[];
}

export interface ChannelMetric {
  canal: string;
  meta: number;
  realizado: number;
  metaMtd: number;
  realizadoMtd: number;
}

export interface LoteMetric {
  lote: string;
  meta: number;
  realizado: number;
}

export interface AreaProjecao {
  area: string;
  projecao: number;
}

export interface ChecklistItem {
  id: string;
  label: string;
  status: ChecklistItemStatus;
  assignee?: string;
  dueDate?: string;
}

export interface Risk {
  id: string;
  title: string;
  description: string;
  severity: RiskSeverity;
  status: RiskStatus;
  owner: string;
}

/** Etapas do funil por tipo de lançamento */
export const FUNNEL_STAGES: Record<LaunchType, { key: keyof LaunchKpis; label: string }[]> = {
  PRE_INSCRICAO: [
    { key: "visitas", label: "Visitas" },
    { key: "preInscritos", label: "Pré-inscritos" },
    { key: "mql", label: "MQL" },
    { key: "sal", label: "SAL" },
    { key: "opp", label: "OPP" },
    { key: "won", label: "WON" },
  ],
  EVENTO_PRESENCIAL: [
    { key: "alcance", label: "Alcance" },
    { key: "inscritos", label: "Inscritos" },
    { key: "confirmados", label: "Confirmados" },
    { key: "presentes", label: "Presentes" },
  ],
  INGRESSOS: [
    { key: "inscritos", label: "Ingressos Vendidos" },
    { key: "confirmados", label: "Confirmados" },
    { key: "presentes", label: "Presentes" },
  ],
};

/** KPIs extras exibidos por tipo */
export type KpiConfigItem = { key: keyof LaunchKpis; label: string; prefix?: string; suffix?: string; inverse?: boolean };

export const KPI_CONFIG: Record<LaunchType, KpiConfigItem[]> = {
  PRE_INSCRICAO: [
    { key: "investimento", label: "Investimento", prefix: "R$ " },
    { key: "pageViews", label: "PageViews" },
    { key: "cpl", label: "CPL", prefix: "R$ ", inverse: true },
    { key: "roas", label: "ROAS", suffix: "x" },
  ],
  EVENTO_PRESENCIAL: [
    { key: "inscritos", label: "Ingressos" },
    { key: "projecaoPresentes", label: "Projeção Presentes" },
    { key: "mql", label: "MQL" },
    { key: "forecast", label: "Forecast", prefix: "R$ " },
    { key: "receita", label: "Receita", prefix: "R$ " },
  ],
  INGRESSOS: [
    { key: "receitaIngressos", label: "Receita Ingressos", prefix: "R$ " },
    { key: "receitaIngressosMeta", label: "Meta Receita", prefix: "R$ " },
  ],
};
