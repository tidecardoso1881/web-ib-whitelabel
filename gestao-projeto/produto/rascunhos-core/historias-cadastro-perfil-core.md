# Core · histórias de perfil do usuário e de cadastro da empresa titular

**Situação: planejado, não liberado para implementação.** Rascunho de produto do PO Conta · **Data:** 22/12/2026 · **Cartão:** P173-PO-CORE-CADASTRO-PERFIL · **Épico de origem:** CORE-F (E17 F17.4, H17.7; E14; E19 H19.3) · **Pedido:** Tide, 22/12 (decisões em `comunicacao/26-decisoes-tide-sprint1-core-22-12.md`; frente "Cadastro, Perfil, Segurança e Gestão de Acesso" em `comunicacao/26-pi-planning-cadastro-seguranca-acessos.md`).

Este arquivo só escreve histórias e requisitos. **Não** edita SDD, ADR, épico, índice, outro rascunho nem código, **não** cria cartão e **não** mexe no Program Board. Enquanto o Tide não liberar, nenhum dev trabalha a partir daqui.

## 0. Como ler

**Escopo.** Só o Core: regra de negócio, comportamento das APIs do Core, identidade/autorização e dados, com critérios que se verificam **direto na API**. Sem tela, UX, Web, Mobile, BFF, crédito ou cartões. "Retaguarda" e "IB" aparecem só como **quem chama a rota** (token e ator), nunca como tela.

**Contrato.** Nome de rota, campo e código de erro só aparecem quando já estão **escritos** numa fonte do repositório. O que não está escrito vira "pendente" e pergunta (seção 4); **nada foi inventado**. Onde uso um nome que ainda não existe, está marcado **(proposta)**.

**Decisões fechadas, não reabertas** (Tide, 22/12, e as anteriores que valem aqui):

1. **Sem cadastro incompleto.** Vale para a abertura (decisão 2 de 22/12: "só o pedido completo") e, por decisão do Tide neste cartão, **também para o cadastro da empresa titular: só entra completo, sem rascunho**. Dado faltante é **recusa com a lista do que falta**, nunca estado "pendente" gravado.
2. **Só o Master agora** (decisão 3): no IB, só o vínculo `master` faz o que é de gestão; permissões detalhadas e alçadas ficam para depois (SDD-02).
3. **Conta em abertura não recebe crédito** (decisão 4). Não toca estas histórias, mas vale na fronteira da seção 3 (CP-H10).
4. **Fluxo B** para abrir conta PJ (DEC 20/12): nasce o pedido; a conta só depois da aprovação. P136 e P151 já estão na develop: **não se duplica cartão, conta nem identidade**.
5. **Uma identidade por pessoa**, com vínculos por parceiro e conta; poderes pertencem ao vínculo, não à pessoa (RN-17.15 e H17.7; SDD-01 3.5 a 3.7).
6. **Master não é representante legal** (SDD-01 3.3.1; SDD-B3 4.5.3, item 3; RN-19.44). Cadastro completo **não** é validação (SDD-01 3.3, RN-19.39).

**Fontes** (siglas usadas):

| Sigla   | Arquivo                                                                                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SDD-01  | [arquitetura/sdd/SDD-01-multitenant-identidade.md](../../arquitetura/sdd/SDD-01-multitenant-identidade.md) (regras `R-nn`, dúvidas `D-nn`; dicionário 3.3.4, lista base 3.3.1) |
| SDD-02  | [arquitetura/sdd/SDD-02-permissoes.md](../../arquitetura/sdd/SDD-02-permissoes.md) (mínimo de todos; D-08)                                                                     |
| SDD-B3  | [arquitetura/sdd/SDD-B3-bff-retaguarda.md](../../arquitetura/sdd/SDD-B3-bff-retaguarda.md) (4.5.2 abertura, 4.5.3 ficha e documentos; DR-21)                                   |
| SDD-03  | [arquitetura/sdd/SDD-03-contas-extrato.md](../../arquitetura/sdd/SDD-03-contas-extrato.md) (C-33, C-36; dicionário da conta)                                                   |
| ADR-2S  | [arquitetura/decisoes/core-dois-servicos-de-para.md](../../arquitetura/decisoes/core-dois-servicos-de-para.md) (serviço **Cadastro e Onboarding**; ainda **proposta**)         |
| E17     | [epicos/E17-core-banking.md](../epicos/E17-core-banking.md) (H17.7, RN-17.15 a RN-17.17)                                                                                       |
| E14/E19 | [epicos/E14-acessos-e-multitenant.md](../epicos/E14-acessos-e-multitenant.md) (RN-40, H14.2) e [epicos/E19-retaguarda.md](../epicos/E19-retaguarda.md) (RN-19.39 a RN-19.44)   |
| CC      | [historias-contas-core.md](historias-contas-core.md) (CC-H01 a CC-H04: pedido, aprovação, liberação)                                                                           |
| DEC     | [02-decisoes.md](../../02-decisoes.md) (Q14.8, mínimo de todos)                                                                                                                |

**Sobre os "dicionários em `gestao-projeto/done`" e P135/P136.** A pasta `gestao-projeto/done` **não existe** neste repositório, e P135/P136 não estão como documento (o arquivo de contas já avisou o mesmo). Os dicionários que o pedido cita (Ajuste 17 e 18, P117 e P118) estão **dentro dos SDDs**: empresa titular e Master inicial em SDD-01 3.3.4, lista base em SDD-01 3.3.1, conta em SDD-03 (seção 5). Usei esses. **Verificar** com o orquestrador se há outro relatório com esses códigos (pergunta Q20).

**Legenda de relação com o que existe:** **completa** (acrescenta ao que está escrito), **corrige** (o texto existente diverge da decisão de 22/12) e **cria** (não existe).

**Estado do código.** Segundo o ADR-2S (tabela de estado atual) e o inventário, empresa, pessoa, vínculo, representantes e documentos existem **só nos SDDs, sem código**. Logo não há cadastro legado incompleto para migrar: a regra "só entra completo" vale desde a primeira linha gravada.

## 1. Mapa das histórias

| Código | História                                                       | Relação                                                                            | Fonte principal                      |
| ------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------ |
| CP-H01 | Consultar o meu perfil                                         | **cria** (só a troca de senha tem rota escrita)                                    | SDD-01 3.5, 4.2; SDD-02 D-08; Q14.8  |
| CP-H02 | Editar só o que é meu e editável; trilha antes e depois        | **cria**; **completa** SDD-01 R-26, R-29, 8.1                                      | SDD-01 R-07, R-09, R-28, D-04        |
| CP-H03 | Consultar os dados cadastrais da empresa titular               | **completa** SDD-01 3.3.4 (coluna "Quem vê"); resolve o conflito RN-40 × D-08      | SDD-01 3.3.4, SDD-02 D-08, E14 RN-40 |
| CP-H04 | Cadastrar a empresa titular, só completa                       | **corrige** SDD-01 R-36/D-16, SDD-B3 4.5.3 item 7, E19 RN-19.39 e RN-19.42         | decisão Tide 22/12; SDD-01 3.3.1     |
| CP-H05 | Alterar dados cadastrais da empresa, com autorização e trilha  | **completa** SDD-01 4.3 (`PATCH /admin/empresas/{e}`), R-34                        | SDD-01 3.3.4, 6.1, 8.1               |
| CP-H06 | Representante legal, poder e validade                          | **cria** (a lista de representantes é só proposta, D-19)                           | SDD-01 3.3.1, D-19; SDD-B3 4.5.3     |
| CP-H07 | Documentos da empresa e dos representantes (só referência)     | **completa** SDD-B3 4.5.3 (Ajuste 19, sem rota); **corrige** o item 7 ("rascunho") | SDD-B3 4.5.3, DR-21                  |
| CP-H08 | Validar a empresa e consultar as pendências                    | **completa** SDD-01 3.3, 4.3 (`/verificacao`, `/poderes`), R-35, R-37              | SDD-01 R-35, D-14, D-15, D-17        |
| CP-H09 | Auditar o cadastro: trilha de empresa, perfil e representantes | **completa** SDD-01 8.1 e R-34                                                     | SDD-01 8.1, SDD-00 R-16              |
| CP-H10 | Fronteira com a abertura de conta (P135/P136, Fluxo B)         | **corrige** CC-RN-04; **completa** ADR-2S 6 e CC-H01                               | ADR-2S, CC-H01 a CC-H03, comparativo |

**Fica fora** (já tem dono ou é de outra frente do PI Planning): histórico de acessos do usuário, senha e senha transacional, horário de acesso, QR Code, token e dispositivo (frente Segurança); listar, convidar, vincular e revogar usuários (frente Gestão de acesso); troca de Master; tarifário; saldo e extrato; cartões e crédito. Onde tocam estas histórias, só há **referência**.

---

## 2. Histórias

### CP-H01 · Consultar o meu perfil

**Relação:** **cria**. O SDD-01 só escreve a rota de troca de senha (`POST /core/v1/pessoas/eu/senha`); a leitura do perfil é "mínimo de todos" (SDD-01 2.2; SDD-02 2.3), mas **não tem rota nem esquema escritos**.

**Objetivo.** A pessoa autenticada lê os **próprios** dados de identidade (a linha de `core.pessoa`), sabendo, campo a campo, o que ela mesma pode editar e o que é verificado.

**Regras de negócio**

