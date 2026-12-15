# Lições aprendidas e economia de tokens

Retrato do projeto de 11 a 14/12/2026: cerca de 95 PRs, 425 commits na `develop`, 13 épicos e 1.680 testes de navegador, feitos por um time de agentes (Claude Opus como PO, QA e orquestrador; Codex como dev sênior; Claude Code como dev júnior). Este documento junta o que deu certo, o que custou caro e como gastar menos tokens daqui para frente. A lista de automações propostas está no fim; as quatro primeiras foram aprovadas e implementadas em 14/12.

## 1. O que funcionou

| Prática                                                                    | Por que funcionou                                                                                         |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Base e contrato primeiro, depois agentes em paralelo (épico Pix)           | Com a base pronta, 5 frentes andaram ao mesmo tempo sem mexer nos mesmos arquivos. Tudo aprovado num lote |
| Um cartão por pacote, uma branch por cartão, uma pasta de trabalho por dev | Nenhum dev trocou a branch do outro; o orquestrador revisava um PR por vez                                |
| O Tide valida só a tela                                                    | Aprovação rápida (às vezes por voz) e sem fila de PR esperando por ele                                    |
| Telas enviadas em lote, com prints e lista numerada do que olhar           | Uma rodada de validação em vez de dez                                                                     |
| Pipeline (CI) e gancho de envio barrando cor fixa, marca original e tipos  | Erros mecânicos nunca chegaram à revisão                                                                  |
| Revisão automática do robô no PR                                           | Achou bugs reais (crédito lançado antes das assinaturas, TED agendada fora da fila de aprovação)          |
| Testes de navegador nos 4 modos (computador e tablet, Escuro e Claro)      | Pegaram problemas de contraste e de tablet que ninguém veria na mão                                       |
| Desenvolvimento num computador mais forte (ZBook)                          | Testes que estouravam o tempo por falta de CPU passaram a rodar direto                                    |

## 2. O que custou caro (e a lição)

1. **A cota grátis do GitHub Actions acabou em 13/12.** Com o repositório privado, cada PR rodava a bateria completa duas vezes (no PR e de novo na `develop`), 25 a 37 minutos cada. Os 2.000 minutos do mês foram em dois dias. Do meio-dia de 13/12 até a tarde de 14/12 nenhum job rodou, e o Opus passou a rodar a bateria inteira na máquina antes de cada merge (cerca de 21 minutos e muita leitura de saída por merge). **Lição:** PR roda só a área alterada; a bateria completa roda uma vez, na `develop`. Hoje o repositório é público e os minutos são grátis, mas o Tide vai voltar para privado: a economia precisa estar pronta antes disso.
2. **Cerca de 17 cartões de retorno** (os com letra: P00d, P02b, P04b, P07b, P08b, P09b, P10b/c/d, P11b, P12b, P16b, P20b, P23b/c/d/e). A maioria veio de casos de borda que o cartão não dizia: fila de aprovação, tablet, tema Claro, adendo esquecido pelo dev. **Lição:** o cartão traz as armadilhas conhecidas da área e o critério de pronto em Dado / Quando / Então; adendo vai dentro do cartão, nunca numa mensagem solta.
3. **Testes instáveis sob carga** (Cobrança "Emitir outro", contraste durante transição de cor, Transferências no tablet) tomaram várias rodadas. A causa era do produto (transição de cor, lista que só atualizava depois de nova consulta), não do teste. **Lição:** medir com `--repeat-each` antes e depois, corrigir a causa no produto e nunca desligar o teste.
4. **O gancho de envio (pre-push) estourava o tempo** com a máquina ocupada, e os devs passaram a usar `--no-verify`. **Lição:** o gancho precisa ser rápido (só os arquivos alterados); a garantia completa fica no CI.
5. **Devs parados com pacotes faltando** (madrugada de 13/12): os cartões de P04, P05, P08 e P16 nunca tinham sido escritos. **Lição:** a fila de cada dev nunca fica vazia enquanto existe pacote planejado; na dúvida, perguntar ao Tide em vez de supor que é hora de congelar.
6. **Divisão anunciada sem olhar o progresso** (P18c/P18d): o dev já estava com 80% do pacote. **Lição:** ler o log do dev antes de dividir ou mudar um cartão.
7. **Painel editado por várias conversas ao mesmo tempo:** a cópia local ficou velha e quase sobrescreveu mudanças. **Lição:** sempre ler a versão publicada e editar em trechos pequenos.
8. **Detalhes de ambiente que custaram ciclos:** o servidor iniciado pelo controle remoto morre quando ele fecha (iniciar por `Start-Process`); a data do dispositivo vem em UTC (usar o fuso de São Paulo nos logs); envio de tag bloqueado pelo proxy; `.env.local` com modo administrador vazando para os testes unitários.
9. **Arquivos de memória crescendo demais:** notas de status passaram de 10 KB e ficaram cortadas na leitura. **Lição:** um arquivo por assunto, curto, e o status do dia num arquivo novo.

