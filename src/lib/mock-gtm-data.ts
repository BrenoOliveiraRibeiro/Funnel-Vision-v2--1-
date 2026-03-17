// ── Mock Data para fase de frontend ──
// Dados fictícios para validação visual da plataforma GTM

import type {
  Organization,
  GtmProject,
  Launch,
} from "@/types/gtm";

export const organizations: Organization[] = [
  { id: "org-1", name: "G4 Business", slug: "g4-business" },
  { id: "org-2", name: "G4 Ventures", slug: "g4-ventures" },
];

export const projects: GtmProject[] = [
  {
    id: "proj-1",
    organizationId: "org-1",
    name: "Lançamento Curso CEO",
    description: "GTM completo para o novo curso de formação de CEOs com pré-inscrição digital.",
    status: "EM_EXECUCAO",
    owner: "Ana Ribeiro",
    startDate: "2026-01-15",
    endDate: "2026-04-30",
    launchIds: ["launch-1", "launch-2"],
  },
  {
    id: "proj-2",
    organizationId: "org-1",
    name: "Summit G4 2026",
    description: "Evento presencial de 2 dias com palestrantes internacionais.",
    status: "PLANEJAMENTO",
    owner: "Carlos Mendes",
    startDate: "2026-05-01",
    endDate: "2026-08-15",
    launchIds: ["launch-3", "launch-5"],
  },
  {
    id: "proj-3",
    organizationId: "org-2",
    name: "Programa Aceleração Startups",
    description: "Programa de aceleração com captação de leads qualificados.",
    status: "CONCLUIDO",
    owner: "Beatriz Lima",
    startDate: "2025-09-01",
    endDate: "2025-12-20",
    launchIds: ["launch-4"],
  },
];

