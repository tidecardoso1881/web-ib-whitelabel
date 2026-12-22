# Core · histórias de gestão de acesso pelo Master (listar, convidar, vincular, revogar)

**Situação: planejado, não liberado para implementação.** Rascunho de produto do PO Conta · **Data:** 22/12/2026 · **Cartão:** P176-PO-CORE-ACESSOS-GESTAO-MASTER · **Épico de origem:** CORE-F (E17, F17.4 e F17.5; E14) · **Pedido:** Tide, 22/12 (comunicacao/26, decisões e PI Planning de cadastro, segurança e acessos).

Este arquivo só escreve histórias e requisitos. **Não** edita SDD, ADR, épico, índice, matriz nem código, **não** cria cartão e **não** mexe no Program Board. Enquanto o Tide não liberar, nenhum dev trabalha a partir daqui.

## 0. Como ler

**Escopo.** Só o Core: regra de negócio, APIs, identidade e autorização, dados. Sem tela, UX, BFF, web, mobile, crédito ou cartões. "Retaguarda" aparece só como **quem chama a rota** (ator `operador:` e motivo), nunca como tela.

**Contrato.** Rota, campo e código de erro só aparecem quando já estão **escritos** em fonte do repositório (SDD-01 4.2 e 6, SDD-02 4.2 e 6, SDD-10, E17). O que é novo é marcado **(proposto)** e vira pergunta. Nenhum contrato novo é criado aqui.

**Decisões do Tide em vigor (não reabertas)**, de `comunicacao/26-decisoes-tide-sprint1-core-22-12.md` (fora do repositório):

1. **Só o Master agora; permissões detalhadas depois** (decisão 3). Poderes granulares ficam na seção 6.
2. **Sem rascunho incompleto de abertura** (decisão 2): a conta só nasce de pedido completo. Efeito aqui: não existe vínculo em conta de empresa cadastrada pela metade.
3. **Conta em abertura não recebe crédito** (decisão 4): não afeta estas histórias; a conta em abertura só tem o efeito da GA-RN-04.
4. **Concessão de vínculo** (pedido 26, já gravado no E17, complemento da H17.7, cartão P103): no onboarding de acesso à conta PJ quem concede é **operador da Sinergia**; fora dele vale a regra existente do **Master**. Ver GA-H08.

**Fontes (siglas).**

| Sigla  | Arquivo                                                                                                                  |
| ------ | ------------------------------------------------------------------------------------------------------------------------ |
| SDD-01 | [arquitetura/sdd/SDD-01-multitenant-identidade.md](../../arquitetura/sdd/SDD-01-multitenant-identidade.md) (R-nn, D-nn)  |
| SDD-02 | [arquitetura/sdd/SDD-02-permissoes.md](../../arquitetura/sdd/SDD-02-permissoes.md) (R-nn, T-nn, D-nn)                    |
| SDD-10 | [arquitetura/sdd/SDD-10-logs-compliance.md](../../arquitetura/sdd/SDD-10-logs-compliance.md) (histórico, guarda 8.3)     |
| E17    | [epicos/E17-core-banking.md](../epicos/E17-core-banking.md) (H17.7, RN-17.6, RN-17.15 a RN-17.17)                        |
| E14    | [epicos/E14-acessos-e-multitenant.md](../epicos/E14-acessos-e-multitenant.md) (RN-05, RN-10, RN-18, RN-26, RN-29, RN-38) |
| Matriz | [conta/matriz-de-permissoes.md](../conta/matriz-de-permissoes.md) (só para o que fica **fora**, seção 6)                 |
| CC     | [historias-contas-core.md](historias-contas-core.md) (CC-H03 e CC-RN-15/18/20: liberação da conta e Master inicial)      |

**Sobre P103 e PR 192.** Não achei no repositório texto com o número "PR 192". O que existe do P103 (cartão P103-PO-AJUSTE-03-NOVO-VINCULO) é o **complemento do critério c da H17.7 no E17** (linhas 176 a 190). Esta entrega **não repete** esse texto: a GA-H08 o referencia, e GA-H03 e GA-H04 detalham só o lado do Master. **Verificar** com o orquestrador se há algo no PR 192 que não esteja no E17.

**Norma.** Nenhuma regra regulatória foi inventada. As normas citadas (seção 5) **não foram conferidas na fonte oficial nesta sessão** (sem consulta à web); estão marcadas **"verificar"** e a consulta fica para quem for liberar a retenção (Q-GA-3).

**Legenda de relação:** **completa** (acrescenta ao existente), **corrige** (diverge) e **cria** (não existe).

## 1. Mapa das histórias

| Código | História                                                         | Relação                                                                | Fonte principal               |
| ------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------- |
| GA-H01 | Listar e consultar usuários e vínculos da conta                  | **completa** SDD-01 4.2 e SDD-02 4.2                                   | SDD-01 R-23, SDD-02 T-11/T-12 |
| GA-H02 | Consultar o histórico de acesso da conta                         | **completa** SDD-02 6 e SDD-10                                         | SDD-02 H14.13, SDD-10 T-38    |
| GA-H03 | Criar usuário novo (convite)                                     | **completa** SDD-01 R-28                                               | SDD-01 R-28, R-29             |
| GA-H04 | Vincular usuário já existente sem duplicar nem herdar            | **completa** E17 H17.7 c; **completa** SDD-01 R-28                     | E17 H17.7, SDD-01 3.7         |
| GA-H05 | Revogar o acesso individual                                      | **completa** SDD-01 3.7.1, R-24, R-26; **cria** a regra de retenção    | SDD-01, SDD-02 R-13/R-14      |
| GA-H06 | Impedir elevação de privilégio                                   | **completa** SDD-01 R-26/R-27 e SDD-02 R-14; **corrige** R-27 (Q-GA-1) | SDD-02 R-07/R-08/R-14, T-12   |
| GA-H07 | Representante legal não é Master                                 | **completa** SDD-01 3.3.1 e R-35                                       | SDD-01 3.3.1, 3.7, R-35       |
| GA-H08 | Quem concede o vínculo: Sinergia no onboarding, Master fora dele | **completa** E17 H17.7 (P103), sem duplicar                            | E17 H17.7, pedido 26          |

Ordem de dependência: GA-H08 e GA-H06 são regras de base; GA-H01 e GA-H02 são leitura; GA-H03 e GA-H04 usam o mesmo `POST` e dependem de GA-H06; GA-H05 depende de GA-H06 e de GA-H01.

## 2. Regras transversais (valem para todas as histórias)

