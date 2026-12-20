# Roadmap

Uma fase por vez, cada uma com plano aprovado antes, PR, revisão e validação do Tide antes do merge.

| Fase | Entrega                                                                                 | Status                 | PR                                                                                                                                      | Relatório                                                                                        |
| ---- | --------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 0    | Setup: Vite, React, TypeScript, Tailwind, React Router, Oxlint, Prettier                | Concluída (11/12/2026) | commit `a836917`                                                                                                                        | —                                                                                                |
| 1    | Inventário do design system, marca Sinergia Soft, de-para de cores                      | Concluída (11/12/2026) | [#1](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/1)                                                                       | [relatorio-fase-1](entregas/relatorio-fase-1.html)                                               |
| 1b   | Análise de normalização de componentes                                                  | Concluída (11/12/2026) | [#1](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/1)                                                                       | [normalizacao-componentes](entregas/normalizacao-componentes.html)                               |
| 2    | Tokens, temas claro/escuro, troca de marca ao vivo, regra contra cor fixa, página /tema | Concluída (11/12/2026) | [#2](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/2)                                                                       | [plano](entregas/plano-fase-2.html) · [relatório](entregas/relatorio-fase-2.html)                |
| 3    | Biblioteca de componentes, um PR por grupo, com catálogo /componentes                   | Concluída (11/12/2026) | [#3](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/3) a [#12](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/12) | [plano](entregas/plano-fase-3.html) · [validação geral](entregas/validacao-geral-fases-0-3.html) |
| 4    | Épicos de telas                                                                         | Plano em revisão       | —                                                                                                                                       | —                                                                                                |

## Fase 3: grupos de componentes

| Passo | Grupo                 | Entregue                                                                                     | PR                            | Status             |
| ----- | --------------------- | -------------------------------------------------------------------------------------------- | ----------------------------- | ------------------ |
| 0     | Catálogo /componentes | Página do catálogo, fundamentos, navegação                                                   | #4                            | No develop         |
| 1     | Ações                 | Button, IconButton, ToggleButton, ShortcutTile                                               | #5                            | No develop         |
| 2     | Campos                | TextField, SearchField, Select, Combobox, MultiSelect, FileDrop                              | #6                            | No develop         |
| 3     | Controles             | Checkbox, RadioGroup, Switch, Tabs, ChipGroup, Sanfona (accordion)                           | #7 (sanfona no #10)           | No develop (11/12) |
| 4     | Feedback              | Toast, Badge, Alert, Highlight, HelpCard                                                     | #8                            | No develop (11/12) |
| 5     | Sobreposições         | Confirmação, Modal, Painel lateral (shelf), Menu de ações, Popup, Tooltip, Painel de filtros | #9 (painel de filtros no #10) | No develop (11/12) |
| 6     | Dados                 | DataTable, CopyButton, Pagination, Calendar, DateField, PeriodFilter                         | #10                           | No develop (11/12) |
| 7     | Estados e segurança   | Sino de notificações, estado vazio/erro, esqueleto de carregamento, janela de token/senha    | #12                           | No develop (11/12) |

## Fase 4: épicos (onda 1 em construção)

Plano completo: [plano-fase-4](entregas/plano-fase-4.html). Documentação de produto (PRD, épicos, histórias e SDD): [produto/](produto/README.md) e o resumo [produto-fase-4](entregas/produto-fase-4.html). Telas: computador e tablet; em tela menor, aviso.

### Quadro de status dos épicos

Atualizado a cada entrega. Situações: **Finalizado** (tela ok do Tide), **Parcialmente aprovado** (o Tide liberou seguir, com pendência), **Em validação** (em develop, aguardando a tela do Tide), **Em andamento**, **Não iniciado**.

| Onda | Épico                       | Situação              | Pendência / observação                                                                                                                                                                                      |
| ---- | --------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | E1 Monte seu banco          | Parcialmente aprovado | Revisar os componentes da prévia do Portal (cartões, atalhos, gráfico, listas). Backlog: H1.7 nome e slogan, H1.8 fonte, H1.9 compartilhar. [Relatório](entregas/relatorio-onda-1-e01.html)                 |
| 1    | E2 Acesso                   | Finalizado            | Aprovado na tela pelo Tide em 12/12 ("Testado e aprovado"). [Relatório](entregas/relatorio-onda-1-e02.html)                                                                                                 |
| 1    | E3 Estrutura do portal      | Finalizado            | Aprovado pelo Tide em 12/12 ("seguir para o próximo épico"), com os ajustes de fundo, rodapé, avaliação e zoom. [Relatório](entregas/relatorio-onda-1-e03.html)                                             |
| 1    | E4 Home e painel de widgets | Finalizado            | Aprovado pelo Tide em 12/12 na tela. [Relatório](entregas/relatorio-onda-1-e04.html)                                                                                                                        |
| 1    | Padrões do benchmark        | Finalizado            | Aprovado pelo Tide em 12/12 (comprovante: "Aprovado comprovante"). Próximo: comprovante em PDF por modelo. [Relatório](entregas/padroes-benchmark.html)                                                     |
| 1    | E13 Contato                 | Finalizado            | Aprovado na tela pelo Tide em 12/12 (P14), com os ajustes do P00d. [Relatório](entregas/relatorio-p14-contato.html)                                                                                         |
| 2    | E5 Extrato e comprovantes   | Parcialmente aprovado | Extrato (P01) e Extrato Pix (P02) aprovados parcialmente em 12/12; P02b aprovado em 14/12. Pendente: ícone de comprovante nos pagamentos Pix (P02c). [Relatório](entregas/relatorio-p01-extrato.html)       |
| 2    | E6 Pix                      | Finalizado            | Aprovado pelo Tide em 12/12 na tela: tela inicial, Receber (Cobrar), Enviar (Pagar), Ler QR Code, Minhas chaves e Pix agendado. Próxima rodada: H6.7 Extrato Pix e H6.8 Devolver Pix.                       |
| 2    | E7 Transferir e pagar       | Finalizado            | TED/TEF e favorecidos (P03), Pagar boleto e convênios (P04, P04b) e Transferir por planilha (P05) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p03-transferir.html)                 |
| 3    | E8 Cobrança                 | Finalizado            | Emissão e gestão (P07, P07b) e DDA, pagadores e link (P08, P08b) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p07-cobranca.html)                                                    |
| 3    | E9 Aprovações               | Finalizado            | Fila de aprovações (P06) aprovada na tela pelo Tide em 14/12. Próximo: forma de simular as aprovações na demo (P06b). [Relatório](entregas/relatorio-p06-aprovacoes.html)                                   |
| 4    | E10 Cartões                 | Finalizado            | Cartões (P09, P09b) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p09-cartoes.html)                                                                                                  |
| 4    | E11 Crédito                 | Finalizado            | Crédito (P10, P10b, P10c, P10d) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p10-credito.html)                                                                                      |
| 4    | E12 Conta e configurações   | Finalizado            | Área do usuário (P13), Limites, tarifas e ajuda (P11, P11b) e Multicontas (P12, P12b) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p13-area-do-usuario.html)                        |
| 2    | Base do IB completo         | Finalizado            | Base (P00), recursos bloqueáveis (P00b), camada de serviços (P00c) e organizar atalhos (P00e) aprovados pelo Tide em 12/12. [Relatório](entregas/relatorio-p00b-recursos.html)                              |
| 2    | Design system Sinergia      | Finalizado            | Páginas Componentes e Tokens e marca sempre na identidade Sinergia (P15). [Relatório](entregas/relatorio-p15-paginas-sinergia.html) Aprovado na tela pelo Tide em 14/12.                                    |
| 4    | Tours guiados               | Finalizado            | Botão Demonstração com tours de Pix, Cobrança e Extrato (P16, P16b). Varredura de navegação da demo (P17) sem defeitos. [Relatório](entregas/relatorio-p16-tours.html) Aprovado na tela pelo Tide em 14/12. |

