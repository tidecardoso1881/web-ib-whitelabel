# Core · histórias de token, dispositivo móvel e desafio por QR Code

**Situação: planejado, não liberado para implementação.** Rascunho de produto do PO de Segurança · **Data:** 22/12/2026 · **Cartão:** P175-PO-CORE-SEGURANCA-TOKEN-DISPOSITIVO-QR · **Épico de origem:** CORE-F (E17, F17.4 e H17.7) · **Pedido:** Tide, 22/12 (PI Planning Core, frente Cadastro, Perfil, Segurança e Gestão de Acesso).

Este arquivo só escreve histórias e requisitos. **Não** edita SDD, ADR, épico, índice nem código, **não** cria cartão e **não** mexe no Program Board. Enquanto o Tide não liberar, nenhum dev trabalha a partir daqui.

## 0. Como ler

**Escopo.** Só o Core: regra de negócio, comportamento das APIs, identidade, autorização e dados. Sem tela, UX, BFF, Web, Mobile, crédito ou cartões. "App" aparece só como **quem chama a rota** (canal e token), nunca como tela.

**Contrato.** Rota, campo, estado e código de erro só aparecem quando já estão **escritos** no repositório (SDD-01, E12, E14, E17, matriz de permissões). O que não está escrito é dito "pendente" e vira pergunta na seção 4, com recomendação. Nenhum contrato novo foi inventado: os nomes marcados **(proposta)** são sugestão de leitura, não decisão.

**Decisões vigentes, não reabertas** (Tide, 22/12): só o Master agora, permissões detalhadas depois; sem rascunho incompleto de abertura nem cadastro de empresa incompleto; conta em abertura não recebe crédito. Efeito aqui: gerir token e dispositivo é **só da própria pessoa**, mais a retaguarda da Sinergia com motivo; **nenhuma permissão nova por papel** é criada (ver Q7).

**Fontes** (siglas):

| Sigla  | Arquivo                                                                                                                                                               |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SDD-01 | [arquitetura/sdd/SDD-01-multitenant-identidade.md](../../arquitetura/sdd/SDD-01-multitenant-identidade.md) (regras R-nn, 3.4 credencial, 3.8 sessão, 4.2 rotas, D-07) |
| E12    | [epicos/E12-conta-e-configuracoes.md](../epicos/E12-conta-e-configuracoes.md) (RN-12.22 a RN-12.24: dispositivos, token, histórico)                                   |
| E14    | [epicos/E14-acessos-e-multitenant.md](../epicos/E14-acessos-e-multitenant.md) (RN-26, RN-28, RN-34)                                                                   |
| E17    | [epicos/E17-core-banking.md](../epicos/E17-core-banking.md) (H17.7, RN-17.15 e RN-17.16)                                                                              |
| MP     | [conta/matriz-de-permissoes.md](../conta/matriz-de-permissoes.md) (Segurança `/banco/conta/seguranca`: só da própria pessoa)                                          |
| PI     | `comunicacao/26-pi-planning-cadastro-seguranca-acessos.md` (Codex, 22/12)                                                                                             |
| DEC    | `comunicacao/26-decisoes-tide-sprint1-core-22-12.md` (Tide, 22/12)                                                                                                    |

**O que já existe e esta frente não duplica.** Identidade única por CPF com credencial única (senha e token) valendo em todos os parceiros (SDD-01, RN-28, RN-17.15). Token TOTP (RFC 6238) com semente cifrada, estados `pendente`, `ativo`, `bloqueado`, último passo aceito e contador de tentativas (SDD-01 3.4). Sessão opaca em dois passos, com expiração por inatividade e por prazo (R-11 a R-17). Confirmação de ação sensível, de uso único e 5 minutos (R-29). Lista de dispositivos, "Bloquear token" e "Ativar novo token" aparecem no E12 como comportamento de **demonstração** (RN-12.22 e RN-12.23); no Core, **dispositivos, troca e ativação de token estão fora do SDD-01** e remetidos a um "SDD de segurança da pessoa (fora da fila)", dúvida D-07. **Estas histórias preenchem essa lacuna, em produto.** Falta ao Core: dispositivo como entidade, revogação, desafio por QR e trilha dedicada.

**Legenda de relação:** **completa** (acrescenta ao escrito), **cria** (não existe), **alinha** (reafirma sem mudar).

## 1. Mapa das histórias

| Código | História                                                        | Relação                                                   | Fonte principal       |
| ------ | --------------------------------------------------------------- | --------------------------------------------------------- | --------------------- |
| SG-H01 | Emitir e ativar o token da pessoa                               | **completa** SDD-01 3.4; **cria** a ativação              | SDD-01, E12, PI       |
| SG-H02 | Bloquear, revogar e reemitir o token                            | **completa** SDD-01 R-12; **cria** a revogação            | E12 RN-12.23, PI      |
| SG-H03 | Associar um dispositivo móvel à pessoa                          | **cria** (dispositivo hoje é só texto da sessão)          | PI, E12 RN-12.22      |
| SG-H04 | Desassociar um dispositivo                                      | **cria**                                                  | PI, E12 RN-12.22      |
| SG-H05 | Autenticar com o token e expirar a sessão (token de sessão)     | **alinha** SDD-01 R-11 a R-17; **completa** o dispositivo | SDD-01                |
| SG-H06 | Autorizar uma operação (token transacional), distinto da sessão | **completa** SDD-01 R-29                                  | SDD-01, E14 RN-26, MP |
| SG-H07 | Validar a identidade com desafio por QR Code                    | **cria**                                                  | PI                    |
| SG-H08 | Trilha de segurança sem segredo                                 | **completa** SDD-00 (trilha) e SDD-10                     | PI, SDD-01            |

**Fica fora:** senha (troca, recuperação, expiração), horário de acesso, histórico de acessos do usuário, perfil e cadastro, gestão de usuários e matriz de papéis. Estão no mesmo PI, mas em outras histórias da frente. Aqui só se **toca** na senha quando a regra de token a exige (SG-H05, SG-H06).

**Conceito central: duas coisas que não se misturam.**

