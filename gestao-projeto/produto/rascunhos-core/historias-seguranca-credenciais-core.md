# Core · histórias de senhas, sessão, horário de acesso e histórico de acessos

**Situação: planejado, não liberado para implementação.** Rascunho de produto do PO Segurança · **Data:** 22/12/2026 · **Cartão:** P174-PO-CORE-SEGURANCA-CREDENCIAIS-SESSAO · **Épico de origem:** CORE-F (E14, E02, E12 e E17) · **Pedido:** Tide, 22/12 (comunicacao/26, frente "Cadastro, Perfil, Segurança e Gestão de Acesso").

Este arquivo só escreve histórias e requisitos. **Não** edita SDD, ADR, épico, índice nem código, **não** cria cartão e **não** inicia sprint ou Program Board. Enquanto o Tide não liberar, nenhum dev trabalha a partir daqui.

## 0. Como ler

**Escopo.** Só o Core: regra de negócio, comportamento das APIs e critérios que se verificam **direto na API**. Sem tela, UX, BFF, Web, Mobile, crédito ou cartões. "BFF" e "retaguarda" aparecem só como **quem chama a rota**.

**Contrato.** Nome de rota, campo e código de erro só aparecem quando já estão **escritos** no SDD-01 (seção 4.2, regras R-xx e erros). O SDD-01 ainda é **proposta do arquiteto**, e este arquivo não cria contrato novo. Onde falta definição, a história diz **"pendente"** e vira pergunta (seção 4).

**Decisões vigentes, não reabertas** (Tide, 22/12, comunicacao/26-decisoes):

1. **Só o Master agora**; permissões detalhadas depois. Aqui: gestão de acessos de outra pessoa (encerrar sessões, definir horário do usuário) é só do Master (SDD-01 R-23).
2. **Sem rascunho incompleto** de abertura nem cadastro de empresa incompleto: só entra completo. Efeito aqui: o convite do Master só existe com a conta confirmada, então não há credencial para "conta sem pedido".
3. **Conta em abertura não recebe crédito.** Não afeta credenciais; fica anotado só para ninguém ligar "senha criada" a "conta liberada".
4. **Não duplicar identidade nem conta.** Uma `pessoa` por CPF e uma `credencial` por pessoa, valendo em todos os parceiros vinculados (Q14.5, RN-28 do E14; SDD-01 R-07 e R-08).

**Fontes** (siglas):

| Sigla  | Arquivo                                                                                                                                                         |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SDD-01 | [arquitetura/sdd/SDD-01-multitenant-identidade.md](../../arquitetura/sdd/SDD-01-multitenant-identidade.md) (R-01 a R-37, tabelas 3.6 e 3.8, rotas 4.2, erros 7) |
| SDD-10 | [arquitetura/sdd/SDD-10-logs-compliance.md](../../arquitetura/sdd/SDD-10-logs-compliance.md) (trilha, guarda)                                                   |
| E02    | [epicos/E02-acesso.md](../epicos/E02-acesso.md) (RN-2.x, Q2.1 a Q2.4)                                                                                           |
| E12    | [epicos/E12-conta-e-configuracoes.md](../epicos/E12-conta-e-configuracoes.md) (RN-12.15 a RN-12.25)                                                             |
| E14    | [epicos/E14-acessos-e-multitenant.md](../epicos/E14-acessos-e-multitenant.md) (RN-26, RN-28, divergência 17)                                                    |
| DEC    | [02-decisoes.md](../../02-decisoes.md) (linha 176: horário de acesso, "o modelo da ADR já reserva lugar")                                                       |

**Cartões P103, P135, P136, SDD-02, SDD-08, SDD-09, H17.7 e H14** citados no pedido: usei só o SDD-01, SDD-10, E02, E12 e E14, que li. O que SDD-02 (permissões) e SDD-09 (parâmetros do parceiro) disserem sobre o tema **não foi conferido aqui**: **verificar** antes de aceitar. Não achei documento com os códigos P103, P135 e P136 (mesma ressalva do arquivo de contas).

**Dois "históricos de acessos" que não se misturam.** (a) A aba **Histórico** da Gestão de acessos é do **Master** e conta mudanças de acesso e permissão da conta (SDD-10, matriz). (b) O **histórico de acessos do próprio usuário** (SC-H08) é dele, lista os **seus** eventos de entrada e é o que o E12 RN-12.24 já pede na tela. São leituras diferentes; a (b) não mostra nada de ninguém além do próprio.

**Legenda:** **completa** (acrescenta ao escrito), **corrige** (diverge de outra fonte), **cria** (não existe).

## 1. Mapa das histórias

| Código | História                                                   | Relação                                                              | Fonte principal                   |
| ------ | ---------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------- |
| SC-H01 | Definir a senha no primeiro acesso (convite)               | **completa** SDD-01 R-28, 3.6 (`pendente`)                           | SDD-01, E14                       |
| SC-H02 | Trocar a própria senha                                     | **completa** SDD-01 R-08, R-22; **corrige** formato (Q1)             | SDD-01, E12 RN-12.20/21           |
| SC-H03 | Recuperar a senha (esqueci)                                | **cria** (SDD-01 deixa "fora da fila")                               | E02 H2.4, Q2.3                    |
| SC-H04 | Errar senha ou token, bloquear e desbloquear a credencial  | **completa** SDD-01 R-11, R-12; **corrige** prazo de bloqueio (Q2)   | SDD-01, E02 Q2.1                  |
| SC-H05 | Confirmar ação sensível com senha eletrônica e token       | **completa** SDD-01 R-29, E14 RN-26                                  | SDD-01, E14                       |
| SC-H06 | Ciclo da sessão: nascer, expirar e ser encerrada por regra | **completa** SDD-01 R-13 a R-22, R-06, R-32; **corrige** prazo (Q5)  | SDD-01, E02 Q2.2                  |
| SC-H07 | Horário de acesso: janela, fuso e bloqueio fora dela       | **cria** (só existe "lugar reservado", sem regra)                    | DEC linha 176, E14 divergência 17 |
| SC-H08 | Histórico de acessos do próprio usuário                    | **cria** (a tela já pede 10 itens; o Core não tem a leitura escrita) | E12 RN-12.24, comunicacao/26      |

**Fica fora:** Esqueci a senha por canal de envio (e-mail ou SMS: entrega é de integração, não de regra), troca e ativação do token TOTP, dispositivos, QR Code de desafio, token de dispositivo móvel e matriz de permissões. Estão na frente de segurança em paralelo (comunicacao/26) e no SDD-02. Aqui o **token** só entra como **segundo passo** que as histórias consomem.

## 2. Papéis das credenciais (vale para todas as histórias)

| Papel                               | O que prova                                       | Hoje no SDD-01                                                                                                     | Uso                                        |
| ----------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| **Senha de acesso**                 | quem entra (1º passo, junto com o CPF)            | `credencial.senha_hash`; `loginSenhaSchema` aceita 6 a 8 dígitos (6 só na demonstração)                            | `POST /core/v1/sessoes`                    |
| **Senha eletrônica / transacional** | quem **confirma** uma ação sensível já dentro     | o mesmo `senha_hash` (`senhaEletronicaSchema`: 8 dígitos, igual à troca); a rota de confirmação pede senha e token | `POST /core/v1/sessoes/atual/confirmacoes` |
| **Token (TOTP)**                    | 2º fator: algo que a pessoa tem                   | semente cifrada em `credencial`                                                                                    | login (2º passo) e confirmação             |
| **Token da sessão**                 | prova da sessão aberta (opaco, vai em `X-Sessao`) | `sessao.token_hash` (SHA-256); não é senha de ninguém                                                              | todo pedido do BFF                         |

