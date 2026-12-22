# Ambiente de homologação

Banco: projeto Supabase `sinergia-ib-hml` (dados fictícios, separado do `sinergia-ib-dev`). Hospedagem: Render. Nada de segredo neste repositório: tokens e URLs ficam nos segredos do GitHub e do Render, que o Tide cadastra.

Regra de ouro: **nenhuma migração, criação de usuário ou carga vale sem o ok do Tide.** Os scripts recusam rodar sem `HML_OK_MIGRACAO=sim`, e a esteira só define isso depois que o Tide aprova o ambiente `homologacao` no GitHub.

## Arquivos

| Arquivo                    | Para quê                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `executar.ts`              | `migrar`, `usuarios`, `seed`, `reset`. Só a equipe de homologação roda; o QA nunca.               |
| `smoke.mjs`                | Testa o Core publicado: sem token é recusado, administração fechada, com token responde.          |
| `versoes.mjs`              | Grava o SHA publicado de cada serviço (artefato `versoes-homologacao`, sem segredo).              |
| `homologacao.yml.proposta` | Fluxo da esteira. O orquestrador move para `.github/workflows/` em PR separado, com o ok do Tide. |

## Segredos (nomes; o valor nunca vai ao chat nem ao Git)

`HML_DATABASE_URL` (Core, pelo pooler, papel `core_app`), `HML_DATABASE_URL_MIGRACAO` (conexão direta, papel dono, só migrações), `HML_QA_DATABASE_URL` (QA, só leitura), `HML_CORE_TOKEN_BFF`, `HML_CORE_TOKEN_RETAGUARDA`, `HML_CORE_URL`, `RENDER_API_KEY`, `RENDER_SERVICE_ID_CORE`, `RENDER_SERVICE_ID_BFF`.

Os scripts ainda exigem `HML_CONFIRMA=sinergia-ib-hml` e recusam qualquer URL que não contenha a referência do projeto de homologação. Para `usuarios`, mais `HML_SENHA_CORE_APP` e `HML_SENHA_QA` (16 caracteres ou mais).

## Ordem de montagem (uma vez)

1. Tide cria os Web Services no Render (abaixo) e o ambiente `homologacao` no GitHub, com ele como revisor.
2. Tide gera os tokens e cadastra o mesmo valor no GitHub e no Render:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
3. `migrar` (cria o schema `core`, com RLS ligada em toda tabela).
4. Tide aprova o script de usuários; então `usuarios` liga o login do Core (`core_app`) e do QA (`hml_qa_leitura`, só leitura). O papel do QA e suas políticas nascem na migração 0003; migrações futuras que criem tabela já trazem a política do QA.
5. Tide cadastra as strings de conexão e `HML_CORE_URL`. Depois `seed`.

## Render

**Core** (Web Service, Node 24)

- Build: `npm ci`
- Start: `CORE_PORT=$PORT node apps/core/src/servidor.ts`
- Variáveis: `CORE_HOST=0.0.0.0`, `CORE_AMBIENTE=homologacao`, `CORE_AUTENTICACAO=exigir`, `CORE_ARMAZENAMENTO=postgres`, `CORE_DATABASE_URL` (= `HML_DATABASE_URL`), `CORE_TOKEN_BFF`, `CORE_TOKEN_RETAGUARDA`.
- Com `CORE_HOST=0.0.0.0` o Core se recusa a subir sem `exigir` e sem os dois tokens. Em `homologacao` as rotas só-demo (`/admin/semente`, compensação de boleto) ficam 404; as demais rotas de administração exigem o token da retaguarda.
- Não defina `CORE_MIGRACAO_DATABASE_URL` no Render: o Core não precisa do papel dono.

**BFF** (Web Service, Node 24): build `npm ci`; variáveis `CORE_URL` (endereço do Core), `CORE_TOKEN_BFF`. Pendência: o BFF escuta só em `127.0.0.1` (`apps/bff/src/servidor.ts`), então precisa de um cartão próprio para aceitar `BFF_HOST`/`PORT` antes de publicar.

## Reset e massa inicial

`seed` e `reset` fazem o mesmo: esvaziam as tabelas do Core e regravam a massa fictícia inicial (a semente da demonstração mais os parceiros do QA: `aurora-teste` e `cometa-teste` ativos e `boreal-teste` suspenso, cada um com a configuração mínima), com uma linha na trilha. Operadores `operador:` são só o ator do cabeçalho e os `vinculo:` nascem com a conta que o QA abre; empresas, contas e transferências o QA cria pelas APIs. Só a equipe de homologação, com as variáveis acima. Avise o QA antes: tudo o que ele criou some.

## QA

- O QA lê o banco com `HML_QA_DATABASE_URL` (somente leitura: escrever é recusado). Cria e altera dados **só** pelas APIs do Core, com o token da retaguarda ou do BFF que a equipe entregar.
- Se a hospedagem dormir (plano gratuito), a primeira chamada demora cerca de um minuto. Abra `<HML_CORE_URL>/core/v1/saude` no navegador, espere e tente de novo; sem token a resposta será 401 e isso já mostra que o serviço acordou.
- QA não reinicia nem reseta nada. Se o Core não voltar em 5 minutos, avise a equipe de homologação.

## Quem reinicia o Core

A equipe de homologação, no painel do Render: serviço do Core, botão **Manual Deploy → Restart service** (ou **Deploy latest commit**). O QA não tem acesso ao painel.

## Segurança de linha (RLS)

Toda migração que cria tabela em `public` ou `core` precisa trazer `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` (o projeto hml nasceu sem RLS automática). Dois testes do CI (`apps/core/src/homologacao.test.ts`) barram o merge: um lê as migrações e confere o comando; outro consulta `pg_class.relrowsecurity` no Postgres do CI e falha se houver tabela sem RLS. O revisor confere isso em cada migração.