- **Token de sessão:** a credencial de transporte da sessão (opaca, 32 bytes, guardada só como hash; SDD-01 R-13). Prova que **esta sessão** foi aberta por quem passou por senha e token. **Não autoriza dinheiro.**
- **Autorização transacional:** a `confirmacao` de uso único (SDD-01 R-29), criada com senha e token certos, **presa à sessão e à operação**, que o Core exige a cada ação sensível. Sessão válida sozinha **nunca** executa operação sensível.
- **Código do token (TOTP):** o segundo fator que alimenta os dois. É a mesma semente, mas o **uso** é registrado por finalidade (entrada ou autorização), e um passo TOTP aceito não vale de novo para nenhuma das duas (`token_ultimo_passo`).

---

## 2. Histórias

### SG-H01 · Emitir e ativar o token da pessoa

**Relação:** **completa** SDD-01 3.4 (a coluna `token_situacao` com `pendente` já existe) e **cria** a ativação, que o SDD-01 remete a SDD futuro (D-07).

**Cartão.** Como pessoa com acesso a uma conta PJ, quero ativar o meu token no celular, para entrar e autorizar operações com um segundo fator.

**Conversa.**

- O token é **da pessoa**, não do vínculo: um só, válido em todos os parceiros vinculados (RN-28 do E14; SDD-01 R-08).
- Quem nasce por convite recebe credencial `pendente` (SDD-01 R-28); o token só passa a `ativo` depois de **provar a posse** do segredo (código correto da primeira vez).
- A semente aparece **uma vez**, na emissão, e nunca mais é devolvida (SDD-01 R-10).
- **Fora:** a tela dos passos de ativação (o E12 mostra código fictício só na demonstração).

**Regras de negócio**

- **SG-RN-01.** A emissão exige sessão válida da pessoa (`pessoa:` ou `vinculo:`) e é feita **só para a própria pessoa** (ator derivado da sessão, SDD-01 R-13). Pedir em nome de outro CPF: recusa `403 sem_permissao` e trilha `seguranca.recusa`.
- **SG-RN-02.** Emitir cria uma semente nova, cifrada, e põe `token_situacao = 'pendente'`. A semente (e o que o app precisa para ler o segredo) vai **só na resposta da emissão**; nunca em log, trilha ou nova consulta.
- **SG-RN-03.** Ativar exige um código de 6 dígitos válido para a semente pendente (RFC 6238; janela de tolerância **pendente**, Q4). Acerto: `ativo`, zera `tentativas_token`, grava `token_ultimo_passo`.
- **SG-RN-04.** Um segundo pedido de emissão com token **já `ativo`** não substitui nada: exige antes a revogação (SG-H02) ou, em reemissão, uma `confirmacao` válida (SG-RN-12). Recusa `409 token_ja_ativo` **(proposta)**.
- **SG-RN-05.** Emissão pendente que não é ativada em **15 minutos (proposta, Q3)** expira; a semente é descartada e a pessoa precisa emitir de novo.
- **SG-RN-06.** Código errado na ativação soma em `tentativas_token`; ao limite (`identidade.tentativasMaximas`, padrão proposto 5, SDD-01 D-03) a credencial vai a `bloqueada` e **todas** as sessões da pessoa são encerradas (SDD-01 R-12).
- **SG-RN-07.** Toda escrita leva chave de repetição (`Idempotency-Key`). Repetir a mesma chave e o mesmo corpo devolve a mesma resposta **sem emitir semente nova**; mesma chave com corpo diferente: `409 chave_em_uso`.

**Critérios de aceite**

- **a. (sucesso)** **Dado** Marina Duarte (fictícia), com sessão válida e token `pendente`, **quando** ela emite e depois ativa com o código correto, **então** o token fica `ativo` e a trilha registra emissão e ativação, sem a semente. (SG-RN-02, SG-RN-03)
- **b. (recusa)** **Dado** um código errado, **quando** ela tenta ativar, **então** a resposta é `401 token_invalido`, o contador sobe e o token segue `pendente`. (SG-RN-06)
- **c. (replay)** **Dado** o pedido de emissão já feito, **quando** chega de novo com a mesma chave e o mesmo corpo, **então** a resposta é a mesma e **nenhuma** semente nova nasce; e **dado** o código TOTP já aceito, **quando** ele é reapresentado no mesmo passo, **então** é recusado. (SG-RN-07, SG-RN-03)
- **d. (expiração)** **Dado** uma emissão com mais de 15 minutos sem ativar, **quando** se tenta ativar, **então** `422 token_expirado` **(proposta)** e a semente já foi descartada. (SG-RN-05)
- **e. (revogação)** **Dado** um token `ativo`, **quando** se pede nova emissão sem `confirmacao`, **então** `409 token_ja_ativo` e o token ativo segue intacto. (SG-RN-04)
- **f. (sem permissão)** **Dado** a sessão de Marina, **quando** o pedido nomeia outro CPF, **então** `403 sem_permissao` e trilha `seguranca.recusa`. (SG-RN-01)
- **g. (bloqueio)** **Dado** 5 códigos errados, **quando** se tenta o sexto, **então** a credencial está `bloqueada`, as sessões foram encerradas e o desbloqueio só vem pela retaguarda. (SG-RN-06)

**Dependências para começar:** aceite do SDD-01 e a decisão do dono do contrato de identidade (PI: Arquitetura); respostas Q3 e Q4.
**Pendências com recomendação:** Q3 (validade da emissão), Q4 (algoritmo e janela).

---

### SG-H02 · Bloquear, revogar e reemitir o token

**Relação:** **completa** SDD-01 R-12 (bloqueio por tentativas) e **cria** a revogação por pedido e a reemissão. Origem do comportamento: "Bloquear token" e "Ativar novo token" (E12 RN-12.23, demonstração).

**Cartão.** Como pessoa com acesso a uma conta PJ, quero bloquear ou trocar o meu token, para impedir o uso dele se eu perder o aparelho.

**Conversa.**

- **Bloquear** é reversível (volta a `ativo` pela retaguarda ou pelo fluxo de recuperação, hoje fora). **Revogar** é definitivo: a semente é destruída e só uma nova emissão devolve o token.
- Efeito colateral deliberado: perder o token derruba as sessões, porque o segundo fator deixou de valer.
- **Fora:** a pessoa pedir revogação do token **de outra pessoa** (Q7, recomendação: só a retaguarda, com motivo).

**Regras de negócio**