**Hoje o SDD-01 guarda uma senha só** e a usa nos dois papéis. O pedido fala em duas ("de acesso" e "eletrônica/transacional"). Se são **dois segredos distintos** ou **um só com dois usos** não está decidido: **Q1**. Até lá, as histórias valem para "a senha" e dizem em que papel ela é usada.

**Regras comuns (SC-RN-00)**, valem em todas as histórias:

- **SC-RN-00a.** A senha **nunca** é gravada nem devolvida em claro: guarda só o `scrypt` com sal por pessoa e pimenta de ambiente, comparação em tempo constante (SDD-01 R-10). Nenhuma resposta, trilha, log técnico, erro, `operacao.pedido` ou tabela de idempotência traz senha, token, semente ou CPF aberto (SDD-01 R-09, R-34; SDD-00 R-15).
- **SC-RN-00b.** Resposta de erro do passo da senha é **sempre a mesma** (`401 credenciais_invalidas`, "CPF ou senha inválidos.") para CPF inexistente, CPF sem vínculo neste parceiro, senha errada e credencial bloqueada, com o mesmo tempo aproximado (SDD-01 R-11).
- **SC-RN-00c.** Rotas de senha, sessão e confirmação **não** usam a tabela de idempotência (a resposta leva token; guardar seria guardar segredo) e **repetir** é seguro pelo desenho de cada uma (SDD-01 6.2).
- **SC-RN-00d.** Toda mudança de credencial grava **trilha na mesma transação**, com quem, quando, o motivo e o **resultado**, sem valores (SDD-01 R-34).
- **SC-RN-00e.** Uma credencial por **pessoa**: o que muda vale em todos os parceiros vinculados, e nenhuma resposta ao cliente diz **quantos nem quais** parceiros (SDD-01 R-07, R-08).

---

## 3. Histórias

### SC-H01 · Definir a senha no primeiro acesso

**Relação:** **completa** o SDD-01 R-28 e a tabela 3.6 (credencial `pendente` = sem senha ainda).

**Cartão.** Como pessoa convidada (Master inicial ou usuário), quero definir minha senha de acesso no primeiro uso, para entrar na conta sem que ninguém conheça a minha senha.

**Conversa.**

- O convite cria `pessoa` e `credencial` `pendente` (ou só o vínculo, se o CPF já existe: **nesse caso a pessoa já tem senha e esta história não se aplica**, SDD-01 R-28).
- **Pendente (Q3):** como a pessoa prova que é a convidada (código de ativação do convite, validade, uso único). O SDD-01 diz que ativação fica no "SDD de segurança da pessoa (fora da fila)". O mecanismo **não está escrito**; esta história só fixa **o que o Core exige**, não como o código é entregue.
- Fora: entrega do código por e-mail ou SMS, e criação do token (outra frente).

**Regras de negócio**

- **SC-RN-01.** Só uma credencial `pendente` aceita definir a primeira senha; credencial `ativa` ou `bloqueada` recusa (a troca é a SC-H02).
- **SC-RN-02.** A prova de convite é **de uso único e de validade curta**; depois de usada ou vencida, não vale (prazo: **Q3**, recomendação 72 horas).
- **SC-RN-03.** A senha nova segue o formato de **SC-RN-07** e é confirmada duas vezes só na tela; o Core recebe a senha **uma vez**.
- **SC-RN-04.** Ao definir, a credencial passa a `ativa`, `senha_alterada_em` é gravado, `tentativas_senha` zera, o vínculo **não** muda de situação (quem libera acesso é o Master pela gestão de acessos) e **nenhuma sessão** é aberta (a pessoa entra pelo login normal).
- **SC-RN-05.** Convite **repetido** para o mesmo CPF e a mesma conta não cria segunda credencial (`409 usuario_ja_vinculado` na origem, SDD-01 R-28).
- **SC-RN-06.** A trilha registra "senha definida" com o resultado, sem valor e sem a prova usada.
- **SC-RN-07 (formato da senha, vale para SC-H01 a SC-H03).** Hoje escrito: **8 dígitos, só números, sem sequência, sem todos iguais e diferente da atual** (E12 RN-12.20; `senhaEletronicaSchema`, SDD-01 4.4). **Pendente (Q1):** se o login real aceita 6 (hoje só a demonstração). Recusa: `422 senha_fraca` (SDD-01 4.2).

**Critérios de aceite**

- **a. Dado** Marina Duarte (fictícia) convidada para a Atlas Comercial Ltda. com credencial `pendente` e prova válida, **quando** o Core recebe uma senha dentro de SC-RN-07, **então** a credencial vira `ativa`, a trilha registra o evento sem valor e a resposta não traz a senha. (SC-RN-04, SC-RN-06)
- **b. Dado** a senha `12345678` ou `11111111`, **quando** chega, **então** `422 senha_fraca` e a credencial continua `pendente`. (SC-RN-07)
- **c. Dado** a prova já usada, **quando** chega de novo, **então** é recusada com a mesma resposta de prova inválida, sem dizer se a pessoa existe. (SC-RN-02, SC-RN-00b)
- **d. Dado** a prova vencida, **quando** chega, **então** é recusada e a pessoa precisa de um convite novo reemitido pelo Master. (SC-RN-02)
- **e. Dado** a credencial já `ativa`, **quando** chega uma definição de primeira senha, **então** é recusada e a senha **não** muda. (SC-RN-01)
- **f. Dado** a repetição do mesmo pedido logo depois de um sucesso, **quando** chega, **então** é recusada como em (e); nada muda e nenhuma segunda senha vale. (SC-RN-00c)
- **g. Dado** qualquer resposta, trilha e log desse fluxo, **quando** busco o texto da senha, **então** não há ocorrência. (SC-RN-00a)

**Dependências para começar:** respostas Q1 e Q3; SDD-01 aceito pelo Tide. **Para aceitar:** parceiro fictício habilitado e convite emitido pelo Master (história de convite, E14 H14.8 e SDD-01 R-28).

---

### SC-H02 · Trocar a própria senha

**Relação:** **completa** SDD-01 R-08 e R-22 (rota `POST /core/v1/pessoas/eu/senha`); **corrige** a divergência 6 × 8 dígitos (E02 Q2.4).

**Cartão.** Como usuário logado, quero trocar minha senha, para renovar o acesso sem ajuda de ninguém e sem derrubar a minha sessão atual.

**Conversa.**

- A troca exige sessão `autenticada` ou `com_conta`, a **senha atual** e a **confirmação por token** (E12 RN-12.21; SDD-01 4.2 lista `422 confirmacao_invalida`).
- "Troca vale para todos os parceiros" é regra decidida (Q14.5). A **mensagem** que avisa isso é da tela, fora daqui.
- **Fora:** expiração periódica da senha (Q4).

**Regras de negócio**

- **SC-RN-08.** Para trocar, o Core exige: sessão válida, **senha atual correta** e confirmação válida por token (rota de confirmações, SC-H05). Senha atual errada soma em `tentativas_senha` (SC-H04).
- **SC-RN-09.** A senha nova segue SC-RN-07 e é **diferente da atual** (`422 senha_fraca`).
- **SC-RN-10.** Trocar a senha encerra as **outras** sessões da pessoa, em **todos** os parceiros, com motivo `senha_alterada`; a sessão atual **continua** (SDD-01 R-22, **proposta**, D-07: confirmar com o Tide, Q6).
- **SC-RN-11.** A troca grava `senha_alterada_em`, zera `tentativas_senha` e registra trilha sem valores. A resposta devolve só o que o `senhaTrocadaSchema` já define (**verificar** o conteúdo exato no código; não inventar).
- **SC-RN-12.** Trocar a senha **não** muda token, vínculo, permissão nem situação da conta.
- **SC-RN-13.** Repetir o mesmo pedido de troca com a mesma senha atual **falha**, porque a atual já mudou (SDD-01 6.2).

