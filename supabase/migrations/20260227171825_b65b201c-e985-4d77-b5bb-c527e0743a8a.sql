
-- Drop the expression-based index
DROP INDEX IF EXISTS funnel_goals_funnel_name_stage_key;

-- Set null stages to empty string and make column NOT NULL with default ''
UPDATE public.funnel_goals SET stage = '' WHERE stage IS NULL;
ALTER TABLE public.funnel_goals ALTER COLUMN stage SET DEFAULT '';
ALTER TABLE public.funnel_goals ALTER COLUMN stage SET NOT NULL;

-- Create a real unique constraint on (funnel_name, stage)
ALTER TABLE public.funnel_goals ADD CONSTRAINT funnel_goals_funnel_name_stage_key UNIQUE (funnel_name, stage);