- **SG-RN-08.** Revogar exige sessão válida e uma `confirmacao` (SG-RN-12) com senha e token. A própria pessoa só revoga o **seu** token.
- **SG-RN-09.** Ao bloquear ou revogar, **todas as sessões da pessoa**, em todos os parceiros, são encerradas (motivos `token_bloqueado` ou `token_revogado`, **propostas**, na família do `encerrada_motivo` do SDD-01 3.8), e toda `confirmacao` em aberto é invalidada.
- **SG-RN-10.** Token `bloqueado` ou revogado **não autentica nem autoriza**: o código é recusado com a mesma resposta de código errado (`401 token_invalido`), para não denunciar o estado a quem não é a pessoa (alinha SDD-01 R-11).
- **SG-RN-11.** Revogar pela retaguarda (Sinergia) exige ator `operador:` e `X-Motivo` (SDD-01 4.3), sem `confirmacao` da pessoa, e **a pessoa é avisada** pelo canal cadastrado **(aviso: pendente, Q8)**.
- **SG-RN-12.** A `confirmacao` é de uso único, vale 5 minutos e fica presa à sessão (SDD-01 R-29). Reaproveitar uma já usada ou vencida: `422 confirmacao_invalida`.
- **SG-RN-13.** Revogar um token já revogado é repetição segura: `200` com a mesma resposta, sem nova trilha de revogação (chave de repetição, SG-RN-07).

**Critérios de aceite**

- **a. (sucesso)** **Dado** token `ativo` e uma `confirmacao` válida, **quando** Marina revoga, **então** o token deixa de valer, as sessões dela são encerradas e a trilha registra quem, quando e o motivo, sem segredo. (SG-RN-08, SG-RN-09)
- **b. (recusa)** **Dado** uma `confirmacao` vencida, **quando** ela tenta revogar, **então** `422 confirmacao_invalida` e o token segue ativo. (SG-RN-12)
- **c. (replay)** **Dado** a mesma `confirmacao` já usada, **quando** reaparece em outra revogação, **então** `422 confirmacao_invalida`; e a mesma chave de repetição devolve a mesma resposta sem nova trilha. (SG-RN-12, SG-RN-13)
- **d. (revogação, efeito)** **Dado** o token revogado, **quando** qualquer código chega (mesmo o último aceito), **então** `401 token_invalido`, igual ao de código errado, e nenhuma sessão nova nasce. (SG-RN-10)
- **e. (expiração)** **Dado** uma sessão aberta antes da revogação, **quando** ela chega com o token de sessão antigo, **então** `401 sessao_invalida`. (SG-RN-09; SDD-01 R-13)
- **f. (sem permissão)** **Dado** Marina, **quando** tenta revogar o token de Rafael Teixeira (fictício), **então** `403 sem_permissao`, trilha `seguranca.recusa` e nada muda. (SG-RN-08)
- **g. (retaguarda)** **Dado** um operador da Sinergia com motivo, **quando** revoga o token de Rafael, **então** as sessões dele encerram e a trilha traz o operador e o motivo. (SG-RN-11)

**Dependências para começar:** SG-H01; respostas Q7 e Q8.

---

### SG-H03 · Associar um dispositivo móvel à pessoa

**Relação:** **cria**. Hoje `dispositivo` é um texto livre de até 200 caracteres na sessão (SDD-01 3.8), sem identidade nem vínculo, e a "lista de dispositivos" do E12 é demonstração.

**Cartão.** Como pessoa com acesso a uma conta PJ, quero associar o meu celular ao meu acesso, para usá-lo como portador do token e confirmar a entrada ou a operação por ele.

**Conversa.**

- O dispositivo é **da pessoa**, como o token (identidade única). Ele **não** cria vínculo com conta, não herda nem concede poder: poder é do vínculo (SDD-01, H17.7).
- A associação **exige** estar já autenticado e **provar** o aparelho com o desafio da SG-H07 (propósito `associar_dispositivo`). O desafio sozinho não basta (SG-RN-45).
- **Fora:** impressão digital, biometria e atestação do sistema operacional (se o Core as exige, é Q5).

**Regras de negócio**

- **SG-RN-14.** O dispositivo nasce com **ID próprio e durável** dado pelo Core, nome dado pela pessoa (máx. 60 caracteres) e situação. Situações: `pendente`, `ativo`, `revogado` **(proposta)**. Nenhum dispositivo é apagado (alinha SDD-01 P4); `revogado` é terminal.
- **SG-RN-15.** Associar exige sessão válida, `confirmacao` (SG-RN-12) e um desafio **consumido** com propósito `associar_dispositivo` (SG-H07). Sem os três: recusa e nada nasce.
- **SG-RN-16.** O Core guarda do dispositivo **só** o necessário: identificador do aparelho para o app, nome, data de associação, último uso e plataforma. Nunca guarda o segredo do aparelho em claro, nem IMEI ou número de telefone (minimização, LGPD art. 6º; **verificar**, seção 5).
- **SG-RN-17.** Limite de dispositivos **ativos** por pessoa: **3 (proposta, Q2)**. Ao limite, `422 limite_dispositivos` **(proposta)**.
- **SG-RN-18.** O mesmo aparelho já `ativo` para **outra** pessoa pode ser associado, mas fica um registro por pessoa; o Core **nunca** revela a existência da outra associação (alinha RN-05 do E14: resposta igual).
- **SG-RN-19.** Nasce `pendente` e só vira `ativo` quando o aparelho prova a chave dele, pelo segundo passo do desafio. Pendente não autentica nem autoriza.
- **SG-RN-19A.** Dispositivo `pendente` que não é ativado em **15 minutos (proposta, Q13)** expira: vai a `revogado` (terminal, SG-RN-14), não conta no limite da SG-RN-17 e a pessoa precisa associar de novo. A contagem é pelo relógio do Core.
- **SG-RN-20.** Pessoa com credencial `bloqueada` ou token não `ativo` **não associa** dispositivo: `422 token_nao_ativo` **(proposta)**.
- **SG-RN-21.** Escrita com chave de repetição: mesma chave e mesmo corpo devolvem o **mesmo dispositivo**; nunca nasce um segundo.

**Critérios de aceite**