## 3. Como economizar tokens

### Regras para todos

- **Reaproveite resultado.** Se o CI passou no mesmo commit, não rode a bateria de novo na máquina. Se nada mudou desde a última rodada verde, diga isso e siga.
- **Leia o resumo, não o log.** Para falhas, pegue só o nome do teste e as 20 linhas do erro (`--reporter=line`, `grep`, `tail`). Nunca despeje a saída inteira do Playwright ou do CI.
- **Leia só o trecho que importa.** Arquivo grande (PRD, épicos, relatórios .html, `package-lock.json`) se consulta por busca e por faixa de linhas, nunca inteiro.
- **Consulte o GitHub com filtro:** `gh api ... --jq` com os campos necessários, não o JSON completo.
- **Teste só a área:** `npx playwright test e2e/<area>` durante o trabalho; a bateria completa é do CI.

### Orquestrador (Claude Opus: PO, QA, merge)

- Não escreve código de produto. Escreve cartões, revisa diffs e decide.
- Revisa o diff do PR (`gh api .../pulls/N/files --jq`) e não o repositório inteiro.
- Ciclo de acompanhamento adaptável: a cada 5 minutos só com dev ativo; sem atividade, 15, 30, 60 minutos.
- Painel: editar só o bloco de dados que mudou, nunca republicar a página inteira.
- Memória: notas curtas, um arquivo por assunto, nada que o repositório já registra.

### Cartão de tarefa (o maior multiplicador)

Um bom cartão evita a releitura do projeto e o cartão de retorno. Cada cartão traz:

1. Objetivo em uma frase e a branch.
2. Lista fechada de arquivos e pastas que o dev pode mexer.
3. Critérios de pronto em Dado / Quando / Então, com os ids das histórias.
4. Armadilhas conhecidas da área (fila de aprovação, tablet, tema Claro, contraste).
5. O comando de teste exato (`npx playwright test e2e/<area>`).
6. As seções do PRD e do SDD que importam, com o caminho, em vez de "leia o PRD".

Tamanho: uma área e até cerca de duas horas de dev. Maior que isso, divida em cartões que entregam por partes.

### Devs (Codex e Claude Code)

- Claude Code no Sonnet; Codex com raciocínio médio, alto só para base e áreas críticas.
- Subagentes só quando o cartão pede, cada um numa subpasta.
- Ler `AGENTS.md`, `contrato-ib.md` e `padroes-de-desenvolvimento.md` uma vez por sessão, não a cada volta do loop.
- Volta do loop sem cartão termina em uma linha de log, sem ler mais nada.
- Linha de progresso a cada 5 minutos, curta; nada de logs automáticos sem conteúdo.

## 4. Automações propostas

O Tide aprovou as automações 1 a 4 em 14/12 e elas já estão no CI. As demais aguardam o ok dele.

Ordenadas por economia sobre esforço. Economia estimada a partir do ritmo de 11 a 14/12 (cerca de 25 PRs por dia); são estimativas, não medições.