- **CP-RN-01.** Vale a todo vínculo, **sem permissão de matriz** (mínimo de todos, Q14.8): sessão em `autenticada` ou `com_conta`; "sem nenhuma permissão" ainda vê o perfil (DEC Q14.8; SDD-02 2.3).
- **CP-RN-02.** A leitura é **da pessoa que está na sessão**, nunca de outra: o alvo vem da sessão (R-13), não de parâmetro. Não existe rota que liste ou busque pessoas para o IB (SDD-01 3.5, R-07).
- **CP-RN-03.** Campos devolvidos (SDD-01 3.5): nome, CPF **mascarado** (`***.456.789-**`, `cpf_meio`), nascimento, e-mail, celular, e, se existirem, nome da mãe, nome do pai e documento (número **mascarado**). Para cada campo a resposta diz se é **editável** ou **verificado** (CP-RN-04). Nunca devolve senha, semente de token, `cpf_hmac` nem `cpf_cifrado` (R-09, R-10).
- **CP-RN-04.** **Classificação dos campos** (recomendação, pergunta Q1; nenhuma fonte escrita fixa a lista):

  | Campo                                 | Classe                                 | Quem muda                                           |
  | ------------------------------------- | -------------------------------------- | --------------------------------------------------- |
  | CPF                                   | **verificado**                         | ninguém (identidade; é a chave, R-07)               |
  | Nome, nascimento, nome da mãe, do pai | **verificado**                         | só a retaguarda, com motivo e referência (CP-RN-08) |
  | Documento (tipo, número, órgão)       | **verificado**                         | só a retaguarda, com motivo e referência            |
  | E-mail principal                      | **editável**, com confirmação (CP-H02) | a própria pessoa                                    |
  | Celular                               | **editável**, com confirmação (CP-H02) | a própria pessoa                                    |

  Razão: a lista do vínculo mostra o nome real da pessoa ao Master de cada parceiro (SDD-01 D-04), então nome e documento não podem mudar por autoatendimento. E-mail e celular são canais de contato e recuperação, por isso mudam, mas com confirmação.

- **CP-RN-05.** Os dados são da **pessoa** e valem em todos os vínculos e parceiros (RN-17.15 e RN-17.16). A resposta **não** traz nem diz nada sobre vínculos, contas ou parceiros além do da sessão (R-07; H17.7.c). O contato **por vínculo** (`email_contato`, `celular_contato`) é outro dado e não faz parte desta leitura (Q3).
- **CP-RN-06.** O CPF é dado pessoal: aparece mascarado fora do cadastro (RN-17.17; LGPD art. 6º, III, necessidade; **verificar** texto, seção 5). Nada disto entra em log técnico (SDD-01 8.2).

**Critérios de aceite**

- **a. Dado** a Marina Duarte (fictícia), com sessão `com_conta` na Atlas Comercial, **quando** lê o perfil, **então** recebe nome, CPF mascarado, e-mail e celular, cada campo marcado como editável ou verificado, e nenhum campo de segredo. (CP-RN-03, CP-RN-04)
- **b. Dado** um vínculo de Operador sem **nenhuma** permissão marcada, **quando** lê o perfil, **então** a leitura funciona (mínimo de todos). (CP-RN-01)
- **c. Sem permissão. Dado** a sessão `aguardando_token`, um token inválido ou uma sessão de **outro parceiro**, **quando** pede o perfil, **então** a recusa é `401 sessao_invalida`, e nada é devolvido. (R-14)
- **d. Dado** a mesma Marina com vínculos nos parceiros Aurora e Cometa, **quando** lê o perfil entrando pelo Aurora, **então** a resposta não contém sinal do vínculo do Cometa. (CP-RN-05; R-07)
- **e. Dado** um pedido que tente informar outro identificador de pessoa no caminho, no corpo ou em cabeçalho, **quando** chega ao Core, **então** o identificador é ignorado ou recusado (`400 entrada_invalida`) e só a pessoa da sessão é lida. (CP-RN-02)
- **f. Dado** a leitura feita, **então** o registro técnico não tem CPF, e-mail, celular nem token (SDD-01 8.2). (CP-RN-06)

**Dependências para começar:** nome e esquema da rota (arquiteto, Q3); SDD-02 aprovado só no que toca o mínimo de todos. **Para aceitar:** massa com dois parceiros, uma pessoa com os dois vínculos e um Operador sem permissões.

**Pendências com recomendação:** Q1, Q3, Q4.

---

### CP-H02 · Editar o meu perfil (só o permitido) com trilha antes e depois

**Relação:** **cria**. **Completa** SDD-01 R-26 (ninguém altera o próprio vínculo), R-29 (confirmação) e 8.1 (`pessoa.alterar`: "nome, contato; **nunca o CPF**").

**Objetivo.** A pessoa altera os **seus** campos editáveis (CP-RN-04), com confirmação, e cada mudança fica registrada com antes, depois, quem e quando. Campo verificado **não** é editável pela própria pessoa.

**Regras de negócio**

- **CP-RN-07.** Só campos **editáveis** (CP-RN-04) entram. Pedido que traga campo **verificado** (CPF, nome, nascimento, mãe, pai, documento) é recusado **inteiro**, `400 entrada_invalida`, sem aplicar nem o que era editável (esquema estrito, como a regra de saldo e situação da conta, SDD-03 seção 5).
- **CP-RN-08.** **Correção de campo verificado** (direito à correção, LGPD art. 18, III; **verificar** texto): só a **retaguarda**, com motivo e referência da prova (nunca o documento, R-09), por rota **(proposta)** que o arquiteto define (Q3). O Master da empresa **nunca** edita a identidade da pessoa (R-28, D-04).
- **CP-RN-09.** **Confirmação.** Mudar e-mail ou celular exige `confirmacao` válida (senha e token, uso único, 5 minutos, presa à sessão; R-29). **Recomendação** (Q2): vale como no convite e na troca de tipo de acesso. Confirmação errada soma nas tentativas da R-12 e dá `422 confirmacao_invalida`.
- **CP-RN-10.** **E-mail novo só vale depois de provado** (recomendação, Q2): até a prova, o e-mail anterior segue como o principal. O mecanismo de prova pertence à frente de Segurança (D-07); aqui só se registra que o campo guarda "valor vigente" e "valor aguardando prova".
- **CP-RN-11.** **Trilha** (R-34): toda mudança grava, **na mesma transação**, uma linha com ação `pessoa.alterar`, alvo `pessoa`, **antes** e **depois** (só o que mudou), **ator** (`pessoa:` da sessão, ou `operador:` com motivo na retaguarda), **data e hora** e o `parceiro_id` do domínio por onde a mudança entrou. **Nunca** CPF; número de documento só mascarado; senha, token e confirmação nunca (SDD-01 8.1, R-09). Forma do e-mail e do celular na trilha: Q16.
- **CP-RN-12.** Edição concorrente: trava otimista por `versao` (`versaoAtual` no pedido); outra versão devolve `409 conflito_versao` (SDD-01 6.1). A rota usa `Idempotency-Key`: repetir a mesma chave com o mesmo corpo devolve a mesma resposta e **uma só** linha de trilha. **Nota:** a exceção do SDD-01 6.2 só cobre rotas que devolvem token; esta não devolve, então segue a regra geral (**verificar** com o arquiteto).
- **CP-RN-13.** A mudança vale para a **pessoa**, logo em todos os vínculos. Ela **não** altera dados de outro parceiro por si só: o que o Master de cada parceiro vê continua sendo nome e contato do **vínculo** (D-04). Efeito em sessões: mudar celular ou e-mail **não** derruba sessões (a troca de senha é a que derruba, R-22). **Recomendação**, Q2.
- **CP-RN-14.** Valores: e-mail em formato válido; celular no formato `celularSchema` (SDD-01 3.5). Valor igual ao atual: **sem efeito** (`200`, sem nova trilha, sem subir versão).
- **CP-RN-15.** Mudar o próprio contato **não** é mudar o próprio vínculo: a R-26 (`422 acao_sobre_si`) continua valendo só para tipo e situação de acesso.

**Critérios de aceite**

- **a. Dado** a Marina com confirmação válida, **quando** troca o celular, **então** o perfil traz o celular novo, `versao` sobe em 1 e a trilha tem uma linha `pessoa.alterar` com antes, depois, `pessoa:` como ator e data e hora, **sem CPF**. (CP-RN-09, CP-RN-11)
- **b. Dado** um pedido que muda o nome, **quando** chega, **então** a recusa é `400 entrada_invalida`, **nada** é gravado (nem o celular que vinha junto) e a trilha não ganha linha. (CP-RN-07)
- **c. Dado** confirmação inexistente, vencida ou já usada, **quando** tenta mudar o e-mail, **então** `422 confirmacao_invalida`, nada muda. (CP-RN-09)
- **d. Dado** a Marina editando com a `versao` antiga, **quando** envia, **então** `409 conflito_versao`. (CP-RN-12)
- **e. Dado** a mesma chave e o mesmo corpo repetidos, **quando** chegam, **então** a mesma resposta volta, com uma só linha de trilha. (CP-RN-12)
- **f. Dado** o Master da Atlas, **quando** tenta mudar o celular da Marina (a pessoa) por qualquer rota do IB, **então** a recusa é `403 sem_permissao` ou "não encontrado", e a pessoa não muda. (CP-RN-08; R-28; D-04)
- **g. Dado** a Marina entrando pelo Aurora, **quando** muda o celular, **então** a linha de trilha leva `parceiro_id = aurora`; **e** o Master do Cometa, que só enxerga o vínculo, não recebe nenhum sinal da mudança. (CP-RN-11, CP-RN-13; R-07)
- **h. Dado** um operador da retaguarda corrigindo o nome por erro de digitação, com motivo e referência, **quando** salva, **então** a trilha traz antes e depois do nome, `operador:` e motivo; **sem motivo**, a recusa é `400`. (CP-RN-08, CP-RN-11)
- **i. Dado** o mesmo valor que já estava, **quando** salva, **então** nada muda e nenhuma trilha é gravada. (CP-RN-14)

**Dependências para começar:** CP-H01; confirmação de R-29 em produção (`POST /sessoes/atual/confirmacoes`); Q1 a Q3. **Para aceitar:** cenários de QA de acesso negado, tentativa de escalada (mudar campo verificado), repetição e log sem segredo.

**Pendências com recomendação:** Q1, Q2, Q3, Q16.

---

### CP-H03 · Consultar os dados cadastrais da empresa titular