- **GA-RN-01. Só o Master gere, e o Core confere.** Toda rota de gestão exige sessão `com_conta` cuja fotografia seja `master` (SDD-01 R-23). Operador: `403 sem_permissao`, nada gravado, uma linha `seguranca.recusa` (SDD-02 R-22). O Core confere sozinho; não confia no BFF (PI Planning).
- **GA-RN-02. Escopo.** `{conta}` do caminho é a conta da sessão, senão `409 conta_trocada` (SDD-01 R-16). Vínculo, pessoa ou conta de outra conta ou de outro parceiro responde `404 usuario_inexistente` (ou `conta_inexistente`), **com o mesmo corpo** de id inventado (E17 RN-17.6; SDD-02 R-10). **Ordem das respostas:** 401 → 409 → 403 → 404 → 422.
- **GA-RN-03. Fase 1.** Só o Master administra acesso. Matriz por vínculo, alçada, poderes granulares e papéis detalhados **não** entram (seção 6). Nenhuma rota desta fase aceita campo de matriz ou alçada.
- **GA-RN-04. Conta e empresa disponíveis.** O Master só entra, e portanto só gere, em conta `ativa` de empresa não suspensa (SDD-01 R-18, R-32). Conta **em abertura** não tem gestão pelo Master: o vínculo é tratado só pela Sinergia (GA-H08).
- **GA-RN-05. Confirmação.** Escrita pelo IB exige `confirmacao` válida (senha e token, uso único, 5 minutos, presa à sessão; SDD-01 R-29), senão `422 confirmacao_invalida`. Pela retaguarda exige `X-Motivo` não vazio, senão `400 motivo_obrigatorio`, antes de qualquer leitura (SDD-02 R-20).
- **GA-RN-06. Concorrência e repetição.** Escrita leva `Idempotency-Key`; repetir o mesmo pedido devolve a mesma resposta sem nova linha nem nova trilha. Trava de conta e depois dos vínculos da conta (SDD-02 6, trava); `versao_acesso` diferente da lida: `409 conflito_versao`.
- **GA-RN-07. Trilha.** Toda mudança grava, na **mesma transação**, o `UPDATE` do vínculo e a trilha, sem senha, token, semente nem CPF aberto (SDD-01 R-34, R-09). Falhou uma, nada fica.
- **GA-RN-08. Nada se apaga.** O papel `core_app` não tem `DELETE`. "Excluir" é exclusão **lógica** (`situacao = 'excluido'`); a linha, a identidade e a trilha ficam (SDD-00 P4; SDD-01 3.7).
- **GA-RN-09. CPF.** Resposta fora do cadastro mostra CPF **mascarado** (E17 RN-17.17); busca por CPF completo usa `cpf_hmac` e nunca devolve CPF aberto (SDD-01 R-09). Sem busca parcial por CPF (**proposto**, evita sondar a base).
- **GA-RN-10. Ator.** O ator vem da sessão; `X-Ator` ou `executadoPor` divergente no pedido: `401` e `seguranca.recusa` (SDD-01 R-13).

**Dados de exemplo (todas as histórias).** Parceiro **Aurora**: conta **A1** da **Atlas Comercial Ltda.** (Master **Marina Duarte**, segundo Master **Paulo Vieira**, operadores **Rafael Lima** e **Helena Prado**); conta **A2** da **Nova Rota Transportes** (Rafael Lima é Master aqui). Parceiro **Cometa**: conta **C1** da **Ateliê Verde** (Master **Beatriz Nunes**). Pessoa sem vínculo na Atlas: **Bruno Teixeira**. CPFs fictícios, sempre mascarados. Nenhum dado real e nenhuma marca do protótipo.

---

## 3. Histórias

### GA-H01 · Listar e consultar usuários e vínculos da conta

**Cartão.** Como Master da Atlas, quero listar e consultar os usuários e vínculos da minha conta, para saber quem tem acesso e em que situação.

**Conversa.**

- Rotas já escritas: `GET /core/v1/contas/{conta}/usuarios?busca&situacao` (SDD-01 4.2) e `GET .../usuarios/{vinculo}/acesso` (SDD-02 4.2). Retaguarda: `GET /core/v1/admin/contas/{c}/usuarios` (SDD-01 4.3).
- **GA-RN-11. Só a conta da sessão.** A lista traz só vínculos de `conta_id` da sessão, em **todas** as situações do SDD-01 3.7.1 (convite, em análise, aguardando biometria, ativo, inativo, excluído, cancelado, reprovado); `situacao` filtra.
- **GA-RN-12. Campos.** Por vínculo: nome da pessoa, CPF mascarado, `tipo_acesso`, `situacao`, `criado_em` ("Data de vínculo"), `ultimo_evento_em`, `email_contato` e `celular_contato`. Os campos exatos são os do `vinculoDaContaSchema`, não redefinidos aqui.
- **GA-RN-13. Sem vazar outros vínculos.** A resposta **nunca** traz contas, vínculos, tipos ou poderes da mesma pessoa em outra conta ou outro parceiro, nem dados de credencial (SDD-01 R-28; E17 RN-17.6).
- **GA-RN-14. Busca.** `busca` filtra por nome (parcial) ou por CPF **completo** (GA-RN-09). Sem resultado: `200` com lista vazia, não `404`.
- **GA-RN-15. Consulta de um vínculo.** Id de vínculo de outra conta ou parceiro: `404 usuario_inexistente`, igual a id inventado (SDD-02 T-11).
- **Fora:** paginação da lista (Q-GA-6) e qualquer tela.

**Confirmação.**

- **a. Sucesso.** **Dado** Marina Duarte (Master, A1), **quando** lista os usuários, **então** vê os 4 vínculos da Atlas com CPF mascarado, tipo e situação, e nenhum vínculo de outra conta. (GA-RN-11, 12)
- **b. Filtro e vazio.** **Dado** o filtro `situacao=inativo` sem nenhum inativo, **quando** lista, **então** `200` com lista vazia. (GA-RN-14)
- **c. Sem permissão.** **Dado** Rafael Lima como Operador em A1, **quando** chama a lista ou a consulta de um vínculo, **então** `403 sem_permissao`, nada devolvido e uma linha `seguranca.recusa`. (GA-RN-01; SDD-02 T-12)
- **d. Isolamento entre parceiros.** **Dado** Beatriz Nunes (Master de C1, parceiro Cometa), **quando** consulta o vínculo de Rafael Lima em A1, **então** `404 usuario_inexistente`, com o mesmo corpo de um id inventado. (GA-RN-02, 15; SDD-02 T-11)
- **e. Isolamento entre contas.** **Dado** Marina Duarte (sessão em A1), **quando** pede `/contas/A2/usuarios`, **então** `409 conta_trocada` e nada de A2 volta. (GA-RN-02)
- **f. Não vaza vínculo alheio.** **Dado** Rafael Lima, que é Master em A2, **quando** Marina lista a Atlas, **então** a linha dele mostra só o vínculo de A1, sem qualquer sinal de A2. (GA-RN-13)
- **g. Escalada.** **Dado** o pedido com `X-Ator` de outro vínculo, **quando** chega ao Core, **então** `401`, nada devolvido e `seguranca.recusa`. (GA-RN-10)
- **h. CPF.** **Dado** a busca por 3 dígitos de CPF, **quando** consulta, **então** nenhum CPF é revelado e a busca parcial não acha pessoa (só por nome). (GA-RN-09)