| #   | Automação                                                                                                                                                                                       | Onde                      | Esforço | Economia estimada                                                                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **PR só de documentação não roda testes de navegador** (`paths-ignore` para `gestao-projeto/**` e `*.md`)                                                                                       | CI                        | 10 min  | 25 a 37 min de CI por PR de docs (cerca de 1 em cada 10 PRs); zero tokens de espera                                                         |
| 2   | **Guarda do repositório limpo:** o PR fica vermelho se tiver arquivo de processo (`_orquestra`, `.worktrees`, cartões, logs, `test-results`, prints fora das pastas permitidas)                 | CI                        | 30 min  | Tira a conferência manual da lista de arquivos de cada PR (cerca de 2 a 4 mil tokens por PR) e o risco de vazar processo na vitrine pública |
| 3   | **Resumo do CI no PR:** um comentário curto com aprovados, falhos, quais testes falharam, quais só passaram na segunda tentativa e o link do relatório                                          | CI                        | 1 a 2 h | O agente lê 10 linhas em vez do log do Actions (de 10 a 50 mil tokens poupados por falha investigada)                                       |
| 4   | **Testes de navegador só da área alterada no PR** (mapa `apps/ib/src/features/<area>` para `e2e/<area>`; arquivo comum ou de base roda tudo); bateria completa no envio para `develop` e `main` | CI + script               | 2 a 3 h | PR cai de cerca de 30 para 3 a 8 min; corta pela metade os minutos do mês, essencial quando o repositório voltar a ser privado              |
| 5   | **Bateria completa dividida em 4 partes paralelas** (uma por modo: computador e tablet, Escuro e Claro)                                                                                         | CI                        | 30 min  | De cerca de 30 para 8 a 10 min de espera (mesmos minutos totais); menos ciclos de espera do orquestrador                                    |
| 6   | **Gancho de envio rápido:** formatação e lint só nos arquivos alterados, testes unitários relacionados (`vitest --changed`); o completo fica no CI                                              | Repositório               | 1 h     | Acaba com o `--no-verify` e com as rodadas perdidas por tempo esgotado na máquina                                                           |
| 7   | **Lista de testes instáveis:** teste que só passou na segunda tentativa vira uma linha no resumo do CI e, repetido, um cartão                                                                   | CI                        | 1 h     | Evita as rodadas de `--repeat-each` às cegas (cerca de 3 ciclos por teste instável em 14/12)                                                |
| 8   | **Gerador do painel e do Kanban:** script local que lê as colunas da pasta `_orquestra` e as linhas de log e monta os dados do painel                                                           | Script local, fora do Git | 2 h     | Cada ciclo do orquestrador deixa de ler e interpretar os logs à mão (cerca de 5 a 10 mil tokens por ciclo)                                  |
| 9   | **Segurança automática com o repositório público:** busca de segredos (gitleaks) e `npm audit` no CI; análise de código (CodeQL) é grátis em repositório público                                | CI                        | 30 min  | Primeiro filtro da revisão de segurança; a revisão humana olha só o que sobrar                                                              |
| 10  | **Modelo de PR e notas de release:** modelo com as seções fixas e o corpo do PR `develop` para `main` montado a partir dos títulos dos PRs                                                      | Repositório + script      | 1 h     | Cerca de 2 a 3 mil tokens por PR e por release                                                                                              |
| 11  | **Cache do navegador do Playwright no CI**                                                                                                                                                      | CI                        | 20 min  | Cerca de 1 min por rodada                                                                                                                   |

**Já existe e fica como está:** checagem de termos da marca original (`npm run check:brand`, com os termos num segredo do repositório), regra de cor fixa (`check-tokens`), cancelamento da rodada anterior da mesma branch.

**Sugestão de primeira leva:** 1, 2, 3 e 4 juntas, num PR só para a `develop`, com revisão de código e de segurança. São as que mais reduzem minutos de CI e tokens de leitura.

## 5. Riscos que continuam

- **Voltar o repositório para privado sem as automações 1, 4 e 5** esgota a cota de novo em poucos dias.
- **Teste só da área alterada pode deixar passar efeito colateral** em outra área. Mitigação: arquivo comum dispara tudo, e a bateria completa roda sempre na `develop` antes da release.
- **Com o repositório público, tudo o que vai para PR, commit e log do CI é visível.** O guarda do item 2 e a busca de segredos do item 9 reduzem esse risco, sem substituir a conferência no merge.