**Relação:** **completa** SDD-01 3.3.4 (a coluna "Quem vê" já separa **Ret** e **IB**). **Resolve com recomendação** um conflito escrito: o E14 RN-40 coloca "Dados cadastrais" **só com o Master**, enquanto o SDD-02 (2.3, D-08) coloca "Dados cadastrais" **da pessoa** no mínimo de todos.

**Objetivo.** Quem tem direito lê os dados da empresa titular da conta, **só** os campos que o dicionário libera para a sua visão.

**Regras de negócio**

- **CP-RN-16.** **Dois leitores, duas visões** (SDD-01 3.3.4):
  - **IB (vínculo Master da conta):** CNPJ **mascarado**, razão social, nome fantasia. **Sem** endereço, atividade, representantes, documentos, beneficiário final, dados econômicos nem referências de validação.
  - **Retaguarda (`operador:` com motivo):** todos os campos, conforme o papel (matriz SDD-B3 2.3) e com registro de acesso a dado de cliente (SDD-00; SDD-01 8.1).
- **CP-RN-17.** "Só o Master agora" (decisão 3): o IB lê a empresa **só** se o vínculo da sessão for `master` **desta** conta. Operador recebe `403 sem_permissao` (R-23, E14 RN-40). O que a pessoa sem permissão vê continua sendo o **perfil** (CP-H01).
- **CP-RN-18.** A rota do IB é **da conta da sessão** (`{conta}` = conta da sessão; senão `409 conta_trocada`, R-16). A empresa vem da conta (`empresa_id`) e nunca de um id enviado pelo cliente.
- **CP-RN-19.** Empresa de outro parceiro, ou conta de empresa que não é a da sessão: "não encontrado" igual ao de algo que não existe, `404 conta_inexistente` (R-18; RN-17.6). Empresa **suspensa** no IB: `422 conta_indisponivel` (R-32).
- **CP-RN-20.** A leitura devolve `versao` e a **situação da validação** em termos simples (`pendente` ou `concluida`) **apenas à retaguarda**; o IB não vê a validação (3.3.4: "Ret"). Pergunta Q4 sobre o que o IB deve ver além dos três campos.
- **CP-RN-21.** CNPJ aceita numérico e alfanumérico, 14 posições, maiúsculas; a máscara esconde as mesmas posições nos dois formatos (SDD-01 3.3.2).
- **CP-RN-22.** Leitura da retaguarda grava `acesso_dado_cliente` com motivo (SDD-01 8.1; SDD-00). Leitura do IB **não** grava trilha de acesso, só log técnico sem dado pessoal.

**Critérios de aceite**

- **a. Dado** o Master da Atlas Comercial, **quando** lê os dados da empresa, **então** recebe CNPJ mascarado, razão social e nome fantasia, e **nenhum** endereço, atividade, representante ou documento. (CP-RN-16)
- **b. Dado** um Operador da Atlas sem permissão, **quando** pede os dados da empresa, **então** `403 sem_permissao`. (CP-RN-17)
- **c. Dado** o Master da Atlas informando o `{conta}` de **outra** conta que ele não tem na sessão, **quando** pede, **então** `409 conta_trocada` e nada é lido. (CP-RN-18)
- **d. Dado** dois parceiros (Aurora e Cometa) com o **mesmo CNPJ fictício**, **quando** o Master da Atlas (Aurora) consulta, **então** vê só a empresa do Aurora; **a do Cometa não existe para ele**. (CP-RN-19; E17 H17.6.c)
- **e. Dado** a empresa suspensa, **quando** o Master consulta, **então** `422 conta_indisponivel`. (CP-RN-19)
- **f. Dado** um operador da Sinergia com motivo, **quando** lê a ficha, **então** vê todos os campos e fica um `acesso_dado_cliente` com motivo; **sem motivo**, a leitura é recusada. (CP-RN-16, CP-RN-22)
- **g. Dado** a empresa com CNPJ alfanumérico, **quando** é lida pelo IB, **então** a máscara esconde as mesmas posições do formato numérico. (CP-RN-21)

**Dependências para começar:** rota de leitura da empresa para o IB (**não escrita**; SDD-01 4.2 só tem leitura de usuários; arquiteto, Q4); SDD-02 aprovado no que toca "Dados cadastrais"; ADR-2S aceito (a empresa passa ao serviço Cadastro). **Para aceitar:** massa com dois parceiros, mesmo CNPJ nos dois, Master e Operador na mesma conta.

**Pendências com recomendação:** Q4, Q5.

---

### CP-H04 · Cadastrar a empresa titular, só completa

**Relação:** **corrige** o texto que permite "rascunho" ou "salvar incompleto": SDD-01 R-36 e D-16, SDD-01 3.3.1 (classe "Rascunho"), SDD-B3 4.5.3 item 7 ("salva normalmente como rascunho"), E19 RN-19.39 e RN-19.42 ("para salvar a proposta (rascunho)"), E14 H14.2 critério i ("campos que faltam para a conta ficar 'Ativa' aparecem como pendência, sem impedir o salvamento"). **Completa** SDD-01 4.3 (`POST /admin/parceiros/{p}/empresas`, 201, `400`, `409 cnpj_em_uso`).

**Objetivo.** A Sinergia grava a empresa titular dentro de **um** parceiro **somente** com o cadastro completo. Faltando qualquer item exigido, o Core **recusa tudo**, diz **o que falta** e **não grava nada**.

**Regras de negócio**

- **CP-RN-23.** **Sem rascunho.** Não existe empresa "incompleta", "em preenchimento" ou "pendente de dados". Ou a empresa existe completa, ou não existe. Nenhuma linha em `core.empresa`, nenhuma trilha de criação e nenhum "protocolo" nascem de um pedido recusado.
- **CP-RN-24.** **O que é "completo"** (recomendação, Q5; a lista vem da lista base, SDD-01 3.3.1 e dicionário 3.3.4):
  - **Sempre:** CNPJ, razão social, contato autorizado (nome, e-mail, telefone), endereço da sede, atividade principal (código da Receita **e** data da consulta), **pelo menos um representante** com identificação e **referência da prova de poderes e vigência** (CP-H06) e a referência dos documentos exigidos pelo arranjo (CP-H07, Q11).
  - **Só quando se aplicar:** beneficiário final (referência da conferência) e dados econômicos (faixa e data de referência), conforme a regra a decidir (D-20; Q17). Se a regra disser "aplica" e o item faltar, é recusa.
  - **Não faz parte de "completo":** validação (`verificacao`), poderes do Master confirmados, situação. Esses **não são dado de cadastro**: são **ações registradas depois** (CP-H08). Empresa completa nasce com `verificacao = 'pendente'`, o valor **inicial** definido no SDD-01 3.3; isto **não** é "pendência de dado".
  - **Gerado (ninguém informa):** `id`, `parceiro_id` (o do caminho), `situacao = 'ativa'`, `versao = 1`, `criado_em`.
- **CP-RN-25.** **Recusa com a lista.** A resposta é uma só e traz **todos** os itens faltantes ou inválidos, cada um com o nome do campo e o motivo (`ausente`, `formato`, `fora_da_regra`), para quem chama corrigir de uma vez. Código: **(proposta)** `422 cadastro_incompleto` com a lista em `detalhes`; erro de formato isolado segue `400 entrada_invalida`. Pergunta Q6, mesma lógica da Q1 do arquivo de contas (`422 ativacao_pendente`). Mensagem fixa **(proposta)**: "Faltam dados para cadastrar a empresa. Confira a lista."
- **CP-RN-26.** **Atomicidade.** Empresa, contato, endereço, atividade, representantes e referências de documentos entram **numa transação, ou nada** (RNF-02). Falha no meio não deixa empresa sem representante.
- **CP-RN-27.** **Unicidade.** CNPJ único **dentro do parceiro** (`409 cnpj_em_uso`); o mesmo CNPJ em outro parceiro é **outra empresa**, sem ligação e sem aproveitar validação (R-31; RN-02). `409 cnpj_em_uso` **não** revela empresa de outro parceiro.
- **CP-RN-28.** **Formato do CNPJ:** 14 posições, numérico ou alfanumérico (letras maiúsculas e números nas 12 primeiras, 2 dígitos numéricos no fim), guardado sem máscara e em maiúsculas; o antigo não é convertido (SDD-01 3.3.2). **A conta do dígito verificador com letras será conferida na norma da Receita antes de implementar** (SDD-09 D-14): enquanto isso, a validação do dígito é **pendente** e a regra do SDD vale só para o formato (Q18).
- **CP-RN-29.** **Parceiro.** O parceiro do caminho precisa existir e estar `ativo`; senão `404 parceiro_inexistente` (parceiro inexistente) ou recusa de parceiro suspenso. A retaguarda **não escolhe livremente outro parceiro** no corpo (SDD-01 3.3.1, "Contexto do parceiro").
- **CP-RN-30.** **Dados que não vêm do formulário** (saldo, situação, validação, quem validou): se vierem, o Core recusa com `400 entrada_invalida` (esquema estrito; E14 H14.2 critério i do Ajuste 17).
- **CP-RN-31.** **Nada de documento em claro.** Contrato social, procuração e identidade **não entram** no Core, na trilha, no log nem em exemplo; só a **referência** de onde a prova está (SDD-01 3.3.1; RN-19.43). CPF segue a R-09.
- **CP-RN-32.** **Quem pode:** `operador:` da Sinergia com motivo (SDD-01 2.2); papel exato **[aberto]** (D-10). O IB **não cadastra** empresa. Quando o cadastro da empresa vier de uma **solicitação aprovada** (SDD-08), o Core recebe o pedido **já completo e aprovado**; a regra de completude vale **também** nesse caminho (o Core não confia só no BFF).
- **CP-RN-33.** **Trilha** `empresa.criar` na mesma transação, com os campos gravados (CNPJ mascarado na trilha, como em `parceiro.criar`), ator `operador:` e motivo (SDD-01 8.1). Recusa **não** grava `empresa.criar`; **pode** gravar `seguranca.recusa` só quando for recusa de ator (R-13), nunca por dado faltante.
- **CP-RN-34.** **Idempotência.** `Idempotency-Key` obrigatório, escopo `admin.empresas.criar` (SDD-01 6.2). Pedido recusado por incompletude **não** consome a chave com sucesso: corrigir e reenviar com a **mesma** chave e corpo novo é `409 chave_em_uso` (corpo diferente, E17 RN-17.10); **recomendação:** o chamador usa chave nova depois de corrigir. **Verificar** com o arquiteto se a recusa `422` é guardada na tabela de idempotência (SDD-00, 6.2).

