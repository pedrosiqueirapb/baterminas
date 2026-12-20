# Instruções para agentes

## Graphify (grafo de conhecimento do projeto)

O grafo fica em `graphify-out/` (ignorado pelo Git, nunca versionar).

- Antes de buscar ou ler arquivos, consulte o grafo:
  - `graphify query "<pergunta>"`
  - `graphify explain <nó>`
  - `graphify callers <função>` / `graphify callees <função>`
  - `graphify path <A> <B>`
- Leia `graphify-out/GRAPH_REPORT.md` apenas para uma visão geral.
- Use o grafo para achar os arquivos relacionados à tarefa e para análise de impacto.
- Sempre confirme no código original antes de editar. Relações `INFERRED` não são confirmadas.
- As migrations SQL (`supabase/migrations/`) não estão no grafo; leia-as diretamente.
- Depois de alterar código, atualize o grafo com `graphify update .` (local, sem custo de tokens).
- Não reinstale nem atualize o Graphify, e não use `--mode deep`.

## Segurança

- Nunca abra ou imprima `.env*` nem credenciais.
- Não faça commit, push, deploy nem aplique migrations sem autorização explícita.
- A migration `20261204000100_drop_section_visibility_columns.sql` só deve ser aplicada
  após o código publicado ser o commit `b5b9fe8` ou posterior.