**Dependências para começar:** SDD-01 (vínculo, sessão com fotografia), SDD-02 (`pode()`). **Para aceitar:** SDD-02 T-11, T-12; massa com dois parceiros (PI Planning).

---

### GA-H02 · Consultar o histórico de acesso da conta

**Cartão.** Como Master da Atlas, quero ver o histórico de acesso da minha conta (quem foi convidado, ativado, inativado, excluído e quando), para auditar a gestão de usuários.

**Conversa.**

- Há **duas rotas propostas** para a mesma coisa: `GET /core/v1/contas/{conta}/acessos/historico?antesDe&limite` (SDD-02 4.2) e `GET /core/v1/contas/{conta}/historico?categoria&de&ate&cursor&tamanho` (SDD-10 4.x). A reconciliação é do arquiteto (Q-GA-6); aqui só o comportamento.
- **GA-RN-16. Conteúdo.** Eventos da **conta**: `vinculo.*`, `master.trocar` e `sessao.encerrar_todas` (SDD-02 6), do mais recente ao mais antigo, paginados. `seguranca.recusa` **não** entra (é histórico de segurança da retaguarda; SDD-02 D-13).
- **GA-RN-17. Campos.** Data e hora, tipo do evento, vínculo afetado (nome e CPF mascarado), quem agiu e o resultado. **Sem** IP, motivo livre nem `requisicao_id` (SDD-10 T-38). Ação da retaguarda aparece como **"Sinergia"**, sem o nome do operador; nome e motivo ficam na trilha, só na retaguarda (SDD-02 R-23).
- **GA-RN-18. Só leitura.** Não existe rota de editar nem de apagar histórico (SDD-02 6). Consultar grava a linha `historico.consultar` (SDD-10 T-38).
- **GA-RN-19. Escopo.** Só eventos de `conta_id` da sessão; nunca eventos da mesma pessoa em outra conta (GA-RN-13).
- **Fora:** histórico de login do **próprio** usuário (Meu perfil; escopo e retenção a definir no PI Planning), e o que o parceiro vê do motivo da Sinergia (SDD-01 D-12, aberto).

**Confirmação.**

- **a. Sucesso.** **Dado** Marina convidou Bruno e inativou Helena, **quando** abre o histórico, **então** vê os dois eventos, o mais recente primeiro, com quem agiu e o vínculo. (GA-RN-16, 17)
- **b. Vazio.** **Dado** uma conta sem nenhum evento de gestão, **quando** consulta, **então** `200` com lista vazia e a consulta fica registrada. (GA-RN-18)
- **c. Sem permissão.** **Dado** Rafael Lima como Operador, **quando** consulta, **então** `403 sem_permissao` e uma `seguranca.recusa`. (GA-RN-01)
- **d. Isolamento.** **Dado** Marina em A1, **quando** pede o histórico de A2 ou de C1, **então** `409 conta_trocada` e nada volta. (GA-RN-02, 19; SDD-10 T-40)
- **e. Ação da Sinergia.** **Dado** uma mudança feita pela retaguarda com motivo, **quando** o Master consulta, **então** vê "Sinergia" sem nome do operador nem motivo. (GA-RN-17)
- **f. Imutável.** **Dado** qualquer tentativa de `PUT`, `PATCH` ou `DELETE` no histórico, **quando** chega, **então** a rota não existe e nada muda. (GA-RN-18)
- **g. Sem segredo.** **Dado** qualquer evento, **quando** devolvido, **então** não há senha, token, semente, IP nem CPF aberto. (GA-RN-07, 17)
- **h. Escalada.** **Dado** Rafael Lima como Operador em A1 que envia `X-Ator` com o identificador de Marina Duarte (ator forjado) ou tenta ler o histórico por outra rota, **quando** a chamada chega, **então** o ator vale só o da sessão, o resultado é `401` (ator divergente) ou `403 sem_permissao`, nada do histórico volta e fica uma `seguranca.recusa`. (GA-RN-01, 02)

**Dependências para começar:** GA-H03 a GA-H05 gravam os eventos; SDD-10 (trilha). **Para aceitar:** SDD-10 T-38, T-40.

---

### GA-H03 · Criar usuário novo (convite)

**Cartão.** Como Master da Atlas, quero convidar uma pessoa nova para a minha conta, para ela passar a operar a Atlas.

**Conversa.**

- Rota já escrita: `POST /core/v1/contas/{conta}/usuarios` com `convidarUsuarioSchema` e `Idempotency-Key` (SDD-01 4.2). É a **mesma rota** da GA-H04: o Master informa o CPF e o **Core** decide se cria a pessoa ou só o vínculo, e a resposta é igual nos dois casos (SDD-01 R-28), para o Master não conseguir descobrir quem já é cliente.
- **GA-RN-20. Pessoa nova.** CPF inexistente: o Core cria `pessoa` e `credencial` `pendente` e o vínculo em `convite` (SDD-01 R-28). Uma pessoa por CPF (SDD-01 3.5).
- **GA-RN-21. Campos.** Os do `convidarUsuarioSchema` (SDD-01 D-04: nome, nascimento, mãe, pai, documento, e-mail e celular). CPF inválido ou campo faltando: `400`, nada gravado. O schema é **estrito**: campo de matriz, alçada, poder, situação ou `tipo_acesso` fora da regra da GA-RN-22 é recusado `400`.
- **GA-RN-22. Tipo do convidado.** **Depende da Q-GA-1.** Até o Tide responder, vale a recomendação: o convidado nasce **Operador sem matriz** (só o "mínimo de todos"), sem matriz nem alçada; ele entra e vê só Meu perfil, Dados cadastrais, Sair e o contato do Master (SDD-02 R-15 e mínimo). Não há "Master convida Master" no IB.
- **GA-RN-23. Já vinculado.** CPF que já tem vínculo **nesta conta**, em qualquer situação diferente de `excluido`: `409 usuario_ja_vinculado` (é dado da própria conta). CPF `excluido` nesta conta: ver GA-H04.
- **GA-RN-24. Convite não dá acesso.** Vínculo em `convite` **não entra no IB** (SDD-01 3.7.1) e só vira `ativo` pelos passos do onboarding da pessoa, fora desta história. O envio do convite (e-mail) é do onboarding, **fora do Core desta fase**.
- **GA-RN-25. Confirmação e trilha.** GA-RN-05 e GA-RN-07. A trilha mostra `vinculo.convidar` com o vínculo criado, sem CPF aberto.
- **Fora:** primeiro acesso, código de uso único e ativação do token (SDD-01 D-07, SDD de segurança da pessoa); validade do convite (Q-GA-5).

**Confirmação.**

