import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface FunnelGoal {
  id: string;
  funnel_name: string;
  stage: string;
  spend_goal: number | null;
  leads_goal: number | null;
  cpl_goal: number | null;
  sales_goal: number | null;
  cpa_goal: number | null;
  revenue_goal: number | null;
}

export function useFunnelGoals() {
  return useQuery({
    queryKey: ["funnel-goals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("funnel_goals")
        .select("*")
        .order("funnel_name");
      if (error) throw error;
      return data as FunnelGoal[];
    },
    staleTime: 60 * 1000,
  });
}

/**
 * Returns the goal that best matches the current funnel + stage.
 * Priority: exact funnel+stage match > funnel-level (stage='') > null
 */
export function useFunnelGoalByName(funnelName: string | undefined, stageKey?: string) {
  const { data: goals } = useFunnelGoals();
  if (!funnelName || !goals) return null;

  const funnelGoals = goals.filter(
    (g) => g.funnel_name.toLowerCase() === funnelName.toLowerCase()
  );

  if (stageKey) {
    const stageMatch = funnelGoals.find(
      (g) => g.stage.toLowerCase() === stageKey.toLowerCase()
    );
    if (stageMatch) return stageMatch;
  }

  // Fallback to funnel-level goal (no stage)
  return funnelGoals.find((g) => g.stage === "") ?? null;
}

export function useUpsertFunnelGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (goal: Omit<FunnelGoal, "id">) => {
      const { data, error } = await supabase
        .from("funnel_goals")
        .upsert(goal, { onConflict: "funnel_name,stage" })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funnel-goals"] }),
  });
}

export function useDeleteFunnelGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ funnelName, stage }: { funnelName: string; stage: string }) => {
      const { error } = await supabase
        .from("funnel_goals")
        .delete()
        .eq("funnel_name", funnelName)
        .eq("stage", stage);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funnel-goals"] }),
  });
}