- **a. (sucesso)** **Dado** Marina com token `ativo`, uma `confirmacao` e o desafio `associar_dispositivo` válido, **quando** associa o "Celular da Marina", **então** o dispositivo fica `ativo` com ID próprio e a trilha registra o evento. (SG-RN-14, SG-RN-15, SG-RN-19)
- **b. (recusa)** **Dado** um pedido sem desafio consumido, **quando** chega, **então** `422 desafio_invalido` e nenhum dispositivo nasce. (SG-RN-15)
- **c. (replay)** **Dado** o desafio já usado numa associação, **quando** ele é reapresentado, **então** `422 desafio_invalido` **sem** nenhum efeito, e a mesma chave de repetição devolve o mesmo dispositivo. (SG-RN-15, SG-RN-21)
- **d. (expiração)** **Dado** um dispositivo `pendente` com mais de 15 minutos **(proposta, Q13)**, **quando** se tenta ativar, **então** `422 desafio_expirado` e ele não vira `ativo`. (SG-RN-19A)
- **e. (limite)** **Dado** três dispositivos ativos, **quando** ela associa o quarto, **então** `422 limite_dispositivos`. (SG-RN-17)
- **f. (sem permissão)** **Dado** a sessão de Marina, **quando** o pedido nomeia o CPF de outra pessoa, **então** `403 sem_permissao` e trilha `seguranca.recusa`. (SG-RN-15)
- **g. (revogação)** **Dado** token bloqueado, **quando** ela tenta associar, **então** `422 token_nao_ativo`. (SG-RN-20)

**Dependências para começar:** SG-H01, SG-H07; Q2 e Q5.

---

### SG-H04 · Desassociar um dispositivo

**Relação:** **cria**. Origem do comportamento: "Remover" dispositivo (E12 RN-12.22).

**Cartão.** Como pessoa com acesso a uma conta PJ, quero remover um dispositivo associado, para que um celular perdido ou trocado deixe de acessar a minha conta.

**Conversa.**

- Desassociar **não** apaga o histórico: o dispositivo vira `revogado`, com a trilha preservada.
- O dispositivo da **sessão atual** não pode ser removido por ela mesma (comportamento do E12, RN-12.22). **Pendente** saber se isso é do Core ou só da tela (Q6).

**Regras de negócio**

- **SG-RN-22.** Desassociar exige sessão válida e `confirmacao` (SG-RN-12), da própria pessoa; a retaguarda pode, com `X-Motivo`.
- **SG-RN-23.** O dispositivo vai para `revogado`, **imediatamente e para todos os canais**: o token de sessão ligado a ele deixa de valer e as `confirmacoes` em aberto ligadas a ele são invalidadas.
- **SG-RN-24.** As sessões **abertas por aquele dispositivo** são encerradas (motivo `dispositivo_revogado`, **proposta**); sessões da pessoa em **outros** dispositivos continuam.
- **SG-RN-25.** Desassociar o **último** dispositivo ativo é permitido; a pessoa passa a depender de nova associação ou do fluxo de recuperação (fora). O token **não** é revogado junto (SG-H02 é outra ação).
- **SG-RN-26.** Revogar um dispositivo já revogado é repetição segura (`200`, sem nova trilha).

**Critérios de aceite**

- **a. (sucesso)** **Dado** dois dispositivos ativos, **quando** Marina remove o antigo, **então** ele fica `revogado`, as sessões dele encerram e a outra segue. (SG-RN-23, SG-RN-24)
- **b. (recusa)** **Dado** uma `confirmacao` vencida, **quando** pede, **então** `422 confirmacao_invalida` e o dispositivo segue ativo. (SG-RN-22)
- **c. (replay)** **Dado** o mesmo pedido repetido com a mesma chave, **quando** chega, **então** a mesma resposta, sem nova trilha. (SG-RN-26)
- **d. (expiração)** **Dado** o token de sessão emitido por esse dispositivo, **quando** chega depois da remoção, **então** `401 sessao_invalida`, mesmo sem ter vencido por tempo. (SG-RN-23)
- **e. (revogação, reativação)** **Dado** um dispositivo `revogado`, **quando** o mesmo aparelho volta, **então** só a **nova associação** (SG-H03) o aceita, como novo registro. (SG-RN-14)
- **f. (sem permissão)** **Dado** Marina, **quando** remove o dispositivo de Rafael, **então** `404 dispositivo_inexistente` **(proposta)**, igual ao de dispositivo que não existe, e trilha `seguranca.recusa`. (SG-RN-22)

**Dependências para começar:** SG-H03; Q6.

---

### SG-H05 · Autenticar com o token e expirar a sessão (token de sessão)

**Relação:** **alinha** SDD-01 R-11 a R-17 e **completa** com o vínculo ao dispositivo. É a regra de **entrada**; não autoriza dinheiro (SG-H06).

**Cartão.** Como pessoa com acesso a uma conta PJ, quero entrar com senha e token, para que só eu abra a minha sessão.

**Conversa.**

- O texto abaixo **reafirma** o que o SDD-01 já descreve e acrescenta só o que depende de dispositivo. Valores marcados "padrão proposto" são do SDD-01 (D-01, D-03) e não foram decididos pelo Tide.
- A sessão de app leva `X-Canal: app`; o canal é a única diferença entre web e app (decisão de 18/12, SDD-01).

**Regras de negócio**

- **SG-RN-27.** Login em dois passos: senha, depois código do token (SDD-01 R-11). As respostas para CPF inexistente, sem vínculo, senha errada e credencial bloqueada são **iguais** (`401 credenciais_invalidas`).
- **SG-RN-28.** O token de sessão é opaco, entregue **uma vez**, guardado só como hash, e **troca** ao passar o token e ao escolher conta (SDD-01 R-13, R-15). Sessão em `aguardando_token` vale 5 minutos; 3 códigos errados a encerram.
- **SG-RN-29.** Expiração: inatividade (padrão proposto 10 min) e prazo absoluto (padrão proposto 8 h), na configuração do parceiro (SDD-01 R-17).
- **SG-RN-30.** Sessão **de app** é ligada ao dispositivo `ativo` de onde nasceu; se o dispositivo for revogado (SG-RN-23), a sessão cai. Sessão de web não tem dispositivo associado. **Pendente** se o app exige dispositivo associado para entrar (Q5).
- **SG-RN-31.** Um código TOTP aceito não vale de novo no mesmo passo (`token_ultimo_passo`), em **nenhum** dos usos (entrada e autorização).
- **SG-RN-32.** Sessão que atingiu o prazo absoluto (SG-RN-29) **não é renovável**: a pessoa autentica de novo.