- **a. Sucesso.** **Dado** Marina (Master, A1) e o CPF de Bruno Teixeira inexistente, **quando** convida com confirmação válida, **então** `201`, nasce a pessoa, a credencial `pendente` e o vínculo `convite` em A1, e a trilha registra o convite. (GA-RN-20, 25)
- **b. Repetição.** **Dado** o mesmo pedido com a mesma `Idempotency-Key`, **quando** reenviado, **então** devolve a mesma resposta, sem 2ª pessoa, 2º vínculo ou 2ª trilha. (GA-RN-06)
- **c. Recusa por dado.** **Dado** CPF inválido, **quando** convida, **então** `400` e nada é criado. (GA-RN-21)
- **d. Já vinculado.** **Dado** Rafael Lima já vinculado à Atlas, **quando** Marina o convida de novo, **então** `409 usuario_ja_vinculado` e nada muda. (GA-RN-23)
- **e. Sem confirmação.** **Dado** o pedido sem `confirmacao` ou com uma já usada, **quando** chega, **então** `422 confirmacao_invalida` e nada é criado. (GA-RN-05)
- **f. Sem permissão.** **Dado** Rafael Lima como Operador, **quando** convida, **então** `403 sem_permissao`, nada criado e uma `seguranca.recusa`. (GA-RN-01)
- **g. Isolamento.** **Dado** Marina com `{conta}` = A2 no caminho (sessão em A1), **quando** convida, **então** `409 conta_trocada` e nada é criado em A2. (GA-RN-02)
- **h. Escalada pelo corpo.** **Dado** o convite com `tipo_acesso: master`, matriz, alçada ou `situacao: ativo` no corpo, **quando** chega, **então** `400` ou `422` (Q-GA-1), nada é criado e há `seguranca.recusa`. (GA-RN-21, 22)
- **i. Conta em abertura.** **Dado** uma conta em abertura, **quando** alguém tenta convidar pela rota do cliente, **então** a sessão nem chega a existir na conta (`422 conta_indisponivel` ao escolher a conta). (GA-RN-04; SDD-01 R-18)
- **j. Anti-enumeração.** **Dado** dois convites, um de CPF novo e outro de CPF que já existe em outro parceiro, **quando** o Master compara as respostas e a trilha da conta, **então** são **iguais** na forma. (GA-RN-20; SDD-01 R-28)

**Dependências para começar:** SDD-01 (pessoa, credencial, vínculo, confirmação); GA-H06. **Para aceitar:** testes de SDD-01 R-28/R-29 e massa com dois parceiros.

---

### GA-H04 · Vincular um usuário já existente, sem duplicar identidade nem herdar poder

**Cartão.** Como Master da Atlas, quero dar acesso à minha conta a uma pessoa que já é usuária de outra conta ou de outro parceiro, para ela usar o mesmo CPF, senha e token, sem ganhar nada que não dei.

**Conversa.**

- Mesma rota da GA-H03. Base: E17 H17.7 (RN-17.15, RN-17.16, critério c) e SDD-01 R-28. **Não repete** o complemento do P103 (GA-H08).
- **GA-RN-26. Identidade única.** CPF que já existe: **não** se cria pessoa, credencial nem segunda identidade. Cria-se **só o vínculo** em `convite` (SDD-01 R-28). A pessoa continua com **uma** senha e **um** token, valendo em todos os vínculos (E17 RN-17.16).
- **GA-RN-27. Dados da pessoa intactos.** Nome, nascimento, filiação, documento e credencial **não mudam** por convite de outro Master. O e-mail e o celular informados ficam no **vínculo** (`email_contato`, `celular_contato`), não na pessoa (SDD-01 R-28, D-04). Se o nome digitado diferir do cadastrado, vale o cadastrado e a lista mostra o da pessoa.
- **GA-RN-28. Nada herdado.** O vínculo novo nasce **sem** matriz, sem alçada e sem poderes confirmados (`matriz_versao` 0, `poderes_confirmados_em` nulo), qualquer que seja o tipo da pessoa em outra conta. Tipo, matriz e poderes de outro vínculo **não são copiados nem sugeridos** (E17 H17.7 "Não copiar permissões"; SDD-02 R-02).
- **GA-RN-29. Nada exposto.** A resposta e a trilha da conta **não** dizem se a pessoa já existia, em que parceiro ou conta, nem com que poderes (E17 RN-17.6; SDD-01 R-28).
- **GA-RN-30. Sem vínculo, sem acesso.** Pessoa cadastrada sem vínculo com a conta **não acessa** a conta; CPF sem vínculo **neste parceiro** recebe `401 credenciais_invalidas` no login, igual a CPF inexistente (SDD-01 R-11, R-18).
- **GA-RN-31. Pessoa com vínculo `excluido` nesta conta.** Reconvidar **reaproveita a mesma linha** (UQ `conta_id` + `pessoa_id`), que volta a `convite`, com trilha e **sem** reaproveitar tipo, matriz ou poderes antigos (**proposto**: voltam ao estado de GA-RN-28; hoje o SDD-01 3.7 só diz "volta a `convite`", **verificar**). Vínculos `inativo`, `cancelado` ou `reprovado` seguem GA-RN-23 (Q-GA-4).
- **GA-RN-32. Credencial bloqueada ou parceiro suspenso.** Convidar não desbloqueia credencial e não ignora suspensão de parceiro ou empresa (SDD-01 R-06, R-12, R-32).

**Confirmação.**

- **a. Identidade única.** **Dado** Rafael Lima, que já é Master de A2 (Nova Rota), **quando** Marina o convida para A1 com confirmação válida, **então** continua **uma** pessoa e uma credencial, e nasce **só** o vínculo de A1 em `convite`. (GA-RN-26)
- **b. Nada herdado.** **Dado** Rafael Master em A2, **quando** o vínculo de A1 é criado, **então** em A1 ele **não** é Master e não tem matriz, alçada nem poderes confirmados, e nenhum dado é preenchido a partir de A2. (GA-RN-28)
- **c. Pessoa intacta.** **Dado** Marina informando o e-mail "rafael@exemplo.test" e outro nome, **quando** convida, **então** o nome e a credencial de Rafael não mudam; o e-mail fica só no vínculo de A1. (GA-RN-27)
- **d. Nada exposto.** **Dado** a resposta ao convite, **quando** Marina a lê, **então** ela é igual à de uma pessoa nova e não revela A2 nem o tipo de Rafael lá. (GA-RN-29)
- **e. Entre parceiros.** **Dado** Bruno Teixeira, cliente do parceiro Cometa, **quando** o Master da Atlas (Aurora) o convida, **então** nasce só o vínculo em A1, e o Master não vê nada da Cometa. (GA-RN-29; E17 H17.7 c)
- **f. Sem vínculo, sem acesso.** **Dado** Bruno cadastrado e sem vínculo na Atlas, **quando** tenta escolher A1, **então** `404 conta_inexistente`. (GA-RN-30; SDD-01 R-18)
- **g. Reconvite.** **Dado** Helena com vínculo `excluido` em A1 e antes com matriz, **quando** Marina a reconvida, **então** a **mesma** linha volta a `convite`, sem a matriz antiga, e há trilha. (GA-RN-31)
- **h. Recusa.** **Dado** o convite de pessoa já vinculada e ativa a A1, **quando** chega, **então** `409 usuario_ja_vinculado`. (GA-RN-23)
- **i. Sem permissão.** **Dado** Rafael como Operador em A1, **quando** tenta vincular outra pessoa, **então** `403 sem_permissao`. (GA-RN-01)
- **j. Escalada.** **Dado** Marina (Master de A1), **quando** tenta dar a Rafael o tipo Master em A2 pelo caminho de A2, **então** `409 conta_trocada`, e Rafael continua como estava. (GA-RN-02; SDD-02 T-22)
- **k. Credencial bloqueada.** **Dado** Rafael com credencial `bloqueada`, **quando** é vinculado a A1, **então** o vínculo nasce, mas a credencial continua bloqueada. (GA-RN-32)

