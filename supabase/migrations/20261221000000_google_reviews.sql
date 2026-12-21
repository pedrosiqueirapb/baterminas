-- =====================================================================
-- BATERMINAS: AVALIAÇÕES DO GOOGLE CADASTRADAS PELO ADMINISTRADOR
--
-- Classificação:
-- google_reviews: conteúdo público (leitura apenas das publicadas) /
--                 administrativo (escrita somente is_admin() = allowlist + aal2).
--
-- Também cria site_settings.google_rating (nota geral informada pelo
-- administrador; NULL = não exibir).
--
-- Aplicar ANTES de publicar o código que lê estas colunas.
-- =====================================================================

ALTER TABLE public.site_settings
    ADD COLUMN IF NOT EXISTS google_rating numeric(2,1)
    CHECK (google_rating IS NULL OR google_rating BETWEEN 1 AND 5);

CREATE TABLE public.google_reviews (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 60),
    body        text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
    rating      smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
    sort_order  integer NOT NULL DEFAULT 0,
    published   boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX google_reviews_order_idx
ON public.google_reviews (published, sort_order);

CREATE TRIGGER google_reviews_touch
BEFORE UPDATE ON public.google_reviews
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.google_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.google_reviews FROM anon, authenticated, PUBLIC;

GRANT SELECT ON public.google_reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.google_reviews TO authenticated;

CREATE POLICY google_reviews_read_public
ON public.google_reviews
FOR SELECT
USING (published OR public.is_admin());

CREATE POLICY google_reviews_insert
ON public.google_reviews
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY google_reviews_update
ON public.google_reviews
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY google_reviews_delete
ON public.google_reviews
FOR DELETE TO authenticated
USING (public.is_admin());