export const launches: Launch[] = [
  {
    id: "launch-1",
    projectId: "proj-1",
    name: "Pré-inscrição — Turma 1",
    type: "PRE_INSCRICAO",
    status: "ATIVO",
    startDate: "2026-02-01",
    endDate: "2026-03-31",
    kpis: {
      investimento: 75100,
      pageViews: 48200,
      visitas: 48200,
      preInscritos: 3840,
      preInscritosMeta: 5000,
      preInscritosMtd: 1280,
      preInscritosMetaMtd: 1700,
      mql: 1920,
      sal: 864,
      opp: 432,
      won: 216,
      cpl: 19.58,
      roas: 6.24,
      conversaoFinal: 5.63,
      canais: [
        { canal: "Meta Ads", meta: 2500, realizado: 1920, metaMtd: 850, realizadoMtd: 640 },
        { canal: "Google Ads", meta: 1500, realizado: 1200, metaMtd: 500, realizadoMtd: 410 },
        { canal: "Orgânico", meta: 1000, realizado: 720, metaMtd: 350, realizadoMtd: 230 },
      ],
    },
    checklistItems: [
      { id: "cl-1", label: "Landing page publicada", status: "CONCLUIDO", assignee: "Design", dueDate: "2026-02-01" },
      { id: "cl-2", label: "Campanha Meta Ads ativa", status: "CONCLUIDO", assignee: "Mídia", dueDate: "2026-02-03" },
      { id: "cl-3", label: "E-mail de boas-vindas configurado", status: "CONCLUIDO", assignee: "CRM" },
      { id: "cl-4", label: "Sequência de nutrição ativa", status: "PENDENTE", assignee: "CRM", dueDate: "2026-02-10" },
      { id: "cl-5", label: "Relatório semanal configurado", status: "PENDENTE", assignee: "BI" },
    ],
    risks: [
      { id: "r-1", title: "CPL acima do target", description: "CPL pode subir com saturação de audiência", severity: "MEDIA", status: "ABERTO", owner: "Mídia" },
      { id: "r-2", title: "Baixa qualificação", description: "Leads sem fit podem inflacionar volume", severity: "ALTA", status: "MITIGADO", owner: "Vendas" },
    ],
  },
  {
    id: "launch-2",
    projectId: "proj-1",
    name: "Pré-inscrição — Turma 2",
    type: "PRE_INSCRICAO",
    status: "RASCUNHO",
    startDate: "2026-04-01",
    endDate: "2026-04-30",
    kpis: {
      investimento: 0,
      pageViews: 0,
      visitas: 0,
      preInscritos: 0,
      preInscritosMeta: 4000,
      preInscritosMtd: 0,
      preInscritosMetaMtd: 0,
      mql: 0,
      sal: 0,
      opp: 0,
      won: 0,
      cpl: 0,
      roas: 0,
      conversaoFinal: 0,
      canais: [],
    },
    checklistItems: [
      { id: "cl-6", label: "Briefing criativo aprovado", status: "PENDENTE", assignee: "Design" },
      { id: "cl-7", label: "Copy da LP revisada", status: "PENDENTE", assignee: "Copy" },
    ],
    risks: [],
  },
  {
    id: "launch-3",
    projectId: "proj-2",
    name: "Summit G4 — São Paulo",
    type: "EVENTO_PRESENCIAL",
    status: "ATIVO",
    startDate: "2026-06-15",
    endDate: "2026-06-16",
    kpis: {
      alcance: 520000,
      inscritos: 4200,
      ingressosMeta: 5000,
      ingressosMtd: 1400,
      ingressosMetaMtd: 1700,
      confirmados: 3150,
      presentes: 2835,
      projecaoPresentes: 2700,
      showRate: 90,
      custoEvento: 285000,
      cacEvento: 100.53,
      nps: 87,
      mql: 620,
      forecast: 450000,
      receita: 378000,
    },
    checklistItems: [
      { id: "cl-8", label: "Venue confirmado", status: "CONCLUIDO", assignee: "Eventos" },
      { id: "cl-9", label: "Palestrantes confirmados", status: "CONCLUIDO", assignee: "Conteúdo" },
      { id: "cl-10", label: "Credenciamento testado", status: "PENDENTE", assignee: "Tech" },
      { id: "cl-11", label: "Patrocinadores fechados", status: "CONCLUIDO", assignee: "Comercial" },
      { id: "cl-12", label: "Kit participante pronto", status: "PENDENTE", assignee: "Eventos", dueDate: "2026-06-10" },
    ],
    risks: [
      { id: "r-3", title: "Show rate abaixo de 85%", description: "Risco de no-show por agenda concorrente", severity: "MEDIA", status: "ABERTO", owner: "Eventos" },
      { id: "r-4", title: "Atraso no credenciamento", description: "Sistema pode não suportar volume simultâneo", severity: "ALTA", status: "ABERTO", owner: "Tech" },
    ],
  },
  {
    id: "launch-4",
    projectId: "proj-3",
    name: "Aceleração Batch #5",
    type: "PRE_INSCRICAO",
    status: "FINALIZADO",
    startDate: "2025-09-15",
    endDate: "2025-11-30",
    kpis: {
      investimento: 58000,
      pageViews: 32400,
      visitas: 32400,
      preInscritos: 2590,
      preInscritosMeta: 3000,
      preInscritosMtd: 2590,
      preInscritosMetaMtd: 3000,
      mql: 1295,
      sal: 518,
      opp: 207,
      won: 104,
      cpl: 22.40,
      roas: 4.86,
      conversaoFinal: 4.02,
      canais: [
        { canal: "Meta Ads", meta: 1500, realizado: 1300, metaMtd: 1500, realizadoMtd: 1300 },
        { canal: "Google Ads", meta: 1000, realizado: 890, metaMtd: 1000, realizadoMtd: 890 },
        { canal: "Orgânico", meta: 500, realizado: 400, metaMtd: 500, realizadoMtd: 400 },
      ],
    },
    checklistItems: [
      { id: "cl-13", label: "Landing page publicada", status: "CONCLUIDO", assignee: "Design" },
      { id: "cl-14", label: "Campanha ativa", status: "CONCLUIDO", assignee: "Mídia" },
      { id: "cl-15", label: "Relatório final entregue", status: "CONCLUIDO", assignee: "BI" },
    ],
    risks: [
      { id: "r-5", title: "CPA acima do budget", description: "CPA ficou 12% acima do planejado", severity: "BAIXA", status: "RESOLVIDO", owner: "Mídia" },
    ],
  },
  {
    id: "launch-5",
    projectId: "proj-2",
    name: "Ingressos — Summit G4 2026",
    type: "INGRESSOS",
    status: "ATIVO",
    startDate: "2026-03-01",
    endDate: "2026-06-14",
    kpis: {
      inscritos: 3200,
      ingressosMeta: 5000,
      ingressosMtd: 800,
      ingressosMetaMtd: 1200,
      confirmados: 2400,
      presentes: 0,
      receitaIngressos: 960000,
      receitaIngressosMeta: 1500000,
      lotes: [
        { lote: "Lote 1", meta: 1500, realizado: 1500 },
        { lote: "Lote 2", meta: 2000, realizado: 1400 },
        { lote: "Lote 3", meta: 1500, realizado: 300 },
      ],
      projecaoPorArea: [
        { area: "VIP", projecao: 450 },
        { area: "Plateia", projecao: 1800 },
        { area: "Camarote", projecao: 200 },
        { area: "Lounge", projecao: 350 },
      ],
    },
    checklistItems: [
      { id: "cl-16", label: "Plataforma de venda configurada", status: "CONCLUIDO", assignee: "Tech" },
      { id: "cl-17", label: "Lote 2 liberado", status: "CONCLUIDO", assignee: "Comercial" },
      { id: "cl-18", label: "Lote 3 liberado", status: "PENDENTE", assignee: "Comercial", dueDate: "2026-05-01" },
    ],
    risks: [
      { id: "r-6", title: "Lote 3 com baixa conversão", description: "Preço elevado pode dificultar vendas do último lote", severity: "MEDIA", status: "ABERTO", owner: "Comercial" },
    ],
  },
];

// ── Helpers ──
export function getProjectById(id: string): GtmProject | undefined {
  return projects.find((p) => p.id === id);
}

export function getLaunchById(id: string): Launch | undefined {
  return launches.find((l) => l.id === id);
}

export function getLaunchesByProject(projectId: string): Launch[] {
  return launches.filter((l) => l.projectId === projectId);
}

export function getProjectsByOrg(orgId: string): GtmProject[] {
  return projects.filter((p) => p.organizationId === orgId);
}

// ── Stats para Dashboard ──
export function getDashboardStats() {
  const activeProjects = projects.filter((p) => p.status === "EM_EXECUCAO").length;
  const activeLaunches = launches.filter((l) => l.status === "ATIVO").length;
  const totalRisksOpen = launches.reduce(
    (acc, l) => acc + l.risks.filter((r) => r.status === "ABERTO").length,
    0
  );
  const pendingChecklist = launches.reduce(
    (acc, l) => acc + l.checklistItems.filter((c) => c.status === "PENDENTE").length,
    0
  );
  return { activeProjects, activeLaunches, totalRisksOpen, pendingChecklist };
}