**Dependências para começar:** GA-H03, GA-H06. **Para aceitar:** E17 H17.7 a/b/c; massa com Rafael em duas contas e Bruno em outro parceiro.

---

### GA-H05 · Revogar o acesso individual

**Cartão.** Como Master da Atlas, quero revogar o acesso de um usuário à minha conta, para ele deixar de operar a Atlas sem bloquear a conta, nem os outros usuários, nem o acesso dele a outras empresas.

**Conversa.**

- Rota já escrita: `PATCH /core/v1/contas/{conta}/usuarios/{vinculo}` com `alterarVinculoSchema` (SDD-01 4.2), mais `POST .../sessoes/encerrar`. Retaguarda: `PATCH /core/v1/admin/contas/{c}/usuarios/{v}` (com motivo).
- **Duas formas, ambas lógicas:** **inativar** (`situacao = 'inativo'`) e **excluir** (`'excluido'`). `cancelado` é cancelar um convite não aceito (SDD-01 3.7.1). Nenhuma apaga linha.
- **GA-RN-33. Só o vínculo.** A revogação muda **só** a `situacao` do vínculo da conta indicada. Não bloqueia a **conta**, nem os outros vínculos, nem a **pessoa** ou a credencial dela, nem os vínculos dela em outras contas ou parceiros (SDD-01 R-21; E14 RN-05).
- **GA-RN-34. Efeito no acesso.** Vínculo `inativo` ou `excluido` **não entra no IB** (SDD-01 3.7.1) e não é escolhível como conta (R-18). A regra do E14 (RN-18, Q14.10) é que mudança vale no próximo login. **Para revogação, a recomendação é derrubar na hora** as sessões do vínculo nesta conta (Q-GA-2); até o Tide responder, o Master pode chamar `sessoes/encerrar` e a retaguarda encerra todas (SDD-01 R-21).
- **GA-RN-35. Trilha e histórico preservados.** A linha do vínculo, a pessoa e **toda** a trilha (convite, ativação, operações feitas por ele) ficam. Operações financeiras já feitas, aprovações e lançamentos com ele como autor **não mudam nem somem** (SDD-00 P4; SDD-10 8.3).
- **GA-RN-36. Trava do último Master.** Revogar o último Master válido: `422 ultimo_master` (SDD-01 R-24), no IB e na retaguarda.
- **GA-RN-37. Revogar a si mesmo.** `422 acao_sobre_si` pelo IB, mesmo havendo outro Master (SDD-01 R-26; SDD-02 R-14).
- **GA-RN-38. Revogar um Master.** Em v1, o Master do IB revoga só **Operador**. Revogar Master é **só pela Sinergia**, na troca de Master (SDD-01 R-25; E14 Q14.8). Recomendação já alinhada à regra existente; a Q14.16 segue aberta.
- **GA-RN-39. Confirmação e motivo.** GA-RN-05. Pela retaguarda, o motivo fica na trilha e **não** aparece ao cliente (GA-RN-17).
- **GA-RN-40. Idempotência.** Revogar o que já está no estado pedido devolve `200` sem nova versão nem nova trilha (SDD-02 R-06).
- **GA-RN-41. Retenção.** Quanto tempo se guarda o vínculo revogado e a trilha dele é a **Q-GA-3**. Enquanto isso, **nada é apagado** (SDD-10 8.3: sem apagar na v1; mínimo proposto de 10 anos).
- **GA-RN-42. Operações em andamento.** O que o usuário revogado iniciou e ainda aguarda aprovação segue a regra do SDD-08 e **não** é apagado nem reatribuído (Q-GA-7).
- **Fora:** reativar vínculo `inativo` (Q-GA-4), mudar tipo ou matriz (seção 6).

**Confirmação.**

- **a. Sucesso (inativar).** **Dado** Helena Prado (Operador, ativa) e Marina com confirmação válida, **quando** inativa Helena, **então** o vínculo de A1 fica `inativo`, `versao_acesso` sobe 1, há trilha, Helena não entra em A1, e Marina, Rafael e a conta A1 seguem normais. (GA-RN-33, 34)
- **b. Só este vínculo.** **Dado** Rafael Lima, Master em A2 e Operador em A1, **quando** Marina o inativa em A1, **então** ele continua entrando em A2 com o mesmo CPF, senha e token. (GA-RN-33)
- **c. Excluir lógico.** **Dado** Helena, **quando** Marina a exclui, **então** o vínculo vai a `excluido`, a linha e a trilha permanecem, as operações financeiras dela seguem consultáveis com o autor e **nenhuma linha é apagada**. (GA-RN-35, 8)
- **d. Histórico financeiro intacto.** **Dado** um Pix de R$ 300,00 iniciado por Helena na Atlas, **quando** ela é excluída, **então** a operação, o lançamento e o autor continuam iguais no extrato e na trilha. (GA-RN-35)
- **e. Último Master.** **Dado** a conta só com Marina como Master, **quando** a Sinergia tenta inativá-la sem outro Master, **então** `422 ultimo_master`, nada muda. (GA-RN-36)
- **f. A si mesma.** **Dado** Marina pelo IB, **quando** tenta inativar o próprio vínculo, **então** `422 acao_sobre_si`, mesmo com Paulo Vieira como outro Master. (GA-RN-37)
- **g. Master por Master.** **Dado** Marina tentando inativar Paulo Vieira (Master) pelo IB, **quando** chama, **então** recusa (`403 sem_permissao` ou `422`, código a fechar na Q-GA-1) e nada muda; só a Sinergia o faz. (GA-RN-38)
- **h. Sem permissão.** **Dado** Rafael como Operador em A1, **quando** tenta inativar Helena, **então** `403 sem_permissao`, nada muda, uma `seguranca.recusa`. (GA-RN-01)
- **i. Isolamento.** **Dado** Beatriz Nunes (Master de C1), **quando** tenta inativar o vínculo de Helena em A1 (id conhecido), **então** `404 usuario_inexistente`, igual a id inventado, e nada muda. (GA-RN-02)
- **j. Conta em outro caminho.** **Dado** Marina com sessão em A1, **quando** envia o `PATCH` de um vínculo de A2 com `{conta}` = A2, **então** `409 conta_trocada`. (GA-RN-02)
- **k. Concorrência.** **Dado** dois pedidos da **Sinergia** (retaguarda; pelo IB o Master não revoga Master, GA-RN-38) que rebaixam um Master e inativam o outro ao mesmo tempo, **quando** os pedidos se cruzam, **então** o segundo recebe `422 ultimo_master` ou `409 conflito_versao` e a conta mantém um Master válido. (GA-RN-06, 36; SDD-02 6)
- **l. Sessão aberta.** **Dado** Helena com sessão aberta em A1, **quando** é inativada, **então** vale a decisão da Q-GA-2; **com a recomendação**, a próxima chamada dela devolve `401 sessao_invalida`. (GA-RN-34)
- **m. Repetição.** **Dado** o mesmo pedido de inativar, **quando** repetido, **então** `200` sem nova versão nem nova trilha. (GA-RN-40)
- **n. Sem confirmação.** **Dado** o pedido sem `confirmacao` válida, **quando** chega, **então** `422 confirmacao_invalida` e o vínculo não muda. (GA-RN-05)