**Critérios de aceite**

- **a. (sucesso)** **Dado** senha e código corretos, **quando** Marina conclui o login, **então** nasce uma sessão com token novo, e a anterior (`aguardando_token`) fica `encerrada` com motivo `substituida`. (SG-RN-28)
- **b. (recusa)** **Dado** um código errado ou uma credencial bloqueada, **quando** chega, **então** a resposta é indistinguível entre os casos (`401 token_invalido` no passo do token, `401 credenciais_invalidas` no da senha). (SG-RN-27)
- **c. (replay)** **Dado** o código aceito há segundos, **quando** é enviado de novo no mesmo passo, **então** `401 token_invalido` e nenhuma sessão nasce. (SG-RN-31)
- **d. (expiração)** **Dado** 10 minutos sem uso, **quando** o token de sessão chega, **então** `401 sessao_invalida` e a sessão fica `encerrada` por `inatividade`. (SG-RN-29)
- **e. (revogação)** **Dado** o dispositivo da sessão revogado, **quando** ela chega, **então** `401 sessao_invalida`. (SG-RN-30)
- **f. (fixação)** **Dado** um token de sessão antigo (anterior à troca), **quando** chega, **então** `401 sessao_invalida`. (SG-RN-28)

**Dependências para começar:** SDD-01 aceito; Q5.

---

### SG-H06 · Autorizar uma operação sensível (token transacional)

**Relação:** **completa** SDD-01 R-29 (confirmação de 5 minutos, uso único, presa à sessão) e E14 RN-26 (quais ações pedem senha e token). **Esta é a regra que separa sessão de autorização.**

**Cartão.** Como pessoa com acesso a uma conta PJ, quero confirmar com senha e token cada operação sensível, para que ninguém com minha sessão aberta mova dinheiro ou mude acessos.

**Conversa.**

- **Quais ações** pedem confirmação é do E14 RN-26, RN-34 e da matriz de permissões (ex.: Pix, TED, TEF, pagamento, limites, usuários). Esta história **não** altera a lista; só fixa **como** a confirmação funciona no Core.
- Hoje, a `confirmacao` é presa à **sessão**, não à **operação**. Prendê-la a valor, destino e tipo é a recomendação desta frente (Q9) e **não está escrito**.

**Regras de negócio**

- **SG-RN-33.** Toda ação sensível exige uma `confirmacao` válida, **além** da sessão. Sessão válida sem `confirmacao`: `422 confirmacao_invalida` e nada executa (SDD-01 R-29).
- **SG-RN-34.** A `confirmacao` é de **uso único** e vale **5 minutos**, presa à sessão (SDD-01 R-29). Usada, vencida ou de outra sessão: `422 confirmacao_invalida`, mesma mensagem para os três casos.
- **SG-RN-35.** Criar uma `confirmacao` consome um código TOTP **novo** (SG-RN-31) e senha correta. Errar soma nas tentativas e leva ao bloqueio (SDD-01 R-12, R-29).
- **SG-RN-36.** **(proposta, Q9)** A `confirmacao` leva um **resumo da operação** (tipo, valor, favorecido, conta) e o Core recusa quando a operação enviada difere do resumo, com `422 confirmacao_invalida` e trilha `seguranca.recusa`.
- **SG-RN-37.** Operação acima da alçada que vai para aprovação **consome** a confirmação na criação do pedido. A aprovação posterior exige **nova** confirmação do aprovador (E14, RN-20; **verificar** o texto do SDD-08, que não foi lido nesta sessão).
- **SG-RN-38.** A `confirmacao` **não** é prova de poder: o Core confere o poder do vínculo (matriz e alçada) **antes e independentemente** da confirmação. Confirmar sem poder: `403 sem_permissao`, e a confirmação **não** é consumida.

**Critérios de aceite**

- **a. (sucesso)** **Dado** token e senha corretos, **quando** Marina cria a confirmação e executa a operação em até 5 minutos, **então** a operação roda **uma** vez e a confirmação fica consumida. (SG-RN-33, SG-RN-34)
- **b. (recusa)** **Dado** uma sessão válida **sem** confirmação, **quando** pede uma operação sensível, **então** `422 confirmacao_invalida` e nada muda. (SG-RN-33)
- **c. (replay)** **Dado** a confirmação já usada, **quando** o mesmo pedido volta, **então** `422 confirmacao_invalida` e a operação **não** roda de novo; e a mesma chave de repetição devolve a resposta original. (SG-RN-34)
- **d. (expiração)** **Dado** uma confirmação com 5 minutos e 1 segundo, **quando** é usada, **então** `422 confirmacao_invalida`. (SG-RN-34)
- **e. (revogação)** **Dado** o token revogado ou a sessão encerrada depois de criar a confirmação, **quando** ela é usada, **então** `422 confirmacao_invalida` ou `401 sessao_invalida`, sem efeito. (SG-RN-09, SG-RN-23)
- **f. (sem permissão)** **Dado** Marina, Master da Atlas, **quando** confirma e envia um TED para uma conta da Nova Rota, onde não tem vínculo (ou com o vínculo suspenso), **então** `403 sem_permissao` e a confirmação segue válida. (SG-RN-38) Papéis com poderes diferentes (ex.: Operador) ficam para a **fase de permissões detalhadas**; nesta fase só o Master existe.
- **g. (operação trocada)** **(se Q9 for aceita)** **Dado** uma confirmação para R$ 100,00 (fictício), **quando** o pedido traz R$ 10.000,00, **então** `422 confirmacao_invalida` e trilha `seguranca.recusa`. (SG-RN-36)

**Dependências para começar:** SG-H05; resposta à Q9; E14 RN-26 aceito.

---

### SG-H07 · Validar a identidade com desafio por QR Code

**Relação:** **cria**. É um mecanismo do Core, **não** uma tela: o Core gera o desafio e o confere; quem exibe ou lê o QR é o canal.

**Cartão.** Como pessoa com acesso a uma conta PJ, quero provar quem sou lendo um QR Code com o meu celular já associado, para concluir uma ação (como associar um aparelho) sem digitar nada.

**Conversa.**

