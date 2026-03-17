/**
 * Extracts funnel groups from campaign names.
 *
 * Campaign naming convention:
 *   _AdsFB_GTM_{FunnelSlug}_{Stage}_{...operational tokens...}_
 *
 * The funnel slug is everything between "_GTM_" and the first stage/operational keyword.
 * Examples:
 *   _AdsFB_GTM_FormacaoEmVendas2026_Conversao_... → "FormacaoEmVendas2026"
 *   _AdsFB_GTM_G4PeloBrasil_Vitoria_Vendas_...   → "G4PeloBrasil_Vitoria"
 *   _AdsFB_GTM_Parceria_ImersaoEmLeilaoDeImoveis_Aquecimento_... → "Parceria_ImersaoEmLeilaoDeImoveis"
 */

// These keywords mark the END of the funnel slug and the START of operational segments
const STAGE_KEYWORDS = new Set([
  "conversao",
  "captacao",
  "vendas",
  "vendaingressos",
  "aquecimento",
  "preinscricao",
  "countdown",
  "quente",
  "frio",
  "morno",
  "remarketing",
  "retargeting",
]);

/**
 * Region alias map: consolidates city/state variants that belong to the same
 * geographic region into one canonical slug segment.
 * Key = lowercased slug segment, Value = canonical replacement segment.
 */
const REGION_ALIASES: Record<string, string> = {
  // RS region
  "portoalegre": "RioGrandeDoSul",
  "riograndedosul": "RioGrandeDoSul",
  // ES region
  "vitoria": "EspiritoSanto",
  "espiritosanto": "EspiritoSanto",
  // SP region
  "saopaulo": "SaoPaulo",
  "sp": "SaoPaulo",
  // RJ region
  "riodejaneiro": "RioDeJaneiro",
  "rj": "RioDeJaneiro",
  // MG region
  "belohorizonte": "MinasGerais",
  "minasgerais": "MinasGerais",
  // PR region
  "curitiba": "Parana",
  "parana": "Parana",
  // SC region
  "florianopolis": "SantaCatarina",
  "santacatarina": "SantaCatarina",
  // BA region
  "salvador": "Bahia",
  "bahia": "Bahia",
  // GO region
  "goiania": "Goias",
  "goias": "Goias",
  // DF region
  "brasilia": "DistritoFederal",
  "distritofederal": "DistritoFederal",
  // PA region
  "belem": "Para",
  "para": "Para",
  // MA region
  "saoluis": "Maranhao",
  "maranhao": "Maranhao",
};

/**
 * PascalCase forms for each lowercase alias key, used to reconstruct
 * campaign name patterns from the canonical form.
 */
const PASCAL_FORMS: Record<string, string> = {
  portoalegre: "PortoAlegre",
  riograndedosul: "RioGrandeDoSul",
  vitoria: "Vitoria",
  espiritosanto: "EspiritoSanto",
  saopaulo: "SaoPaulo",
  sp: "SP",
  riodejaneiro: "RioDeJaneiro",
  rj: "RJ",
  belohorizonte: "BeloHorizonte",
  minasgerais: "MinasGerais",
  curitiba: "Curitiba",
  parana: "Parana",
  florianopolis: "Florianopolis",
  santacatarina: "SantaCatarina",
  salvador: "Salvador",
  bahia: "Bahia",
  goiania: "Goiania",
  goias: "Goias",
  brasilia: "Brasilia",
  distritofederal: "DistritoFederal",
  belem: "Belem",
  para: "Para",
  saoluis: "SaoLuis",
  maranhao: "Maranhao",
};

/**
 * Reverse map: canonical lowercase → all original PascalCase variant forms.
 * E.g. "riograndedosul" → ["PortoAlegre", "RioGrandeDoSul"]
 */
