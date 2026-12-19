# Hardening do banco de dados — justificativas e pendências

Base: [audit.md](./audit.md). Nada foi aplicado em produção; os arquivos abaixo são só versionados.

## Decisão de arquitetura (já definida)
Supabase Auth com conta única; allowlist em `admin_users`; admin = allowlist **e** `aal2` (`public.is_admin()`). Por isso `auth.uid()`/`auth.jwt()` são válidos nas policies. Privilégios elevados (service role) ficam fora do app (somente `scripts/create-admin.mjs`, local).

## Arquivos
| Arquivo | Conteúdo |
|---|---|
| `supabase/migrations/20261204000000_security_hardening.sql` | GRANT/REVOKE mínimos, funções com `search_path=''`, EXECUTE explícito (F-09), privilégios padrão (inclui o global de funções, R-2), policies de storage com caminho validado |
| `supabase/migrations/20261204000100_drop_section_visibility_columns.sql` | Remove `show_reviews`/`show_about`. **Separada e não aplicar** antes de confirmar que o código publicado não as usa |
| `supabase/tests/database/security.test.sql` | 110 asserções pgTAP |
| `docs/security/remote-diagnostic.sql` | Diagnóstico somente leitura para o SQL Editor |

## Inventário e classificação
| Objeto | Classe | anon | authenticated |
|---|---|---|---|
| `site_settings` | público (leitura) / admin | SELECT | SELECT, UPDATE (policy: `is_admin()`) |
| `battery_brands`, `battery_categories` | público (ativos/publicados) / admin | SELECT (policy filtra) | CRUD (policy: `is_admin()`) |
| `audit_log` | administrativa, imutável | nada | SELECT, INSERT (`is_admin()` e `user_id = auth.uid()`) |
| `admin_users` | interna/backend-only | nada | nada (lida só por funções SECURITY DEFINER) |
| `storage.objects` (`site-images`) | admin escreve | sem acesso | INSERT/UPDATE com `is_admin()` e nome `{logo\|hero\|about\|brands\|categories}/{uuid}.{ext}`; DELETE com `is_admin()` |

`service_role` não foi alterado: mantém os grants padrão e `BYPASSRLS` (uso restrito a scripts locais).

Não há tabelas de automations/tarefas/logs internos; nenhuma precisou ser movida de schema. As policies existentes não foram alteradas; só os GRANTs foram reduzidos (o Supabase concede ALL por padrão e o RLS era a única barreira, inclusive para TRUNCATE, que o RLS não cobre). Nenhum aviso INFO de "RLS sem policy" em `admin_users` foi "corrigido": a negação total é intencional.

## Privilégios padrão (correção R-2)
Há dois níveis, e ambos são necessários:

1. `alter default privileges in schema public revoke all on tables|sequences|functions from anon, authenticated;`  
   Impede que objetos futuros de `public` nasçam com acesso para `anon`/`authenticated`.
2. `alter default privileges for role postgres revoke execute on functions from public;` (**global, sem `IN SCHEMA`**)  
   O Postgres concede `EXECUTE` a `PUBLIC` em toda função nova, e isso só é removido pelo comando global. Como `anon` e `authenticated` herdam `PUBLIC`, sem este passo uma função nova continuaria chamável como RPC.

Escopo: vale apenas para objetos criados pelo papel `postgres` (o que executa as migrations). Os padrões de outros papéis da plataforma (ex.: `supabase_admin`) **não** foram alterados. Efeito colateral esperado: qualquer função futura (inclusive em outros schemas) criada por `postgres` exigirá `GRANT EXECUTE` explícito.

## Justificativas
- `is_admin()` continua executável por `anon`: as policies de leitura pública a avaliam; retorna `false`.
- `is_allowlisted()` passa a ser só de `authenticated` (era executável por anon via default privileges).
- `search_path = ''` com referências qualificadas elimina sequestro por schema.
- Policy de storage com regex impede gravar arquivos fora do padrão mesmo com sessão admin; coincide com `PATH_RE` e as pastas do app.
- Sem bypass encontrado: o app usa só a chave anon + sessão do usuário (sem service role em runtime); toda escrita passa por RLS + privilégio.