**Critérios de aceite**

- **a. Dado** o parceiro Aurora ativo e os dados completos da Atlas Comercial Ltda. (fictícios, com um representante e a referência da prova de poderes), **quando** o operador cadastra com motivo, **então** `201`, empresa `ativa`, `verificacao = pendente`, `versao = 1`, e a trilha `empresa.criar` com CNPJ mascarado. (CP-RN-24, CP-RN-33)
- **b. Dado** o mesmo pedido **sem** o endereço e **sem** representante, **quando** chega, **então** a recusa lista **os dois** itens faltantes, **nenhuma** empresa nasce, nenhuma trilha `empresa.criar` é gravada e nenhum "rascunho" pode ser lido depois. (CP-RN-23, CP-RN-25)
- **c. Dado** um pedido com CNPJ em formato inválido **e** sem contato, **quando** chega, **então** a resposta traz os dois problemas numa só recusa e nada é gravado. (CP-RN-25, CP-RN-28)
- **d. Dado** que falha a gravação do segundo representante, **quando** o pedido está em andamento, **então** a empresa e o primeiro representante **não** ficam gravados (tudo ou nada). (CP-RN-26)
- **e. Dado** a Atlas já cadastrada no Aurora, **quando** se cadastra o mesmo CNPJ no Aurora, **então** `409 cnpj_em_uso`; **e quando** se cadastra o mesmo CNPJ na Cometa, **então** `201` e é **outra empresa**, sem validação aproveitada. (CP-RN-27)
- **f. Dado** o corpo com `verificacao: concluida` ou `situacao`, **quando** chega, **então** `400 entrada_invalida` e nada é gravado. (CP-RN-30)
- **g. Dado** um parceiro suspenso, **quando** se cadastra empresa nele, **então** a recusa é a de parceiro indisponível e nada nasce. (CP-RN-29)
- **h. Dado** um token que **não** é o da retaguarda, ou `X-Ator` que não é `operador:`, **quando** chama, **então** `401`/`403 sem_permissao` e nada nasce; **sem motivo**, recusa. (CP-RN-32; SDD-01 4.3)
- **i. Dado** o pedido vindo de solicitação aprovada pelo workflow, mas **incompleto**, **quando** o aplicador chama o Core, **então** o Core recusa do mesmo jeito (a aprovação não dispensa a completude). (CP-RN-32)
- **j. Dado** o mesmo pedido repetido com a mesma chave e o mesmo corpo, **quando** chega, **então** devolve a mesma empresa, marcada como repetição, e **uma** trilha. (CP-RN-34; E17 RN-17.9)

**Dependências para começar:** respostas Q5 e Q6 (o que é "completo" e o código da recusa); **D-19 e D-20 respondidas** (hoje os campos endereço, atividade, contato e representantes **não existem** em `core.empresa`); ADR-2S aceito; cartão de contratos que escreva `novaEmpresaSchema` (hoje **não está escrito em lugar nenhum**, SDD-01 D-A17.1). **Para aceitar:** QA com massa nos dois parceiros e cenários de recusa por item faltante, formato, duplicidade e atomicidade.

**Pendências com recomendação:** Q5, Q6, Q11, Q17, Q18.

---

### CP-H05 · Alterar os dados cadastrais da empresa, com autorização e trilha

**Relação:** **completa** SDD-01 4.3 (`PATCH /admin/empresas/{e}` com `versaoAtual`; `404 empresa_inexistente`, `409 conflito_versao`), 3.3.4 (coluna "Mudança") e R-34.

**Objetivo.** A Sinergia altera os dados cadastrais de uma empresa **existente**, com versão, motivo e trilha com antes e depois, sem nunca deixar a empresa **incompleta** por causa da alteração.

**Regras de negócio**

- **CP-RN-35.** **Quem altera:** só `operador:` da Sinergia, com motivo (SDD-01 2.2, linha "Cadastrar, editar, suspender ou reativar empresa"). **O IB não altera** dado cadastral da empresa. O Master pede a mudança por canal fora do Core (Q7). **Decisão vigente:** "só o Master agora" vale para o que o IB **faz**; aqui o IB não faz nada além de ler (CP-H03).
- **CP-RN-36.** **Alteração autorizada** (recomendação, Q7): mudanças em **razão social** e em **representantes e poderes** passam pelo **workflow de aprovação** (SDD-08, X9), com segunda pessoa; as demais (nome fantasia, contato autorizado, endereço, atividade) seguem direto com motivo. A lista exata e o papel de cada um são do Tide (D-10, D-15).
- **CP-RN-37.** **Campo imutável:** `id`, `parceiro_id` e `cnpj` **não mudam** (SDD-01 3.3.4, "fixo"). Pedido que tente mudar um deles: `400 entrada_invalida`, nada muda. Erro de CNPJ cadastrado é caso de **encerrar e recadastrar** pela retaguarda (decisão a registrar, Q19).
- **CP-RN-38.** **A empresa continua completa.** Alteração que **apague** ou deixe inválido um item exigido (CP-RN-24) é **recusada** como na criação, com a lista do que ficaria faltando. Não existe "limpar campo" para voltar a rascunho.
- **CP-RN-39.** **Versão.** `versaoAtual` obrigatório; outra versão: `409 conflito_versao` e nada muda. Cada alteração sobe `versao` em 1 (SDD-01 6.1). Pedido sem mudança real: `200`, sem trilha, sem subir versão.
- **CP-RN-40.** **Trilha** `empresa.alterar` na mesma transação: **antes** e **depois** só do que mudou, **ator**, **motivo**, **data e hora** e `parceiro_id` (SDD-01 8.1). Endereço, atividade e contato entram inteiros; CNPJ só mascarado; CPF de representante **nunca** (R-09). Alteração de representantes tem trilha própria (CP-H06).
- **CP-RN-41.** **A conta não muda por causa da empresa.** `titular` é cópia da razão social **no dia da abertura** e **não muda** quando a empresa troca de nome (SDD-01 3.4; SDD-03 dicionário). Registrar também que a mudança de razão social **exige referência da prova** (ato de alteração, só referência; Q7).
- **CP-RN-42.** **Efeito na validação** (recomendação, Q8): mudar razão social, endereço, atividade ou representantes **não reabre** `verificacao` sozinha; gera **pendência de reconferência** visível (CP-H08, critério g). A conta já ativa continua movimentando (SDD-01 D-17). A decisão de bloquear é da Sinergia, pelo caminho normal (SDD-03 C-02).
- **CP-RN-43.** **Empresa suspensa** pode ser alterada pela retaguarda (R-33), mas **não** reativa por edição: a situação só muda pela rota própria (`/situacao`).
- **CP-RN-44.** Idempotência: `Idempotency-Key`, escopo próprio de alteração de empresa (**escopo exato a definir**; o SDD-01 6.2 lista só `admin.empresas.criar`; Q3).

**Critérios de aceite**

- **a. Dado** a Atlas, `versao 1`, **quando** o operador, com motivo, atualiza o endereço enviando `versaoAtual: 1`, **então** a empresa fica `versao 2` e a trilha tem uma linha `empresa.alterar` com endereço antes e depois, ator, motivo e hora. (CP-RN-39, CP-RN-40)
- **b. Dado** o mesmo pedido com `versaoAtual: 1` enviado de novo depois, **quando** chega, **então** `409 conflito_versao`. (CP-RN-39)
- **c. Dado** um pedido que tenta mudar o CNPJ, **quando** chega, **então** `400 entrada_invalida`, e nada muda. (CP-RN-37)
- **d. Dado** um pedido que esvazia o endereço, **quando** chega, **então** a recusa informa que o endereço é exigido, e a empresa permanece como estava. (CP-RN-38)
- **e. Dado** o Master da Atlas tentando alterar a empresa pelo IB, **quando** chama, **então** `403 sem_permissao` (ou rota inexistente), nada muda. (CP-RN-35)
- **f. Dado** a troca de razão social, **quando** solicitada, **então** passa pelo workflow (se a Q7 confirmar) e **só** o aplicador aprovado altera; a conta mantém o `titular` da abertura. (CP-RN-36, CP-RN-41)
- **g. Dado** um operador do parceiro Cometa (se a Sinergia criar papel por parceiro, D-10) tentando alterar empresa do Aurora, **quando** chama, **então** a recusa é a de "não encontrado/sem permissão" e nada muda. Sem papel por parceiro, o critério vale como **cenário de QA de roteamento**: o `{e}` precisa pertencer ao parceiro informado no contexto. (R-31; **verificar** D-10)
- **h. Dado** a alteração de endereço de uma empresa **com validação concluída**, **quando** salva, **então** `verificacao` continua `concluida` e uma pendência de reconferência passa a ser listada. (CP-RN-42)
- **i. Dado** a empresa suspensa, **quando** a retaguarda altera o contato, **então** funciona e a situação **não** muda. (CP-RN-43)

**Dependências para começar:** CP-H04; Q7 e Q8; D-19 (campos). **Para aceitar:** QA de concorrência (duas alterações ao mesmo tempo), escalada (IB tentando alterar) e trilha sem segredo.

**Pendências com recomendação:** Q7, Q8, Q19.

---

### CP-H06 · Representante legal, poder e validade

**Relação:** **cria**. O SDD-01 3.3.1 e D-19 só **propõem** a lista `empresa.representantes` (nome, CPF, papel, referência da prova); o SDD-B3 4.5.3 (itens 2 e 3) descreve prova de poderes, vigência e limites, **sem rota**.