const REGION_VARIANT_PASCAL: Record<string, string[]> = {};
for (const [rawLower, canonical] of Object.entries(REGION_ALIASES)) {
  const key = canonical.toLowerCase();
  if (!REGION_VARIANT_PASCAL[key]) REGION_VARIANT_PASCAL[key] = [];
  const pascal = PASCAL_FORMS[rawLower] || canonical;
  if (!REGION_VARIANT_PASCAL[key].includes(pascal)) {
    REGION_VARIANT_PASCAL[key].push(pascal);
  }
}

/**
 * Given a normalized funnel slug (e.g. "G4PeloBrasil_RioGrandeDoSul"),
 * return all raw campaign name patterns that should be used as API filters.
 * Expands region segments to all their variants.
 *
 * Example: "G4PeloBrasil_RioGrandeDoSul" → ["G4PeloBrasil_PortoAlegre", "G4PeloBrasil_RioGrandeDoSul"]
 */
export function getFunnelApiPatterns(slug: string): string[] {
  const parts = slug.split("_").filter(Boolean);

  let regionIdx = -1;
  for (let i = 0; i < parts.length; i++) {
    if (REGION_VARIANT_PASCAL[parts[i].toLowerCase()]) {
      regionIdx = i;
      break;
    }
  }

  if (regionIdx === -1) return [slug]; // no region part

  const canonical = parts[regionIdx].toLowerCase();
  const variants = REGION_VARIANT_PASCAL[canonical] || [parts[regionIdx]];

  return variants.map(variant => {
    const newParts = [...parts];
    newParts[regionIdx] = variant;
    return newParts.join("_");
  });
}

/**
 * Normalize a funnel segment using region aliases, so that e.g.
 * "PortoAlegre" and "RioGrandeDoSul" both resolve to "RioGrandeDoSul".
 */
function normalizeRegionSegment(segment: string): string {
  const lower = segment.toLowerCase();
  return REGION_ALIASES[lower] || segment;
}

/**
 * Given a raw campaign name, extract the funnel slug (the key used for grouping).
 */
export function extractFunnelSlug(campaignName: string): string {
  // Remove leading/trailing underscores and find the part after GTM
  const gtmIndex = campaignName.toUpperCase().indexOf("_GTM_");
  if (gtmIndex === -1) return campaignName.trim();

  const afterGtm = campaignName.slice(gtmIndex + 5); // skip "_GTM_"
  const segments = afterGtm.split("_").filter(Boolean);

  // Collect segments until we hit a stage keyword
  const funnelParts: string[] = [];
  for (const seg of segments) {
    if (STAGE_KEYWORDS.has(seg.toLowerCase())) break;
    funnelParts.push(normalizeRegionSegment(seg));
  }

  return funnelParts.length > 0 ? funnelParts.join("_") : campaignName.trim();
}

/**
 * Convert a CamelCase or PascalCase slug into a human-readable label.
 * Examples:
 *   "FormacaoEmVendas2026" → "Formação em Vendas 2026"
 *   "G4PeloBrasil" → "G4 Pelo Brasil"
 *   "ImersaoEmLeilaoDeImoveis" → "Imersão em Leilão de Imóveis"
 */
function camelToReadable(str: string): string {
  // Insert space before uppercase letters (but not consecutive like "G4P" → "G4 P")
  let result = str.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  // Handle numbers followed by uppercase: "2026C" → "2026 C"
  result = result.replace(/(\d)([A-Z])/g, "$1 $2");

  return result;
}

// Common accent corrections for Portuguese words
const ACCENT_MAP: Record<string, string> = {
  "formacao": "Formação",
  "imersao": "Imersão",
  "leilao": "Leilão",
  "imoveis": "Imóveis",
  "vitoria": "Vitória",
  "pre": "Pré",
  "inscricao": "Inscrição",
  "gestao": "Gestão",
  "negocios": "Negócios",
  "educacao": "Educação",
  "sao": "São",
  "goiania": "Goiânia",
  "goias": "Goiás",
  "maranhao": "Maranhão",
  "belem": "Belém",
  "brasilia": "Brasília",
  "curitiba": "Curitiba",
  "florianopolis": "Florianópolis",
  "riograndedosul": "Rio Grande do Sul",
  "portoalegre": "Porto Alegre",
  "espiritosanto": "Espírito Santo",
  "santacatarina": "Santa Catarina",
  "minasgerais": "Minas Gerais",
  "riodejaneiro": "Rio de Janeiro",
  "distritofederal": "Distrito Federal",
  "parana": "Paraná",
  "para": "Pará",
  "bahia": "Bahia",
};

