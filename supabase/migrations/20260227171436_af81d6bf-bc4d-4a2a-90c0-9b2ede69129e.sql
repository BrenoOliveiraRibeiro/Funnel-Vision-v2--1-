
-- Add stage column
ALTER TABLE public.funnel_goals ADD COLUMN stage text DEFAULT NULL;

-- Drop the unique constraint on funnel_name
ALTER TABLE public.funnel_goals DROP CONSTRAINT funnel_goals_funnel_name_key;

-- Create new unique index on (funnel_name, coalesce(stage,''))
CREATE UNIQUE INDEX funnel_goals_funnel_name_stage_key ON public.funnel_goals (funnel_name, COALESCE(stage, ''));
