ALTER TABLE public.transaction_drafts
  ADD COLUMN IF NOT EXISTS saved_income_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS saved_expenses jsonb NOT NULL DEFAULT '{}'::jsonb;