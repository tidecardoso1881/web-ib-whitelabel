# Revisão do modelo de agentes

**Status: proposta para discussão.** Este documento consolida o brainstorm de 15/12/2026. Não aprova implementação, agendamento, alteração no CMS nem mudanças nas regras de Git.

## Objetivo

Delegar um lote de trabalho às especialidades certas sem deixar Codex ou Claude Code consultando uma pasta em loop. Reaproveitar o Kanban e os cartões existentes; dar autonomia para executar dentro da alçada e visibilidade para decidir quando intervir.

## Como funciona hoje

Fluxo confirmado por Tidi em 15/12/2026:

1. **Entrada.** O Claude do canal Portal IB Whitelabel - Comercial é o orquestrador. Ele escreve os cartões e um LEIA-ME para os agentes em `_orquestra/`, no ZBook, fora do Git.
2. **Disparo.** Cada Codex roda `codex exec` em loop numa janela de PowerShell aberta. Entre rodadas, dorme 300 segundos. Se a janela fecha, aquele executor para, como aconteceu com o Codex 2.
3. **Execução.** O Codex pega o cartão, trabalha na branch e worktree próprias, altera somente os arquivos listados, roda check, build e testes, e envia sua branch.
4. **Saída.** Preenche a entrega e move o cartão para `4-revisao`. Se não conseguir avançar, move para `9-bloqueado` e escreve o motivo no fim do cartão.
5. **Revisão.** O orquestrador abre o PR e faz revisão de código e de segurança. O QA roda Playwright e o CI precisa ficar verde.
6. **Aceite.** Tidi valida só a tela. Após o aceite funcional e os checks, o orquestrador faz merge na `develop`. A `main` só recebe com o ok de release do Tidi.

O IB usa React 19, TypeScript e Tailwind 4 em `apps/ib`. Ver [regras de trabalho](../regras-de-trabalho.md) e [AGENTS.md](../../AGENTS.md).

**Mudança proposta:** transferir a espera e o disparo dos loops de Codex para um despachante local. Preservar os cartões, a separação de branch/worktree, a entrega, as revisões e o aceite. Ainda falta identificar como o Kanban obtém a coluna do cartão, qual sinal indica que ele ficou pronto e como dois Codex evitam pegar o mesmo cartão.

## Papéis e alçadas

| Papel | Faz | Entrega ou escala |
| --- | --- | --- |
| Tidi | Define o objetivo, aprova o lote e valida a tela | Decide mudanças de escopo, contrato ou publicação |
| Cowork, como PM e orquestrador | Divide o lote, define critérios de aceite, executor, papel, dependências e arquivos autorizados | Entrega cartões claros; leva dúvidas de produto ou arquitetura a quem decide |
| Despachante local, proposto em PowerShell | Lê estados e dependências, reserva uma tarefa por vez no piloto e chama o executor configurado | Registra versão, horário, resultado e motivo de bloqueio; não decide escopo |
| Frontend | Implementa o cartão em React/TypeScript/Tailwind, reutilizando componentes e tokens | Devolve mudança e evidências; para se precisar mudar API, dependência ou regra de negócio |
| QA de automação | Verifica os critérios com Playwright na versão indicada | Devolve resultado por critério e passos de reprodução; não corrige a feature nem inventa critério |
| Backend | Implementa serviços e regras dentro da fronteira do cartão | Sinaliza mudanças de contrato antes de fazê-las |
| UX | Define ou valida a interação quando a jornada ainda não está resolvida | Deixa decisões de interação e critérios verificáveis |
| Arquitetura | Revisa fronteiras, contratos e decisões que merecem registro no SDD | Registra decisão, alternativa e impacto; não substitui o aceite |
| Segurança | Revisa defensivamente mudanças em autenticação, autorização, segredos e dados | Reporta riscos e recomenda correções; não substitui auditoria |

**Executor e papel são campos diferentes.** O papel define responsabilidade e limites; o executor é, por exemplo, Codex ou Claude Code. No piloto, configurar um executor por cartão. Git e CI executam verificações determinísticas; não são um agente.

## Fluxo proposto

