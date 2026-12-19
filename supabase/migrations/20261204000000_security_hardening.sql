-- =====================================================================
-- BATERMINAS: HARDENING DE BANCO
-- Auditoria: docs/security/audit.md
-- Defesa em profundidade e correção F-09
--
-- Arquitetura:
-- Supabase Auth, conta administrativa única, allowlist em
-- public.admin_users e MFA TOTP (aal2).
--
-- public.is_admin() = allowlist + aal2 no JWT.
--
-- Classificação das tabelas:
-- site_settings, battery_brands, battery_categories:
--   Conteúdo público (leitura) / admin (escrita).
--
-- audit_log:
--   Administrativa (leitura e inserção somente admin; imutável).
--
-- admin_users:
--   Interna/backend-only (nenhum acesso via API).
--
-- Não existem tabelas internas adicionais.
--
-- Esta migration NÃO desabilita RLS,
-- NÃO altera dados e NÃO cria policies públicas nas tabelas.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) PRIVILÉGIOS DE TABELA
-- ---------------------------------------------------------------------

REVOKE ALL ON TABLE
    public.site_settings,
    public.battery_brands,
    public.battery_categories,
    public.audit_log,
    public.admin_users
FROM anon, authenticated, PUBLIC;

-- Conteúdo público: anon somente leitura.
-- As policies filtram registros ativos/publicados.

GRANT SELECT ON
    public.site_settings,
    public.battery_brands,
    public.battery_categories
TO anon;

-- Administrador autenticado:
-- As policies exigem is_admin() = allowlist + aal2.

GRANT SELECT, UPDATE
ON public.site_settings
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.battery_brands, public.battery_categories
TO authenticated;

-- Trilha de auditoria: sem UPDATE e DELETE.

GRANT SELECT, INSERT
ON public.audit_log
TO authenticated;

-- admin_users:
-- Nenhum privilégio direto.
-- Acesso somente pelas funções SECURITY DEFINER autorizadas.


-- ---------------------------------------------------------------------
-- 1.1) SEQUÊNCIA DO AUDIT_LOG
-- ---------------------------------------------------------------------

REVOKE ALL
ON SEQUENCE public.audit_log_id_seq
FROM anon, authenticated, PUBLIC;

GRANT USAGE
ON SEQUENCE public.audit_log_id_seq
TO authenticated;


-- ---------------------------------------------------------------------
-- 2) FUNÇÕES: SEARCH_PATH VAZIO E EXECUTE EXPLÍCITO
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_users a
        WHERE a.user_id = auth.uid()
    )
    AND COALESCE(auth.jwt() ->> 'aal', '') = 'aal2';
$$;


CREATE OR REPLACE FUNCTION public.is_allowlisted()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_users a
        WHERE a.user_id = auth.uid()
    );
$$;


-- is_admin():
-- Primeiro remove todas as permissões anteriores, inclusive de
-- PUBLIC e service_role.
-- Depois concede EXECUTE somente a anon e authenticated.
--
-- anon precisa executar a função porque as policies públicas
-- de leitura também a avaliam. Para anon, auth.uid() retorna NULL.

REVOKE ALL
ON FUNCTION public.is_admin()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.is_admin()
TO anon, authenticated;


-- is_allowlisted():
-- Primeiro remove todas as permissões anteriores.
-- Depois concede EXECUTE somente a authenticated.
--
-- Utilizada pelo fluxo de MFA do servidor.

REVOKE ALL
ON FUNCTION public.is_allowlisted()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.is_allowlisted()
TO authenticated;


-- Função de trigger:
-- Não precisa ser chamável diretamente pela API.

REVOKE ALL
ON FUNCTION public.touch_updated_at()
FROM PUBLIC, anon, authenticated;


-- ---------------------------------------------------------------------
-- 3) PRIVILÉGIOS PADRÃO PARA OBJETOS FUTUROS
-- ---------------------------------------------------------------------

-- Tabelas, sequências e funções futuras no schema public.

ALTER DEFAULT PRIVILEGES IN SCHEMA public
REVOKE ALL ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
REVOKE ALL ON SEQUENCES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
REVOKE ALL ON FUNCTIONS FROM anon, authenticated;


-- R-2:
-- O PostgreSQL concede EXECUTE a PUBLIC por padrão em funções novas.
-- Este comando GLOBAL (sem IN SCHEMA) remove essa concessão.
--
-- Afeta funções futuras criadas pelo papel postgres em qualquer schema.
-- Não altera os privilégios padrão de supabase_admin ou outros papéis
-- administrados pela plataforma.

ALTER DEFAULT PRIVILEGES FOR ROLE postgres
REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;


-- ---------------------------------------------------------------------
-- 4) STORAGE
-- Bucket público site-images:
-- Escrita somente pelo administrador e em caminhos previstos.
--
-- Formato:
-- {logo|hero|about|brands|categories}/{uuid}.{jpg|png|webp|avif}
--
-- Não existe policy de SELECT:
-- o bucket é público para leitura por URL, mas não listável pelo anon.
-- ---------------------------------------------------------------------

DROP POLICY IF EXISTS site_images_admin_insert
ON storage.objects;

DROP POLICY IF EXISTS site_images_admin_update
ON storage.objects;


-- Upload somente pelo administrador.

CREATE POLICY site_images_admin_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'site-images'
    AND public.is_admin()
    AND name ~ '^(logo|hero|about|brands|categories)/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'
);


-- Atualização somente pelo administrador.

CREATE POLICY site_images_admin_update
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'site-images'
    AND public.is_admin()
)
WITH CHECK (
    bucket_id = 'site-images'
    AND public.is_admin()
    AND name ~ '^(logo|hero|about|brands|categories)/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'
);


-- site_images_admin_delete (da migration inicial)
-- permanece inalterada.

-- =====================================================================
-- FIM DA MIGRATION
-- =====================================================================