**Critérios de aceite**

- **a. Dado** Marina logada com a senha atual correta e o token válido, **quando** envia uma senha nova válida, **então** `200`, `senha_alterada_em` é gravado e as outras sessões dela, em qualquer parceiro, ficam `encerrada` com motivo `senha_alterada`; a atual segue ativa. (SC-RN-08, SC-RN-10)
- **b. Dado** a senha atual errada, **quando** envia, **então** recusa (`401`) e `tentativas_senha` sobe 1; **nada** muda. (SC-RN-08)
- **c. Dado** o token inválido ou ausente, **quando** envia, **então** `422 confirmacao_invalida` e a senha **não** muda. (SC-RN-08)
- **d. Dado** a nova senha igual à atual, em sequência ou toda igual, **quando** envia, **então** `422 senha_fraca`. (SC-RN-09)
- **e. Dado** a mesma troca repetida logo depois do sucesso, **quando** chega, **então** falha porque a "senha atual" informada já não vale; nada muda. (SC-RN-13)
- **f. Dado** uma sessão vencida ou encerrada, **quando** chega a troca, **então** `401 sessao_invalida` com o mesmo corpo de qualquer sessão inválida. (SDD-01 R-13)
- **g. Dado** Marina com vínculos em dois parceiros fictícios, **quando** troca a senha por um deles, **então** a resposta e a trilha visível à conta **não** informam o outro parceiro. (SC-RN-00e)
- **h. Dado** uma tentativa sem ser a própria pessoa (sessão de outra pessoa), **quando** chega, **então** o ator é derivado da sessão e não do corpo; o campo `usuario`, se vier, é ignorado. (SDD-01 R-13, 4.4)

**Dependências:** SC-H05 (confirmação), SC-H04 (contador); **sessão** da SC-H06. Perguntas: Q1, Q4, Q6.

---

### SC-H03 · Recuperar a senha (esqueci)

**Relação:** **cria**. O SDD-01 só diz que é de um "SDD de segurança da pessoa (fora da fila)"; o E02 H2.4 só descreve a demonstração.

**Cartão.** Como usuário que perdeu a senha, quero recuperá-la comprovando quem sou por outro caminho, para voltar a entrar sem depender de atendimento.

**Conversa.**

- **Não há regra escrita** de como validar a pessoa no produto real. E02 Q2.3 propõe "código por e-mail e celular cadastrados, mais o token" e deixa a regra do Banco Central em **verificar**. **Q3** resume.
- O recuperar **não pode revelar** se um CPF existe (mesma resposta sempre, SC-RN-00b).
- Fora: envio do código (e-mail, SMS) e a tela (RN-2.13 do E02).

**Regras de negócio**

- **SC-RN-14.** O pedido de recuperação responde **sempre igual**, exista ou não o CPF, tenha ou não vínculo no parceiro, em tempo aproximado igual (anti-enumeração, R-11).
- **SC-RN-15.** A prova de recuperação é **de uso único, validade curta (recomendação: 15 minutos), presa à pessoa e ao pedido** e limitada em tentativas (recomendação: 5); depois disso, é invalidada.
- **SC-RN-16.** Quem recupera precisa de **dois fatores diferentes** (recomendação: código no canal cadastrado **e** token TOTP, E02 Q2.3). Pessoa **sem token ativo** não recupera sozinha: vai para a retaguarda (**Q3**).
- **SC-RN-17.** Recuperar concluída: nova senha por SC-RN-07, `tentativas_senha` zera, credencial `bloqueada` volta a `ativa` (SDD-01 R-12 já aceita este caminho de desbloqueio), e **todas** as sessões da pessoa, em todos os parceiros, são encerradas (motivo `senha_alterada`), **inclusive** qualquer sessão aberta durante o pedido.
- **SC-RN-18.** O pedido e a conclusão geram trilha com o resultado, sem a prova nem a senha. O **dono do cadastro** é avisado do evento por canal já cadastrado (recomendação; **Q3**).
- **SC-RN-19.** A recuperação vale para a pessoa (todos os parceiros, SDD-01 R-08; E02 RN-2.15).
- **SC-RN-20.** Há **limite de pedidos** de recuperação por CPF e por origem em uma janela (valor: **Q3**; recomendação 5 por hora). Esgotado, a resposta continua igual à da SC-RN-14.

**Critérios de aceite**

- **a. Dado** um CPF fictício cadastrado e outro inexistente, **quando** cada um pede recuperação, **então** as duas respostas são iguais em corpo e tempo aproximado. (SC-RN-14)
- **b. Dado** a prova correta dentro do prazo e o token válido, **quando** a nova senha chega, **então** a senha troca, o contador zera e todas as sessões dela encerram com `senha_alterada`. (SC-RN-17)
- **c. Dado** a prova vencida ou já usada, **quando** chega, **então** é recusada e a senha **não** muda. (SC-RN-15)
- **d. Dado** a prova errada 5 vezes, **quando** a 6ª chega, **então** a prova fica inválida e é preciso pedir outra. (SC-RN-15)
- **e. Dado** a credencial `bloqueada` pelas tentativas, **quando** a recuperação conclui, **então** volta a `ativa`. (SC-RN-17)
- **f. Dado** uma pessoa sem token ativo, **quando** pede recuperação, **então** a resposta é igual às demais e **nada** é concluído sem passar pela retaguarda. (SC-RN-16)
- **g. Dado** o limite de pedidos esgotado, **quando** chega outro, **então** a resposta é igual à da (a), mas nenhuma prova nova é criada. (SC-RN-20)
- **h. Dado** o fluxo completo, **quando** busco senha, prova ou token em resposta, trilha e log, **então** não há ocorrência. (SC-RN-00a)

**Dependências:** respostas Q1, Q3 (método, prazos) e Q4; norma do Banco Central sobre autenticação (seção 5, **verificar**). **Não pode começar** sem Q3.

---

### SC-H04 · Errar senha ou token, bloquear e desbloquear a credencial

**Relação:** **completa** SDD-01 R-11, R-12 e R-14; **corrige** o texto do E02 Q2.1 ("30 minutos") frente ao SDD-01 ("desbloqueio só pela retaguarda ou por Esqueci a senha"). **Q2**.

**Cartão.** Como Banco parceiro, quero que tentativas erradas bloqueiem a credencial, para impedir adivinhação de senha e token.

**Regras de negócio**