1. O Cowork cria os cartões com ID, objetivo, papel, executor, arquivos autorizados, critérios de aceite e dependências. A aprovação do lote acontece antes de liberar os cartões do piloto.
2. Só cartões completos e elegíveis entram em **Prontas**. Um cartão de QA nasce junto com o de desenvolvimento, mas fica **Aguardando** a entrega da dependência. Confirmar os nomes reais das colunas e pastas antes de mapear estados.
3. O despachante reserva um cartão pronto, registra **Em execução** e chama o executor uma vez, na branch e worktree da tarefa. Só o despachante chama o executor para cartões do piloto; excluir os cartões do piloto da consulta dos loops atuais para evitar execução duplicada. Não desligar os loops do CMS para testar o piloto.
4. O frontend entrega a referência exata a testar, o que mudou, resultados e lacunas. Quando a implementação chega à revisão com uma versão testável, o QA fica elegível. Se há impedimento ou a versão não está disponível, o QA aguarda; o impedimento fica registrado com responsável e motivo.
5. Se QA reprovar, volta para correção com evidência e volta a testar o novo commit. Definir limite de devoluções automáticas; ao atingir o limite, parar para decisão. Com QA/revisões/CI aprovados, segue para aceite funcional e o Git Flow atual. O despachante não aprova nem faz merge.

**Dois gatilhos.** A elegibilidade do cartão dispara o executor. O Agendador do Windows, se adotado depois, só inicia o despachante no logon. Começar manualmente, com log visível; verificar a fila ao iniciar e reconciliar tarefas interrompidas antes de repetir. Se o notebook estiver suspenso ou desligado, não processa. Um evento de arquivo sozinho não basta: a fonte de estado precisa confirmar que o cartão está pronto e completo.

## Perfil inicial: frontend do IB

- Leia o cartão, os [padrões de desenvolvimento](../produto/padroes-de-desenvolvimento.md) e o [contrato do IB](../produto/contrato-ib.md). Use somente a branch, a worktree e os arquivos do cartão.
- Reaproveite os componentes e tokens do projeto. Valide claro/escuro, computador/tablet, foco, contraste e rótulos conforme o escopo da tela.
- Não altere contrato, regra de negócio, dependência ou arquivo compartilhado fora da alçada. Registre o bloqueio em vez de improvisar.
- Rode `npm run check`, `npm run build` e os testes de navegador aplicáveis conforme as instruções do projeto. Devolva referência do commit, verificações executadas e o que não foi validado. Não abra PR nem faça merge.

## Acompanhamento e consumo

- Usar uma fonte de verdade para Kanban e métricas. Registrar ID, transição, horário, papel, executor, tentativa, motivo de bloqueio e versão testada.
- Mostrar progresso como cartões aceitos sobre o total, não percentual de esforço estimado. Medir de pronto a aceito e separar execução, fila, revisão e bloqueio. Mostrar motivo, idade e responsável pelo próximo passo.
- Rodar despacho, filtros, checks e testes no ZBook. Enviar ao modelo apenas o cartão, contexto pertinente e trechos úteis de falhas. Comparar chamadas e reexecuções por cartão antes de considerar um modelo local para triagem de logs.
- Manter logs, cartões operacionais, worktrees e credenciais fora do Git. Esta pasta é para decisões e documentação revisável, não para dados de execução.

## Próxima revisão com o Cowork

Pedir uma leitura **sem mudar o CMS nem acionar executores**:

1. Mostre de onde o Kanban lê cada coluna, o que muda quando o cartão fica pronto e como um Codex reserva o cartão sem que outro o pegue. Use um exemplo existente. O disparo atual por consulta em loop já está confirmado.
2. Compare os perfis propostos com o que o fluxo atual já faz. Para cada perfil, proponha objetivo, entradas, arquivos permitidos, ações proibidas, condição de parada e formato de entrega. Comece por Frontend e QA.
3. Sugira um cartão pequeno de interface, sem API nova. Propomos validar, com autorização separada, se ele roda uma vez, se o QA só começa com a versão correta e se uma interrupção fica visível sem duplicar a execução.