## Pix no app (E6, canal app)

Ordem definida pelo PM em 18/12/2026, a partir dos quatro protótipos do app. O que cada feature cobre e a tela de referência estão no [E06 · Pix no app](produto/epicos/E06-pix.md#pix-no-app). **Situação: nenhuma feature começou.** O `apps/app` ainda não existe (passo 7 da [arquitetura](arquitetura.md)) e há perguntas abertas ao Tide em [02-decisoes.md](02-decisoes.md#pix-no-app-perguntas-abertas-ao-tide).

### Critérios

- **Valor:** quanto da rotina de mover dinheiro da empresa a feature cobre. Alto: enviar ou receber. Médio: acompanhar, organizar ou facilitar o que já se faz. Baixo: caminho alternativo.
- **Risco:** dinheiro saindo da conta, regra ainda sem resposta, protótipo incompleto ou contrato novo. Alto, médio ou baixo.
- **Dependência:** o que precisa estar pronto ou respondido antes: outra feature, protótipo do Design ou pergunta ao Tide (Q1 a Q7).
- **Esforço:** P, M ou G. Estimativa do PM, que o dev confirma.
- **Desempate:** vem primeiro o que destrava outras features e o que já tem protótipo.

### Ordem

Quatro etapas. O marco da etapa 1 é enviar um Pix por chave pelo app, do painel ao comprovante. Os códigos F6.A1 a F6.A11 seguem esta ordem; se ela mudar, os códigos ficam. "Design" em "Depende de" quer dizer protótipo ainda a entregar ou confirmar.

| Etapa | Feature                                | Valor | Risco | Esforço | Depende de           |
| ----- | -------------------------------------- | ----- | ----- | ------- | -------------------- |
| 1     | F6.A1 Painel Pix                       | Alto  | Baixo | M       | Base do app; Q1, Q6  |
| 1     | F6.A2 Transferir (escolha e contatos)  | Alto  | Baixo | P       | F6.A1                |
| 1     | F6.A3 Enviar Pix por chave             | Alto  | Médio | M       | F6.A2; Q5            |
| 1     | F6.A4 Valor, confirmação e comprovante | Alto  | Alto  | M       | F6.A3; Q2            |
| 2     | F6.A5 Pix copia e cola                 | Alto  | Alto  | M       | F6.A4; Q3            |
| 2     | F6.A6 Receber Pix (cobrar com QR Code) | Alto  | Baixo | M       | F6.A1; Design        |
| 2     | F6.A7 Ler QR Code com a câmera         | Médio | Médio | M       | F6.A5; Design        |
| 3     | F6.A8 Fluxo de caixa Pix               | Médio | Médio | G       | F6.A1; Q4; Q7        |
| 3     | F6.A9 Pix agendado                     | Médio | Médio | M       | F6.A4, F6.A5; Design |
| 3     | F6.A10 Minhas chaves (gestão)          | Médio | Médio | M       | F6.A1, F6.A4; Design |
| 4     | F6.A11 Enviar Pix por agência e conta  | Baixo | Baixo | P       | F6.A4; Design        |

### Por que nesta ordem

1. **F6.A1 Painel Pix.** É a entrada do Pix, e todos os caminhos partem dele. Tem protótipo e o contrato do painel já existe. Na primeira entrega ele traz atalhos, busca de favorecido, chaves, resumo e o cartão de aprovações; o gráfico sai para F6.A8.
2. **F6.A2 Transferir.** Porta de entrada do envio. A busca e os contatos recorrentes já têm dados nos contratos e o esforço é pequeno. A tela é a mesma de TEF e TED (E07), então a história é uma só.
3. **F6.A3 Enviar por chave.** É o caminho principal do protótipo: as outras formas de enviar aparecem em "Você também pode usar". Risco médio porque move dinheiro e porque o "Salvar como favorecido" não tem resposta (Q5).
4. **F6.A4 Valor, confirmação e comprovante.** Sem ela, F6.A3 não envia nada, por isso fica na etapa 1 apesar do risco alto (segurança do envio). A história de confirmação espera a Q2.
5. **F6.A5 Copia e cola.** Além da chave, é o único jeito de enviar com tela em PNG. O risco é alto: o protótipo traz vencimento, multa, juros e abatimento, que o web não trata (Q3). Vem depois do envio por chave e só avança com a resposta.
6. **F6.A6 Receber.** Capacidade nova (cobrar) com risco baixo, porque gera um código e não tira dinheiro da conta. Fica depois dos envios porque os protótipos giram em torno de enviar e ainda não há tela. Depende de a conta ter uma chave ativa.
7. **F6.A7 Ler QR Code.** É conveniência sobre F6.A5, pois leva à mesma tela: colar o código já paga. A câmera acrescenta a permissão do aparelho e o caso sem permissão, e ainda não tem PNG.
8. **F6.A8 Fluxo de caixa.** Informa, não move dinheiro. O esforço é grande (gráfico no celular) e os períodos do protótipo não batem com o contrato (Q4). Fica depois de enviar e receber, mesmo sendo um bloco de destaque no protótipo (Q7).
9. **F6.A9 Pix agendado.** O resumo já mostra a quantidade de agendados e "Pagar quando" parece criar um agendamento (Q3); quem agenda precisa de um lugar para ver e cancelar. Recomendação de sequência: a data futura em F6.A5 só é liberada junto com F6.A9.
10. **F6.A10 Minhas chaves.** O painel já mostra, copia e compartilha as chaves. Cadastrar, excluir e portabilidade já existem no web, dependem da confirmação (Q2) e não têm tela no app.
11. **F6.A11 Agência e conta.** É o caminho alternativo a F6.A3, com mais campos e sem PNG. Entra quando o envio por chave estiver validado, reaproveitando F6.A4.

### O que pode mudar a ordem

- **Q1:** se o app só começa depois do BFF, mudam as datas, não a ordem.
- **Q2:** se a confirmação for por biometria ou senha do aparelho, muda o esforço de F6.A4, não a posição.
- **Q3:** se o app não tratar Pix com vencimento, F6.A5 encolhe para código com valor fixo, como no web, e o risco cai.
- **Q4 e Q7:** se o Tide quiser o gráfico já, F6.A8 sobe para a etapa 1 e a etapa fica maior (esforço G).
- **Q5 e Q6:** mexem no escopo de F6.A3 e de F6.A1, não na ordem.

### Riscos do conjunto

- **Base do app inexistente:** nada é construído antes da base (login, cabeçalho, navegação, tema) e da resposta da Q1.
- **Protótipos parciais:** só mostram o começo dos fluxos. A etapa 1 depende de o Design entregar valor, comprovante e erros até segunda 21/12.
- **Contrato:** o pagamento por código não tem vencimento, multa, juros nem abatimento; o painel não tem os períodos do protótipo; o favorecido só guarda banco, agência e conta. O PO lista as lacunas e o PM decide se ativa o PO de Plataforma.
- **Tela Transferir compartilhada com o E07:** um PO e uma história, para não haver duas regras para a mesma tela.

### Próximo passo

O Design confirma até segunda 21/12. O PO de Transferências e Pagamentos escreve a etapa 1 até terça 22/12 e a etapa 2 até quarta 23/12. O PM valida antes de o dev receber. O detalhe está em "Próximos passos" do [E06 · Pix no app](produto/epicos/E06-pix.md#pix-no-app).
| —    | E14 Acessos e multi-tenant  | Em definição          | Épico estrutural aprovado em 18/12; aguarda as perguntas ao Tide e a captura do Figma. Próximo: arquiteto. [Épico](produto/epicos/E14-acessos-e-multitenant.md)                                             |

### E14 Acessos e multi-tenant: prioridade e etapas

Proposta do PM em 18/12, para o Tide aprovar ou reordenar. Épico estrutural: não está em nenhuma onda.

**Prioridade: alta.** Critérios:

- **Valor: alto.** Sem hierarquia, subdomínio e permissão a Sinergia não vende a mais de um parceiro. É o que sustenta a marca branca como produto.
- **Risco: alto.** Hoje o perfil não bloqueia nada: um usuário "Consulta" chega a qualquer tela, e em banco real isso não passa. Também há risco de vazar dados entre parceiros se o isolamento nascer tarde.
- **Dependência: alta.** Marca, contas, retaguarda e app precisam saber "de qual parceiro" e "o que a pessoa pode". Cada tela nova antes disso vira retrabalho.
- **Esforço: alto.** Toca IB, app, retaguarda, CMS, BFF e core, e substitui a matriz de leitura da H12.2 (com a migração dos testes atuais).

**Ordem: primeiro o parceiro, depois a pessoa, depois o que ela pode.** Cada etapa é entregue sozinha, com os testes verdes, e o Tide valida na tela.

- **Etapa 0 · Definição.** Respostas do Tide, captura do Figma e cartão do arquiteto (modelo e autorização).
  - Histórias: este épico.
  - Por que nesta ordem: sem o modelo e sem os níveis de permissão, construir é adivinhar.
  - Depende de: Q14.1 a Q14.8 (as que travam o modelo) e captura do Figma.
  - O Tide valida: responde às perguntas e confere o modelo do arquiteto.
- **Etapa 1 · Hierarquia e cadastro de parceiros na retaguarda, com isolamento.**
  - Histórias: F14.1 (H14.1 a H14.3).
  - Por que nesta ordem: tudo o mais precisa de "de qual parceiro". O isolamento entra já na base, porque consertar depois é caro.
  - Depende de: etapa 0; Q14.7 e Q14.11.
  - O Tide valida: cadastrar dois parceiros com empresas e contas e ver que um não enxerga o outro (H14.3).
- **Etapa 2 · Subdomínio e marca por parceiro.**
  - Histórias: F14.2 (H14.4 e H14.5).
  - Por que nesta ordem: é o que o Tide vê primeiro, abrir o endereço do parceiro e ver a marca dele.
  - Depende de: etapa 1; CMS; Q14.9.
  - O Tide valida: abrir os dois subdomínios e ver duas marcas; um endereço errado mostra a página neutra.
- **Etapa 3 · Escolha de conta para um CPF com várias contas.**
  - Histórias: F14.3 (H14.6).
  - Por que nesta ordem: a pessoa precisa entrar na conta certa antes de o perfil dela valer. Pode andar junto com a etapa 2.
  - Depende de: etapa 1; Q14.5.
  - O Tide valida: entrar com um CPF de duas contas, escolher e trocar; ser Administrador numa conta e Consulta na outra.
- **Etapa 4 · Perfis editáveis e permissão por funcionalidade, conferida no servidor, com auditoria.**
  - Histórias: F14.4 (H14.7 a H14.9), H14.11 critérios c e d, H14.13.
  - Por que nesta ordem: o servidor recusar vem antes de esconder o menu, porque esconder sem recusar seria enfeite. A auditoria nasce junto, porque agora há o que auditar.
  - Depende de: etapa 3; Q14.1 a Q14.4; captura do Figma.
  - O Tide valida: editar um perfil, dar a um usuário, ver o servidor recusar a operação sem permissão e ver o Histórico.
- **Etapa 5 · Menu e rotas obedecendo à permissão no IB web.**
  - Histórias: F14.5 (H14.10 e H14.11 critérios a, b, e, f).
  - Por que nesta ordem: é a parte visível da regra do Tide ("o item some e a rota é bloqueada"), sobre uma base que já recusa de verdade.
  - Depende de: etapa 4; Q14.8 e Q14.10.
  - O Tide valida: entrar com um perfil sem Pix; o item some de todo lugar e `/banco/pix` mostra o aviso de acesso negado.
- **Etapa 6 · Trilha de acesso da Sinergia aos dados do parceiro.**
  - Histórias: H14.14.
  - Por que nesta ordem: só faz sentido depois de existirem o isolamento e as sessões de operador.
  - Depende de: etapas 1 e 4; Q14.6.
  - O Tide valida: abrir a conta de um parceiro como operador, informar o motivo e ver o registro no histórico do parceiro.
- **Etapa 7 · O mesmo no app.**
  - Histórias: H14.12.
  - Por que nesta ordem: o app ainda não existe; a regra e o contrato já estarão prontos quando ele entrar em fila.
  - Depende de: etapa 5; app (passo 7 da arquitetura); Q14.12.
  - O Tide valida: mesmo perfil e mesma conta mostram as mesmas áreas no web e no app.

**Paralelismo.** As etapas 2 e 3 podem andar juntas depois da 1. A etapa 0 corre em paralelo: as perguntas do Tide e a captura do Figma não dependem de código.

**Riscos.**

- Migrar a Gestão de acessos de hoje (4 perfis fixos, dados simulados, testes da H12.2) para o modelo novo sem quebrar a demonstração.
- A captura do Figma mudar os níveis de permissão depois de a etapa 4 começar: por isso a etapa 4 só inicia com a Q14.3 respondida.
- O app ainda não existir: o E14 entrega a regra e o contrato; a conferência no app espera o app.