**Dependências para começar:** GA-H01 (achar o vínculo), GA-H06, SDD-01 (R-21, R-24, R-26). **Para aceitar:** Q-GA-2, Q-GA-3 e Q-GA-7 respondidas; SDD-02 T-52; massa com Rafael em duas contas.

---

### GA-H06 · Impedir elevação de privilégio

**Cartão.** Como Sinergia, quero que o Core impeça qualquer usuário de ganhar mais poder do que lhe foi dado, para a gestão de acesso não virar caminho de fraude.

**Conversa.** Regras que valem para GA-H01 a GA-H05; cada uma tem teste de recusa. Fonte: SDD-01 R-23 a R-27, SDD-02 R-07, R-08, R-14. Esta história **não cria regra nova**: junta e testa o que já está escrito, e põe uma divergência como pergunta.

- **GA-RN-43. Negar por padrão.** Toda rota do Core declara uma exigência; rota sem declaração não sobe (SDD-02 R-07).
- **GA-RN-44. Fotografia manda.** Durante a sessão vale só a fotografia de tipo e `versao_acesso` lida ao entrar na conta (SDD-01 R-20). Quem foi **promovido** não ganha poder na sessão aberta; quem foi **rebaixado ou revogado** segue GA-RN-34.
- **GA-RN-45. O Master não concede o que o IB não pode.** O IB **não** dá poderes confirmados (só `/admin/.../poderes`, Sinergia; SDD-01 4.3) nem troca o **único** Master (R-25). Tipo Master concedido pelo IB: ver Q-GA-1.
- **GA-RN-46. Ninguém age sobre si.** Tipo e situação do próprio vínculo: `422 acao_sobre_si` (SDD-01 R-26).
- **GA-RN-47. Entrada estrita.** Corpo com campo fora do schema (tipo, matriz, alçada, poderes, situação não permitida): `400`, nada gravado. Quem faz o pedido **nunca** informa o ator.
- **GA-RN-48. Confirmação.** Uso único, presa à sessão e a 5 minutos (SDD-01 R-29). Confirmação de outra sessão, usada ou vencida: `422 confirmacao_invalida`.
- **GA-RN-49. Escopo.** Sem atravessar conta ou parceiro (GA-RN-02). Ser Master em A2 não dá nenhum poder em A1.
- **GA-RN-50. Recusa registrada.** Todo `403` e toda tentativa de escalada grava `seguranca.recusa` (no máximo 1 linha por vínculo e rota por minuto; SDD-02 R-22).
- **GA-RN-51. Retaguarda.** A Sinergia pode tudo isso, **sempre com motivo** (`400 motivo_obrigatorio` sem ele). Quais papéis da Sinergia podem quais ações é o SDD-01 D-10, aberto; até lá o Core aceita qualquer `operador:` com motivo.

**Confirmação.**

- **a. Operador chama rota de Master.** **Dado** Rafael como Operador em A1, **quando** chama qualquer rota de gestão, **então** `403 sem_permissao`, nada gravado, uma `seguranca.recusa`. (GA-RN-01; SDD-02 T-12)
- **b. Promoção por campo no corpo.** **Dado** o convite ou `PATCH` com `tipo_acesso: master` fora da regra (Q-GA-1), **quando** chega, **então** recusa, nada muda. (GA-RN-45, 47)
- **c. Poderes confirmados.** **Dado** o Master do IB chamando `/admin/.../poderes` ou informando `poderes_confirmados` no corpo, **quando** chega, **então** `403 sem_permissao` ou `400`, e o campo não muda. (GA-RN-45)
- **d. Ator forjado.** **Dado** o pedido com `X-Ator` ou `executadoPor` de outro vínculo, **quando** chega, **então** `401` e uma `seguranca.recusa`. (GA-RN-47; SDD-01 R-13)
- **e. Repetição de confirmação.** **Dado** uma confirmação já usada, **quando** reaparece num segundo pedido, **então** `422 confirmacao_invalida`, nada muda. (GA-RN-48)
- **f. Confirmação de outra sessão.** **Dado** a confirmação gerada por Paulo Vieira, **quando** Marina a usa, **então** `422 confirmacao_invalida`. (GA-RN-48)
- **g. Sessão antiga.** **Dado** Helena promovida enquanto tem a sessão aberta, **quando** age na sessão antiga, **então** continua só com a fotografia antiga até o próximo login. (GA-RN-44; SDD-01 R-20)
- **h. Entre contas.** **Dado** Rafael Master em A2 e Operador em A1, **quando** chama gestão pela sessão de A1, **então** `403 sem_permissao`; só pela sessão de A2 funciona, e só em A2. (GA-RN-49; SDD-02 T-22)
- **i. Retaguarda sem motivo.** **Dado** a retaguarda sem `X-Motivo`, **quando** altera um vínculo, **então** `400 motivo_obrigatorio`, antes de qualquer leitura. (GA-RN-51)
- **j. Sem segredo.** **Dado** qualquer recusa registrada, **quando** se lê a trilha, **então** não há senha, token, semente nem CPF aberto. (GA-RN-07, 50)
- **k. Rota sem exigência.** **Dado** uma rota nova sem exigência declarada, **quando** o Core sobe, **então** o teste falha. (GA-RN-43; SDD-02 T-61, T-62)

**Dependências para começar:** SDD-02 (`pode()`, R-07 e R-08). **Para aceitar:** SDD-02 T-12, T-22, T-61; Q-GA-1.

---

### GA-H07 · Representante legal não é Master