## Testes pgTAP (110 asserções)
| Grupo | Asserções | O que prova |
|---|---|---|
| A. Estrutura | 29 | RLS ativa nas 5 tabelas e nenhuma tabela `public` sem RLS; privilégios exatos de anon/authenticated por tabela (inclui TRUNCATE/REFERENCES/TRIGGER); EXECUTE e `search_path` das funções; bucket público e limite de 3 MiB; **sem policy de leitura (SELECT/ALL) em `storage.objects` para anon, PUBLIC ou authenticated; sem policy de escrita (incl. ALL) para anon/PUBLIC no storage e em `public`** |
| B. Privilégios padrão | 6 | Default ACL global de `postgres` sem EXECUTE para PUBLIC; função nova sem EXECUTE para PUBLIC/anon/authenticated; tabela nova sem acesso para anon/authenticated |
| C. service_role | 5 | Mantém DML nas 5 tabelas e `BYPASSRLS`; lê `admin_users` e `audit_log`; anon/authenticated/authenticator sem `BYPASSRLS` |
| D. Anônimo | 13 | Vê só ativos/publicados; negado em `admin_users`/`audit_log`, escritas, `is_allowlisted` e upload |
| E. Fora da allowlist (aal2) | 16 | `is_admin()=false`; UPDATE/DELETE de marca, categoria, settings e storage **não têm efeito (estado conferido depois)**; `audit_log` retorna 0 linhas; inserts e upload negados |
| F. Allowlistado em aal1 | 18 | Mesmo conjunto de E, mais `is_allowlisted()=true` e marca oculta invisível; inclui `site_settings` e Storage (upload, UPDATE, DELETE) |
| G. Admin aal2 | 23 | Operações permitidas **com verificação do efeito** (inserção, UPDATE e DELETE realmente alteram as linhas); `audit_log` imutável e sem falsificação de `user_id`; `admin_users` inacessível; upload só em caminho/extensão/bucket válidos |

Observações sobre o que os testes provam:
- Os `throws_ok` de `anon` falham por **falta de GRANT** (antes do RLS). Provam o privilégio, não a policy. As policies de escrita são exercitadas pelos atores autenticados dos grupos E, F e G.
- UPDATE/DELETE negados por RLS não geram erro (afetam 0 linhas); por isso cada um é seguido da conferência do estado como `postgres`.
- **Limite no Storage:** não existe policy de SELECT em `storage.objects`; os testes de UPDATE/DELETE negados no Storage (E e F) provam que nada foi alterado, mas não distinguem "policy de UPDATE/DELETE negou" de "linha invisível por falta de SELECT". Não há teste de UPDATE/DELETE bem-sucedido do admin no Storage (ver pendência 5).
- O teste define `storage.allow_delete_query = 'true'` para que o trigger de proteção do Storage não derrube os DELETEs por outro motivo.

## Não executado
Esta máquina não tem Docker, Supabase CLI, psql, pg_prove nem parser SQL: **migrations e testes não foram executados nem tiveram a sintaxe validada por um parser**. Só foram conferidos balanço de parênteses e de `$$`, e a contagem de asserções com o `plan()`.

## Procedimentos manuais pendentes
1. Local: `supabase start && supabase db reset && supabase test db` — todos os 110 testes devem passar. Pontos que podem exigir ajuste na sua versão: `insert into auth.users (id, email)`, `insert into storage.objects (bucket_id, name)` (triggers/colunas do Storage) e o nome do parâmetro `storage.allow_delete_query`.
2. Rodar `docs/security/remote-diagnostic.sql` no SQL Editor (somente leitura) e revisar todas as linhas com `alerta`.
3. Conferir no Dashboard: roles com `BYPASSRLS`, policies manuais em `storage.objects` (combinam por OR com as nossas), extensões no schema `public` (ex.: pgcrypto), tabelas na publicação Realtime e os schemas expostos em Settings > API.
4. Aplicar primeiro em staging/branch; validar login, upload, salvar marca/categoria/configurações e leitura do site. Depois produção (`supabase db push`, por decisão sua).
5. **Storage (SUSPEITO):** a remoção de imagem antiga em `removeImage` ignora erros, e não há policy de SELECT em `storage.objects`. Se a API do Storage exigir visibilidade da linha para UPDATE/DELETE, as exclusões podem falhar em silêncio e deixar arquivos órfãos. Testar em staging: enviar uma imagem, substituí-la e conferir se o arquivo antigo foi removido; se não, avaliar uma policy de SELECT restrita a `is_admin()` (decisão a tomar antes de qualquer mudança).
6. Aplicar a migration `…000100` **somente após** confirmar na Hostinger que o commit publicado é `b5b9fe8` ou posterior. Com a versão anterior no ar, remover as colunas quebra a consulta pública de `site_settings` (o site cai no conteúdo de fallback) e o salvamento no painel.
7. Itens de Dashboard do audit.md ainda pendentes: rate limits do Auth, política de senha e senhas vazadas, CAPTCHA, tempo de sessão/JWT, existência de um único fator TOTP verificado, enroll adicional em aal1, `disable_signup` ativo, redirect URLs, rotação da service role se tiver saído da máquina local, visibilidade do repositório. F-01 (cookies), F-02/F-03 (Next, `ws`) são de código e estão fora deste escopo.