- **SC-RN-21.** Cada **senha** errada soma 1 em `tentativas_senha`; cada **token** errado soma 1 em `tentativas_token`; acerto zera **o contador do passo**. Contagem sob trava de linha (`FOR UPDATE` na credencial), para ser exata em tentativas simultâneas (SDD-01 6.1).
- **SC-RN-22.** No limite `identidade.tentativasMaximas` (**padrão proposto 5**, D-03 do SDD-01), a credencial vai para `bloqueada` e **todas** as sessões da pessoa são encerradas. Vale em todos os parceiros (consequência aceita).
- **SC-RN-23.** Dentro de uma mesma sessão `aguardando_token`, **3** tokens errados a encerram (`token_falhou`), além do contador anterior (R-14).
- **SC-RN-24.** Credencial `bloqueada`: o login responde igual a senha errada (SC-RN-00b), e **não** diz que a conta está bloqueada.
- **SC-RN-25.** **Desbloqueio** só por: (a) recuperação concluída (SC-H03); (b) retaguarda, pela rota `POST /core/v1/admin/pessoas/{pessoa}/credencial/desbloquear`, com motivo e ator `operador:` (SDD-01 4.3). O **Master do cliente não desbloqueia** credencial de ninguém (a credencial é da pessoa, vale em outros parceiros). **Desbloqueio automático por tempo** (E02 Q2.1: 30 minutos) **não está no SDD-01**: **Q2**.
- **SC-RN-26.** Bloquear e desbloquear gravam trilha com ator, motivo (se retaguarda), quantidade de sessões encerradas e resultado, sem segredo.
- **SC-RN-27.** Limitação de **taxa** por origem e por CPF, além do contador da credencial (para o atacante que troca o CPF): **não escrito**. Recomendação: sim, com resposta igual à de credencial inválida; valores em **Q2**. Norma e boa prática: seção 5 (**verificar**).

**Critérios de aceite**

- **a. Dado** uma credencial `ativa` com 4 erros de senha, **quando** chega o 5º erro, **então** a credencial vira `bloqueada` e todas as sessões dela encerram; a resposta é a mesma de uma senha errada comum. (SC-RN-22, SC-RN-24)
- **b. Dado** 4 erros seguidos e depois um acerto, **quando** a próxima senha errada chega, **então** o contador está em 1, e não em 5. (SC-RN-21)
- **c. Dado** 10 tentativas **simultâneas** erradas, **quando** o Core processa, **então** o contador soma exatamente o que a trava permitiu, a credencial bloqueia e nenhuma tentativa acima do limite é processada como válida. (SC-RN-21)
- **d. Dado** a credencial `bloqueada`, **quando** chega a senha **certa**, **então** a resposta é `401 credenciais_invalidas` e nenhuma sessão nasce. (SC-RN-24)
- **e. Dado** uma sessão `aguardando_token`, **quando** 3 tokens errados chegam, **então** a sessão encerra com `token_falhou`. (SC-RN-23)
- **f. Dado** um Master da Atlas, **quando** tenta desbloquear a credencial de um usuário dela, **então** `403` (rota de retaguarda, sem credencial de cliente) e nada muda. (SC-RN-25)
- **g. Dado** o desbloqueio pela retaguarda com motivo, **quando** conclui, **então** a credencial volta a `ativa`, os contadores zeram e a trilha registra operador e motivo. (SC-RN-25, SC-RN-26)
- **h. Dado** o desbloqueio **sem motivo**, **quando** chega, **então** é recusado e nada muda. (SDD-10, `X-Motivo`)
- **i. Dado** o mesmo desbloqueio repetido, **quando** chega, **então** a credencial segue `ativa` e a segunda chamada não cria efeito novo. (idempotência, SDD-01 6.2)

**Dependências:** SC-H06 (encerrar sessões); Q2 e Q5 antes do código.

---

### SC-H05 · Confirmar ação sensível com senha eletrônica e token

**Relação:** **completa** SDD-01 R-29 e E14 RN-26 (ações sensíveis pedem senha eletrônica e token). Só o **Core**: a janela da tela é de outro cartão.

**Cartão.** Como Master, quero que ações sensíveis (convidar, mudar tipo ou situação de usuário, trocar senha) só valham com minha confirmação forte, para impedir que uma sessão sequestrada faça estragos.

**Regras de negócio**

- **SC-RN-28.** A confirmação nasce em `POST /core/v1/sessoes/atual/confirmacoes` com senha e token certos. É **de uso único, válida por 5 minutos e presa à sessão** que a criou (SDD-01 R-29). Resposta: `{ confirmacao, expiraEm }`, **sem** a senha.
- **SC-RN-29.** Errar a senha ou o token aqui **soma nas mesmas tentativas** da SC-RN-21 (R-29).
- **SC-RN-30.** A rota que consome a confirmação confere: existe, **não foi usada**, **não venceu**, é **desta sessão** e o ator é o mesmo. Falha: `422 confirmacao_invalida`, sem dizer o motivo (vencida, usada ou de outra sessão).
- **SC-RN-31.** A confirmação não vale para **outra ação**: o Core a **amarra à operação** que a consome (**pendente:** campo e forma de amarrar; hoje o SDD-01 diz só "uso único, presa à sessão". **Q7**; recomendação: amarrar à rota e ao alvo).
- **SC-RN-32.** O token TOTP **não pode ser reaproveitado**: o último passo aceito é guardado (`token_ultimo_passo`) e o mesmo código não vale duas vezes (SDD-01 3.6).
- **SC-RN-33.** Confirmação criada, usada e recusada geram trilha com resultado, sem segredo e sem o valor da confirmação.

**Critérios de aceite**

- **a. Dado** Marina como Master com senha e token certos, **quando** pede a confirmação, **então** recebe `201` com `confirmacao` e `expiraEm` em 5 minutos. (SC-RN-28)
- **b. Dado** a confirmação válida, **quando** é usada para convidar um usuário, **então** a ação ocorre; **quando** a mesma confirmação é usada de novo, **então** `422 confirmacao_invalida`. (SC-RN-30)
- **c. Dado** a confirmação com mais de 5 minutos, **quando** é usada, **então** `422 confirmacao_invalida`. (SC-RN-28)
- **d. Dado** a confirmação criada na sessão A, **quando** é usada na sessão B da mesma pessoa, **então** `422 confirmacao_invalida`. (SC-RN-30)
- **e. Dado** o mesmo código de token usado duas vezes, **quando** a segunda chega, **então** é recusado. (SC-RN-32)
- **f. Dado** senha errada ou token errado, **quando** a confirmação é pedida, **então** recusa, o contador sobe e **nenhuma** confirmação nasce. (SC-RN-29)
- **g. Dado** um Operador (não Master), **quando** pede confirmação para uma ação só de Master, **então** a **ação** é recusada com `403 sem_permissao`, mesmo com confirmação válida. (SDD-01 R-23; só o Master agora)
- **h. Dado** a confirmação criada para convidar, **quando** é usada para mudar o tipo de outro usuário, **então** é recusada (depende de **Q7**).

**Dependências:** SC-H04 (contador), SC-H06 (sessão). Pergunta: Q7.

---

### SC-H06 · Ciclo da sessão: nascer, expirar e ser encerrada por regra

**Relação:** **completa** SDD-01 R-13 a R-22, R-06, R-25 e R-32; **corrige** o prazo de inatividade (E02 Q2.2 e RN-16.26 do E16 dizem 15 minutos, o SDD-01 propõe 10: **Q5**).

**Cartão.** Como Banco parceiro, quero que a sessão nasça, expire e seja derrubada por regras claras, para que acesso revogado pare de valer na hora certa.

**Regras de negócio** (a sessão e o seu token estão no SDD-01 3.8)

- **SC-RN-34.** O **token da sessão** é opaco (32 bytes), entregue **uma vez**, guardado só como hash; todo pedido do BFF leva `X-Sessao`; falhou qualquer conferência (existe, não encerrada, não expirada, mesmo parceiro, parceiro ativo, credencial não bloqueada): `401 sessao_invalida`, sempre o mesmo corpo (R-13).
- **SC-RN-35.** Estados: `aguardando_token` (vale **5 minutos**, só aceita o token) → `autenticada` → `com_conta`; de qualquer um para `encerrada`. O token da sessão **muda** ao passar o token e ao escolher ou trocar de conta, e a anterior encerra com `substituida` (R-14, R-15).
- **SC-RN-36.** **Expiração** por inatividade (`sessao.inatividadeMinutos`, **proposta 10**) e por prazo absoluto (`sessao.prazoHoras`, **proposta 8**), ambos na configuração do parceiro (R-17). Vencida é encerrada na primeira vez que for vista e por tarefa a cada 5 minutos.
- **SC-RN-37.** **Eventos que encerram sessões**, todos com motivo gravado (`encerrada_motivo`) e trilha:

| Evento                                                  | Quais sessões encerram                         | Motivo                                                         | Fonte                    |
| ------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------- | ------------------------ |
| Sair (`DELETE /sessoes/atual`)                          | a atual; sempre `204`, mesmo já encerrada      | `sair`                                                         | R-13, 4.2                |
| Inatividade ou prazo                                    | a vencida                                      | `inatividade`/`prazo`                                          | R-17                     |
| Trocar a senha                                          | **as outras** da pessoa, em todos os parceiros | `senha_alterada`                                               | R-22 (**proposta**)      |
| Credencial bloqueada por tentativas                     | **todas** da pessoa                            | (`token_falhou` ou bloqueio: **verificar** o código do motivo) | R-12                     |
| Master encerra as sessões de um usuário                 | as da pessoa **cuja conta ativa é esta conta** | `encerrar_sessoes`                                             | R-21                     |
| Retaguarda encerra as sessões de uma pessoa             | todas, ou só as de um parceiro, se informado   | `encerrar_sessoes`                                             | R-21                     |
| Suspender parceiro                                      | **todas** as do parceiro, na mesma transação   | `parceiro_suspenso`                                            | R-06                     |
| Suspender empresa                                       | as com conta ativa em conta dela               | `empresa_suspensa`                                             | R-32 (**proposta** D-09) |
| Trocar o Master pela Sinergia                           | as do Master anterior **nesta conta**          | `encerrar_sessoes`                                             | R-25                     |
| Horário de acesso termina (se Tide decidir que derruba) | as sessões do usuário na janela vencida        | **pendente**                                                   | SC-H07, Q8               |

- **SC-RN-38.** Mudança de **tipo, situação ou permissão** do vínculo **não** encerra a sessão: vale a **fotografia** do acesso até o **próximo login**; o urgente usa "encerrar sessões" (R-20, Q14.10). O Core só devolve `acessoDesatualizado: true` na leitura da sessão. Que fique claro: **revogar acesso não derruba a sessão sozinho**; quem revoga e quer efeito imediato faz as duas coisas (**Q6**: o Tide confirma se segue assim).
- **SC-RN-39.** **Encerrar é idempotente:** repetir devolve `encerradas: 0`; não existe sessão apagada (nenhum `DELETE`) (R-21).
- **SC-RN-40.** Master **não alcança** sessões em outra conta, empresa ou parceiro da mesma pessoa (R-21, RN-05).
- **SC-RN-41.** Uma só conta ativa por sessão; pedido com `{conta}` diferente: `409 conta_trocada` (R-16).

**Critérios de aceite**

- **a. Dado** Marina logada, **quando** passa 10 minutos (valor de teste) sem uso, **então** o próximo pedido recebe `401 sessao_invalida` e a sessão tem `encerrada_motivo = inatividade`. (SC-RN-36)
- **b. Dado** a sessão com 8 horas, mesmo ativa, **quando** chega um pedido, **então** `401` com motivo `prazo`. (SC-RN-36)
- **c. Dado** a sessão `aguardando_token` com mais de 5 minutos, **quando** o token chega, **então** `401 sessao_invalida`. (SC-RN-35)
- **d. Dado** o token da sessão antigo depois de passar o token, **quando** é usado, **então** `401` (a sessão antiga está `substituida`). (SC-RN-35)
- **e. Dado** Marina com 3 sessões, **quando** troca a senha por uma delas, **então** as outras 2 ficam `encerrada` com `senha_alterada` e a atual continua. (SC-RN-37)
- **f. Dado** o Master da Atlas e um usuário com sessões na Atlas **e** na Nova Rota (empresa fictícia), **quando** o Master encerra as sessões desse usuário, **então** só as da Atlas encerram; a resposta traz `encerradas: n`. (SC-RN-40)
- **g. Dado** a mesma chamada repetida, **quando** chega, **então** `encerradas: 0` e nada mais muda. (SC-RN-39)
- **h. Dado** o parceiro suspenso, **quando** a suspensão grava, **então** todas as sessões dele encerram na mesma transação e **reativar não as revive**. (SC-RN-37, R-06)
- **i. Dado** o Operador sem Master, **quando** tenta encerrar sessão de outro usuário, **então** `403 sem_permissao`. (R-23)
- **j. Dado** o mesmo pedido enviado com `X-Ator` diferente do da sessão, **quando** chega, **então** `401` e trilha `seguranca.recusa`. (R-13)
- **k. Dado** a troca de permissões de um usuário com sessão aberta, **quando** ele faz o próximo pedido, **então** a sessão ainda vale com a fotografia antiga e a leitura traz `acessoDesatualizado: true`. (SC-RN-38)
- **l. Dado** qualquer sessão ou trilha, **quando** busco o token da sessão em claro, **então** só há hash. (SC-RN-00a)

**Dependências:** SC-H04, SC-H07 (se derruba), SDD-02 (poderes). Perguntas: Q5, Q6, Q8.

---

### SC-H07 · Horário de acesso: janela, fuso e bloqueio fora dela

**Relação:** **cria**. Hoje há só o aviso de que "o modelo da ADR já reserva lugar para o horário" (DEC linha 176), que o protótipo traz "horário de acesso geral e por usuário" (E14, linha 404) e que o SDD-01 manda "horário de acesso" para um SDD de segurança que **não existe**. **Não há regra escrita**: tudo abaixo é **proposta do PO**, marcada, e depende das respostas.

**Cartão.** Como Banco parceiro (e, depois, Master da empresa), quero definir em que horários o acesso é permitido, para reduzir risco fora do expediente.

**Conversa.**

- O E14 manda o assunto "para o po-conta com o po-seguranca" (divergência 17). Aqui ele é escrito **só como regra do Core**.
- Hipótese de **dois níveis**: **parceiro** (janela do banco, geral) e **usuário** (janela individual, escolhida pelo Master). Quem pode alterar cada um: **Q8**.
- Não é norma conhecida: nenhuma norma citada exige janela de acesso (seção 5); trata-se de política de produto.
- Fora: horários de **operação bancária** (Pix noturno, grade do SPB, limites noturnos), que são regra de **pagamentos**; não se confundem com horário de **acesso à conta**.

**Regras de negócio** (todas **propostas**, ver Q8)