**Objetivo.** O Core guarda quem pode agir **pela empresa**, com **prova de poderes**, **vigência** e **limites** (como dado de cadastro e de conferência), separando isso de ser Master. Quem **não** tem prova de poderes para **esta** empresa não conta como representante.

**Regras de negócio**

- **CP-RN-45.** **Representante não é usuário do IB.** O representante é um registro **da empresa**, não uma `pessoa` com credencial. **Não** cria identidade, credencial nem vínculo, e **não liga automaticamente** ao CPF de uma `pessoa` existente, porque isso revelaria entre parceiros que o CPF tem conta (R-07; RN-05). A ligação entre "este representante" e "este Master" é uma **conferência do operador** (CP-H08), não um vínculo de banco. Pergunta Q9 sobre o armazenamento.
- **CP-RN-46.** **Campos** (SDD-01 3.3.1 e SDD-B3 4.5.3): nome, CPF (mesma técnica R-09: HMAC para busca, cifrado para exibir com motivo, 6 dígitos do meio para máscara), **papel** (lista a definir, Q9), **referência da prova de poderes**, **início e fim da vigência** (fim opcional quando o ato não tem prazo) e **limites** (texto estruturado a definir). Nunca o documento, nem link aberto, nem número completo de documento.
- **CP-RN-47.** **Duas provas distintas** por representante: **identidade** (quem é) e **poderes** (que pode agir por **esta** empresa); uma não substitui a outra. A prova de poderes é **desta** empresa: procuração para a Atlas não vale para a Nova Rota, nem com o mesmo CPF e o mesmo parceiro (SDD-B3 4.5.3 item 2).
- **CP-RN-48.** **Cadastro completo exige ≥ 1 representante** com identificação e referência da prova de poderes e vigência (CP-RN-24). Remover o **último** representante é recusado, como "esvaziar um campo exigido" (CP-RN-38).
- **CP-RN-49.** **Validade.** Poder com `fim` vencido **deixa de contar** como prova para **novas** confirmações de poderes (CP-H08). **Recomendação** (Q10): o vencimento **não** derruba nada sozinho, **gera pendência** visível (D-17) e a Sinergia decide. Data de vencimento usa o **dia contábil** do parceiro (fuso do parceiro); **verificar** a regra de fuso com o arquiteto.
- **CP-RN-50.** **Limites** (por exemplo "só em conjunto", "só até um valor", "só para abrir conta", SDD-B3 4.5.3): o Core **guarda** o texto estruturado, mas **não aplica** o limite a nenhuma operação nesta fase. Q9, recomendação: manter como **registro de conferência**, não como regra de autorização.
- **CP-RN-51.** **Master ≠ representante.** Confirmar os poderes do Master (`/poderes`, R-35) significa conferir que ele é um dos representantes, ou que tem procuração deles (D-19); sem isso, a confirmação não é marcada (SDD-B3 4.5.3 item 3).
- **CP-RN-52.** **Mudança.** Incluir, alterar ou remover representante é **ação registrada**, cria **versão nova** do conjunto (SDD-01 3.3.4), exige motivo e referência da prova, e vale o workflow se a Q7 confirmar. **Nada é apagado**: o representante removido fica com `fim` e a trilha guarda o histórico (P4 do SDD-00).
- **CP-RN-53.** **Trilha** **(proposta)** `empresa.representante.incluir`, `.alterar` e `.remover`, com antes e depois, ator, motivo e hora; **CPF nunca aparece**, só o mascarado. Nomes das ações a decidir pelo arquiteto (hoje o SDD-01 8.1 não os lista; Q3).
- **CP-RN-54.** **Quem vê:** só a retaguarda (3.3.4: "Ret"). O IB **não** lê representantes (CP-RN-16).

**Critérios de aceite**

- **a. Dado** a Atlas com a representante Beatriz Lemos (fictícia, CPF mascarado `***.111.222-**`), prova de poderes por referência e vigência até 31/12/2028, **quando** a retaguarda lê a empresa, **então** vê nome, CPF mascarado, papel, referência, vigência e limites, **sem** documento. (CP-RN-46)
- **b. Dado** a empresa com um único representante, **quando** o operador tenta removê-lo, **então** a recusa informa que falta um representante e nada muda. (CP-RN-48)
- **c. Dado** o mesmo CPF fictício como representante da Atlas e da Nova Rota, **quando** a retaguarda consulta cada uma, **então** a prova e a vigência são **separadas**; a procuração da Atlas **não** serve para a Nova Rota. (CP-RN-47)
- **d. Dado** o CPF de um representante igual ao de uma `pessoa` cadastrada em **outro** parceiro, **quando** o representante é incluído, **então** nenhuma resposta do IB ou do BFF revela essa coincidência, e nenhum vínculo é criado. (CP-RN-45; R-07)
- **e. Dado** a representante com `fim` vencido, **quando** o operador tenta confirmar os poderes de um Master baseado nela, **então** a confirmação é recusada (`422 nao_e_master` não serve; código **a decidir**, Q10). (CP-RN-49, CP-RN-51)
- **f. Dado** a inclusão de um segundo representante, **quando** salva com motivo, **então** o conjunto ganha versão nova e a trilha traz o antes e o depois **sem CPF aberto**. (CP-RN-52, CP-RN-53)
- **g. Dado** o Master da Atlas, **quando** pede a lista de representantes pelo IB, **então** `403 sem_permissao` ou "não encontrado". (CP-RN-54)
- **h. Dado** uma tentativa de gravar número completo de documento ou link no campo de referência, **quando** chega, **então** `400 entrada_invalida`. (CP-RN-46; R-09)

**Dependências para começar:** D-19 respondida (hoje `empresa.representantes` é só proposta); Q9 e Q10; CP-H04 (a lista entra no cadastro completo). **Para aceitar:** QA de vigência, de CPF cruzado entre parceiros e de log sem CPF.

**Pendências com recomendação:** Q9, Q10, Q11.

---

### CP-H07 · Documentos da empresa e dos representantes (só referência)

**Relação:** **completa** SDD-B3 4.5.3 (Ajuste 19, "só descreve"; **sem rota nem contrato** até a resposta da DR-21). **Corrige** o item 7 do mesmo trecho: "a ficha **salva normalmente como rascunho**" com documento faltando, que contradiz a decisão de 22/12.

**Objetivo.** O Core guarda, para a empresa e para cada representante, **a referência segura** de cada documento, com versão, vigência e situação de conferência, e usa isso para dizer se a empresa pode ser validada. O documento em si **nunca** entra no Core.

**Regras de negócio**

- **CP-RN-55.** **Dois grupos** (SDD-B3 4.5.3, item 1): documentos **da entidade** (ato constitutivo, alterações, atos de designação) e documentos **de cada representante** (prova de identidade e prova de poderes, ligadas à pessoa **e** à empresa que ela representa).
- **CP-RN-56.** **O que se registra** (SDD-B3 4.5.3, item 5): tipo; **referência segura** (código interno, nunca arquivo, link aberto ou número completo); **versão** (documento novo vira versão nova, a anterior fica); **vigência** (início e fim, quando houver); **situação de conferência** (**proposta**: `pendente`, `conferido`, `recusado` com motivo, `vencido`); **quem conferiu e quando**.
- **CP-RN-57.** **Sem lista única.** Os documentos exigidos dependem do arranjo (tipo de empresa, forma de representação, parceiro) e de quem provê a conta; **qual é a lista é dúvida para o Tide** (DR-21, SDD-01 D-14, D-18). Até lá o Core **não decide** a lista: a regra fica **configurável** e o Core aplica a lista que a configuração disser. Para a **completude** (CP-RN-24), vale a **recomendação** da Q11.
- **CP-RN-58.** **Referência entra no cadastro; conferência é ação depois.** Para a empresa nascer **completa**, o pedido traz a **referência** de cada documento exigido, com situação inicial `pendente`. **Conferir** (marcar `conferido`, `recusado`, `vencido`) é ação posterior da retaguarda (CP-H08). **Documento recusado ou vencido nunca vira "rascunho"**: a empresa já existe completa e o problema aparece como **pendência de validação** (CP-RN-61), não como dado faltante.
- **CP-RN-59.** **Documento novo, versão nova.** Trocar um documento cria versão nova (não substitui nem apaga); a conferência da versão anterior **não vale** para a nova.
- **CP-RN-60.** **Acesso.** Ver ou conferir documento depende do papel (SDD-B3 2.3) e exige **motivo**; cada abertura gera registro de acesso com quem, quando e qual documento (SDD-B3 4.5.3 item 6; SDD-10). **Nunca** aparecem arquivo, número completo ou link aberto em log, resposta de exemplo ou documentação. O IB **não** vê documentos.
- **CP-RN-61.** **Pendência que impede validar, não salvar** (SDD-B3 item 7, **corrigido**): faltando documento obrigatório **conferido**, ou com obrigatório recusado ou vencido, a empresa **segue cadastrada** e `verificacao` **não** pode ir a `concluida` (CP-H08). Isto vale **depois** do cadastro completo; **antes**, falta de referência é recusa de cadastro (CP-H04).

**Critérios de aceite**

- **a. Dado** a Atlas cadastrada com o ato constitutivo (referência `DOC-0001`, fictícia) e a prova de poderes da Beatriz (referência `DOC-0002`), **quando** a retaguarda lê, **então** cada documento mostra tipo, referência, versão, vigência e situação `pendente`; **nenhum** conteúdo. (CP-RN-56, CP-RN-58)
- **b. Dado** o cadastro sem a referência de um documento exigido pela lista configurada, **quando** chega, **então** a recusa lista o documento faltante e nada é gravado. (CP-RN-58; CP-H04)
- **c. Dado** a procuração conferida que **vence** em 31/12/2026, **quando** o dia contábil passa dessa data, **então** a situação lida é `vencido`, a empresa **continua** cadastrada e uma pendência aparece (CP-H08). (CP-RN-61)
- **d. Dado** o documento trocado por outro, **quando** o operador registra a versão nova, **então** a anterior permanece, a nova nasce `pendente` e a conferência anterior não vale. (CP-RN-59)
- **e. Dado** a abertura de um documento sem motivo, **quando** a retaguarda pede, **então** a recusa vale e **nenhum** acesso é registrado como concedido; **com motivo**, o registro de acesso tem quem, quando e qual. (CP-RN-60)
- **f. Dado** o Master da Atlas, **quando** pede documentos da empresa pelo IB, **então** `403 sem_permissao` ou "não encontrado". (CP-RN-60)
- **g. Dado** o documento da Atlas no Aurora, **quando** a retaguarda consulta a empresa de mesmo CNPJ na Cometa, **então** não aparece nenhum documento do Aurora. (R-31; isolamento)