**Cartão.** Como Sinergia, quero que o Core trate o representante legal da empresa e o Master da conta como coisas distintas, para ninguém ganhar acesso por ser representante, nem se passar por representante por ser Master.

**Conversa.**

- **Representante legal** é quem responde pela empresa e tem poderes provados, guardado como lista `empresa.representantes` (nome, CPF, papel, **referência** da prova, não o documento) em **proposta** (SDD-01 3.3.1, item "Representantes"). É dado **cadastral da empresa**.
- **Master** é o **vínculo** administrativo da pessoa com **uma conta** (SDD-01 3.7). O dicionário do SDD-01 já diz: "é vínculo, não representante".
- **GA-RN-52.** Ser representante legal **não** dá acesso à conta. Só um **vínculo** dá. Quem é representante e quer operar tem de ser convidado.
- **GA-RN-53.** Ser Master **não** torna a pessoa representante legal, e o Master do IB **não** cadastra nem edita representante nem prova de poderes (dado da empresa, só retaguarda; SDD-01 3.3.1, D-19).
- **GA-RN-54.** "Poderes do Master confirmados" (`poderes_confirmados_em`, `_por`, `_referencia`) são por **vínculo/conta**, só Sinergia (`operador:`), e só existem em vínculo `master` (CHECK). Master com poderes confirmados em outra conta **não vale** (SDD-01 3.7; CC-RN-15).
- **GA-RN-55.** Revogar um Master ou um representante **não** muda o outro registro: sair da lista de representantes não revoga o vínculo e vice-versa (**proposto**; a retaguarda trata os dois).
- **Fora:** lista, documentos e validade dos poderes do representante (PI Planning: dados cadastrais da empresa, outra história); quais campos a norma exige (SDD-01 D-18 a D-20, "pendente de validação").

**Confirmação.**

- **a. Representante sem vínculo.** **Dado** Bruno Teixeira listado como representante da Atlas, mas sem vínculo em A1, **quando** tenta entrar em A1, **então** `404 conta_inexistente`. (GA-RN-52)
- **b. Master não é representante.** **Dado** Marina Master de A1 e fora da lista de representantes, **quando** chama qualquer rota de cadastro de representante pelo IB, **então** `403 sem_permissao`. (GA-RN-53)
- **c. Poderes por conta.** **Dado** Rafael Master com poderes confirmados em A2 e sem em A1, **quando** a Sinergia pede a liberação de A1 (CC-H03), **então** a recusa é a da falta de Master com poderes **nesta** conta. (GA-RN-54)
- **d. Master não confirma poderes.** **Dado** Marina, **quando** tenta confirmar os próprios poderes pelo IB, **então** `403 sem_permissao`; só `/admin/.../poderes` com motivo. (GA-RN-54)
- **f. Isolamento entre parceiros.** **Dado** Beatriz Nunes (Master de C1, parceiro Cometa) ou alguém listado como representante da Ateliê Verde, **quando** tenta agir sobre a Atlas (entrar em A1, ler ou alterar representante ou poderes de A1), **então** `404 conta_inexistente` (igual a conta inventada), nada muda e fica uma `seguranca.recusa`. (GA-RN-02, 52, 53)
- **e. Independentes.** **Dado** Paulo removido da lista de representantes pela retaguarda, **quando** consulta, **então** o vínculo dele segue como estava, e o contrário também. (GA-RN-55)

**Dependências para começar:** SDD-01 3.3.1 e 3.7; CC-H03. **Para aceitar:** Q-GA-1; decisão do SDD-01 D-19/D-20 sobre a lista de representantes.

---

### GA-H08 · Quem concede o vínculo: Sinergia no onboarding, Master fora dele

**Cartão.** Como Sinergia, quero que fique escrito quem concede vínculo em cada fluxo, para o Core aplicar a regra certa sem misturar os dois.

**Conversa.** Reconcilia o P103 sem duplicar (texto completo no [E17, H17.7, complemento do critério c](../epicos/E17-core-banking.md)).

- **GA-RN-56. Fluxo 1, onboarding de acesso à conta PJ (v1):** concede o vínculo **só um operador autorizado da Sinergia, na retaguarda central**, com motivo. O Master da empresa **não** concede vínculo neste fluxo. É o caso do **Master inicial**, que nasce em `convite` junto com a conta (SDD-01 R-24; CC-RN-18, CC-RN-20).
- **GA-RN-57. Fluxo 2, convite fora do onboarding:** vale a regra existente do Master (GA-H03 e GA-H04), **sem alteração**.
- **GA-RN-58.** A permissão do Master do Fluxo 2 **não se estende** ao Fluxo 1. Conta **em abertura**, sem sessão de cliente (GA-RN-04), só aceita vínculo pelo Fluxo 1.
- **GA-RN-59.** A diferença é decidida pelo **Core**, pelo estado da conta e pelo ator, não por indicação do cliente: pedido pelo IB só vale com conta `ativa` e sessão de Master.
- **GA-RN-60.** Valem nos dois fluxos: identidade única, nada herdado, nada exposto, sem vínculo sem acesso (GA-RN-26 a 32).
- **Pergunta já aberta no E17 (não fechada aqui, apenas referenciada):** como o vínculo será administrado depois da v1. Recomendação do E17: manter a Sinergia como única administradora do onboarding até o desenho do SDD-02 ser aprovado.

**Confirmação.**

- **a. Fluxo 1.** **Dado** a conta da Atlas em abertura e um operador da Sinergia com motivo, **quando** vincula Marina Duarte como Master, **então** nasce o vínculo `master` em `convite`, com ator `operador:` e trilha. (GA-RN-56)
- **b. Master não concede no Fluxo 1.** **Dado** o Master da Atlas, **quando** tenta conceder vínculo pela rota da retaguarda ou em conta em abertura, **então** `403 sem_permissao` ou `422 conta_indisponivel` e nada nasce. (GA-RN-58, 59)
- **c. Fluxo 2.** **Dado** a Atlas com conta `ativa` e Marina Master, **quando** convida Bruno, **então** vale a GA-H03, sem mudança. (GA-RN-57)
- **d. Sem motivo.** **Dado** a retaguarda sem `X-Motivo`, **quando** vincula, **então** `400 motivo_obrigatorio`. (GA-RN-56; SDD-02 R-20)
- **e. Mesma regra de identidade.** **Dado** Rafael já Master em A2 e a Sinergia vinculando-o a A1, **quando** concede, **então** nasce só o vínculo, sem copiar poder de A2. (GA-RN-60)
- **f. Isolamento entre parceiros.** **Dado** um operador ou Master do parceiro Cometa (Beatriz Nunes), **quando** tenta conceder vínculo em A1 (parceiro Aurora), pela retaguarda ou pelo IB, **então** `404 conta_inexistente`, nada nasce e fica uma `seguranca.recusa`. (GA-RN-59, 60; GA-RN-02)
- **g. Isolamento entre contas.** **Dado** Rafael Lima Master de A2 com sessão em A2, **quando** tenta convidar ou vincular Bruno em A1, **então** `409 conta_trocada` (ou `403 sem_permissao`, pois em A1 ele não é Master) e nada nasce; e Marina, Master de A1, também não concede em A2. (GA-RN-57, 59; GA-RN-02)