- **SC-RN-42 (parâmetros).** Janela = dias da semana + hora inicial e final, **zero ou mais** por dia, sem sobreposição. Valor padrão: **sem restrição** (24 horas, 7 dias). Janela vazia **não** significa "bloqueado sempre": para bloquear a pessoa, usa-se a situação do vínculo.
- **SC-RN-43 (fuso).** O Core guarda tudo em **UTC** (`timestamptz`, P1 do SDD-00); a janela é guardada **com o fuso em nome IANA** (ex.: `America/Sao_Paulo`) e o **fuso do parceiro** vale para todos os usuários dele. Recomendação: **horário de Brasília para todos**, sem fuso por usuário; horário de verão e feriados: **Q8**.
- **SC-RN-44 (regra parceiro × usuário).** O acesso é permitido só se o instante cair **dentro das duas janelas** (a do parceiro **e** a do usuário): a **mais restritiva vence**. O Master **não** consegue abrir janela maior que a do parceiro. Recomendação do PO; **Q8**.
- **SC-RN-45 (bloqueio).** Fora da janela, o **login** é recusado (mesmo corpo de credencial inválida **ou** erro próprio: **Q8**; recomendação: erro próprio `fora_do_horario`, para o usuário saber, **depois** da senha certa, para não vazar a janela a quem não sabe a senha). Nenhuma sessão nasce e o evento entra no histórico (SC-H08) e na trilha.
- **SC-RN-46 (sessão em curso).** Quando a janela termina com a pessoa dentro: recomendação **encerrar a sessão** na primeira vez que for vista (como a inatividade, R-17), motivo novo **pendente**. Alternativa: deixar terminar. **Q8**.
- **SC-RN-47 (quem muda).** Janela do **parceiro**: via retaguarda, com o workflow de parametrização (SDD-09: **verificar** o que o SDD-09 já diz). Janela do **usuário**: **só o Master** da conta (decisão vigente: só o Master), com **confirmação** (SC-H05) e **não** sobre si mesmo (R-26); Sinergia pode, com motivo.
- **SC-RN-48 (leitura).** O Core diz à própria pessoa a sua janela efetiva (a interseção), **sem expor** a janela de outros usuários nem a do parceiro além do que o Master precisa.
- **SC-RN-49.** Mudança de janela grava trilha (de → para, ator, quando) e **não** encerra sessões por si (a regra do SC-RN-46 faz isso quando vale).
- **SC-RN-50.** A janela é do **vínculo ou da pessoa**? Como a identidade é única entre parceiros (R-08), uma janela por **pessoa** valeria em todas as contas. Recomendação: janela **por vínculo** (conta e parceiro), pois o Master de uma empresa não pode interferir no acesso da pessoa a outra (RN-05; R-21). **Q8**.

**Critérios de aceite** (valem com as recomendações; mudar se o Tide decidir outra coisa)

- **a. Dado** o parceiro com janela de segunda a sexta, 07:00 às 20:00 (Brasília) e o usuário Rafael Souza (fictício) sem janela própria, **quando** ele entra na segunda às 08:00 com senha e token certos, **então** a sessão nasce. (SC-RN-44)
- **b. Dado** o mesmo parceiro, **quando** ele entra no sábado às 10:00, **então** o login é recusado, **nenhuma** sessão nasce e a recusa entra no histórico dele. (SC-RN-45)
- **c. Dado** o parceiro 24 horas e o usuário com janela 09:00 às 18:00, **quando** entra às 19:00, **então** recusa (a mais restritiva vence). (SC-RN-44)
- **d. Dado** o Master tentando dar ao usuário uma janela que **ultrapassa** a do parceiro (06:00 às 22:00 contra 07:00 às 20:00), **quando** grava, **então** recusa com erro de validação (código **pendente**) ou a janela efetiva fica na interseção, conforme Q8. (SC-RN-44)
- **e. Dado** um usuário dentro da janela às 19:55 e janela até 20:00, **quando** chega um pedido às 20:01, **então** a sessão é encerrada (se Q8 confirmar). (SC-RN-46)
- **f. Dado** o horário na virada do dia em UTC, mas ainda dentro da janela em Brasília, **quando** a pessoa entra, **então** vale a hora local do fuso da janela. (SC-RN-43)
- **g. Dado** o Operador (não Master), **quando** tenta mudar a janela de outro usuário, **então** `403 sem_permissao`. (SC-RN-47)
- **h. Dado** o Master mudando a **própria** janela, **quando** envia, **então** `422 acao_sobre_si`. (R-26)
- **i. Dado** a **senha errada** fora da janela, **quando** chega, **então** a resposta é a de credenciais inválidas, e **não** a de fora do horário (a janela não vaza). (SC-RN-45)
- **j. Dado** uma janela inválida (início depois do fim, sobreposição, fuso desconhecido), **quando** é gravada, **então** é recusada e nada muda. (SC-RN-42, SC-RN-43)

**Dependências:** SDD-09 (parâmetros do parceiro, **verificar**), SC-H05, SC-H06; **Q8 respondida antes** de qualquer código. **Não há norma** a citar; **não** inventar.

---

### SC-H08 · Histórico de acessos do próprio usuário

**Relação:** **cria** a leitura no Core. A tela de Segurança do E12 (RN-12.24) já pede os **últimos 10** acessos (data, hora, dispositivo e resultado) e o E12 RN-12.15 pede "último acesso" no perfil; o Core não tem essa leitura escrita. **Não confundir** com o Histórico da Gestão de acessos (Master), seção 0.

**Cartão.** Como usuário, quero ver os eventos de acesso da **minha** identidade, para perceber uso indevido e saber se alguém tentou entrar.

**Conversa.**

- Lista **só os eventos do próprio usuário** (a pessoa da sessão). Ninguém lê o histórico de outra pessoa por esta rota; Master e Sinergia usam as rotas e o motivo da gestão de acessos e do SDD-10.
- **Retenção e escopo exato de eventos dependem do Tide** (Q9 e Q10). Aqui valem as recomendações, marcadas.
- Fora: tela, exportação, alertas ao usuário (notificação) e análise antifraude.

**Regras de negócio**

- **SC-RN-51 (dono).** O Core deriva a pessoa da **sessão** (`X-Sessao`). Não há parâmetro de CPF, pessoa ou vínculo na rota (**rota pendente**, Q9): impossível pedir o histórico de outra pessoa.
- **SC-RN-52 (eventos).** Eventos da própria pessoa, **recomendação**: login com sucesso, login recusado **de CPF existente**, 2º passo (token) com sucesso e recusado, escolha ou troca de conta, sair, sessão encerrada por regra (com o **motivo da SC-RN-37**), troca de senha, recuperação concluída, bloqueio e desbloqueio da credencial, e recusa por horário (SC-H07). A lista final: **Q9**.
- **SC-RN-53 (campos).** Cada evento traz: tipo, **data e hora** (UTC + exibição por fuso do parceiro, como em SC-RN-43), **resultado** (sucesso, recusado), **motivo resumido** (de lista fechada, como `sair`, `inatividade`, `fora_do_horario`; **não** o texto interno), **canal** (web ou app, de `X-Canal`) e **contexto** (dispositivo e origem de rede). **Origem de rede (IP):** é dado pessoal; mostrar **inteiro ou mascarado**: **Q10**. **Parceiro e conta** só quando forem o **parceiro do pedido**; **nunca** de outro parceiro (SC-RN-00e).
- **SC-RN-54 (sem segredo).** O histórico **nunca** traz senha, tentativa digitada, token, semente, prova de convite ou de recuperação, valor da confirmação, `token_hash`, nem **CPF aberto** (SDD-01 R-09).
- **SC-RN-55 (tentativas de terceiros).** Tentativa com **CPF inexistente** ou **sem vínculo** neste parceiro **não** vira evento de ninguém (não há pessoa para ligar), para não revelar existência (SC-RN-00b). Vai só para o log técnico, sem CPF.
- **SC-RN-56 (ordem e limite).** Mais recente primeiro, **paginado**; padrão **10** itens (E12 RN-12.24); máximo de itens por página: **verificar** com o SDD-00 (paginação). Quantos dias para trás: **Q10**.
- **SC-RN-57 (somente leitura).** O usuário **não apaga nem edita** eventos; o histórico é acrescentado pelo Core, na mesma transação do fato (SDD-01 R-34).
- **SC-RN-58 (parceiro).** Pela identidade única, a pessoa tem eventos em vários parceiros. **Recomendação:** pelo domínio de um parceiro, ela vê **só os eventos deste parceiro**; a pessoa **não** vê o que fez em outro (RN-05). **Q10**.
- **SC-RN-59 (retenção).** **A decidir pelo Tide (Q10).** O Core **não** apaga eventos antes do prazo e **não** os mostra depois do prazo de **exibição**, que pode ser menor que o de **guarda**. A guarda **não conflita** com a trilha financeira (que não se apaga).
- **SC-RN-60.** O próprio **acesso** ao histórico (a leitura) **não** vira novo evento de acesso (evitar ruído), mas a leitura por Master ou Sinergia de **outra** pessoa, com motivo, sim (SDD-10).