- O **QR é só um transporte** de um desafio de uso único; ele **não é prova de identidade sozinho**. A prova é a **resposta assinada pelo dispositivo ativo** da pessoa, dentro de uma sessão válida (SG-RN-44, SG-RN-45). Quem tem a foto do QR não tem nada.
- Propósitos aceitos (lista **fechada**, **proposta**, Q10): `associar_dispositivo`, `autorizar_login_web` (entrar no web usando o app já associado). **Todo** propósito novo é decisão do Tide.
- **Fora:** formato do QR (tamanho, correção de erro), câmera e desenho. O **conteúdo** do QR é: o identificador do desafio e o `nonce`, sem dado pessoal.

**Regras de negócio**

- **SG-RN-39. (vínculo de identidade)** O desafio nasce preso a **uma pessoa** (a da sessão que o pediu) e a **um parceiro** (`X-Parceiro`). Resposta de outra pessoa ou de outro parceiro: `422 desafio_invalido`, **mesma resposta** de qualquer outra recusa (não denuncia o motivo).
- **SG-RN-40. (propósito)** O desafio nasce com **um** propósito, gravado no Core. Usar o desafio para propósito diferente do gravado: `422 desafio_invalido`, e o desafio fica **consumido** (queimado) por segurança.
- **SG-RN-41. (validade curta)** Validade **60 segundos (proposta, Q1)**, contada pelo relógio do Core, nunca pelo do aparelho. Vencido: `422 desafio_expirado`; vencido não se reaproveita.
- **SG-RN-42. (uso único)** O desafio vale **uma** resposta. A primeira resposta **válida** consome; qualquer outra, **mesmo com o mesmo conteúdo**, é recusada com `422 desafio_invalido` **sem nenhum efeito** (nada é criado, alterado ou notificado como sucesso). A consumição é **atômica** (duas respostas simultâneas: só uma ganha).
- **SG-RN-43. (repetição)** O `nonce` é aleatório (mín. 128 bits **(proposta)**), imprevisível e nunca reutilizado. Reapresentar o desafio **consumido, vencido ou cancelado** é a mesma recusa e **soma** num contador de abuso (SG-RN-46).
- **SG-RN-44. (resposta assinada)** A resposta traz o ID do desafio, o `nonce` e a assinatura do dispositivo `ativo` da pessoa. O mecanismo de assinatura (chave assimétrica por dispositivo ou TOTP) é **pendente, Q5**; seja qual for, a prova é **do dispositivo**, nunca só do QR.
- **SG-RN-45. (QR não é prova isolada)** Para efeito que **move acesso ou dinheiro**, o desafio por QR **só vale junto** de uma sessão válida da pessoa e, quando a ação for sensível, de uma `confirmacao` (SG-H06). Desafio resolvido sem sessão: sem efeito, `401 sessao_invalida`. Para o propósito `autorizar_login_web`, o Core exige **também** a senha na sessão web (a pessoa não entra só pelo QR).
- **SG-RN-46. (abuso)** Limite de **desafios pendentes** por pessoa: 3 **(proposta, Q14)**; excedeu, `429 muitos_desafios` **(proposta)**. Respostas inválidas somam em `tentativas_desafio`; a 5ª em 10 minutos **(proposta, Q14)** bloqueia novos desafios por 15 minutos **(proposta, Q14)** e grava `seguranca.suspeita`.
- **SG-RN-47. (cancelamento)** O criador cancela o desafio pendente; cancelado vale como consumido. Revogar o dispositivo (SG-RN-23) ou o token (SG-RN-09) **cancela** todos os desafios pendentes da pessoa.
- **SG-RN-48.** O desafio **nunca** carrega dado pessoal, valor ou segredo; só o ID e o `nonce`. O Core grava do `nonce` apenas o **hash** (alinha SDD-01 R-13).
- **SG-RN-49.** Escrita com chave de repetição: mesma chave e mesmo corpo na **criação** devolvem o **mesmo** desafio pendente; **na resposta**, a mesma chave devolve a resposta original (e **não** conta como segunda tentativa).

**Critérios de aceite**

- **a. (sucesso)** **Dado** Marina com sessão válida e o "Celular da Marina" ativo, **quando** ela pede um desafio `associar_dispositivo` e responde com a assinatura do aparelho em até 60 s, **então** o desafio fica consumido, o efeito acontece **uma** vez e a trilha registra criação e consumo. (SG-RN-39 a SG-RN-44)
- **b. (recusa)** **Dado** a resposta de outro dispositivo, de outra pessoa ou de outro parceiro, **quando** chega, **então** `422 desafio_invalido`, **igual** nos três casos, e nada acontece. (SG-RN-39)
- **c. (replay, uso único)** **Dado** o desafio já consumido, **quando** a **mesma** resposta chega de novo (idêntica, byte a byte), **então** `422 desafio_invalido`, **sem nenhum efeito** novo, e o contador de abuso sobe. (SG-RN-42, SG-RN-43)
- **d. (expiração)** **Dado** o desafio com 61 segundos, **quando** responde, **então** `422 desafio_expirado` e nada acontece. (SG-RN-41)
- **e. (revogação)** **Dado** um desafio pendente, **quando** o dispositivo é revogado, **então** o desafio fica cancelado e a resposta recebe `422 desafio_invalido`. (SG-RN-47)
- **f. (propósito)** **Dado** um desafio `autorizar_login_web`, **quando** é usado para `associar_dispositivo`, **então** `422 desafio_invalido`, e ele fica queimado. (SG-RN-40)
- **g. (QR sozinho)** **Dado** alguém com a **foto** do QR, mas sem sessão ou dispositivo, **quando** tenta responder, **então** `401 sessao_invalida` ou `422 desafio_invalido`, sem efeito. (SG-RN-45)
- **h. (concorrência)** **Dado** duas respostas simultâneas válidas, **quando** chegam juntas, **então** só uma é aceita e a outra recebe `422 desafio_invalido`. (SG-RN-42)
- **i. (sem permissão)** **Dado** um pedido de desafio sem sessão, **quando** chega, **então** `401 sessao_invalida`. (SG-RN-45)

**Dependências para começar:** SG-H03 (dispositivo), SG-H05 (sessão); respostas Q1, Q5, Q10.

---

### SG-H08 · Trilha de segurança sem segredo

**Relação:** **completa** a trilha do SDD-00 e as famílias de evento já citadas no SDD-01 (`seguranca.recusa`).

**Cartão.** Como operador de segurança do banco, quero uma trilha de cada evento de token, dispositivo e desafio, para investigar fraude e provar quem fez o quê.