**Dependências para começar:** **resposta à DR-21** (lista de documentos); CP-H04 e CP-H06; cartão próprio de rotas e tabela que o SDD-B3 já anuncia. **Para aceitar:** QA de versão, vencimento, isolamento e log sem documento.

**Pendências com recomendação:** Q11, Q12.

---

### CP-H08 · Validar a empresa e consultar as pendências

**Relação:** **completa** SDD-01 3.3 (`verificacao`, `_concluida_em`, `_por`, `_referencia`), 4.3 (`POST /admin/empresas/{e}/verificacao` e `POST /admin/contas/{c}/usuarios/{v}/poderes`), R-35, R-37 e D-14 a D-17. **Não duplica** CC-H03 (liberar a conta): aqui só nascem os **dois insumos** que a liberação confere.

**Objetivo.** A Sinergia registra o **resultado** da validação da empresa titular e da confirmação dos poderes do Master, e consulta **o que ainda impede** a liberação. "Pendência" aqui é **o que falta conferir**, nunca **dado cadastral faltante** (esse é recusa, CP-H04).

**Regras de negócio**

- **CP-RN-62.** **Cadastro completo não é validação.** A empresa nasce `verificacao = 'pendente'` mesmo completa (SDD-01 3.3; RN-19.39). A palavra "pendente" aqui significa "ainda não conferida pela Sinergia".
- **CP-RN-63.** **Marcar `concluida`** (`POST /admin/empresas/{e}/verificacao`, corpo `{ situacao, referencia?, versaoAtual }`): só `operador:` (nunca `sistema`, salvo na semente `demo`, R-37), com motivo; grava `verificacao_concluida_em`, `_por` e `_referencia` na mesma transação (CHECK de 3.3). A referência é **código interno**, nunca o documento (R-09). O dicionário marca a referência como exigida (Etapa A) e a rota a mostra opcional: Q12, recomendação **exigir** ao concluir.
- **CP-RN-64.** **Condições de `concluida` que o Core confere** (recomendação, Q13): (1) empresa `ativa`; (2) ≥ 1 representante com prova de poderes **vigente**; (3) todos os documentos **exigidos pela lista configurada** em `conferido` e vigentes. O conteúdo da checagem (a lista) é do Tide (D-14); o Core só **aplica** o que estiver configurado. Faltando algo: `422` com `detalhes` (código **a decidir**, mesma família do `ativacao_pendente`; Q6).
- **CP-RN-65.** **Quem marca e quem libera** é dúvida do Tide (D-15). **Recomendação:** marcar e confirmar por um operador; liberar a conta por um segundo operador pelo workflow (X9). Até lá, o Core aceita qualquer `operador:` com motivo (SDD-01 4.3).
- **CP-RN-66.** **Confirmar poderes do Master** (`/poderes`, corpo `{ confirmados, referencia?, versaoAtual }`): só para vínculo `master` (`422 nao_e_master` caso contrário), **por conta** e **por vínculo**; poderes confirmados em **outra** conta, empresa ou parceiro **não valem** (R-35; E19 RN-19.40). Exige que o Master esteja entre os representantes **desta** empresa, ou tenha procuração deles (CP-RN-51).
- **CP-RN-67.** **Demonstração não é prova** (R-37): marcação feita por `sistema` fora de `CORE_AMBIENTE=demo` é `403 sem_permissao`; marcações da semente são fictícias e **não** valem como validação real nem são copiadas para outro ambiente.
- **CP-RN-68.** **Pendências** são um **cálculo de leitura**, **sem gravar estado**: lista **o que falta para `concluida` e para a liberação** (validação não concluída; documento `pendente`, `recusado` ou `vencido`; representante sem prova vigente; Master sem poderes confirmados nesta conta; reconferência após alteração, CP-RN-42). Cada item traz tipo, alvo e desde quando. **Não** existe estado "empresa pendente de dados" (CP-RN-23).
- **CP-RN-69.** **Conta que já movimenta e perde a condição** (D-17): continua movimentando, com o aviso de pendência na retaguarda; a R-35 vale para a **primeira** liberação. Bloquear é decisão da Sinergia (SDD-03 C-02).
- **CP-RN-70.** **Concorrência e trilha.** `versaoAtual` e `409 conflito_versao`. Trilha com ator, motivo, antes e depois de `verificacao` e das referências; ação **(proposta)** `empresa.verificacao.marcar` e `vinculo.poderes.confirmar`, **nomes a decidir** (SDD-01 8.1 não os lista; Q3).
- **CP-RN-71.** **Isolamento.** A validação é da empresa **neste parceiro**: o mesmo CNPJ em outro parceiro é outra empresa e **não herda** a validação (R-35; RN-02).

**Critérios de aceite**

- **a. Dado** a Atlas completa, com documentos `conferido` e representante vigente, **quando** o operador marca a validação com motivo e referência, **então** `verificacao = concluida`, com `_em`, `_por` e `_referencia` preenchidos; a trilha tem antes (`pendente`) e depois (`concluida`). (CP-RN-63, CP-RN-70)
- **b. Dado** um documento exigido ainda `pendente`, **quando** se tenta concluir, **então** a recusa lista o documento e `verificacao` **não** muda. (CP-RN-64)
- **c. Dado** `sistema` marcando fora do ambiente `demo`, **quando** chama, **então** `403 sem_permissao`. (CP-RN-67)
- **d. Dado** a Marina Master da Atlas **sem** estar entre os representantes, **quando** o operador tenta confirmar os poderes, **então** a recusa informa a falta de prova. (CP-RN-66, CP-RN-51)
- **e. Dado** a Marina Master com poderes confirmados só na **Nova Rota**, **quando** se verifica a Atlas, **então** a pendência "Master sem poderes confirmados nesta conta" **continua**. (CP-RN-66; R-35)
- **f. Dado** a Atlas ainda com tudo pendente, **quando** a retaguarda consulta as pendências, **então** recebe a lista completa (validação, documentos, poderes) e **nada foi gravado** para formá-la. (CP-RN-68)
- **g. Dado** a empresa validada cujo endereço foi alterado (CP-H05), **quando** se consultam as pendências, **então** aparece "reconferir", e `verificacao` segue `concluida`. (CP-RN-42, CP-RN-68)
- **h. Dado** o mesmo CNPJ validado no Aurora, **quando** se consulta a empresa da Cometa, **então** a validação dela segue `pendente`. (CP-RN-71)
- **i. Dado** o Master da Atlas pelo IB, **quando** tenta marcar a validação, **então** `403 sem_permissao`. (CP-RN-63)

**Dependências para começar:** CP-H04, CP-H06 e CP-H07; D-14 e D-15 respondidas (lista e quem marca; hoje **abertas**); a parte de `verificacao` e `poderes` depende também de SDD-01 R-35 em código. **Para aceitar:** CC-H03 (liberação) lê o resultado; QA de isolamento, repetição, escalada e `sistema` fora de `demo`.

**Pendências com recomendação:** Q12, Q13 (com Q6), D-14, D-15.

---

### CP-H09 · Auditar o cadastro: trilha de perfil, empresa e representantes

**Relação:** **completa** SDD-01 8.1 e R-34. Consulta da trilha por alvo: SDD-B3 4.5.3 cita `GET /admin/trilha?alvoTipo=empresa&alvoId=` (proposta).

**Objetivo.** Quem audita consegue ver, para cada empresa, representante, documento e pessoa, **o que mudou, de quê para quê, quem mudou, quando e por quê**, sem segredo e sem vazar para outro parceiro.

**Regras de negócio**

- **CP-RN-72.** **Toda** escrita de cadastro grava trilha **na mesma transação** (R-34). Escrita sem trilha **não** é commitada.
- **CP-RN-73.** Cada linha traz: ação, alvo (tipo e id), `parceiro_id`, **antes**, **depois** (só o que mudou), **ator**, **motivo** (na retaguarda) e **data e hora em UTC**. A trilha só **acrescenta** (RNF-04; E17 RN-17.7).
- **CP-RN-74.** **Conteúdo proibido** na trilha, no log técnico e em erro: CPF aberto, senha, token, semente, confirmação, documento, link de documento, número completo de documento (R-09, SDD-01 8.2). CNPJ só mascarado na trilha.
- **CP-RN-75.** **Leitura da trilha** é da retaguarda com motivo (e registro de acesso). O IB lê só o que o SDD-01 8.1 já prevê para o Histórico da conta (`vinculo.*`, `master.trocar`, `sessao.encerrar_todas` da própria conta); **nada** de trilha de empresa ou de perfil de outra pessoa.
- **CP-RN-76.** **Isolamento.** Linha de trilha leva o `parceiro_id` do fato; consulta de um parceiro **nunca** traz linha de outro (RNF-03). Mudança de **pessoa** feita por um parceiro **não** aparece para o Master de outro.
- **CP-RN-77.** **Retenção e tamanho do que se guarda:** prazo **a decidir** (E17 propõe 5 anos; **verificar** ato normativo com o jurídico; Q15). Dado pessoal na trilha segue necessidade e finalidade (LGPD art. 6º; art. 37, registro das operações de tratamento; **verificar** texto).

**Critérios de aceite**