**Critérios de aceite**

- **a. Dado** Marina com 12 eventos, **quando** pede o histórico sem parâmetros, **então** recebe os **10** mais recentes dela, mais novo primeiro, e o indicador de que há mais. (SC-RN-56)
- **b. Dado** Marina logada, **quando** envia na rota (ou no corpo) um identificador de **outra** pessoa, **então** o identificador é ignorado ou recusado e **só** os eventos dela voltam. (SC-RN-51)
- **c. Dado** três tentativas de senha errada para o CPF da Marina, **quando** ela entra com sucesso, **então** o histórico mostra os 3 "recusado" e o sucesso, **sem** nenhuma senha digitada. (SC-RN-52, SC-RN-54)
- **d. Dado** 3 tentativas com um CPF **inexistente**, **quando** qualquer pessoa pede o histórico, **então** nenhum evento aparece (nem para outra pessoa). (SC-RN-55)
- **e. Dado** qualquer resposta do histórico, **quando** busco senha, token, hash, semente e CPF aberto, **então** não há ocorrência. (SC-RN-54)
- **f. Dado** Marina com vínculos nos parceiros Aurora e Brisa (fictícios), **quando** pede o histórico pelo domínio da Aurora, **então** não aparece nenhum evento do Brisa nem do nome dele. (SC-RN-58)
- **g. Dado** Rafael (Operador) e Marina (Master), **quando** cada um pede o próprio histórico, **então** ambos recebem **só o seu**; o Master **não** vê o do Rafael por esta rota. (SC-RN-51)
- **h. Dado** uma sessão vencida, **quando** pede, **então** `401 sessao_invalida`. (SDD-01 R-13)
- **i. Dado** a pessoa **sem nenhum evento** (credencial recém-definida), **quando** pede, **então** lista vazia, **não** erro.
- **j. Dado** um evento mais velho que o prazo de **exibição** (Q10), **quando** pede, **então** ele não aparece, mas continua guardado até o fim da guarda.
- **k. Dado** a tentativa de editar ou apagar um evento, **quando** chega, **então** a rota não existe ou recusa (`405`/`403`) e nada muda. (SC-RN-57)

**Dependências:** SC-H04, SC-H06 e SC-H07 (geram os eventos); SDD-10 (trilha e guarda: **verificar** se a trilha existente atende ou se é preciso registro de acesso próprio: **Q9**). **Para começar:** Q9 e Q10 respondidas.

---

## 4. Perguntas ao Tide, com recomendação

**Não inventei nada que não está escrito.** O que segue é decisão aberta.

| #   | Pergunta                                                                                                                                                                                                                                                                                                                                         | Recomendação                                                                                                                                                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | A senha de acesso e a senha eletrônica (transacional) são **dois segredos** ou **um só** usado nos dois papéis? E o login real aceita 6 ou 8 dígitos (E02 Q2.4)?                                                                                                                                                                                 | **Um só segredo de 8 dígitos**, como o SDD-01 já tem (6 só em demonstração). Dois segredos só se o Tide quiser separar login de confirmação: custa uma coluna, uma rota e uma troca a mais.                                                                                                                                |
| Q2  | Quantas senhas ou tokens errados bloqueiam (SDD-01 propõe 5)? O bloqueio **libera por tempo** (E02 Q2.1 diz 30 min) ou **só por recuperação ou retaguarda** (SDD-01 R-12)? Há limite de taxa por origem?                                                                                                                                         | 5 erros; **sem** liberação por tempo (só recuperação ou retaguarda), mais limite de taxa por origem e por CPF, para o atacante que muda de CPF. Valores finais com o Tide e a norma (seção 5).                                                                                                                             |
| Q3  | Recuperação e primeiro acesso: como a pessoa prova quem é (código no e-mail e celular cadastrados, mais token, E02 Q2.3)? Validade e tentativas da prova? E quem **não tem token**?                                                                                                                                                              | Código de **uso único** no canal cadastrado **mais** token; validade de 15 minutos na recuperação e 72 horas no convite; 5 tentativas; sem token, só pela retaguarda, com motivo.                                                                                                                                          |
| Q4  | A senha **expira** por tempo (troca obrigatória a cada N dias)?                                                                                                                                                                                                                                                                                  | **Não expirar por calendário**; trocar só por **suspeita de comprometimento** ou por decisão da retaguarda (NIST SP 800-63B-4: seção 5, **verificar**). A norma brasileira consultada não exige prazo (**verificar**).                                                                                                     |
| Q5  | Inatividade da sessão: **10** (SDD-01) ou **15** minutos (E02 Q2.2, app RN-16.26)? E o prazo absoluto de 8 horas?                                                                                                                                                                                                                                | **10 minutos** na web e no app e **8 horas** absolutas, ajustáveis por parceiro (SDD-01 R-17), com piso e teto globais (valores: Tide).                                                                                                                                                                                    |
| Q6  | Trocar a senha encerra as **outras** sessões em **todos** os parceiros (SDD-01 R-22 e D-07)? E mudar **permissão** ou **situação** do vínculo derruba a sessão ou só vale no próximo login (R-20)?                                                                                                                                               | Sim para a senha (como o SDD-01). Para permissão: **no próximo login**, com "encerrar sessões" para o urgente; **inativar** o vínculo **derruba** as sessões **daquela conta**.                                                                                                                                            |
| Q7  | A confirmação por senha e token fica **amarrada à operação** que a consome (rota e alvo)?                                                                                                                                                                                                                                                        | **Sim**: uso único, 5 minutos, desta sessão, **desta rota e deste alvo**.                                                                                                                                                                                                                                                  |
| Q8  | Horário de acesso: (a) existe **parceiro e usuário**? (b) **quem** muda cada um (retaguarda, Master)? (c) fuso: Brasília para todos? (d) feriados? (e) a sessão em curso **cai** no fim da janela? (f) janela por **vínculo** ou por pessoa? (g) fora da janela: erro próprio ou igual a credencial inválida? (h) a regra mais restritiva vence? | (a) Sim, dois níveis; (b) parceiro pela retaguarda com workflow, usuário pelo Master (só Master agora); (c) Brasília, sem feriados na primeira entrega; (e) **cai**; (f) por **vínculo**; (g) erro próprio **só depois da senha certa**; (h) sim.                                                                          |
| Q9  | Histórico de acessos do usuário: **quais eventos** entram (lista da SC-RN-52)? A **rota** é nova no SDD-01? A trilha atual (`core.trilha`, SDD-10) basta ou é preciso um registro de acesso próprio?                                                                                                                                             | Os eventos da SC-RN-52; **rota nova** só de leitura, derivada da sessão; reaproveitar a trilha se ela já tiver ator, tipo, resultado e canal (**verificar** com o arquiteto antes de criar tabela).                                                                                                                        |
| Q10 | Histórico: **por quanto tempo guardar** e por quanto tempo **mostrar** ao usuário? O IP aparece inteiro ou mascarado? A pessoa vê só o parceiro do domínio?                                                                                                                                                                                      | **Guardar** pelo mesmo prazo da trilha de segurança (E15 RN-47 fala em 5 anos, **verificar**; SDD-00 D-04 recomenda 10 para trilha); **mostrar** os últimos **12 meses**; IP **mascarado** na resposta e inteiro só na guarda; só o parceiro do domínio. O piso legal de 6 meses (seção 5) é **verificar** com o jurídico. |