**Conversa.**

- **Quem lê:** a própria pessoa lê a sua trilha, resumida; a retaguarda da Sinergia lê qualquer uma, com motivo. O Master não lê a de outros usuários nesta fase (decisão vigente: só Master, sem permissões novas; Q7).
- **Motivo interno não vai ao cliente:** a trilha guarda o motivo real da recusa (ex.: `nonce` já consumido), mas a resposta ao cliente é igual para todas as recusas, para não ensinar o atacante (SDD-01 R-11).
- **Retenção:** o prazo está pendente (Q11); até a decisão, a trilha só cresce e nada se apaga.
- **Decisões que valem aqui:** só o Master agora; sem rascunho nem cadastro incompleto na trilha de abertura (só entra completo); conta em abertura não recebe crédito.
- **Fora desta história:** tela de consulta da trilha, exportação e alertas ao cliente (Q8, outra frente).

**Regras de negócio**

- **SG-RN-50.** Registrar, no mínimo: emissão, ativação, bloqueio e revogação de token; associação e desassociação de dispositivo; criação, consumo, expiração, cancelamento e recusa de desafio; criação e uso de `confirmacao`; encerramento de sessão com motivo.
- **SG-RN-51.** Cada registro traz: quem (ator), o quê (evento), quando (relógio do Core), sobre quem, canal, resultado e, na retaguarda, o motivo. **Nunca** traz senha, semente, código TOTP, `nonce` em claro, token de sessão nem chave do dispositivo. Teste obrigatório de ausência de segredo no log (PI).
- **SG-RN-52.** A trilha é **somente de inclusão** (sem `UPDATE` nem `DELETE`) e **preservada** quando a pessoa deixa de ter vínculo; o histórico financeiro não se apaga. **Prazo de retenção: pendente (Q11).**
- **SG-RN-53.** A pessoa lê **a própria** trilha de segurança (resumida); a retaguarda lê com motivo. Master **não** lê a trilha de segurança de outros usuários nesta fase (decisão vigente: só Master, sem permissões novas; Q7). Isolamento por parceiro: leitura de outro parceiro devolve "não encontrado" (E17 RN-17.6).

**Critérios de aceite**

- **a. (sucesso)** **Dado** uma associação de dispositivo, **quando** a consulto, **então** vejo ator, evento, hora, canal e resultado, sem segredo. (SG-RN-50, SG-RN-51)
- **b. (recusa)** **Dado** um desafio recusado, **quando** a consulto, **então** vejo `seguranca.recusa` com o motivo **interno**, que a resposta ao cliente **não** mostra. (SG-RN-51)
- **c. (replay)** **Dado** o desafio reapresentado, **quando** a consulto, **então** vejo o evento de repetição recusada, e **não** vejo um segundo consumo. (SG-RN-42)
- **d. (expiração)** **Dado** um desafio vencido, **quando** consulto, **então** há o evento de expiração. (SG-RN-50)
- **e. (revogação)** **Dado** um token revogado, **quando** consulto, **então** vejo quem revogou, o motivo e as sessões encerradas. (SG-RN-09)
- **f. (sem permissão)** **Dado** Marina, **quando** tenta ler a trilha de outra pessoa ou de outro parceiro, **então** `404` igual ao de recurso inexistente. (SG-RN-53)
- **g. (segredo)** **Dado** um ciclo completo (emitir, ativar, associar, desafiar), **quando** varro trilha e log, **então** não há semente, código, `nonce` nem token. (SG-RN-51)

**Dependências para começar:** SDD-00 e SDD-10 aceitos; Q11.

---

## 3. Requisitos não funcionais

- **RNF-01 · Segredos.** Semente TOTP cifrada; token de sessão e `nonce` guardados só como hash; senha com `scrypt` (SDD-01 R-10, R-13).
- **RNF-02 · Tempo constante.** Comparação de código, `nonce` e assinatura em tempo constante; resposta igual para os casos de recusa (SDD-01 R-11).
- **RNF-03 · Relógio.** Validade e expiração sempre pelo relógio do Core (SG-RN-41).
- **RNF-04 · Atomicidade.** Consumir desafio e `confirmacao` é operação atômica; nenhum efeito parcial (SG-RN-42).
- **RNF-05 · Isolamento.** Tudo escopado por parceiro (SDD-00 3.1; E17 RN-17.6); a existência de recurso de outro parceiro nunca é revelada.
- **RNF-06 · Desempenho.** Meta de latência: **pendente, Q12** (nada escrito).
- **RNF-07 · Dados pessoais.** Mínimo necessário e máscara de CPF fora do cadastro (E17 RN-17.17). LGPD: seção 5.

## 4. Perguntas em aberto ao Tide (cada uma com recomendação)

| Nº  | Pergunta                                                                                                      | Recomendação do PO                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Q1  | Validade do desafio por QR?                                                                                   | 60 segundos, relógio do Core. Curto o bastante para impedir fotografia e reenvio.                                       |
| Q2  | Quantos dispositivos ativos por pessoa?                                                                       | 3. O E12 mostra lista de vários; limite evita acúmulo de aparelhos esquecidos.                                          |
| Q3  | Validade de uma emissão de token ainda não ativada?                                                           | 15 minutos, depois a semente é descartada.                                                                              |
| Q4  | Algoritmo e janela do código do token?                                                                        | TOTP RFC 6238, 6 dígitos (como o SDD-01), passo 30 s e tolerância de ±1 passo. Passo aceito não repete.                 |
| Q5  | O Core exige dispositivo associado para entrar no app? A prova é assinatura de chave do aparelho ou só TOTP?  | Sim para o app; chave assimétrica por dispositivo (resposta assinada), TOTP como fallback. Detalhe é do Arquiteto.      |
| Q6  | "Não remover o dispositivo atual" é regra do Core ou só da tela?                                              | Core recusa remover o dispositivo **da própria sessão** (`422 dispositivo_em_uso`), para não gerar travamento.          |
| Q7  | Quem revoga token ou dispositivo **de outra pessoa**? O Master pode?                                          | Nesta fase **só a retaguarda da Sinergia**, com motivo. Master fica para quando as permissões detalhadas entrarem.      |
| Q8  | A pessoa é avisada quando token ou dispositivo é revogado ou associado? Por qual canal?                       | Sim, por e-mail e celular cadastrados, sem o segredo. Canal e texto são de outra frente.                                |
| Q9  | A `confirmacao` deve ficar presa à operação (valor, favorecido, tipo)?                                        | Sim. Hoje é presa só à sessão; prender evita trocar a operação após a confirmação.                                      |
| Q10 | Quais propósitos o desafio por QR aceita?                                                                     | Só `associar_dispositivo` e `autorizar_login_web`. O resto é decisão nova do Tide.                                      |
| Q11 | Retenção da trilha de segurança?                                                                              | **Verificar** a norma (Bacen e LGPD) antes de fixar; sem prazo escrito, não inventar. Preservar sem apagar até decidir. |
| Q12 | Meta de desempenho de login, desafio e confirmação?                                                           | Definir com o Arquiteto após o primeiro ambiente; nada a fixar agora.                                                   |
| Q13 | Validade de um dispositivo `pendente` que não foi ativado?                                                    | 15 minutos, depois vai a `revogado` e sai do limite (SG-RN-19A). Mesmo prazo da emissão do token (Q3).                  |
| Q14 | Limites de abuso do desafio por QR: pendentes por pessoa, erros por janela, tempo de bloqueio e código `429`? | 3 pendentes; 5 erros em 10 minutos bloqueiam novos desafios por 15 minutos; `429 muitos_desafios` (SG-RN-46).           |