- **a. Dado** uma sequência (cadastro, alteração de endereço, inclusão de representante, validação), **quando** a retaguarda lê a trilha da Atlas, **então** vê quatro entradas em ordem, cada uma com antes, depois, ator, motivo e hora. (CP-RN-73)
- **b. Dado** uma escrita que falha depois de gravar a trilha, **quando** a transação reverte, **então** a trilha também **não** fica. (CP-RN-72; RNF-02)
- **c. Dado** a trilha de qualquer entrada, **quando** se lê o conteúdo, **então** não há CPF aberto, documento, senha ou token. (CP-RN-74)
- **d. Dado** a Atlas (Aurora) e outra empresa do mesmo CNPJ (Cometa), **quando** se lê a trilha de uma, **então** a outra não aparece. (CP-RN-76)
- **e. Dado** a leitura de trilha sem motivo, **quando** a retaguarda pede, **então** a recusa vale. (CP-RN-75)
- **f. Dado** o Master da Atlas, **quando** tenta ler a trilha de `empresa.alterar`, **então** `403 sem_permissao` ou "não encontrado". (CP-RN-75)

**Dependências para começar:** SDD-00 R-16 e a tabela de trilha existentes no Core de hoje; nomes das ações novas (Q3). **Para aceitar:** QA de log sem segredo e de isolamento.

**Pendências com recomendação:** Q3, Q15, Q16.

---

### CP-H10 · Fronteira com a abertura de conta (P135/P136, Fluxo B)

**Relação:** **corrige** **CC-RN-04** (`historias-contas-core.md`: "proposta incompleta pode ser guardada como pedido `em_analise`"), que **diverge** da decisão de 22/12 ("só o pedido completo") e do critério (c) deste cartão; **completa** CC-H01 a CC-H03 e ADR-2S 6. **Não duplica** P136 nem P151, que já estão na develop.

**Objetivo.** Deixar escrito **onde acaba o cadastro da empresa e onde começa a abertura**, para que cada regra tenha **um só dono** e nenhuma duplique conta, identidade ou cartão.

**Regras de negócio**

- **CP-RN-78.** **Donos** (ADR-2S, tabela de serviços): o **Cadastro e Onboarding** é dono de parceiro, **empresa titular, representantes, documentos, pedido de abertura e a aprovação**; o **Core Financeiro** é dono da conta, saldo e razão e **guarda só o id da empresa e a razão social da abertura** (`titular`). Este arquivo (CP-H03 a CP-H09) cobre o primeiro; CC-H01 a CC-H10 cobrem o pedido e a conta.
- **CP-RN-79.** **Pedido de abertura só referencia empresa completa.** Pedido que aponte empresa inexistente ou sem o cadastro completo é recusado (CC-RN-05; CP-RN-23). **Não** existe pedido `em_analise` guardando "o que falta": o `em_analise` do ADR-2S (6.1) passa a significar **a Sinergia está conferindo uma proposta já completa** (empresa, representantes e documentos), como o próprio ADR descreve (linha de `em_analise`), **não** preenchimento.
- **CP-RN-80.** **Quando a empresa nasce** (recomendação, Q14): a empresa titular nasce **completa**, na **mesma transação** do pedido, quando a proposta é salva; ou já existia completa (empresa de parceiro cadastrada antes). Salvar a proposta **não** cria rascunho de empresa **nem** conta (CC-RN-03). Recusa por incompletude derruba **tudo**: nem pedido nem empresa.
- **CP-RN-81.** **Master inicial.** O pedido leva o Master inicial **no mesmo pedido** (R-24; D-16 do SDD-01). A recomendação do SDD-01 (D-16) já era **manter o Master obrigatório**; com a decisão de 22/12 fica **sem** a hipótese de "salvar sem Master". O vínculo do Master **só nasce com a conta** (Fluxo B), então o pedido guarda os **dados para achar ou criar a pessoa**, e o **convite só sai com a conta confirmada** (CC-RN-20; DEC 20/12). **Não** se cria `pessoa` nem `credencial` antes da aprovação (evita identidade órfã, R-28; Q14).
- **CP-RN-82.** **O que a aprovação confere** (CC-H02): empresa completa, representantes com prova vigente e Master indicado. **O que a liberação confere** (CC-H03, R-35): `verificacao = concluida` e Master com poderes confirmados **para esta conta** (CP-H08). **Aprovar não libera dinheiro.**
- **CP-RN-83.** **Conta em abertura não recebe crédito** (decisão 4): nenhuma regra deste arquivo cria exceção, e CP-H08 **não** movimenta nada.
- **CP-RN-84.** **Mesma empresa, outra conta.** Abrir uma segunda conta para empresa **já cadastrada** reaproveita a empresa (e a validação já concluída), **sem** recadastrar; o Master daquela conta precisa de poderes **confirmados para essa conta nova** (R-35; CP-RN-66).
- **CP-RN-85.** **Dado incompleto na recusa de abertura** devolve a **mesma forma de lista** do CP-RN-25 (campos faltantes da empresa, dos representantes e do Master), para o chamador corrigir de uma vez.

**Critérios de aceite**

- **a. Dado** uma proposta da Atlas **sem** endereço, **quando** a Sinergia salva, **então** a recusa lista o endereço, **nenhum** pedido, **nenhuma** empresa e **nenhuma** `pessoa` nascem. (CP-RN-79, CP-RN-80)
- **b. Dado** a proposta completa, **quando** é salva, **então** nasce o pedido (com ID durável) **e** a empresa completa; **não** existe conta, número, saldo, tarifário nem convite. (CP-RN-80; CC-H01.e)
- **c. Dado** a proposta apontando uma empresa que existe só em **outro** parceiro, **quando** é salva, **então** a recusa é de "não encontrado". (R-31; CP-RN-79)
- **d. Dado** o pedido aprovado, **quando** a conta nasce, **então** continua `em_abertura`, sem crédito, e `verificacao` segue `pendente` até CP-H08. (CP-RN-82, CP-RN-83)
- **e. Dado** a Atlas já validada e um segundo pedido de conta, **quando** é aprovado, **então** a empresa **não** é recadastrada, a validação continua `concluida`, mas a **liberação da nova conta** exige poderes do Master **nela**. (CP-RN-84)
- **f. Dado** a mesma proposta repetida com a mesma chave, **quando** chega, **então** o **mesmo** pedido volta e **uma** empresa existe. (CC-RN-06; E17 RN-17.9)
- **g. Sem permissão. Dado** o Master da Atlas pelo IB, ou um token que não é o da retaguarda da Sinergia, **quando** tenta salvar uma proposta ou criar o pedido de abertura, **então** a resposta é `403 sem_permissao` (ou `401` se o token for inválido ou a sessão estiver em `aguardando_token`), e **não** nasce nenhum pedido, nenhuma empresa nem nenhuma `pessoa`. (CP-RN-78, CP-RN-80)

**Dependências para começar:** CC-H01 a CC-H03; ADR-2S aceito; **o cartão do arquiteto que ajusta SDD-01, SDD-03, SDD-B3 e o ADR ao Fluxo B e à regra "só completo"** (hoje há textos escritos para rascunho); Q14. **Para aceitar:** plano de QA J-20B e J-21B atualizado para a recusa por incompletude.

**Pendências com recomendação:** Q5, Q6, Q14.

---

## 3. Requisitos não funcionais (verificáveis na API)

- **RNF-01 Idempotência.** Toda escrita leva chave; repetir devolve o mesmo resultado e **uma** trilha; corpo diferente com a mesma chave é `409 chave_em_uso` (E17 RN-17.9, RN-17.10).
- **RNF-02 Atomicidade.** Cadastro, representantes, referências, trilha e (no pedido) a empresa **numa só transação**; tudo ou nada.
- **RNF-03 Isolamento por parceiro.** Toda leitura e escrita roda com `parceiro_id` no filtro; pessoa e credencial só pelo módulo de identidade (R-07; SDD-01 3.10). Empresa, representante, documento e trilha de outro parceiro são "não encontrado".
- **RNF-04 Trilha.** Só acrescenta; antes, depois, ator, motivo, hora; prazo de guarda **a decidir** (Q15).
- **RNF-05 Dado pessoal.** CPF só cifrado e em HMAC; máscara na leitura; nunca em log, trilha, erro ou exemplo; documento só como referência. Base: R-09, SDD-01 8.2, LGPD (**verificar**).
- **RNF-06 Desempenho.** Leitura de perfil e de empresa com meta de tempo **não definida**; pergunta Q21 (mesma da Q15 do arquivo de contas).
- **RNF-07 Sem segredo em exemplo.** Os exemplos usam só dados inventados (seção 6).

## 4. Perguntas abertas ao Tide (cada uma com recomendação)