**Perguntas de outras frentes que esta toca (não responder aqui):** ativação e troca de token, dispositivos e QR (frente de segurança); matriz de permissões (SDD-02); janela do parceiro (SDD-09).

## 5. Normas e boas práticas

**Regra desta seção:** só o que tem **ato, fonte oficial e data**; o resto é **verificar**. A consulta foi por **busca na web** em **22/12/2026**; o texto integral **não foi lido nos sites oficiais** (as buscas devolveram cópias de terceiros e páginas do Senado e da Câmara). Por isso o texto de cada artigo está **a confirmar** no site oficial antes de qualquer decisão.

| Ponto                                                                   | Ato normativo                                                                                                                                                                                                                                                                                                                                                                                                                          | Fonte oficial                                                                                                   | Consulta                              | Situação                                                           |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------ |
| Controles de acesso e autenticação na política de segurança cibernética | **Resolução CMN nº 4.893/2021**, art. 3º (política), com a alteração da **Resolução CMN nº 5.274, de 18/12/2025** (art. 3º-A, inclui "controles de acesso", autenticação e criptografia). Valor, prazo e texto exato do inciso: **verificar**.                                                                                                                                                                                         | bcb.gov.br (normativos): `exibenormativo?tipo=Resolução CMN&numero=4893` e normativos.bcb.gov.br (voto 2025/88) | 22/12/2026                            | **verificar** o texto vigente                                      |
| Segurança do dado pessoal (senha, histórico de acessos)                 | **Lei nº 13.709/2018 (LGPD)**, art. 6º, VII (segurança) e art. 46 (medidas técnicas); art. 18 (direitos do titular, ver os próprios dados). Número de artigo conforme conhecimento do PO, **não reconferido** no texto nesta sessão.                                                                                                                                                                                                   | planalto.gov.br                                                                                                 | **não consultada nesta sessão**       | **verificar**                                                      |
| Guarda de **registros de acesso** a aplicações                          | **Lei nº 12.965/2014 (Marco Civil da Internet)**, art. 5º, VIII (definição: data e hora de uso e IP) e **art. 15** (guarda por **6 meses**, sigilo, ambiente controlado; §2º pedido de guarda por mais tempo). Se o **banco é "provedor de aplicação"** nesse sentido: **verificar com o jurídico**.                                                                                                                                   | legis.senado.leg.br/norma/584776 e camara.leg.br (texto consolidado); a conferir em planalto.gov.br             | 22/12/2026                            | **verificar** aplicabilidade e prazo                               |
| Autenticação do cliente (Banco Central)                                 | Regra específica do Bacen para autenticação do cliente em canais digitais                                                                                                                                                                                                                                                                                                                                                              | bcb.gov.br                                                                                                      | pendente desde 19/12 (E02 Q2.3)       | **verificar**                                                      |
| Limite de tentativas, tamanho da senha, expiração, sessão (boa prática) | **NIST SP 800-63B-4** (julho/2025): recomenda aceitar senhas de **pelo menos 64 caracteres**; **limitar a taxa** de tentativas (throttling) como defesa principal; prazos de reautenticação nos níveis AAL; **sem** regra de complexidade obrigatória segundo fontes secundárias (**não reconferido** no NIST). Boa prática, **não obrigação legal**, e o **limite de 8 dígitos numéricos** do produto vem do SDD-01, **não** do NIST. | nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-63B-4.pdf e pages.nist.gov/800-63-4/sp800-63b         | 22/12/2026                            | resumo só dos trechos devolvidos pela busca; valores **verificar** |
| Gestão de sessão (boa prática)                                          | **OWASP ASVS** (capítulo de gerenciamento de sessão)                                                                                                                                                                                                                                                                                                                                                                                   | owasp.org                                                                                                       | busca **sem resultado** em 22/12/2026 | **verificar**                                                      |
| Horário de acesso por usuário ou parceiro                               | **Nenhuma norma** identificada que o exija; é política de produto                                                                                                                                                                                                                                                                                                                                                                      | —                                                                                                               | 22/12/2026                            | sem norma                                                          |

**Efeitos nas histórias:** nenhuma regra acima foi copiada como obrigação sem fonte. Valores de prazo, tentativas, retenção e validade são **recomendação do PO** e estão em Q2 a Q10.

## 6. Requisitos não funcionais

- **Segurança.** SC-RN-00a a 00e valem para tudo. Tempo de resposta igual para CPF existente ou não (R-11). Trava de linha na credencial. Nenhum `DELETE` nas tabelas de credencial e sessão (SDD-01 3.9).
- **Auditoria.** Toda mudança de credencial, sessão e janela grava trilha na mesma transação, sem segredo (R-34), com ator derivado da sessão e, na retaguarda, motivo.
- **Desempenho.** Validar a sessão a cada pedido é leitura simples por `token_hash`, sem trava (SDD-01 6.1); valor de latência: **não escrito** (verificar com o SDD-00).
- **Privacidade.** Histórico de acessos é dado pessoal da pessoa e só dela; IP tratado conforme Q10.
- **Observabilidade.** Log técnico sem CPF, senha, token nem prova (SDD-00 R-15).

## 7. Dados de exemplo (fictícios)

| Papel           | Pessoa e empresa                                                                                        | Situação para o teste                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Master          | Marina Duarte, Atlas Comercial Ltda.                                                                    | credencial `ativa`, token ativo, vínculo no parceiro Aurora **e** no parceiro Brisa |
| Operador        | Rafael Souza, Atlas Comercial Ltda.                                                                     | credencial `ativa`, sem permissão de gestão de acessos                              |
| Convidada       | Helena Prado, Nova Rota Transportes Ltda.                                                               | credencial `pendente` (convite emitido, sem senha)                                  |
| Bloqueada       | Caio Lima, Ateliê Verde Ltda.                                                                           | credencial `bloqueada` por 5 erros                                                  |
| CPF inexistente | CPF fictício que não está em nenhum parceiro                                                            | para testar a resposta igual e o "nenhum evento" (SC-RN-55)                         |
| Parceiros       | Aurora e Brisa (fictícios, habilitados); Atlas com conta **ativa**; Nova Rota com conta **em abertura** | para isolamento entre parceiros e contas                                            |

Sem CPF real, sem senha real e sem segredo neste arquivo.

## 8. Cobertura dos critérios do cartão

| Critério                                                                                                     | Onde                                |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| a. RN numeradas, Dado/Quando/Então (sucesso, recusa, repetição, expiração), dependências, sem senha em claro | seção 3 (cada história) e SC-RN-00a |
| b. Histórico só do próprio usuário, sem segredo, retenção como pergunta                                      | SC-H08 (SC-RN-51, 54, 59) e Q10     |
| c. Normas com ato, fonte e data, ou "verificar"                                                              | seção 5                             |
| d. Dúvida sem fonte vira pergunta com recomendação                                                           | seção 4 (Q1 a Q10)                  |
| e. Só este arquivo mudou, sem código, tela nem cartão novo                                                   | arquivo único de Markdown           |