**Nada foi inventado:** os valores marcados "proposta" (60 s, 15 min da emissão e do dispositivo pendente, 3 dispositivos, 3 desafios pendentes, 5 erros em 10 minutos, bloqueio de 15 minutos, `429`, 128 bits) são sugestão do PO, aguardando resposta.

## 5. Normas e referências

**Consulta feita em 22/12/2026, por busca na web.** A busca devolveu **fontes secundárias** (sites de legislação); o **texto oficial no portal de normativos do Bacen não foi aberto** nesta sessão. Por isso todo ponto abaixo está **"verificar"** na fonte oficial antes de virar requisito de aceite.

| Norma                                                                                                | O que sustenta aqui                                                                                           | Situação                                                                                                             |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Resolução CMN nº 4.893, de 26/02/2021 (política de segurança cibernética)                            | Controles de autenticação e criptografia na política (art. 3º)                                                | Existe. **Verificar** o artigo exato na [fonte do Bacen](https://www.bcb.gov.br/estabilidadefinanceira/buscanormas). |
| Resolução CMN nº 5.274, de 18/12/2025 (altera a 4.893)                                               | Segundo fontes secundárias, inclui autenticação multifator em acessos de ambientes externos e administrativos | **Verificar**: texto, artigo e prazo de adequação (uma fonte cita 1º de março) não conferidos no oficial.            |
| Resolução BCB nº 85, de 08/04/2021 (política de segurança cibernética das instituições de pagamento) | Mesma finalidade para instituições de pagamento; art. 3º alterado (Res. BCB 368/2024)                         | **Verificar**: as fontes divergem sobre a numeração da alteração de 18/12/2025 (448 ou 538); confirmar no portal.    |
| Lei nº 13.709/2018 (LGPD), art. 6º (necessidade) e art. 46 (medidas de segurança)                    | Minimização do dado do dispositivo; proteção contra acesso não autorizado                                     | **Verificar** na fonte oficial (planalto.gov.br). Não foi consultada nesta sessão.                                   |
| RFC 6238 (TOTP), IETF                                                                                | Base do código do token (já usada no SDD-01 3.4)                                                              | Referência técnica; **verificar** parâmetros (janela de tolerância) na fonte oficial do IETF.                        |
| NIST SP 800-63B (autenticação) e OWASP ASVS (sessão e autenticação)                                  | Boas práticas de sessão, segundo fator e proteção contra repetição                                            | **Verificar**: não consultados. Referência de boa prática, **não** exigência regulatória.                            |

**O que a norma, conforme as fontes secundárias, não define:** duração do desafio, número de dispositivos, tempo de retenção da trilha ou formato do QR. Esses valores são **proposta de produto** (seção 4), não regulação.

## 6. Dados de exemplo (fictícios)

- **Empresa:** Atlas Comercial Ltda. e Nova Rota Logística (parceiros A e B). Pessoas: **Marina Duarte** (Master da Atlas), **Rafael Teixeira** (Master da Nova Rota e sem vínculo com a Atlas; a mesma identidade pode ter vínculo em mais de um parceiro, e papéis além do Master ficam para a fase de permissões detalhadas).
- **Dispositivos:** "Celular da Marina" (ativo), "Tablet antigo" (revogado).
- **Cenários de massa:** token `pendente`, `ativo`, `bloqueado` e revogado; desafio pendente, consumido, vencido e cancelado; confirmação nova, usada e vencida; dois parceiros, para o teste de isolamento. Nenhum dado real, nenhum segredo.

## 7. Sugestão de cartões (não criados)

Sugestão ao orquestrador, **sem criar cartão** (decisão do Tide: cartões saem da fila, não deste arquivo).

| Ordem | Papel          | Escopo                                                                                                        | Depende de      |
| ----- | -------------- | ------------------------------------------------------------------------------------------------------------- | --------------- |
| 1     | po/arquiteto   | Dono do contrato de identidade; responder Q1 a Q12                                                            | decisão do Tide |
| 2     | qa             | Cenários antes do código: replay, expiração, revogação, escalada, log sem segredo, isolamento entre parceiros | SG-H01 a SG-H08 |
| 3     | backend (Core) | SG-H01, SG-H02, SG-H05 (token e sessão)                                                                       | 1, 2            |
| 4     | backend (Core) | SG-H03, SG-H04, SG-H07 (dispositivo e QR)                                                                     | 3, Q5           |
| 5     | backend (Core) | SG-H06 (confirmação presa à operação) e SG-H08 (trilha)                                                       | 3, Q9, Q11      |

Arquivos prováveis: serviço de identidade do Core (credencial, sessão), migração de `dispositivo` e `desafio`, esquemas de contrato. **Sem** front-web nem front-mobile.

## 8. Fora do escopo

Código, tela, BFF, web, mobile; crédito e cartões; senha, horário de acesso e histórico de acessos; gestão de usuários e matriz; criar cartão; Program Board; qualquer liberação para a fila ou para a main.
