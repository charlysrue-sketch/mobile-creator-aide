ALTER TABLE public.transaction_drafts DROP CONSTRAINT IF EXISTS transaction_drafts_pkey;
ALTER TABLE public.transaction_drafts ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE public.transaction_drafts ADD CONSTRAINT transaction_drafts_pkey PRIMARY KEY (id);
ALTER TABLE public.transaction_drafts DROP CONSTRAINT IF EXISTS transaction_drafts_user_id_key;
ALTER TABLE public.transaction_drafts ADD CONSTRAINT transaction_drafts_user_month_key UNIQUE (user_id, year_month);