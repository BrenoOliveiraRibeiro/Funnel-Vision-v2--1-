import { useQuery } from "@tanstack/react-query";

interface LookerQueryParams {
  explore: string;
  filters?: Record<string, string>;
  limit?: string;
}

async function fetchLookerData({ explore, filters = {}, limit = "500" }: LookerQueryParams) {
  const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  const params = new URLSearchParams({ explore, limit });

  // Convert filters to filter_field__subfield=value format
  for (const [key, value] of Object.entries(filters)) {
    const paramKey = `filter_${key.replace(/\./g, "__")}`;
    params.set(paramKey, value);
  }

  const res = await fetch(
    `https://${projectId}.supabase.co/functions/v1/looker-query?${params}`,
    {
      headers: {
        Authorization: `Bearer ${anonKey}`,
        apikey: anonKey,
      },
    }
  );

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to fetch Looker data");
  }

  return res.json();
}

/** Fetch cancellation events from Looker/Databricks */
export function useCancelamentos(filters?: Record<string, string>) {
  return useQuery({
    queryKey: ["looker", "cancelamentos", filters],
    queryFn: () => fetchLookerData({ explore: "cancelamentos", filters }),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

/** Fetch funil comercial data (MQL, SAL, Opp, Won, revenue, conversion rates) */
export function useFunilComercial(filters?: Record<string, string>) {
  return useQuery({
    queryKey: ["looker", "funil_comercial", filters],
    queryFn: () => fetchLookerData({ explore: "funil_comercial", filters }),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

/** Fetch funil marketing data (paid media, leads, spend, ROAS, social metrics) */
export function useFunilMarketing(filters?: Record<string, string>) {
  return useQuery({
    queryKey: ["looker", "funil_marketing", filters],
    queryFn: () => fetchLookerData({ explore: "funil_marketing", filters }),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

/** Generic hook for any Looker explore */
export function useLookerExplore(explore: string, filters?: Record<string, string>, limit?: string) {
  return useQuery({
    queryKey: ["looker", explore, filters, limit],
    queryFn: () => fetchLookerData({ explore, filters, limit }),
    staleTime: 10 * 60 * 1000,
    retry: 1,
    enabled: !!explore,
  });
}