**Dependências para começar:** E17 H17.7; CC-H02 e CC-H03; SDD-01 4.3. **Para aceitar:** QA do Fluxo B (J-02, J-05).

---

## 4. Perguntas ao Tide (com recomendação)

Nada abaixo foi decidido; onde o texto precisou de um valor, usou a **recomendação** e marcou.

- **Q-GA-1. Que tipo o convidado recebe na fase 1 e o Master do IB pode criar outro Master?** O SDD-01 R-27 deixa o Master escolher o tipo no convite; a decisão "só Master agora" não diz se o convidado nasce Master ou Operador sem matriz. **Recomendação:** convidado nasce **Operador sem matriz** (só o mínimo de todos); o IB **não** cria nem revoga Master; Master novo e troca de Master só pela Sinergia (alinha com Q14.8 e R-25). Isso **corrige** a R-27 do SDD-01. Código da recusa: `403 sem_permissao` (recomendado) ou `422`.
- **Q-GA-2. Revogar derruba as sessões abertas na hora?** O E14 (RN-18, Q14.10) diz "vale no próximo login", e o SDD-01 D-11 recomenda que o IB só **ofereça** encerrar as sessões. **Recomendação:** para **revogação** (inativar e excluir), o Core encerra na hora as sessões do vínculo **nesta conta** (motivo `encerrar_sessoes`), sem tocar nas dele em outras contas. Mudança de tipo continua no próximo login.
- **Q-GA-3. Quanto tempo se guarda o vínculo revogado e a trilha dele (retenção)?** Sem decisão escrita. O SDD-10 8.3 propõe **sem apagar na v1** e mínimo de **10 anos** após o fim da relação (E15 RN-47 cita 5 anos, "verificar"). **Recomendação:** guardar tudo na v1 e 10 anos mínimos, com a norma conferida na fonte (seção 5). Eliminação a pedido do titular (LGPD) só do que não for obrigação legal, decisão do jurídico.
- **Q-GA-4. Reativar acesso `inativo`? E convidar de novo `inativo`, `cancelado` ou `reprovado`?** **Recomendação:** o Master reativa o `inativo` (volta a `ativo`, com confirmação e trilha, sem matriz antiga); `cancelado` e `reprovado` voltam a `convite` pela mesma linha, como `excluido`.
- **Q-GA-5. O convite expira?** **Recomendação:** sim, com validade fixada junto ao código de primeiro acesso (o SDD-01 D-07 propõe 72 h) e o Master pode **cancelar** o convite (`cancelado`). Decisão técnica do arquiteto.
- **Q-GA-6. Paginação da lista e dono da rota do histórico.** A lista do SDD-01 não pagina; o histórico tem duas rotas propostas (SDD-02 e SDD-10). **Recomendação:** paginar por cursor (padrão do histórico) e o arquiteto escolher **uma** rota de histórico.
- **Q-GA-7. O que acontece com a operação pendente de aprovação iniciada por quem foi revogado?** **Recomendação:** continua pendente, com o iniciador registrado, e outros com alçada a aprovam ou reprovam; nada é cancelado automaticamente (o motor é do SDD-08).
- **Q-GA-8. Poderes do Master adicional.** Se o Q-GA-1 permitir Master novo pelo IB: ele precisa de poderes confirmados pela Sinergia para movimentar dinheiro? **Recomendação:** sim; sem a recomendação do Q-GA-1 isso nem surge na fase 1.
- **Pergunta já aberta, não repetida:** Q14.16 (o Master segue as travas e a alçada?) e a administração do vínculo depois da v1 (E17, H17.7).

## 5. Normas citadas

Nenhuma norma foi conferida na fonte oficial **nesta sessão**; todas estão como **"verificar"**. Nada foi inventado como prazo ou valor.

| Assunto                                                     | Norma a conferir                                                                                                                  | Estado    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Retenção de registro de acesso a aplicação                  | Lei 12.965/2014 (Marco Civil), art. 15 (guarda de registros de acesso a aplicações; prazo a confirmar)                            | verificar |
| Eliminação e guarda de dado pessoal                         | Lei 13.709/2018 (LGPD), arts. 6º (necessidade), 16 (eliminação após o fim do tratamento, com exceções legais) e 18 (direitos)     | verificar |
| Guarda de dados e controle de acesso (PLD/FT e cibernético) | Circular BCB 3.978/2020 (registros de cadastro e operações; prazo a confirmar) e Resolução CMN 4.893/2021 (segurança cibernética) | verificar |

## 6. Fora desta entrega (fase posterior)

- Matriz de permissões por vínculo, catálogo, `pode()` por caixa, alçada, Operador com poderes e "Alterar" (SDD-02 inteiro além do tipo Master/Operador sem matriz).
- Editar poderes de um vínculo existente (`PUT .../acesso`), mudar tipo, Operador para Master, "confirmar sem permissões".
- Perfis de empresa, cópia de perfil, poderes por produto (Cartões, Crédito, Cobrança).
- Primeiro acesso, ativação de token, esqueci a senha, dispositivos, horário de acesso.
- Histórico de login do próprio usuário e Meu perfil.
- Dados cadastrais, documentos e poderes do representante legal (outra história).
- Qualquer tela, BFF, web ou mobile; crédito e cartões.

## 7. Requisitos não funcionais

- **Segurança.** Core nunca confia no BFF para permissão (GA-RN-01); negar por padrão; resposta de recusa idêntica para recurso inexistente e recurso de outro parceiro (anti-enumeração); sem segredo em trilha, log ou erro.
- **Auditoria.** Toda escrita e toda recusa deixam trilha na mesma transação; histórico imutável; consulta ao histórico também registrada.
- **Concorrência.** Trava de conta e dos vínculos; `versao_acesso`; `Idempotency-Key`.
- **Desempenho.** Sem número definido na fonte: **sem inventar** (pergunta ao arquiteto se houver meta).
- **Privacidade.** CPF mascarado; identidade da pessoa não editada por outro parceiro; o Master não vê vínculos alheios.

## 8. Massa de teste fictícia (para o QA)

Dois parceiros (**Aurora**, **Cometa**); conta ativa **A1** (Atlas) e conta em abertura **A3** (empresa fictícia **Mar Azul Serviços**, pedido completo); usuários com poderes distintos: Marina Duarte e Paulo Vieira (Master, A1), Rafael Lima (Operador em A1 e Master em A2), Helena Prado (Operador), Bruno Teixeira (pessoa sem vínculo na Atlas), Beatriz Nunes (Master em C1). Só dados fictícios, sem segredo.
