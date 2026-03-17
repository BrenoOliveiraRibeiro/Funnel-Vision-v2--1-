CREATE TABLE public.looker_token_cache (
  id text PRIMARY KEY DEFAULT 'default',
  access_token text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.looker_token_cache ENABLE ROW LEVEL SECURITY;