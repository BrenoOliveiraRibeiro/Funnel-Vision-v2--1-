
-- Table to store metric goals per funnel
CREATE TABLE public.funnel_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  funnel_name TEXT NOT NULL,
  spend_goal NUMERIC,
  leads_goal NUMERIC,
  cpl_goal NUMERIC,
  sales_goal NUMERIC,
  cpa_goal NUMERIC,
  revenue_goal NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(funnel_name)
);

-- Enable RLS
ALTER TABLE public.funnel_goals ENABLE ROW LEVEL SECURITY;

-- Public read/write for now (internal dashboard tool)
CREATE POLICY "Allow public read" ON public.funnel_goals FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.funnel_goals FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.funnel_goals FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.funnel_goals FOR DELETE USING (true);
