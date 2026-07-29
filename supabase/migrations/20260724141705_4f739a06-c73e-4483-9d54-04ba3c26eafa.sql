
CREATE TABLE public.question_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  slug text NOT NULL UNIQUE,
  language text,
  subject text,
  questions jsonb NOT NULL,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.question_sets TO anon;
GRANT SELECT, INSERT, UPDATE ON public.question_sets TO authenticated;
GRANT ALL ON public.question_sets TO service_role;

ALTER TABLE public.question_sets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "questions public read" ON public.question_sets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "questions auth insert" ON public.question_sets FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "questions own update" ON public.question_sets FOR UPDATE TO authenticated USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

CREATE TRIGGER question_sets_updated_at BEFORE UPDATE ON public.question_sets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
