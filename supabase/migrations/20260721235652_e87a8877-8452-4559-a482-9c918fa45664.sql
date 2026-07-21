CREATE TABLE public.transaction_drafts (
  user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  income_amount NUMERIC NOT NULL DEFAULT 0,
  frequency TEXT NOT NULL DEFAULT 'monthly',
  expenses JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.transaction_drafts TO authenticated;
GRANT ALL ON public.transaction_drafts TO service_role;

ALTER TABLE public.transaction_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own draft"
  ON public.transaction_drafts
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_transaction_drafts_updated_at
  BEFORE UPDATE ON public.transaction_drafts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();