function applyAccents(word: string): string {
  const lower = word.toLowerCase();
  if (ACCENT_MAP[lower]) return ACCENT_MAP[lower];
  return word;
}

function humanizeSlug(slug: string): string {
  // Replace underscores with " - " for separating sub-parts (e.g., G4PeloBrasil_Vitoria)
  const parts = slug.split("_").filter(Boolean);

  const humanParts = parts.map((part) => {
    const expanded = camelToReadable(part);
    const words = expanded.split(" ");
    return words
      .map((w) => applyAccents(w))
      // Lowercase small prepositions unless at start
      .map((w, i) => {
        const lower = w.toLowerCase();
        if (i > 0 && ["em", "de", "do", "da", "dos", "das", "pelo", "pela"].includes(lower)) {
          return lower;
        }
        return w;
      })
      .join(" ");
  });

  // Special handling: if first part is "Parceria", move it to the end as context
  if (humanParts[0]?.toLowerCase() === "parceria" && humanParts.length > 1) {
    const rest = humanParts.slice(1).join(" - ");
    return `${rest} (Parceria)`;
  }

  return humanParts.join(" - ");
}

export interface FunnelOption {
  slug: string;   // raw slug for filtering (e.g., "FormacaoEmVendas2026")
  label: string;  // human-readable label
  campaignCount: number;
}

export function extractFunnels(campaignNames: string[]): FunnelOption[] {
  const funnelMap = new Map<string, { slug: string; count: number }>();

  for (const name of campaignNames) {
    const lower = name.toLowerCase();
    // Only consider GTM campaigns and exclude "bau" campaigns
    if (!lower.includes("gtm")) continue;
    if (lower.includes("bau")) continue;

    const slug = extractFunnelSlug(name);
    const key = slug.toLowerCase();

    if (!funnelMap.has(key)) {
      funnelMap.set(key, { slug, count: 0 });
    }
    funnelMap.get(key)!.count++;
  }

  return Array.from(funnelMap.values())
    .map((entry) => ({
      slug: entry.slug,
      label: humanizeSlug(entry.slug),
      campaignCount: entry.count,
    }))
    .sort((a, b) => b.campaignCount - a.campaignCount);
}

// --- Stage (Etapa) detection ---

export type StageKey = "aquecimento" | "captacao" | "vendas";

export interface StageOption {
  key: StageKey;
  label: string;
}

export const STAGE_OPTIONS: StageOption[] = [
  { key: "aquecimento", label: "Aquecimento" },
  { key: "captacao", label: "Captação" },
  { key: "vendas", label: "Vendas" },
];

const STAGE_RULES: { key: StageKey; patterns: string[] }[] = [
  { key: "aquecimento", patterns: ["aquecimento"] },
  { key: "captacao", patterns: ["captacao", "leads", "preinscricao"] },
  { key: "vendas", patterns: ["vendas", "carrinhoaberto", "aberturacarrinho", "aberturadecarrinho", "conversao"] },
];

export function detectStage(campaignName: string): StageKey | null {
  const lower = campaignName.toLowerCase().replace(/[\s_-]/g, "");
  for (const rule of STAGE_RULES) {
    for (const pattern of rule.patterns) {
      if (lower.includes(pattern)) return rule.key;
    }
  }
  return null;
}

export function extractAvailableStages(campaignNames: string[]): StageOption[] {
  const found = new Set<StageKey>();
  for (const name of campaignNames) {
    const stage = detectStage(name);
    if (stage) found.add(stage);
  }
  return STAGE_OPTIONS.filter((s) => found.has(s.key));
}