1. **Q1. Quais campos do perfil a pessoa edita?** Nenhuma fonte escrita lista. **Recomendação:** editáveis só **e-mail e celular**; **verificados** (CPF, nome, nascimento, mãe, pai, documento) só pela retaguarda, com motivo e referência (CP-RN-04). Motivo: o Master de cada parceiro vê o nome real (SDD-01 D-04).
2. **Q2. Mudar e-mail ou celular exige confirmação, prova do novo valor e derruba sessões?** **Recomendação:** exige confirmação (senha e token, R-29); e-mail novo só vale depois de provado; **não** derruba sessões (só senha derruba, D-07/R-22). O mecanismo de prova é da frente de Segurança.
3. **Q3. Nome da rota, esquemas e nomes de ação de trilha** (perfil, alteração de empresa, representantes, documentos, verificação, poderes, trilha). Nada escrito. **Recomendação:** o arquiteto define dono do contrato de identidade e cadastro (o PI Planning já pede) e escreve num cartão de contratos, junto com a D-A17.1.
4. **Q4. O que o IB (Master) vê dos "Dados cadastrais" da empresa?** SDD-02 D-08 recomenda que o "Dados cadastrais" do mínimo seja **da pessoa**; E14 RN-40 deixa "Dados cadastrais" **só do Master**. **Recomendação:** perfil da pessoa no mínimo de todos (CP-H01); empresa só ao Master, **somente leitura** e **só** os campos marcados "IB" no dicionário (CNPJ mascarado, razão social, nome fantasia).
5. **Q5. O que é "completo" na empresa?** **Recomendação:** os campos de classe Rascunho **e** Ativação da lista base (CNPJ, razão social, contato, endereço, atividade, ≥ 1 representante com prova e vigência, referência dos documentos exigidos) mais os condicionais **quando** a regra disser que se aplicam; validação e poderes do Master ficam **de fora** (são ações depois). Se o Tide quiser só a classe Rascunho, o "completo" encolhe, mas a empresa ainda não poderá ser validada.
6. **Q6. Qual recusa para cadastro incompleto, e em que formato?** **Recomendação:** `422 cadastro_incompleto` com a lista de campos em `detalhes` (como a recomendação da Q1 do arquivo de contas, `422 ativacao_pendente`), e `400 entrada_invalida` só para formato. Não existe código escrito; confirmar também se o `erroCoreSchema` já comporta `detalhes`.
7. **Q7. Quem pede e quem aprova a alteração da empresa?** **Recomendação:** o pedido chega à Sinergia por atendimento (fora do Core); a retaguarda altera com motivo e referência da prova; **razão social e representantes** passam pelo workflow (X9) com segunda pessoa; o resto, direto com motivo.
8. **Q8. Alterar dado validado reabre a validação?** **Recomendação:** **não** reabre; gera pendência de reconferência e a conta continua (D-17).
9. **Q9. Representante: papel, limites e armazenamento.** **Recomendação:** lista de papéis curta a definir com o jurídico; limites só **registrados** (não aplicados); CPF como na R-09, em tabela da empresa, **sem** ligação automática com `pessoa`.
10. **Q10. Poder vencido.** **Recomendação:** não vale para novas confirmações; não derruba conta nem Master já confirmado; gera pendência. Código de recusa a decidir.
11. **Q11. Documentos exigidos para o cadastro "completo".** A lista é a DR-21/D-14 (sem resposta). **Recomendação:** até a resposta, exigir como **regra de produto** (não como norma): ato constitutivo da empresa e, por representante, prova de identidade e prova de poderes, só como **referência**.
12. **Q12. `verificacao_referencia` é obrigatória ao concluir?** O dicionário diz sim (Etapa A); a rota tem `referencia?`. **Recomendação:** obrigatória.
13. **Q13. O que o Core confere antes de aceitar `concluida`?** **Recomendação:** empresa ativa, representante vigente e documentos exigidos conferidos (CP-RN-64), usando a lista configurada.
14. **Q14. Quando a empresa e o Master nascem no Fluxo B.** Nada escrito. **Recomendação:** a empresa nasce completa **junto com o pedido**, na mesma transação; o Master é só **dado do pedido** até a aprovação (sem `pessoa` nem `credencial` órfãs); o convite sai com a conta.
15. **Q15. Retenção da trilha e dos dados de empresas e representantes encerrados.** E17 propõe 5 anos. **Recomendação:** manter 5 anos e **verificar** com o jurídico (não inventar).
16. **Q16. Forma de e-mail e celular na trilha** (inteiros, mascarados ou resumo). **Recomendação:** inteiros na trilha interna, **mascarados** em qualquer leitura de exibição; CPF e documento nunca inteiros.
17. **Q17. Quando beneficiário final e dados econômicos "se aplicam"** (D-20). **Recomendação:** o jurídico e a conformidade definem; até lá **não** são exigidos de ninguém e o cadastro não os pede.
18. **Q18. Dígito verificador do CNPJ com letras.** **Recomendação:** conferir na norma da Receita antes de implementar (SDD-09, D-14); até lá validar só o formato e **não** inventar o cálculo.
19. **Q19. CNPJ errado no cadastro.** O CNPJ é fixo. **Recomendação:** encerrar a empresa e recadastrar pela retaguarda, **antes** de existir conta; com conta, caso à parte, a decidir.
20. **Q20. Códigos P135 e P136 e a pasta `done`.** Não achei documentos com esses códigos nem a pasta no repositório. **Recomendação:** o orquestrador confirmar se o conteúdo é o dos SDDs e do ADR-2S, ou enviar os arquivos.
21. **Q21. Meta de tempo de resposta** das leituras. **Recomendação:** definir junto com a frente de Contas (mesma pergunta).

**Textos que precisam ser ajustados por outros donos** (este arquivo **não** os edita): SDD-01 R-36 e D-16; SDD-01 3.3.1 (classe "Rascunho"); SDD-B3 4.5.3 item 7; E19 RN-19.39 e RN-19.42; E14 H14.2 critério i; CC-RN-04 (arquivo de contas); comparativo P129, seção 4 ("proposta incompleta pode ser guardada").

## 5. Normas e verificações

Consulta em **22/12/2026**, só por busca indexada em bcb.gov.br e normativos.bcb.gov.br; **o texto consolidado vigente não foi aberto**. Por isso tudo abaixo segue **"verificar"** antes de qualquer regra virar "obrigatória por norma" (SDD-01 3.3.3):

- **Circular BCB nº 3.978, de 23/01/2020** (prevenção à lavagem de dinheiro; procedimentos de identificação e qualificação do cliente). A busca indicou: **art. 16** (identificação; para pessoa jurídica, firma ou denominação social, CNPJ e, em redação mais recente, endereço da sede) e **art. 17** (manter as informações atualizadas). As versões do texto **divergem** entre si, então a redação vigente é "verificar". Fontes: [Circ. 3.978, normativos.bcb.gov.br](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50905/Circ_3978_v6_P.pdf). A lista de dados de qualificação da pessoa jurídica (faturamento, sede, beneficiário final) apareceu **só** em material de supervisão, que não tem força de norma: **verificar** o artigo.
- **Resolução CMN nº 4.753, de 26/09/2019** (abertura, manutenção e encerramento de conta de depósitos). A busca indicou **art. 2º** (verificar identidade e qualificação de titulares **e representantes**), **art. 4º, VI** (contrato prevê atualização das informações) e **art. 8º** (critérios de identificação formalizados e à disposição do BCB); também que a redação vigente teria sido alterada pela **Resolução CMN 5.261/2025** (vigência 1/12/2025). Fonte: [Res. 4.753, normativos.bcb.gov.br](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50847/Res_4753_v6_P.pdf). **Verificar** número do artigo e texto vigente.
- **Resolução BCB nº 96/2021** (conta de pagamento): **não consultada**. **Verificar**; vale só se a conta for de pagamento (SDD-01 3.3.3, D-18).
- **LGPD (Lei 13.709/2018):** art. 6º (finalidade, necessidade, qualidade dos dados), art. 18, III (correção de dados incompletos, inexatos ou desatualizados) e art. 37 (registro das operações de tratamento). **Não consultada em fonte oficial nesta sessão** (planalto.gov.br): **verificar** os artigos e a redação antes de citar como obrigação.
- **Lista de documentos de pessoa jurídica:** a resolução remete aos critérios **internos** da instituição (art. 8º): a lista **não** é fixada pelo texto da norma. É a DR-21 / D-14, para o Tide e o jurídico.
- **CNPJ alfanumérico:** a conta do dígito verificador **a conferir** na norma da Receita (SDD-09, D-14; SDD-01 3.3.2).
- **Prazo de guarda da trilha** e **fuso do vencimento de poderes:** **verificar**.

Nenhuma regra regulatória foi inventada; onde a norma não está confirmada, a exigência vale como **regra de produto**.

## 6. Dados de exemplo

Fictícios: empresa **Atlas Comercial Ltda.** (parceiro de teste Aurora), **Nova Rota Transportes** (segunda empresa do mesmo parceiro), **Ateliê Verde** (parceiro Cometa, para teste de isolamento), com um **mesmo CNPJ fictício** cadastrado nos dois parceiros para provar a separação. Pessoas: Master **Marina Duarte** (CPF fictício mascarado `***.456.789-**`; vínculos nos dois parceiros), representante **Beatriz Lemos** (CPF fictício `***.111.222-**`), um Operador sem permissões. Referências de documento fictícias (`DOC-0001`, `DOC-0002`). Nenhum dado real, e nenhuma marca do protótipo. Valores de CNPJ: a massa define dois fictícios, um numérico e um alfanumérico, **sem** afirmar dígito verificador válido (Q18).

## 7. Sugestão de organização para quando o Tide liberar (sem criar cartão)

Ordem lógica de dependência, **sem prazo e sem sprint**; o papel é sempre **backend do Core** (nenhuma história tem front-web ou front-mobile). Arquivos prováveis: módulo de identidade do Core (pessoa, credencial, vínculo) e o serviço de Cadastro e Onboarding (empresa, representantes, documentos), conforme o corte do ADR-2S.

1. **Antes de tudo (arquiteto):** ajustar SDD-01, SDD-03, SDD-B3 e ADR-2S à regra "só completo" e ao Fluxo B; escrever os esquemas (D-A17.1) e nomear as rotas (Q3); aceite do ADR-2S.
2. **QA** escreve a bateria antes do código (acesso negado, isolamento entre parceiros, escalada, replay, trilha e log sem segredo), com a massa da seção 6.
3. **CP-H01 e CP-H02** (perfil) andam sozinhas: dependem só de Q1 a Q3 e da confirmação R-29.
4. **CP-H04** (cadastro completo) depende de D-19, D-20, Q5, Q6 e Q11; **CP-H03** e **CP-H05** vêm depois dela; **CP-H06** e **CP-H07** entram **junto** com CP-H04, porque o cadastro completo exige representante e referências.
5. **CP-H08** depende de CP-H04, CP-H06, CP-H07 e de D-14 e D-15; **CP-H09** acompanha todas; **CP-H10** só fecha com CC-H01 a CC-H03.

## 8. O que este arquivo não faz

Não edita SDD, ADR, épico, índice, contrato nem arquivo de outro PO. Não escreve interface, código, configuração, tela, BFF, crédito ou cartões. Não cria cartão, não mexe no Program Board, não decide pelo Tide e **não libera** implementação, sprint ou fila.
