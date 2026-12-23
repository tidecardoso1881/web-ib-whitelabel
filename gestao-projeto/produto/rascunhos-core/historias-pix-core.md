# Core · histórias e requisitos do Pix

> **PLANEJADO, NÃO LIBERADO PARA IMPLEMENTAÇÃO.** Rascunho de produto só em texto. Não abre sprint, não entra no Program Board e não autoriza cartão de desenvolvimento: a largada é do Tide. **Nada neste arquivo afirma operação real com o Bacen:** DICT e SPI são **adaptadores fictícios** nesta fase.

**Cartão:** P170-PO-CORE-PIX-HISTORIAS · **Épico:** CORE-F (E17; E06 como origem de produto) · **Área:** transferências e pagamentos · **Escrito em:** 22/12/2026 · **PO:** pagamentos · **Pedido:** decisão 8 do Tide, 22/12/2026 (comunicacao/26), e PI Planning (comunicacao/24, linha "Pix/pagamentos")

## 1. Escopo

**Dentro:** regras de negócio e comportamento das APIs do Core para o Pix da conta PJ: chaves, consulta, envio por chave e por dados manuais, recebimento e crédito, devolução, resultado incerto e conciliação, limites e horário noturno, alçada, agendamento, e a fronteira com o DICT e o SPI. Os critérios se verificam chamando o Core direto.

**Fora:** tela, UX, BFF, web, mobile, retaguarda visual, crédito, cartões, código, configuração, QA de release. Também **fora desta rodada** (cada um fica no SDD-05, sem história aqui): geração de QR Code de cobrança (estático e dinâmico), pagar `cobv`, MED completo e MED 2.0, Pix Automático, Pix Saque e Troco, Pix por aproximação, lote e CNAB. O envio por QR Code e Copia e Cola aparece só como **leitura do código** (PX-05), porque o envio por chave e o QR resultam na mesma ordem (RN-PIX-30). Ver pergunta 10.

**Ajustes do mapa de aderência (PX-T1, 23/12/2026; `arquitetura/core-mapa-aderencia-pix.md`).** (1) **Escritas sem confirmação nesta fase:** onde as histórias pedem confirmação (senha e token; RN-PX-T2, RN-PX-02.7, PX-06 e critérios `confirmacao_invalida`), as rotas novas **não a exigem** até a T-S1, e não há BFF nem uso real antes dela; a regra de produto continua escrita e volta quando a confirmação existir no Core. (2) **Critérios com Operador** (permissão por papel, `403 sem_permissao`) estão marcados "aguardam permissões detalhadas": nesta fase o ator é o Master vinculado (pelo vínculo, antes do corpo; sem vínculo, `404 conta_inexistente`; D3). (3) **PX-08 f:** sem `X-Motivo` é `400 entrada_invalida`, não `motivo_obrigatorio` (P-12). (4) **PX-09 e:** conforme PP-5 (recomendação, não decisão). **Não alterado:** agendamento e horário noturno (cobertos pelo P200); perguntas em aberto seguem em aberto.

**Sem contrato técnico novo.** Códigos de erro, rotas, tabelas e configurações são **citados** do SDD-05 (proposta do arquiteto, 19/12/2026) e do SDD-04. Nenhum campo, rota ou tabela foi inventado aqui. O que o SDD não diz virou pergunta (seção 10).

**Decisões do Tide já fechadas e não reabertas:** Fluxo B (conta `em_abertura` não movimenta e **não recebe crédito**, decisão 4 de 22/12); agendamento **sem reserva de saldo** (19/12, Ajuste 22, P122); início do horário noturno é **campo do parceiro na retaguarda**, com **20h ou 22h** até o Compliance confirmar outros valores (Tide, 23/12/2026, pergunta 3); Pix agendado **igual à TEF**: até 365 dias e 3 tentativas (6h, 12h, 16h) (Tide, 23/12/2026, pergunta 2); acima do limite **recusa** (a aprovação não aumenta limite); sem número de desempenho agora (decisões da TEF de 22/12, que o Pix herda como padrão, ver conflitos C2 e C4); Pix **não é** Pix Automático (12/12).

## 2. Fontes e como ler

| Sigla | Fonte                                                                                                                      | Situação             |
| ----- | -------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| S05   | [SDD-05 · Pix](../../arquitetura/sdd/SDD-05-pix.md) (R5-xx, D5-xx, I5-xx)                                                  | proposta, 19/12/2026 |
| PO    | [Regras do Pix](../regras/pix.md) (RN-PIX-xx, D-xx)                                                                        | P49, 18/12/2026      |
| E06   | [E06 · Pix](../epicos/E06-pix.md) (RN-6.x)                                                                                 | em dev (produto)     |
| S04   | [SDD-04](../../arquitetura/sdd/SDD-04-transferencias-aprovacoes.md) (limites 3.4 a 3.6, fila 3.9, agendados R4-33 a R4-39) | proposta, 19/12/2026 |
| S03   | [SDD-03](../../arquitetura/sdd/SDD-03-contas-extrato.md) (C-01 situação, C-08 disponível, bloqueio, tarifa)                | em revisão           |
| S00   | [SDD-00](../../arquitetura/sdd/SDD-00-fundacao.md) (razão R-xx, idempotência 6.2, trava 6.1, configuração 8)               | proposta, na develop |
| TEF   | [Histórias da transferência interna](historias-transferencias-core.md) (P155, decisões de 22/12)                           | rascunho             |
| PC    | [Contrato do Pix do protótipo](../pix-contrato.md) (só front; usado para não duplicar o que a tela já tem)                 | existente            |

**"Relação com o existente":** **completa** (acrescenta), **corrige** (o texto existente diverge) ou **cria**. P133 a P136 e P148 a P163 não existem neste repositório com esses códigos além do que o P155 e os SDDs já citam; usei os SDDs, os épicos e os rascunhos de Core que estão na pasta. Ver pergunta 13.

**Normas:** consultadas em 22/12/2026 por busca restrita a bcb.gov.br. A busca devolveu trechos e resumos dos PDFs oficiais; **o texto integral dos atos não foi aberto**, então o número do artigo fica **"verificar"** em todos os casos (seção 5).

## 3. Mapa de histórias

| Código | História                                                                 | Relação com o existente                                 | Para começar                           | Para aceitar             |
| ------ | ------------------------------------------------------------------------ | ------------------------------------------------------- | -------------------------------------- | ------------------------ |
| PX-01  | Adaptadores fictícios do DICT e do SPI e a fronteira com o mundo real    | **cria** o detalhe de S05 5.9, R5-95 e 3.12             | S00 (config, trilha)                   | nenhuma outra (é a base) |
| PX-02  | Cadastrar chave Pix: formato, titular, limite, posse e registro          | completa S05 R5-10 a R5-16; **corrige** E06 RN-6.2 (C6) | PX-01, S03 C-01, S01 (titular)         | PX-03                    |
| PX-03  | Excluir chave, encerramento de conta e verificação periódica             | completa S05 R5-14, R5-19                               | PX-02                                  | S03 C-03 (encerramento)  |
| PX-04  | Chave de outra conta: portabilidade e reivindicação (recorte mínimo)     | completa S05 R5-13, R5-17, R5-18 (**condicional**, Q9)  | PX-02                                  | decisão do Tide (Q9)     |
| PX-05  | Consultar chave e ler código Pix antes de pagar                          | completa S05 R5-30 a R5-34                              | PX-01, PX-02                           | PX-06                    |
| PX-06  | Enviar Pix por chave: liquidação interna e pelo SPI fictício             | completa S05 R5-20 a R5-28; **corrige** E06 RN-6.3 (C5) | PX-05, S00 (razão), S03, S04 (limites) | PX-08, PX-11, PX-12      |
| PX-07  | Enviar Pix por dados bancários digitados                                 | completa S05 R5-35                                      | PX-06                                  | PX-06                    |
| PX-08  | Resultado incerto (timeout): "em verificação" e conciliação              | completa S05 R5-23, R5-24, D5-03                        | PX-06, PX-01                           | retaguarda decide (Q8)   |
| PX-09  | Receber e creditar Pix; conta bloqueada recebe; conciliação por txid     | completa S05 R5-45 a R5-49; **corrige** RN-PIX-39 (C4)  | PX-01, S00, S03                        | PX-10                    |
| PX-10  | Devolver Pix recebido: total, parcial, prazo e saldo devolvível          | completa S05 R5-80 a R5-85                              | PX-06, PX-09                           | PX-11, PX-12             |
| PX-11  | Limites do Pix e horário noturno do parceiro                             | completa S05 R5-50 a R5-55; **corrige** C2, C10         | S04 3.4 a 3.6, 3.10                    | PX-06, PX-13             |
| PX-12  | Acima da alçada, o Pix espera aprovação, sem debitar                     | completa S05 R5-40 a R5-43; **corrige** E06 RN-6.3      | PX-06, S04 3.9, S02                    | PX-10, PX-13             |
| PX-13  | Agendar Pix (único e recorrente), sem reservar saldo, e executar na data | completa S05 R5-60 a R5-67; **corrige** C3              | PX-06, PX-11, S04 tarefa de agendados  | PX-12                    |

Transversais a todas (valem sem repetir em cada uma): **RN-PX-T1** toda escrita leva `Idempotency-Key`; mesma chave e mesmo conteúdo devolve a mesma resposta sem novo lançamento; mesma chave com conteúdo diferente, ou de outra pessoa, é `409 chave_em_uso` (S00 6.2; S05 6.2). **RN-PX-T2** o resumo do pedido não inclui o id da confirmação; recusa por regra não consome a confirmação (S04 R4-11). **RN-PX-T3** sem permissão, `403 sem_permissao` **antes** de validar o corpo, nada gravado e `seguranca.recusa` na trilha (S05 R5-03). **RN-PX-T4** o corpo não traz identidade; o iniciador vem da sessão (S05 R5-04). **RN-PX-T5** o Pix funciona 24 horas, todos os dias; nenhuma regra recusa envio ou recebimento por hora ou dia (RN-PIX-01; S05 R5-01); as únicas janelas são a dos **pedidos de chave** (PX-02) e o período noturno dos limites (PX-11). **RN-PX-T6** valor em centavos inteiros positivos, sem arredondar (RN-PIX-02; S05 R5-02). **RN-PX-T7** nenhuma porta externa (DICT, SPI) é chamada com conta travada (S05 5.9).

---

## 4. Histórias

### PX-01 · Adaptadores fictícios do DICT e do SPI e a fronteira com o mundo real

**Objetivo.** Que todo o Pix do Core rode contra quatro portas (`Dict`, `Spi`, `CobrancaRemota`, `Notificador`) com implementação **simulada e determinística**, para o resto das histórias ser construído e testado sem rede, e que nenhuma resposta, comprovante ou mensagem diga que houve operação real.

**Relação com o existente.** **Cria** o detalhe de S05 5.9, 3.12 e R5-95. Não existe no código; o Pix de hoje mora no navegador (S05, "Divergências").

**Regras de negócio**

- **RN-PX-01.1** Só existe a implementação simulada. Ela vive nos ambientes `dev`, `demo` e testes; a tabela `sim_dict_chave` nunca existe em produção. (S05 3.12)
- **RN-PX-01.2** O SPI simulado obedece ao `comportamento` da chave de destino: `aceita`, `rejeita` (com motivo), `sem_resposta` ou `lenta` (responde depois do tempo de espera). Destino em outro parceiro do Core entra pelo recebimento daquele parceiro; destino em "banco fictício" segue o comportamento. Nunca chama rede. (S05 R5-95)
- **RN-PX-01.3** As rotas de simulação só respondem com `CORE_AMBIENTE=demo`; fora disso, `404 nao_encontrado`. (S05 4.4; S00 R-23)
- **RN-PX-01.4** O envio ao SPI usa o EndToEndId como chave de idempotência: reenviar depois de falha de rede nunca gera segunda liquidação. (S05 6.2)
- **RN-PX-01.5** Nenhuma porta é chamada dentro de transação que trava conta; consulta e registro de chave acontecem **antes**, e `Spi.enviar` **depois** do COMMIT. (S05 5.9)
- **RN-PX-01.6** Texto de comprovante, mensagem e documento nunca cita "Banco Central", "SPI" ou "DICT" como se a operação fosse real; o ambiente fictício é identificável no log técnico. (decisão de produto, PI Planning: "não afirmar operação real usando mock")
- **RN-PX-01.7** A integração real (participante direto ou indireto, provedor, certificados, mensageria ISO 20022) **não** faz parte desta história nem desta rodada: SDD próprio, quando a D5-01 for decidida (Q7).

**Critérios de aceite**

- **a. Dado** uma chave de banco fictício com `comportamento = aceita`, **quando** um Pix é enviado a ela, **então** o SPI simulado responde `liquidado` e o resultado é o mesmo em toda repetição da mesma entrada. (RN-PX-01.2)
- **b. Dado** `comportamento = rejeita` com motivo "conta encerrada", **quando** o envio chega, **então** a resposta é `rejeitado` com o motivo traduzido, sem erro HTTP (a rejeição não é erro de transporte). (RN-PX-01.2)
- **c. Dado** `comportamento = sem_resposta`, **quando** o envio chega, **então** o Core responde `202 processando` depois do tempo de espera (resultado incerto: PX-08). (RN-PX-01.2)
- **d. Dado** `CORE_AMBIENTE` diferente de `demo`, **quando** chamo qualquer rota de simulação, **então** `404 nao_encontrado`. (RN-PX-01.3)
- **e. Dado** o token do BFF dos clientes, **quando** chamo uma rota de simulação ou de retaguarda, **então** `401` e `seguranca.recusa`. (sem permissão; S04 TT-78)
- **f. Dado** uma falha de rede simulada no envio ao SPI e o reenvio com o mesmo EndToEndId, **quando** o SPI simulado responde, **então** há **uma** liquidação, não duas. (RN-PX-01.4)
- **g. Dado** uma varredura nos textos de comprovante e de resposta do envio, **quando** procuro "Banco Central", "SPI" ou "DICT" apresentados como operação real, **então** não encontro. (RN-PX-01.6)

**Dependências para começar:** S00 (configuração do parceiro, trilha, log técnico). **Para aceitar:** nenhuma; é a base das outras.

**Fica fora:** integração real, provedor, ISPB real, certificados. **Pendências:** Q7.

---

### PX-02 · Cadastrar chave Pix: formato, titular, limite, posse e registro

**Objetivo.** Que a conta PJ registre chaves Pix (CNPJ, celular, e-mail, aleatória) com as validações do Core, sem duplicidade e sem depender do cliente.

**Relação com o existente.** **Completa** S05 R5-10 a R5-16 e RN-PIX-10 a RN-PIX-15, RN-PIX-18. O limite de 20 chaves que hoje só existe na tela (`LIMITE_CHAVES_PJ`) passa para o Core. **Corrige** E06 RN-6.2 no que diz respeito a **excluir** (C6).

**Regras de negócio**

- **RN-PX-02.1** Tipos aceitos na conta do Core: `cnpj`, `email`, `celular`, `aleatoria`. Chave `cpf` em conta do Core: `400 entrada_invalida` (o titular é sempre empresa nesta fase). (S05 R5-11; C7)
- **RN-PX-02.2** O Core repete as conferências do pacote (`isValidChave`, `detectChaveTipo`) e normaliza: CNPJ só dígitos; celular `+55` e 11 dígitos; e-mail minúsculo (até 77 caracteres); aleatória é gerada pelo DICT. (RN-PIX-10; S05 3.1)
- **RN-PX-02.3** Chave CNPJ tem de ser o CNPJ da empresa titular: `422 documento_da_chave` ("O CPF/CNPJ da chave precisa ser o do titular da conta."). (RN-PIX-11)
- **RN-PX-02.4** Até **20** chaves vivas por conta PJ (configuração `pix.maxChavesPorConta`); atingido: `422 limite_de_chaves` ("Você atingiu o limite de chaves desta conta."). Conferido com a conta travada. Norma: confirmada na fonte (seção 5, N6). (RN-PIX-12; S05 R5-10)
- **RN-PX-02.5** Chave já viva nesta conta: `409 chave_ja_na_conta`. Viva em **outra** conta: `409 chave_em_outra_conta` com `detalhes[0].problema` = `portabilidade` ou `reivindicacao`; nunca cria duplicidade. (RN-PIX-13; S05 R5-13)
- **RN-PX-02.6** Celular e e-mail nascem `aguardando_posse`: o Core gera código de 6 dígitos, grava só o HMAC, envia pela porta `Notificador`; validade 10 minutos e 3 tentativas por código (valores em configuração, **verificar** no Manual do DICT e nas regras de segurança do parceiro; Q12). Código errado ou vencido: `422 codigo_posse_invalido` ("Código inválido ou expirado. Peça um novo."); reenvio no máximo 1 por minuto e 5 por chave; 24 horas sem posse, a chave vira `expirada` e libera a vaga. (RN-PIX-14; S05 R5-12)
- **RN-PX-02.7** Cadastro e pedido pedem **confirmação** (senha e token); confirmar o código de posse **não** pede de novo. (S05 2.2, R5-12)
- **RN-PX-02.8** CNPJ e aleatória vão direto ao DICT. DICT fora ou sem resposta em 5 segundos: chave `registrando` (`201`), nova tentativa a cada minuto por até 24 horas, depois `recusada` com `dict_indisponivel`. (RN-PIX-15; S05 R5-15)
- **RN-PX-02.9** Pedidos de chave (cadastrar, excluir, portabilidade, reivindicação, cancelar, responder) só valem entre **08:00 e 20:00**, horário de Brasília, todos os dias; fora: `422 fora_do_horario_chave` ("Este pedido funciona das 8h às 20h. Tente de novo nesse horário."). Consultar, listar e confirmar posse: 24 horas. A janela é **configuração**, porque **não foi confirmada na fonte nesta rodada** (N12, verificar). (RN-PIX-18; S05 R5-16)
- **RN-PX-02.10** Só conta `ativa` cadastra chave. Conta `em_abertura`, `bloqueada` ou `encerrada`: `422 conta_indisponivel`. (S03 C-01; **verificar** se conta bloqueada pode cadastrar chave: Q1)

**Critérios de aceite**

- **a. Dado** a conta de Atlas (CNPJ da empresa, 3 chaves), **quando** cadastra a chave CNPJ própria com confirmação válida às 10h, **então** `201` com a chave `ativa` (ou `registrando` se o DICT simulado estiver fora) e o DICT simulado a conhece. (RN-PX-02.8)
- **b. Dado** a chave CNPJ de **outra** empresa, **quando** cadastra, **então** `422 documento_da_chave` e nada é gravado. (RN-PX-02.3)
- **c. Dado** 20 chaves vivas, **quando** cadastra a 21ª, **então** `422 limite_de_chaves`; **dado** que uma está `expirada`, **então** a vaga existe. (RN-PX-02.4)
- **d. Dado** um e-mail já ativo na mesma conta, **quando** cadastra de novo, **então** `409 chave_ja_na_conta`; **dado** um celular ativo noutra conta do DICT simulado, **então** `409 chave_em_outra_conta` com o `problema` correto. (RN-PX-02.5)
- **e. Dado** um celular novo, **quando** cadastra, **então** a chave fica `aguardando_posse` e o código **não** é gravado aberto; **quando** informa o código certo em 10 minutos, **então** vai a `ativa`; **quando** erra 3 vezes, **então** `422 posse_bloqueada` até pedir outro. (RN-PX-02.6)
- **f. Dado** o DICT simulado fora do ar, **quando** cadastra uma chave aleatória, **então** `201` com `registrando`; **quando** o DICT volta, **então** a chave vira `ativa`; **dado** 24 horas de falha, **então** `recusada` com `dict_indisponivel`. (**resultado incerto**; RN-PX-02.8)
- **g. Dado** o mesmo pedido repetido com a mesma `Idempotency-Key`, **quando** chega de novo, **então** a mesma resposta volta e há **uma** chave. (RN-PX-T1)
- **h. Dado** o pedido às 21h (Brasília), **quando** chega, **então** `422 fora_do_horario_chave` e a confirmação continua válida. (RN-PX-02.9)
- **i. Dado** um Operador só com Visualizar em Transacional, **quando** o cadastro chega ao Core por fora do BFF, **então** `403 sem_permissao` mesmo com corpo inválido, e a recusa na trilha. (**sem permissão**; RN-PX-T3) **Aguarda permissões detalhadas (PX-T1):** nesta fase só o Master vinculado age; sem vínculo, `404 conta_inexistente`.
- **j. Dado** a conta `em_abertura` ou `bloqueada`, **quando** cadastra chave, **então** `422 conta_indisponivel`. (RN-PX-02.10)

**Dependências para começar:** PX-01; S03 C-01; S01 (empresa titular e CNPJ); S02 (`pode()`); S01 (confirmação). **Para aceitar:** PX-03.

**Fica fora:** reivindicação e portabilidade completas (PX-04); chave `cpf` (conta PF não existe na fase 1). **Pendências:** Q1, Q12; horário da janela (N12).

---

### PX-03 · Excluir chave, encerramento de conta e verificação periódica

**Objetivo.** Que a chave deixe de existir para pagamentos novos quando o titular a exclui ou a conta encerra, sem quebrar agendamento já criado.

**Relação com o existente.** **Completa** S05 R5-14, R5-19 e RN-PIX-19 a RN-PIX-20. **Corrige** E06 RN-6.2 ("excluir pede senha e token") contra a matriz 5.1 do SDD-05 ("excluir só confirma"): C6.

**Regras de negócio**

- **RN-PX-03.1** Excluir exige `transacional.incluir` e a janela de pedidos de chave (RN-PX-02.9). A exclusão é imediata no DICT; a chave vai a `excluida`. Confirmação (senha e token): **Q5** (recomendação: pedir). (RN-PIX-19; S05 R5-14)
- **RN-PX-03.2** Chave com pedido de **saída** em análise não se exclui: `409 nao_excluivel`. (S05 R5-14)
- **RN-PX-03.3** Agendamento já criado **não** muda ao excluir a chave: ele guardou o destino resolvido. (RN-PIX-52; S05 R5-61)
- **RN-PX-03.4** Encerrar a conta exclui **antes** todas as chaves vivas, com ator `sistema` e motivo `conta_encerrada`, fora da janela de horário. A conta com chave viva não encerra. (RN-PIX-19, RN-PIX-22; S05 R5-14)
- **RN-PX-03.5** Verificação periódica: com `verificacaoDias > 0`, tarefa diária confere cada chave `ativa` no DICT e exclui a divergente (`verificacao_periodica`). **Desligada por padrão** até a periodicidade ser conferida na fonte. (RN-PIX-20; S05 R5-19, D5-06; N13)

**Critérios de aceite**

- **a. Dado** uma chave `ativa`, **quando** o titular a exclui às 15h, **então** vai a `excluida`, some do DICT simulado e um Pix novo por essa chave dá `404 chave_inexistente`. (RN-PX-03.1)
- **b. Dado** uma chave com pedido de saída aberto, **quando** exclui, **então** `409 nao_excluivel`. (RN-PX-03.2)
- **c. Dado** um agendamento que usa a chave excluída, **quando** a data chega, **então** o Pix segue pelos dados guardados. (RN-PX-03.3)
- **d. Dado** a conta com 3 chaves vivas, **quando** o encerramento começa, **então** as 3 vão a `excluida` com `conta_encerrada` e só depois a conta encerra; **dado** que a exclusão no DICT falha, **então** a conta **não** encerra e o motivo é registrado. (**resultado incerto**; RN-PX-03.4)
- **e. Dado** `verificacaoDias = 0`, **quando** a tarefa roda, **então** não confere nada. (RN-PX-03.5)
- **f. Dado** um Operador só com Visualizar, **quando** chama a exclusão pelo Core, **então** `403 sem_permissao` e recusa na trilha. (**sem permissão**) **Aguarda permissões detalhadas (PX-T1).**

**Dependências para começar:** PX-02. **Para aceitar:** S03 C-03 (encerramento: condição "nenhuma chave viva").

**Fica fora:** tratamento de falecimento do titular (retaguarda, RN-PIX-22 e D-03). **Pendências:** Q5.

---

### PX-04 · Chave de outra conta: portabilidade e reivindicação (recorte mínimo)

**Objetivo.** Definir o que o Core faz quando a chave está noutra conta, sem prometer o fluxo completo com outro banco. O fluxo completo é **condicional** à decisão do Tide (Q9).

**Relação com o existente.** **Completa** S05 R5-13, R5-17 e R5-18. Hoje a portabilidade é só um rótulo na tela (`status: 'portabilidade'`).

**Recorte pedido no cartão.** "Portabilidade e reivindicação só se a norma exigir no recorte": a norma (N7) trata ambas como processos do DICT que um participante que oferece chaves precisa suportar, e a decisão sobre participar do SPI/DICT (D5-01) **não está tomada**. **Recomendação:** nesta rodada, só o recorte mínimo abaixo; o fluxo completo entra na Onda 3, junto da integração.

**Regras de negócio (recorte mínimo)**

- **RN-PX-04.1** Cadastro de chave viva em outra conta responde `409 chave_em_outra_conta` com `problema` = `portabilidade` (mesmo CNPJ da empresa) ou `reivindicacao` (titular diferente, só celular e e-mail). Não cria chave nem duplicidade. (S05 R5-13)
- **RN-PX-04.2** Reivindicação vale **só** para celular e e-mail; CNPJ por reivindicação: `422 modo_invalido`. (S05 R5-17)
- **RN-PX-04.3** O pedido (entrada) exige posse antes de abrir no DICT, confirmação e a janela de pedidos de chave. (S05 R5-17)
- **RN-PX-04.4** Prazos (**configuração**, confirmados em parte na fonte, N7): doador tem **7 dias** para responder; na reivindicação, o reivindicador confirma a posse até o **30º dia**, senão o pedido é cancelado. Doador sem resposta: **portabilidade** é cancelada (a chave fica com o doador, conforme a fonte consultada); **reivindicação** segue a favor de quem reivindica. Enquanto corre, a chave continua na conta de origem. (RN-PIX-16, RN-PIX-17; S05 R5-17, R5-18, D5-07)
- **RN-PX-04.5** **Saída** (outro banco pede chave desta conta): a chave continua `ativa`, a conta é avisada, quem tem `transacional.incluir` confirma ou recusa com confirmação; sem resposta em 7 dias a portabilidade expira e a chave fica. (S05 R5-18)
- **RN-PX-04.6** Reivindicação de **e-mail** fica ligada por configuração (`pix.chaves.reivindicarEmail = true`) até confirmar a regra vigente (houve voto do Bacen de 2025 sobre restringir: verificar). (S05 D5-07; N7)

**Critérios de aceite (recorte mínimo)**

- **a. Dado** um celular ativo noutra conta do DICT simulado, **quando** cadastro, **então** `409 chave_em_outra_conta` com o `problema` correto e nenhuma chave nova. (RN-PX-04.1)
- **b. Dado** um CNPJ, **quando** peço reivindicação, **então** `422 modo_invalido`. (RN-PX-04.2)
- **c. Dado** o pedido de portabilidade aberto e o doador simulado sem resposta em 7 dias, **quando** a tarefa de prazos roda, **então** o pedido vai a `expirada`/`cancelada` e a chave **não** muda de conta. (**resultado incerto**; RN-PX-04.4)
- **d. Dado** um pedido de saída simulado e nenhuma resposta em 7 dias, **quando** a tarefa roda, **então** a chave continua `ativa` na conta. (RN-PX-04.5)
- **e. Dado** um Operador só com Visualizar, **quando** responde a um pedido de saída, **então** `403 sem_permissao`. (**sem permissão**) **Aguarda permissões detalhadas (PX-T1).**

**Dependências para começar:** PX-02. **Para aceitar:** decisão do Tide (Q9); sem ela, só os critérios a e b entram.

**Fica fora:** integração real com outro PSP. **Pendências:** Q9; N7; N12.

---

### PX-05 · Consultar chave e ler código Pix antes de pagar

**Objetivo.** Que o pagador veja, antes de confirmar, quem vai receber (nome, documento mascarado, instituição), e que o destino confirmado seja exatamente o que será pago.

**Relação com o existente.** **Completa** S05 R5-30 a R5-34 e RN-PIX-21, RN-PIX-32, RN-PIX-40, RN-PIX-44, RN-PIX-48, RN-PIX-97.

**Regras de negócio**

- **RN-PX-05.1** Consulta exige `transacional.incluir`; toda consulta é gravada (inclusive `nao_achou`). Chave inexistente: `404 chave_inexistente` ("Chave Pix não encontrada."). DICT fora: `503 dict_indisponivel`. (S05 R5-30)
- **RN-PX-05.2** Limite de consultas por vínculo: **30 por minuto e 500 por dia** (`429 muitas_consultas`). Valores são **recomendação do arquiteto** (D5-05); o DICT impõe limites ao banco que **não foram confirmados** (N14, verificar). (RN-PIX-21)
- **RN-PX-05.3** Dado mostrado: nome, instituição, documento **mascarado** (CPF com 6 dígitos do meio; CNPJ completo); e-mail e celular da chave mascarados; agência e número **não** vão ao pagador na consulta por chave. (RN-PIX-21, RN-PIX-97; S05 R5-32)
- **RN-PX-05.4** A consulta vale 15 minutos, é do mesmo vínculo e da mesma conta e **só pode ser usada uma vez**. Outra: `404 consulta_inexistente`; vencida: `422 consulta_expirada`. O destino gravado no envio é **o da consulta**. (S05 R5-31)
- **RN-PX-05.5** Leitura de código (QR ou Copia e Cola): confere TLV, `br.gov.bcb.pix` e CRC16; inválido: `422 codigo_pix_invalido` ("Código Pix inválido."). Com saque ou troco: `422 modalidade_nao_aceita` ("Este tipo de Pix não é aceito aqui."). (RN-PIX-40, RN-PIX-48; S05 R5-33)
- **RN-PX-05.6** QR com valor fixo: o valor não muda (`422 valor_do_codigo`); QR sem valor: o pagador informa. QR dinâmico concluído: `409 cobranca_paga`; removido ou expirado: `409 cobranca_indisponivel`. Pagar `cobv` fica fora desta rodada (S05 "Não entra"). (RN-PIX-42, RN-PIX-44)
- **RN-PX-05.7** A resposta traz a tarifa prevista e o limite disponível para o destino (`pessoa` pf ou pj). Tarifa padrão R$ 0,00. (RN-PIX-07; S05 R5-26)

**Critérios de aceite**

- **a. Dado** a chave celular de Marina Duarte no DICT simulado, **quando** consulto, **então** `201` com nome, instituição e documento mascarado, **sem** agência nem número, e a consulta gravada. (RN-PX-05.3)
- **b. Dado** uma chave que não existe, **quando** consulto, **então** `404 chave_inexistente` e a consulta `nao_achou` gravada. (RN-PX-05.1)
- **c. Dado** 30 consultas no minuto, **quando** faço a 31ª, **então** `429 muitas_consultas`; passado o minuto, volta a responder. (RN-PX-05.2)
- **d. Dado** um QR com CRC errado, **quando** leio, **então** `422 codigo_pix_invalido`; **dado** campo de saque, **então** `422 modalidade_nao_aceita`. (RN-PX-05.5)
- **e. Dado** uma consulta já usada em um envio, **quando** outro envio a usa, **então** `404 consulta_inexistente`; **dado** consulta de 16 minutos, **então** `422 consulta_expirada`. (RN-PX-05.4)
- **f. Dado** o DICT simulado fora do ar, **quando** consulto, **então** `503 dict_indisponivel` e nada é debitado. (**resultado incerto**)
- **g. Dado** um Operador só com Visualizar, **quando** consulta pelo Core, **então** `403 sem_permissao`. (**sem permissão**) **Aguarda permissões detalhadas (PX-T1).**
- **h. Dado** uma consulta de outro vínculo, **quando** é usada em um envio, **então** a resposta é igual à de consulta inexistente (não revela). (RN-PX-05.4)

**Dependências para começar:** PX-01, PX-02. **Para aceitar:** PX-06.

**Fica fora:** Pix Saque, Troco, `cobv`, geração de QR. **Pendências:** N14.

---

### PX-06 · Enviar Pix por chave: liquidação interna e pelo SPI fictício

**Objetivo.** Que cada Pix aceito debite o pagador uma vez, credite o recebedor (interno) ou a posição com o SPI (fictício), grave o identificador fim a fim e dê um comprovante.

**Relação com o existente.** **Completa** S05 R5-20 a R5-28 e RN-PIX-03, RN-PIX-04, RN-PIX-34 a RN-PIX-38. **Corrige** E06 RN-6.3 (ordem das checagens, C5).

**Regras de negócio**

- **RN-PX-06.1** Ordem das checagens (a mesma entrada dá sempre o mesmo erro): permissão → schema → confirmação → valor máximo do parceiro → consulta ou destino → valor do código → limite **por operação** → alçada (PX-12) → conta do pagador → **saldo** → limite **do período** → efetiva. (S05 R5-21, 7)
- **RN-PX-06.2** Pagador tem de estar `ativa`; senão `422 conta_indisponivel` ("Esta conta está bloqueada para enviar Pix. Fale com o banco."). (RN-PIX-06)
- **RN-PX-06.3** Saldo: `valor ≤ disponível` (S03 C-08), conta travada; falha `422 saldo_insuficiente`. A tarifa **não** entra nessa conta (S05 D5-10; C9, Q6). Cheque especial e crédito não entram. (RN-PIX-34)
- **RN-PX-06.4** EndToEndId de 32 caracteres, gerado **uma vez** na criação, único: `E` + ISPB do parceiro (8) + AAAAMMDDhhmm em UTC + 11 alfanuméricos. A composição exata é **verificar** (N15). (RN-PIX-03; S05 R5-05)
- **RN-PX-06.5** **Liquidação interna** (destino é conta do mesmo parceiro): uma transação trava as duas contas em ordem de id, grava o débito e o crédito com o **mesmo** EndToEndId e consome o limite. Destino de **outro parceiro** vai pelo SPI fictício, nunca interno. (RN-PIX-36; S05 R5-22, D5-02)
- **RN-PX-06.6** **Liquidação pelo SPI fictício:** transação 1 (débito, limite, tarifa) grava `processando`; COMMIT; depois `Spi.enviar`. `liquidado`: transação 2 só muda a situação. `rejeitado`: transação 2 grava o **estorno** na mesma operação (S00 R-05), devolve o consumo de limite e responde `201 rejeitado` com "Não foi possível concluir o Pix. O valor voltou para a sua conta.". O cliente só vê "Pix enviado" em `liquidado`. (RN-PIX-04, RN-PIX-38, RN-PIX-66; S05 R5-23)
- **RN-PX-06.7** Cada envio tem **uma** operação de débito de soma zero; o saldo só muda na transação que grava o lançamento. (S05 R5-20, I5-01)
- **RN-PX-06.8** Mensagem livre até 140 caracteres, sem quebra de linha. Comprovante só de `liquidado`: valor, data e hora, pagador, recebedor, instituição, chave, EndToEndId, mensagem. (RN-PIX-35, RN-PIX-37; S05 R5-27, R5-28)
- **RN-PX-06.9** Tarifa de PJ (padrão R$ 0,00, parceiro configura): registrada pelo serviço `pix-pj` do S03; rejeitado: a tarifa é isentada. (RN-PIX-07; S05 R5-26)

**Critérios de aceite**

- **a. Dado** a conta de Atlas com R$ 10.000,00 e a chave de Nova Rota (mesmo parceiro), **quando** envia R$ 1.280,50 com confirmação válida, **então** `201 liquidado`, saldo de Atlas R$ 8.719,50, o de Nova Rota sobe R$ 1.280,50, o mesmo EndToEndId nas duas pontas e a soma dos saldos não muda. (RN-PX-06.5, 06.7)
- **b. Dado** o mesmo pedido com a mesma `Idempotency-Key`, **quando** repete, **então** a mesma resposta e **um** débito. (RN-PX-T1)
- **c. Dado** saldo de R$ 100,00, **quando** envio R$ 100,01, **então** `422 saldo_insuficiente`, nenhum lançamento, nenhum consumo de limite e a confirmação continua válida. (RN-PX-06.3)
- **d. Dado** a conta do pagador `bloqueada`, `em_abertura` ou `encerrada`, **quando** envia, **então** `422 conta_indisponivel` e nada é gravado. (RN-PX-06.2)
- **e. Dado** o destino em banco fictício com `rejeita`, **quando** envio R$ 500,00, **então** `201 rejeitado`, o saldo volta ao valor anterior, o limite consumido volta e o extrato mostra a saída e o estorno. (RN-PX-06.6)
- **f. Dado** o destino com `sem_resposta`, **quando** envio, **então** `202 processando`, o dinheiro continua debitado e **não** há segundo débito se o front repetir com a mesma chave (PX-08). (**resultado incerto**)
- **g. Dado** duas contas A e B no mesmo parceiro, **quando** 50 Pix de A para B e 50 de B para A chegam juntos, **então** nenhum dá erro interno e valem I5-01 e I5-03. (S05 6.1; S04 TT-75)
- **h. Dado** um Operador só com Visualizar, **quando** o envio chega pelo Core, **então** `403 sem_permissao`, saldo inalterado, recusa na trilha. (**sem permissão**) **Aguarda permissões detalhadas (PX-T1).**
- **i. Dado** a confirmação já usada, vencida ou de outra sessão, **quando** o envio chega, **então** `422 confirmacao_invalida` e nada é gravado. (RN-PX-T2)
- **j. Dado** um domingo às 23h, **quando** envio um Pix válido, **então** efetiva na hora, sem recusa de horário. (RN-PX-T5)
- **k. Dado** uma conta de **outro parceiro** como destino, **quando** envio, **então** o Pix vai pelo SPI fictício, em duas operações (uma em cada parceiro) e nunca uma operação atravessando parceiros. (RN-PX-06.5)

**Dependências para começar:** PX-05; S00 (razão, estorno, trava, idempotência); S03 (C-01, C-08, tarifa); S04 (limites). **Para aceitar:** PX-08, PX-11, PX-12.

**Fica fora:** Pix em lote, favorecidos Pix, QR de cobrança do cliente. **Pendências:** Q6, Q7.

---

### PX-07 · Enviar Pix por dados bancários digitados

**Objetivo.** Pagar quem não tem chave, informando ISPB, agência, conta, tipo, nome e documento, pelo mesmo caminho do envio por chave.

**Relação com o existente.** **Completa** S05 R5-35 e RN-PIX-30, RN-PIX-31.

**Regras de negócio**

- **RN-PX-07.1** O destino traz ISPB (8 dígitos, participante conhecido), agência, número com dígito sem pontuação, tipo (`corrente`, `poupanca`, `pagamento`), nome e documento válido (CPF ou CNPJ). **Conta salário nunca é destino**: o schema recusa. (RN-PIX-31; S05 R5-35)
- **RN-PX-07.2** Se o ISPB é do **próprio parceiro** e a conta existe: liquidação interna (PX-06). Conta não achada, documento ou tipo que não batem: `404 destino_inexistente` ou `422 destino_invalido`, **sem dizer qual campo errou**, e nada é debitado. Conta de outro parceiro do Core responde igual a conta inexistente. (S05 R5-35, R5-22; S00 R-11)
- **RN-PX-07.3** Sem consulta prévia (não há chave): o destino é o digitado; o valor é obrigatório. (RN-PIX-32; S05 4.5)
- **RN-PX-07.4** Valem todas as regras de PX-06 (checagens, saldo, limite, alçada, resultado incerto).

**Critérios de aceite**

- **a. Dado** uma conta de Ateliê Verde no mesmo parceiro com documento correto, **quando** envio R$ 300,00 por dados bancários, **então** `201 liquidado` interno com o mesmo EndToEndId nas duas pontas. (RN-PX-07.2)
- **b. Dado** o documento diferente do titular, **quando** envio, **então** `422 destino_invalido` genérico e nada é gravado. (RN-PX-07.2)
- **c. Dado** uma conta de outro parceiro e uma conta inventada, **quando** envio a cada uma, **então** as duas respostas têm o mesmo corpo. (RN-PX-07.2)
- **d. Dado** tipo `salario`, **quando** envio, **então** `400 entrada_invalida`. (RN-PX-07.1)
- **e. Dado** ISPB de banco fictício com `sem_resposta`, **quando** envio, **então** `202 processando` (PX-08). (**resultado incerto**)
- **f. Dado** um Operador só com Visualizar, **quando** envia pelo Core, **então** `403 sem_permissao`. (**sem permissão**) **Aguarda permissões detalhadas (PX-T1).**

**Dependências para começar:** PX-06. **Para aceitar:** PX-06. **Fica fora:** tabela real de participantes do SPI (só os bancos fictícios e os ISPB dos parceiros). **Pendências:** nenhuma.

---

### PX-08 · Resultado incerto (timeout): "em verificação" e conciliação

**Objetivo.** Que um Pix sem resposta do SPI nunca gere débito em dobro nem estorno que depois vire dinheiro em dobro, e que a retaguarda consiga fechar o caso.

**Relação com o existente.** **Completa** S05 R5-23, R5-24, D5-03 e RN-PIX-04. Fecha o D-02 do PO por recomendação.

**Regras de negócio**

- **RN-PX-08.1** Sem resposta em **8 segundos**: `202 processando`; o dinheiro **continua debitado**; o front **não** reenvia, consulta `GET /envios/{id}`. A repetição com a mesma chave devolve o **estado atual** (`Idempotent-Replayed: true`). (S05 R5-23, 6.2)
- **RN-PX-08.2** A tarefa de pendências (a cada 30 s) pega `processando` com mais de 30 s e pergunta `Spi.consultar(endToEndId)`; resultado conhecido aplica a transação 2 (liquidado ou estorno). (S05 R5-24)
- **RN-PX-08.3** Sem resultado depois de **30 minutos**, o envio vai a `em_verificacao`: o dinheiro segue debitado, aviso no log técnico e entrada na fila de conciliação da retaguarda. **O Core não estorna sozinho.** O cliente vê "Em verificação". Prazo e valores são **recomendação** (D5-03; Q8). (S05 R5-24)
- **RN-PX-08.4** A retaguarda decide com a referência do SPI: `liquidado` ou `rejeitado` (este grava o estorno); exige motivo; só de `em_verificacao` (`409 nao_conciliavel`). A leitura pela retaguarda exige `X-Motivo` e fica na trilha como `acesso_dado_cliente`. Sem `X-Motivo`, a leitura e a conciliação dão `400 entrada_invalida` (P-12 do mapa; PX-T1). (S05 4.3; S04 R4-55)
- **RN-PX-08.5** Quem concilia na Sinergia: o papel "operação financeira" do SDD-03 (D-09). (S05 D5-03; Q8)
- **RN-PX-08.6** Dois resultados chegando juntos (resposta tardia e tarefa): quem pega primeiro aplica; o outro vê a situação final e não faz nada. (S05 6.1)
- **RN-PX-08.7** Nenhum `pix_envio` fica `processando` por mais de 30 minutos mais 5 sem a conferência avisar (I5-08).

**Critérios de aceite**

- **a. Dado** o destino `sem_resposta`, **quando** envio R$ 800,00, **então** `202 processando`, o saldo caiu R$ 800,00 e a tarefa de pendências, 30 s depois, pergunta ao SPI. (RN-PX-08.1, 08.2)
- **b. Dado** o SPI simulado que passa a responder `liquidado` na consulta, **quando** a tarefa roda, **então** o envio vira `liquidado` sem novo lançamento. (RN-PX-08.2)
- **c. Dado** o SPI que passa a responder `rejeitado`, **quando** a tarefa roda, **então** há estorno do débito, limite devolvido e `rejeitado`; o saldo volta ao anterior. (RN-PX-08.2)
- **d. Dado** 30 minutos sem resposta, **quando** a tarefa roda, **então** `em_verificacao`, **sem** estorno e o saldo continua debitado. (RN-PX-08.3)
- **e. Dado** um envio `em_verificacao`, **quando** a retaguarda concilia `rejeitado` com motivo, **então** o estorno é gravado uma vez; **quando** concilia de novo, **então** `409 nao_conciliavel`. (RN-PX-08.4)
- **f. Dado** a conciliação sem `X-Motivo`, **quando** chega, **então** `400 entrada_invalida` (e não `motivo_obrigatorio`; mapa P-12, PX-T1), sem alterar o envio. (RN-PX-08.4)
- **g. Dado** o token do BFF dos clientes, **quando** chama a conciliação, **então** `401` e `seguranca.recusa`. (**sem permissão**)
- **h. Dado** a resposta tardia do SPI e a tarefa ao mesmo tempo, **quando** terminam, **então** há **um** resultado e o saldo bate com I5-01. (RN-PX-08.6)

**Dependências para começar:** PX-06, PX-01. **Para aceitar:** decisão do Tide sobre o prazo e o papel (Q8).

**Fica fora:** conciliação com extrato real do SPI (integração). **Pendências:** Q8.

---

### PX-09 · Receber e creditar Pix; conta bloqueada recebe; conciliação por txid

**Objetivo.** Que o Pix recebido credite uma vez, na hora, na conta certa, que respeite a situação da conta e que o crédito se associe à cobrança quando houver identificador.

**Relação com o existente.** **Completa** S05 R5-45 a R5-49 e RN-PIX-39, RN-PIX-45. **Corrige** RN-PIX-39 (C4).

**Regras de negócio**

- **RN-PX-09.1** Todo Pix que chega entra por uma única função de recebimento, **idempotente pelo EndToEndId**: o mesmo Pix chegando de novo devolve o mesmo resultado, sem segundo crédito. Não há rota de "receber Pix" para o BFF. (S05 R5-45, R5-49, 4.2)
- **RN-PX-09.2** O Core acha a conta pela chave `ativa` ou por agência, número e ISPB. (S05 R5-45)
- **RN-PX-09.3** Conta `ativa` ou `bloqueada`: **recebe** (o bloqueio é só de saída, como na TEF; decisão do Tide de 22/12/2026 estendida ao Pix, **Q1**; verificar com Compliance, N11). Conta `encerrada` ou inexistente: recusa e registra `recusado` sem lançamento. Conta `em_abertura`: **não recebe** (decisão 4 do Tide, 22/12). (S05 R5-46; S03 C-01)
- **RN-PX-09.4** Crédito: operação de recebimento (posição com o SPI −v, conta +v) na mesma transação, com as duas travadas. Recebimento **não consome limite**. (S05 R5-47)
- **RN-PX-09.5** Conciliação: `txid` igual ao de uma cobrança da conta grava o vínculo; sem, o extrato mostra "recebimento sem identificação". Cobrança dinâmica já concluída, expirada ou removida que recebe mesmo assim: **credita** (o dinheiro é do cliente) sem vínculo e avisa no log técnico. **Nesta fase (PP-5 do mapa; recomendação, não decisão, aguarda o Tide):** vale só a metade "recebimento sem identificação"; sem QR de cobrança nenhum `txid` é "da conta", e o vínculo entra junto com o QR de cobrança (fora desta rodada, pergunta 10). (RN-PIX-45; S05 R5-48)
- **RN-PX-09.6** Documento ou tipo de conta que não batem (envio por dados bancários): recusa com motivo. (S05 R5-46)
- **RN-PX-09.7** Bloqueio cautelar de risco na entrada (RN-PIX-39) e política por tipo de bloqueio (judicial, fraude, PLD/FT) **não entram**: até a área de risco definir, conta bloqueada recebe. (S05 D5-11; Q1)
- **RN-PX-09.8** Recebimento não passa por alçada nem por confirmação (o crédito vem de fora).

**Critérios de aceite**

- **a. Dado** a conta de Ateliê Verde `ativa`, **quando** o SPI simulado entrega R$ 450,00 de um banco fictício, **então** `creditado`, saldo +R$ 450,00 e uma entrada no extrato com o EndToEndId. (RN-PX-09.4)
- **b. Dado** o mesmo EndToEndId entregue duas vezes, **quando** a segunda chega, **então** o mesmo resultado e **um** crédito. (RN-PX-09.1)
- **c. Dado** a conta `bloqueada`, **quando** o Pix chega, **então** `creditado`; **dado** `encerrada` ou inexistente, **então** `recusado` sem lançamento e a rejeição devolvida ao SPI simulado. (RN-PX-09.3)
- **d. Dado** a conta `em_abertura`, **quando** o Pix chega, **então** `recusado` sem lançamento. (RN-PX-09.3)
- **e. Dado** um `txid` conhecido de cobrança da conta, **quando** o Pix chega, **então** o recebimento fica ligado à cobrança; **dado** `txid` desconhecido, **então** "recebimento sem identificação". (RN-PX-09.5) **Conforme PP-5 (recomendação, não decisão):** nesta fase só vale a metade "sem identificação"; a metade "ligado à cobrança" espera o QR de cobrança.
- **f. Dado** a falha de gravação do crédito (simulada), **quando** o evento chega, **então** nada fica gravado e o SPI simulado recebe a pendência para reentregar; a reentrega credita uma vez. (**resultado incerto**; RN-PX-09.1)
- **g. Dado** dois Pix simultâneos para a mesma conta, **quando** terminam, **então** os dois creditam e o saldo é a soma; I5-04 vale. (S05 6.1)
- **h. Dado** o token do BFF dos clientes, **quando** chama a rota de simulação de recebimento, **então** `401`; fora do ambiente `demo`, `404`. (**sem permissão**; RN-PX-01.3)

**Dependências para começar:** PX-01; S00 (razão); S03 (C-01). **Para aceitar:** PX-10.

**Fica fora:** bloqueio cautelar do MED, MED 2.0, cobrança dinâmica (geração). **Pendências:** Q1.

---

### PX-10 · Devolver Pix recebido: total, parcial, prazo e saldo devolvível

**Objetivo.** Que o recebedor devolva um Pix recebido, inteiro ou em partes, dentro do prazo, sem passar do valor recebido.

**Relação com o existente.** **Completa** S05 R5-80 a R5-85 e RN-PIX-70 a RN-PIX-74. **Corrige** a alçada fixa de R$ 50.000,00 da tela hoje (S05 "Divergências"): vale a alçada do vínculo (PX-12).

**Regras de negócio**

- **RN-PX-10.1** Só se devolve Pix **recebido** `creditado` de natureza `pagamento` (devolução de devolução: `422 nao_devolvivel`). Exige `transacional.incluir`, confirmação e alçada. (S05 R5-80)
- **RN-PX-10.2** Prazo: até **90 dias corridos** da liquidação do Pix original; depois `422 devolucao_fora_do_prazo`. Norma: confirmada em trecho oficial (N1); artigo **verificar**. (RN-PIX-70; S05 R5-81)
- **RN-PX-10.3** Saldo devolvível = valor recebido − soma das devoluções em andamento ou concluídas (aguardando aprovação, processando, liquidado, em verificação). Acima: `422 devolucao_acima_do_recebido` ("O valor devolvido passa do valor recebido."). Conferido com a conta travada; pendentes na fila contam. (S05 R5-82, I5-02)
- **RN-PX-10.4** A devolução é um **envio** com EndToEndId começando com `D` (**verificar**, N15), ligado ao original, para os dados do pagador, pela mesma liquidação (interna se o original foi interno). Passa por saldo e limite como um envio. (RN-PIX-70; S05 R5-83)
- **RN-PX-10.5** Motivo padronizado: `erro_pagador`, `erro_banco`, `pedido_recebedor`, `outro` (texto até 140); traduzido para o código do SPI em tabela de configuração (a conferir no Manual do SPI, N15). `FR01` é só do MED. (RN-PIX-71; S05 R5-84)
- **RN-PX-10.6** **Devolução recebida** (de um Pix que a conta enviou): entra pelo recebimento (PX-09), credita na hora mesmo com a conta `bloqueada`, não devolve limite. Conta **encerrada**: o crédito não pode ser recusado; o valor fica na posição com o SPI e a retaguarda resolve (Q10). (RN-PIX-72, RN-PIX-74; S05 R5-85, D5-13)
- **RN-PX-10.7** Devolução enviada consome o limite Pix de quem devolve (comportamento de hoje); se a norma disser que não, passa a não consumir sem mudar tabela (C10, Q12).
- **RN-PX-10.8** MED (devolução por fraude) **não** é tratado aqui; a soma de **todas** as devoluções do mesmo Pix, inclusive as do MED futuro, nunca passa do valor original. (RN-PIX-85; S05 I5-02)

**Critérios de aceite**

- **a. Dado** um Pix recebido de R$ 300,00 de Atlas, **quando** devolvo R$ 100,00 e depois R$ 200,00, **então** as duas liquidam; **quando** tento mais R$ 0,01, **então** `422 devolucao_acima_do_recebido`. (RN-PX-10.3)
- **b. Dado** um Pix recebido há 91 dias, **quando** devolvo, **então** `422 devolucao_fora_do_prazo`; **dado** 90 dias, **então** aceita. (RN-PX-10.2)
- **c. Dado** duas devoluções de R$ 200,00 sobre um Pix de R$ 300,00 ao mesmo tempo, **quando** terminam, **então** só uma é aceita e I5-02 vale. (RN-PX-10.3; S05 6.1)
- **d. Dado** uma devolução já feita, **quando** tento devolver a devolução, **então** `422 nao_devolvivel`. (RN-PX-10.1)
- **e. Dado** a devolução destinada a banco fictício `sem_resposta`, **quando** devolvo, **então** `202 processando`, o saldo caiu, o devolvível já considera o valor e PX-08 fecha o caso. (**resultado incerto**)
- **f. Dado** o Pix original interno, **quando** devolvo, **então** a devolução é interna, com `D...` e liga ao original. (RN-PX-10.4)
- **g. Dado** um Pix de Atlas devolvido por outro banco fictício, **quando** o SPI entrega a devolução, **então** credita na hora, mesmo com a conta de Atlas `bloqueada`, e o limite **não** é devolvido. (RN-PX-10.6)
- **h. Dado** a devolução de uma conta encerrada, **quando** chega, **então** não é recusada: fica na posição com o SPI e a retaguarda é avisada. (RN-PX-10.6)
- **i. Dado** um Operador só com Visualizar, **quando** devolve pelo Core, **então** `403 sem_permissao` e a recusa na trilha; **dado** devolução acima da alçada, **então** vai para a fila (PX-12) e nada é debitado. (**sem permissão**) **Aguarda permissões detalhadas (PX-T1):** a parte do Operador e da alçada por papel espera; a recusa de Master sem vínculo vale.

**Dependências para começar:** PX-06, PX-09. **Para aceitar:** PX-11, PX-12.

**Fica fora:** MED, bloqueio cautelar, MED 2.0, pedido de devolução do pagador (RN-PIX-73: só aviso, sem história). **Pendências:** Q10, Q12.

---

### PX-11 · Limites do Pix e horário noturno do parceiro

**Objetivo.** Que todo Pix respeite o menor limite aplicável, com período diurno e noturno, e que o início do noturno seja campo do parceiro, nunca fixo no código.

**Relação com o existente.** **Completa** S05 R5-50 a R5-55, S04 3.4 a 3.6 e 3.10, RN-PIX-60 a RN-PIX-66. **Corrige** C2 (opções do início do noturno, decidido pelo Tide em 23/12/2026) e C10.

**Regras de negócio**

- **RN-PX-11.1** Ordem: valor máximo do parceiro, depois limite **por operação**, depois (na efetivação, conta travada) limite **do período**. Usa `conferirLimite` e `consumirLimite` do S04, com o período e a janela **do momento da execução** (agendado e aprovado incluídos). (S05 R5-50, R5-51; RN-PIX-63)
- **RN-PX-11.2** Período **noturno** = hora local ≥ início do noturno **ou** < 6h; senão diurno. A janela do consumo é a data local do início do período (de 0h a 5h59 a janela é o dia anterior). **O início do noturno é campo do parceiro, parametrizável na retaguarda**; o Core não fixa 20h. (S04 R4-40; decisões do Tide de 22/12/2026 e de 23/12/2026; C2)
- **RN-PX-11.3** Valores **permitidos** para o início: o parceiro escolhe **20h ou 22h** (decisão do Tide, 23/12/2026), até o Compliance confirmar outros valores; não há padrão fixo no código (o parceiro precisa escolher na configuração). A fonte consultada diz que o padrão do Pix é 20h e que o usuário pode alterar o início para 20h ou 22h (N8). O S04 e o contrato do pacote preveem 19h a 22h: 19h e 21h só entram com confirmação do Compliance. A mudança vale para as operações seguintes, sem alterar o consumo já gravado.
- **RN-PX-11.4** Recusa por limite: `422 limite_excedido` com `detalhes[0] = { problema: 'limite_periodo' | 'limite_operacao', periodo, disponivelCentavos }`. Texto noturno: "Este Pix passa do seu limite noturno. Disponível agora: R$ X. Você pode ajustar o limite em Limites da conta."; diurno: "Este Pix passa do seu limite diário. Disponível hoje: R$ X.". (RN-PIX-64; S05 R5-52)
- **RN-PX-11.5** **Acima do limite, recusa**: não vai para a fila de aprovação; aprovação não aumenta limite. (decisão do Tide, 22/12; S04 R4-45)
- **RN-PX-11.6** Limite padrão de R$ 1.000,00 no noturno: a fonte o confirma **para pessoa natural** (N8); para PJ e MEI o valor é do parceiro e **não é fixado no Core** (Q12). Desde 2025 o Bacen diz que os limites se baseiam no perfil de risco do cliente (N8, verificar).
- **RN-PX-11.7** **Aumento** de limite só vale após espera de **24 horas** (redução vale na hora); a versão mais nova entre as já vigentes ganha. A fonte confirma o mínimo de 24 horas para o Pix (N9). A espera vale também para aumento pela retaguarda e por pedido aprovado (recomendação, D5-09a). (RN-PIX-61; S05 R5-53)
- **RN-PX-11.8** Pix rejeitado ou devolvido na hora devolve o limite; Pix devolvido **depois** não. Recebimento não consome limite. Conta nova com teto menor: desligado até verificar (N8). (RN-PIX-65, RN-PIX-66; S05 R5-54, R5-55)

**Critérios de aceite**

- **a. Dado** o início do noturno em 20h e limite noturno por operação de R$ 1.000,00, **quando** Atlas envia R$ 1.500,00 às 22h40, **então** `422 limite_excedido` com `limite_operacao`, `periodo: noturno` e `disponivelCentavos`, e nada é gravado. (RN-PX-11.4)
- **b. Dado** o mesmo Pix às 7h10 do dia seguinte, **quando** envio, **então** aceita (diurno). (RN-PX-11.2)
- **c. Dado** dois parceiros com início em 20h e 22h, **quando** cada um faz um Pix às 21h, **então** o primeiro cai no noturno e o segundo no diurno; **quando** um muda o início, **então** vale só para os Pix seguintes e o consumo já gravado não muda. (RN-PX-11.2)
- **d. Dado** uma tentativa de gravar início 19h, **quando** o parceiro salva, **então** o Core recusa enquanto 19h não estiver na lista permitida (só 20h e 22h). (RN-PX-11.3)
- **d2. Dado** um parceiro sem início do noturno configurado, **quando** o Core precisa classificar o período, **então** não assume 20h: a configuração do parceiro exige o valor (20h ou 22h) e a falta dele é erro de configuração, não padrão no código. (RN-PX-11.3)
- **e. Dado** limite diurno de R$ 5.000,00 com R$ 4.500,00 usados, **quando** envio R$ 600,00, **então** `422 limite_excedido` com `limite_periodo`; **quando** R$ 500,00, **então** efetiva. (RN-PX-11.1)
- **f. Dado** um Pix acima do limite **e** acima da alçada, **quando** chega, **então** é **recusado** por limite e **não** entra na fila. (RN-PX-11.5)
- **g. Dado** cinco Pix de R$ 300,00 ao mesmo tempo com R$ 1.000,00 disponível, **quando** terminam, **então** exatamente três efetivam e o uso fica em R$ 900,00. (S04 TT-74)
- **h. Dado** o Pix rejeitado pelo SPI, **quando** o estorno é gravado, **então** o consumo volta; **dado** uma devolução recebida depois, **então** o consumo **não** volta. (RN-PX-11.8)
- **i. Dado** o aumento do limite diário às 10h, **quando** envio um Pix que só cabe no limite novo às 15h, **então** recusa; **às 10h do dia seguinte**, aceita; **dado** uma redução, **então** vale na hora. (RN-PX-11.7)
- **j. Dado** um Operador só com Visualizar em Limites, **quando** tenta ajustar o limite pelo Core, **então** `403 sem_permissao`. (**sem permissão**; S04 R4-46) **Aguarda permissões detalhadas (PX-T1).**
- **k. Dado** um Pix `processando` por resultado incerto, **quando** consulto o uso do limite, **então** o consumo continua gravado até o desfecho (rejeitado devolve). (**resultado incerto**)

**Dependências para começar:** S04 3.4 a 3.6 (limites versionados), 3.10 (padrão do parceiro) e a mudança de `vigente_desde` (3.13). **Para aceitar:** PX-06 e PX-13.

**Fica fora:** tela de limites, pedido de aumento à retaguarda (S04 R4-51). **Pendências:** Q12 (Q3 decidida em 23/12/2026).

---

### PX-12 · Acima da alçada, o Pix espera aprovação, sem debitar

**Objetivo.** Que Pix, agendamento ou devolução acima da alçada de quem pede **não mova dinheiro**, fique `aguardando_aprovacao` e execute só com as aprovações exigidas, sem aprovar o que se iniciou.

**Relação com o existente.** **Completa** S05 R5-40 a R5-43, S04 R4-20 a R4-32, E14 H14.15 g. **Corrige** E06 RN-6.3 e o fato de o envio de Pix **hoje** não passar por alçada (E06, "Divergências").

**Regras de negócio**

- **RN-PX-12.1** Valor > alçada da fotografia da sessão (alçada 0 manda tudo): `aguardando_aprovacao`, tenha ou não a caixa Aprovar; o Master segue a mesma regra. (S05 R5-40; E14 RN-20)
- **RN-PX-12.2** Antes da fila, passa por tudo que não depende do dia da execução (permissão, destino, valor máximo, limite por operação). **Saldo e limite do período não são conferidos na entrada; o dinheiro não é reservado.** Reservar na fila: **Q11** (recomendação: não). (S05 R5-41; S04 R4-21, D4-13)
- **RN-PX-12.3** Na fila, nada é lançado nem consumido. A consulta do destino fica presa ao envio e, expirada, **não** impede a aprovação. (S05 R5-41)
- **RN-PX-12.4** Quantas aprovações: a faixa vigente da conta no momento da entrada. Ninguém aprova o que iniciou, nem o Master; cada pessoa vota uma vez; aprovador com alçada menor: `422 fora_da_alcada`. (S05 R5-40; S04 R4-24 a R4-27)
- **RN-PX-12.5** Na **última** aprovação, executa-se o mesmo caminho do envio imediato com as regras do momento; falha por regra desfaz o voto e o item continua pendente; a execução ocorre **uma vez**. (S05 R5-42; S04 R4-30)
- **RN-PX-12.6** Reprovar exige motivo; expira em 30 dias (ou antes da primeira ocorrência do agendamento) e **não** executa atrasado (Q11). (S05 R5-40, R5-43; S04 R4-31, R4-32)

**Critérios de aceite**

- **a. Dado** um Operador com alçada de R$ 10.000,00, **quando** envia R$ 12.000,00, **então** `resultado: aprovacao`, os saldos não mudam e o limite não é consumido. (RN-PX-12.1, 12.3) **Aguarda permissões detalhadas (PX-T1).**
- **b. Dado** a pendência, **quando** o próprio autor tenta aprovar, **então** `422 acao_sobre_si`; **quando** um aprovador com alçada menor vota, **então** `422 fora_da_alcada`. (RN-PX-12.4)
- **c. Dado** a última aprovação com saldo suficiente, **quando** é registrada, **então** o Pix executa **uma vez** (interno liquidado ou SPI fictício `processando`/`liquidado`) com ator = quem votou. (RN-PX-12.5)
- **d. Dado** a última aprovação com saldo insuficiente, **quando** chega, **então** o voto é desfeito, o item continua pendente e volta `saldo_insuficiente`. (RN-PX-12.5)
- **e. Dado** a última aprovação com o SPI fictício `sem_resposta`, **quando** o voto é registrado, **então** a resposta traz `processando` e o caso segue por PX-08. (**resultado incerto**)
- **f. Dado** uma reprovação sem motivo, **quando** chega, **então** é recusada; com motivo, o envio vira `reprovado`. (RN-PX-12.6)
- **g. Dado** um vínculo sem a caixa Aprovar, **quando** vota pelo Core, **então** `403 sem_permissao`. (**sem permissão**)
- **h. Dado** a pendência com 31 dias, **quando** a tarefa de expiração roda, **então** `expirado` e nada é debitado. (RN-PX-12.6)

**Dependências para começar:** PX-06; S04 3.8 e 3.9 (faixas e fila); S02 (`podeAprovar()`). **Para aceitar:** PX-10, PX-13. **Fica fora:** tela de Aprovações. **Pendências:** Q11.

---

### PX-13 · Agendar Pix (único e recorrente), sem reservar saldo, e executar na data

**Objetivo.** Que o Pix possa ser agendado para data futura, **sem reservar saldo nem limite**, e que a execução na data confira tudo de novo e debite uma só vez.

**Relação com o existente.** **Completa** S05 R5-60 a R5-67, RN-PIX-50 a RN-PIX-55 e a decisão do Tide de 19/12 (R5-66a). **Corrige** C3 (prazo e tentativas). Pix agendado **não** é Pix Automático (decisão de 12/12).

**Regras de negócio**

- **RN-PX-13.1** **Consultar saldo não autoriza o débito.** Criar, editar ou aprovar um agendamento não muda o disponível. O saldo e o limite do período são conferidos **na data, com a conta travada**, junto com o débito. (S05 R5-66a; N10)
- **RN-PX-13.2** Data: de **amanhã** até o prazo máximo (**configuração do parceiro, 365 dias** como na TEF, decisão do Tide de 23/12/2026; S05 e PO diziam 730; C3. A norma não fixa o prazo, N10). Hoje ou passado: `422 data_invalida` ("Escolha uma data a partir de amanhã."). Qualquer dia da semana, inclusive feriado. (RN-PIX-50, RN-PIX-51; S05 R5-60)
- **RN-PX-13.3** Recorrências: semanal, quinzenal, mensal, bimestral, trimestral, semestral e anual, com data final **ou** número de ocorrências; dia 31 em mês curto executa no último dia. (RN-PIX-55; S05 R5-62; N10)
- **RN-PX-13.4** O destino é o **resolvido no ato**. Na execução, se veio de chave, o Core consulta de novo: chave que sumiu **ou** titular de outro documento: **não paga** e avisa "O destino da chave mudou. O Pix agendado não foi enviado."; mesma titularidade em conta nova: paga na conta nova. (RN-PIX-52; S05 R5-61)
- **RN-PX-13.5** Execução pela tarefa de agendados, com ator `sistema`, mesmo caminho do envio imediato, **sem** reconferir alçada. **3 tentativas por dia, às 6h, 12h e 16h**, como na TEF (decisão do Tide, 23/12/2026; horas e número em configuração, sem horário fixo no código; 6h e não 0h, para não cair no noturno). Falha por regra na última tentativa: ocorrência `não realizada` com o motivo e aviso ao cliente; a próxima ocorrência continua. Não há nova tentativa em outro dia. (RN-PIX-51, RN-PIX-63; S05 R5-65, D5-08)
- **RN-PX-13.6** Chave interna `pixagendado:{agendamento}:{ocorrência}:{tentativa}` e unicidade por ocorrência: rodar duas vezes não debita duas. (S05 R5-65; S04 R4-39)
- **RN-PX-13.7** Cancelar o agendamento inteiro ou **uma ocorrência** até **23h59 do dia anterior**; no dia: `409 nao_cancelavel`. Norma: confirmada (N10). Editar = cancelar e criar outro, na mesma transação, com todas as regras de criação. Sem tarifa se cancelado. (RN-PIX-53; S05 R5-63, R5-64)
- **RN-PX-13.8** Conta com agendamento `ativo` ou `aguardando_aprovacao` não encerra. Lançamento futuro **não** entra no extrato do Core (só efetivados); a lista vem da consulta de agendamentos. (S05 R5-66, R5-67; S03 C-10)

**Critérios de aceite**

- **a. Dado** disponível de R$ 800,00, **quando** agendo R$ 500,00 para a quinta, **então** o agendamento fica `ativo`, o disponível continua R$ 800,00 e nada é lançado nem consumido. (RN-PX-13.1)
- **b. Dado** o item a e um Pix imediato de R$ 600,00 antes da quinta, **quando** a tarefa roda na quinta, **então** nenhum débito, evento da tentativa com `saldo_insuficiente` e disponível R$ 200,00. (RN-PX-13.1, 13.5)
- **c. Dado** saldo insuficiente nas 3 tentativas do dia (6h, 12h e 16h), **quando** a das 16h roda, **então** a ocorrência é `não realizada` com `saldo_insuficiente`; no dia seguinte a tarefa **não** a pega. (RN-PX-13.5)
- **d. Dado** saldo insuficiente na primeira tentativa e suficiente na seguinte, **quando** a tarefa roda, **então** o Pix é efetivado **uma vez** na tentativa que coube. (RN-PX-13.5)
- **e. Dado** a tarefa disparada duas vezes ao mesmo tempo, **quando** termina, **então** há **um** Pix por ocorrência. (RN-PX-13.6)
- **f. Dado** uma data de hoje, ontem ou além de 365 dias, **quando** agendo, **então** `422 data_invalida`. (RN-PX-13.2)
- **g. Dado** o dia 31 de janeiro mensal, **quando** a tarefa chega em fevereiro, **então** executa no último dia de fevereiro. (RN-PX-13.3)
- **h. Dado** o agendamento por chave cuja titularidade mudou, **quando** a data chega, **então** **não** paga e avisa o texto acima. (RN-PX-13.4)
- **i. Dado** o cancelamento e a tarefa ao mesmo tempo, **quando** terminam, **então** ou fica `cancelado` e a tarefa ignora, ou o Pix efetiva e o cancelamento recebe `409 nao_cancelavel`; nunca as duas. (RN-PX-13.7; S05 6.1)
- **j. Dado** o agendamento para o SPI fictício `sem_resposta`, **quando** a tarefa executa, **então** a ocorrência vai a `processando` e segue por PX-08, sem nova tentativa que duplique o débito. (**resultado incerto**)
- **k. Dado** um Pix agendado para as 23h30 com o início do noturno em 22h, **quando** executa, **então** vale o limite do período **na execução**. (RN-PX-11.1)
- **l. Dado** um Operador só com Visualizar, **quando** agenda, edita ou cancela pelo Core, **então** `403 sem_permissao`. (**sem permissão**) **Aguarda permissões detalhadas (PX-T1).**
- **m. Dado** o agendamento acima da alçada, **quando** entra, **então** fica `aguardando_aprovacao` e a aprovação só o **ativa**; as ocorrências executam depois (PX-12). (S05 R5-42)

**Dependências para começar:** PX-06, PX-11; S04 (tarefa de agendados). **Para aceitar:** PX-12. **Fica fora:** Pix Automático (mandato, cobrança do recebedor), agendamento por QR dinâmico. **Pendências:** nenhuma (Q2 decidida em 23/12/2026).

---

## 5. Normas consultadas

**Método.** Consulta de **22/12/2026** por busca restrita ao domínio **bcb.gov.br**. A busca devolveu resumos e trechos dos documentos oficiais; **nenhum PDF foi aberto na íntegra**. Por isso, em toda linha, o número do **artigo** ou da **seção** é **"verificar"**. Status: **confirmada (trecho)** = o conteúdo apareceu em trecho de documento oficial; **divergente** = a fonte diz outra coisa que o texto do PO; **verificar** = não encontrado, não usar como definitivo.

| #   | Ponto                                                                               | Ato e documento (fonte oficial)                                                                                                                                                                                                                                                                                                                                                            | Status                                                                                                                                |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| N1  | Devolução em até 90 dias da transação original (PX-10)                              | Regulamento do Pix, anexo à **Resolução BCB nº 1/2020** (bcb.gov.br/content/estabilidadefinanceira/pix/Pix_Regulation/Resolution_BCB_1.pdf); Guia MED. Artigo: verificar                                                                                                                                                                                                                   | **confirmada (trecho)**                                                                                                               |
| N2  | Devolução parcial múltipla, até completar o valor ou 90 dias                        | Voto 223/2022-BCB (normativos.bcb.gov.br/Votos/BCB/2022223); Guia MED. Artigo: verificar                                                                                                                                                                                                                                                                                                   | confirmada (trecho do voto); texto final: verificar                                                                                   |
| N3  | Prazo de contestação do MED                                                         | Guia MED (versões 4.x) e Manual Operacional do DICT v8.5: **80 dias** para a transação original; devolução: 30 dias nas versões 4.2 e 4.3 e 80 dias na 4.4. Res. BCB nº 103/2021 (disponibilidade a partir de 16/11/2021, segundo o Manual do DICT)                                                                                                                                        | **divergente** do 90 do PO (C1); verificar versão vigente                                                                             |
| N4  | Bloqueio cautelar e prazos do MED                                                   | Guia MED: bloqueio por até **72 horas** para análise; outros prazos citados (7 dias para PSPs recebedores analisarem, 3 dias para o pagador iniciar a devolução, 6 horas para cada recebedor devolver) variam entre versões                                                                                                                                                                | 72 h confirmada (trecho); o "11 dias" do PO **não encontrado**: verificar. **MED não é história desta rodada**                        |
| N5  | MED 2.0                                                                             | **Resolução BCB nº 493** (segundo a apresentação do Fórum Pix de 02/10/2025, bcb.gov.br): vigência opcional em 23/11/2025 e obrigatória em 02/02/2026; texto da resolução não aberto                                                                                                                                                                                                       | verificar                                                                                                                             |
| N6  | Chaves por conta: **5** (pessoa natural), **20** (pessoa jurídica)                  | **Manual Operacional do DICT**, versão 8.5 (bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/X_ManualOperacionaldoDICT.pdf); Relatório de Gestão do Pix 2023. Capítulo: verificar                                                                                                                                                                                             | **confirmada (trecho)**. Para o Core PJ vale 20                                                                                       |
| N7  | Portabilidade e reivindicação de posse                                              | Manual Operacional do DICT v8.5: resolução em **7 dias**; portabilidade sem resposta do doador é cancelada; reivindicação: mais 7 dias de encerramento e o reivindicador valida a posse até o **30º dia**                                                                                                                                                                                  | **confirmada (trecho)**; restrição de reivindicação de e-mail (voto de 2025) e IN 593/2025: verificar                                 |
| N8  | Período noturno e limite noturno                                                    | **Resolução BCB nº 142/2021** (citada no Relatório de Gestão do Pix; valor **não** confirmado no texto da resolução); **Requisitos Mínimos para a Experiência do Usuário v7.3**: diurno 6h–20h e noturno 20h–6h, R$ 1.000,00 no noturno (pessoa natural), usuário pode alterar o início para **20h ou 22h**; Relatório Integrado do BC 2025: limites passam a se basear no perfil de risco | confirmada (trecho) para pessoa natural; **PJ e MEI: verificar**; 19h e 21h **não** aparecem na fonte (C2)                            |
| N9  | Aumento de limite com espera                                                        | Requisitos Mínimos para a Experiência do Usuário v7.3 (prazo mínimo de **24 horas**; "24 a 48 horas" em trecho geral); a versão 7.4 existe como "versão futura": verificar vigente                                                                                                                                                                                                         | confirmada (trecho)                                                                                                                   |
| N10 | Pix agendado e recorrente                                                           | Requisitos Mínimos v7.3: cancelamento até **23h59 do dia anterior**; efetivação depende de saldo e do limite do Pix agendado **na data**; Voto 179/2023-BCB: agendamento recorrente a partir de **28/10/2024**                                                                                                                                                                             | **confirmada (trecho)**. Prazo máximo de antecedência: **a norma não o fixa nos trechos lidos**; 365 ou 730 dias é decisão de produto |
| N11 | Pix 24x7; bloqueio × recebimento (PLD/FT); tarifa PF isenta                         | Regulamento do Pix (Res. BCB 1/2020); Circular BCB 3.978/2020; Res. BCB 238/2022                                                                                                                                                                                                                                                                                                           | **verificar** (não consultado a fundo nesta rodada)                                                                                   |
| N12 | Horário 08h–20h dos pedidos de chave                                                | Regulamento do Pix com redação da Res. BCB 103/2021 (PO diz art. 80)                                                                                                                                                                                                                                                                                                                       | **verificar**: a consulta de hoje **não** reencontrou a regra; manter em configuração                                                 |
| N13 | Código de posse (validade e tentativas) e verificação periódica                     | Manual Operacional do DICT                                                                                                                                                                                                                                                                                                                                                                 | verificar                                                                                                                             |
| N14 | Limite de consultas de chave por banco/usuário                                      | Manual Operacional do DICT (a IN BCB nº 593/2025 menciona limites de consultas, segundo trecho)                                                                                                                                                                                                                                                                                            | verificar                                                                                                                             |
| N15 | Composição do EndToEndId, prefixo `D` da devolução, códigos de rejeição e devolução | Manual de Padrões para Iniciação do Pix v2.11.0 e Manual do SPI                                                                                                                                                                                                                                                                                                                            | verificar                                                                                                                             |
| N16 | Retenção de 5 anos dos registros                                                    | Lei 9.613/1998 art. 10; Circular BCB 3.978/2020                                                                                                                                                                                                                                                                                                                                            | verificar                                                                                                                             |
| N17 | Pix Automático (fora) e Pix Saque/Troco (fora)                                      | Guia de implementação do Pix Automático v1.3; Guia do Pix Saque e Troco v2.2                                                                                                                                                                                                                                                                                                               | fora de escopo; só para não confundir com o agendado                                                                                  |

Fontes (bcb.gov.br): Resolution_BCB_1.pdf; Guia_MED.pdf e versões 4.2 e 4.4; X_ManualOperacionaldoDICT.pdf (e a versão 8.5); IV_RequisitosMinimosparaExperienciadoUsuario.pdf; II_ManualdePadroesparaIniciacaodoPix.pdf; relatórios de gestão do Pix; Fórum Pix de 02/10/2025; normativos.bcb.gov.br/Votos (217/2020, 223/2022, 179/2023).

---

## 6. Conflitos entre SDD-05, regras do PO e E06

| #   | Divergência                                                                                                                                                           | Recomendação                                                                                                                                                                          | Vira pergunta?             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| C1  | Prazo de contestação do MED: RN-PIX-80 e S05 (`prazoContestacaoDias`) dizem **90**; Guia MED e Manual do DICT v8.5 dizem **80** (N3)                                  | padrão **80** em configuração até conferir o texto vigente; MED fica fora desta rodada                                                                                                | Q4                         |
| C2  | Início do noturno: PO e E06 20h (E06 "20h ou 22h: verificar"); S04/S05 e `INICIOS_NOTURNO` 19h a 22h; norma consultada **20h ou 22h**; Tide: campo do parceiro        | campo do parceiro, valores permitidos **20h e 22h**; 19h e 21h só com confirmação de Compliance                                                                                       | **decidido (Tide, 23/12)** |
| C3  | Agendamento: PO e S05 **730 dias** e 2 tentativas (6h e 12h); TEF decidiu **365 dias** e **3 tentativas** (6h, 12h e 16h); PO pedia "primeira hora do dia"            | Pix igual à TEF (365 e 3 tentativas), em configuração, porque a norma não fixa a antecedência (N10) e evita duas regras de agendamento no Core; 6h e não 0h, para não cair no noturno | **decidido (Tide, 23/12)** |
| C4  | Conta bloqueada recebe: RN-PIX-39 diz que **recusa**; S05 R5-46 e D3-02 dizem que **recebe**; PO D-03 em aberto; Tide decidiu **recebe** para a TEF                   | **recebe** (bloqueio só de saída); `em_abertura` e `encerrada` não recebem; verificar com Compliance (N11)                                                                            | Q1                         |
| C5  | Ordem das checagens: E06 RN-6.3 (saldo, limite, alçada) contra S05 R5-21 (limite por operação, alçada, conta, saldo, limite do período)                               | S05 R5-21, para o mesmo pedido dar sempre o mesmo erro; atualizar o E06 depois                                                                                                        | não (arquitetura)          |
| C6  | Excluir chave: E06 RN-6.2 pede **senha e token**; S05 2.2 e matriz 5.1 dizem que excluir "só confirma"                                                                | pedir senha e token (segue E06 RN-6.2; operação que mexe em recebimento)                                                                                                              | Q5                         |
| C7  | Chave CPF e 5 chaves de PF (RN-PIX-10, RN-PIX-12) contra S05 (titular sempre PJ, sem `cpf`, limite 20)                                                                | Core só PJ na fase 1 (decisão do PI Planning: conta PJ); reabrir quando existir conta PF                                                                                              | não                        |
| C8  | Portabilidade sem resposta: RN-PIX-17 diz "o reivindicador pode concluir (verificar)"; a fonte (N7) diz que o doador cancela; S05 D5-07 diz que expira e a chave fica | seguir a fonte e S05 (a chave fica com o doador)                                                                                                                                      | não (norma)                |
| C9  | Saldo e tarifa: RN-PIX-34 pede `valor + tarifa`; S05 R5-25 e D5-10 conferem só o `valor`                                                                              | só o valor; a tarifa vem do cobrador do S03; padrão R$ 0,00                                                                                                                           | Q6                         |
| C10 | Limite na devolução: S05 R5-55 consome o limite de quem devolve (comportamento de hoje); RN-PIX-66 só trata devolução recebida                                        | manter o consumo, com chave de configuração para desligar se a norma disser que não                                                                                                   | Q12                        |
| C11 | E06 RN-6.4 fala de PF e MEI com R$ 1.000,00 noturno; a fonte (N8) confirma só pessoa natural; PJ e MEI sem valor                                                      | padrão do parceiro; nada fixo no Core                                                                                                                                                 | Q12                        |

---

## 7. Dependências

**Do razão (SDD-00):** operação com lançamentos de soma zero e estorno ligado (R-05, R-07, R-08); conta interna da posição com o SPI por parceiro (`interna:{p}:pix`); idempotência 6.2; ordem de trava 6.1 (contas em ordem de id; nenhuma porta com trava aberta); trilha e log técnico; configuração do parceiro (seção 8: campos de 3.16 do S05). **Sem o razão nenhuma história de movimento (PX-06 a PX-13) pode ser aceita.**

**De Contas (SDD-03):** situação da conta (C-01), disponível (C-08), bloqueio (só de saída), tarifa `pix-pj` (C-17, C-20), encerramento com exclusão de chaves (C-03).

**Dos limites (SDD-04):** limites versionados e período (3.4 a 3.6, R4-40), padrão do parceiro (3.10), `conferirLimite` e `consumirLimite`, a coluna `vigente_desde` para a espera do aumento (3.13), a fila de aprovação (3.9, 6.3) e a tarefa de agendados. **PX-11, PX-12 e PX-13 dependem deles para começar e para aceitar; PX-06 só aceita com o limite do período ligado.**

**De acessos (SDD-01 e SDD-02):** confirmação (senha e token), `pode()`, `podeAprovar()`, alçada.

**O que pode ser feito antes, com adaptador fictício:** PX-01 inteira; validação e normalização de chave, geração de EndToEndId, leitura de BR Code (CRC e TLV), consulta e cadastro de chave contra o DICT simulado (PX-02, PX-03, PX-05); comportamentos do SPI simulado e a tarefa de pendências (PX-08, sem razão real: com repositório em memória para os critérios que não dependem de concorrência); cálculo de ocorrências do agendamento. **O que só prova com Postgres e razão reais:** saldo, estorno, concorrência, idempotência de crédito, trava A→B/B→A, limite do período (S04 marca [PG]).

**Ordem sugerida (sem criar cartão):** PX-01 → PX-02/PX-03/PX-05 → PX-06/PX-07 → PX-09 → PX-08 → PX-11 → PX-12 → PX-10 → PX-13; PX-04 depende da decisão Q9.

---

## 8. Requisitos não funcionais do Core (Pix)

- **Integridade.** Sem saldo negativo, sem lançamento pela metade, sem débito em dobro, sem crédito em dobro (I5-01 a I5-04). Conferido por tarefa diária.
- **Segurança.** Isolamento por parceiro no banco; recusa não revela se o item existe; código de posse só em HMAC; operações de dinheiro pedem confirmação (senha e token).
- **Auditoria.** Trilha só acrescenta e guarda quem, quando, valor, EndToEndId, resultado, IP e dispositivo; altera limite e chave guarda antes e depois; sem senha, token nem documento aberto (RN-PIX-95; S05 8.2). Retenção mínima de 5 anos é **verificar** (N16).
- **LGPD.** Documento mascarado nas respostas; o DICT só devolve o previsto (RN-PIX-97; Lei 13.709/2018, art. 6º).
- **Desempenho.** Sem meta numérica nesta rodada, como na TEF; as esperas (8 s do SPI, 30 s de pendências, 30 min de verificação) são parâmetros do parceiro.
- **Ambiente fictício.** Nada diz que houve operação real (RN-PX-01.6).

## 9. Dados de exemplo (fictícios)

| Cenário                | Dados                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Pix interno            | Atlas Comércio Ltda (R$ 10.000,00) paga R$ 1.280,50 à Nova Rota Transportes, mesmo parceiro, 14h20: liquidado              |
| Chave celular          | Marina Duarte, `+5511987654321`; chave e-mail do Ateliê Verde `financeiro@atelieverde.example`                             |
| Limite noturno         | Atlas, 22h40, R$ 1.500,00, limite noturno por operação de R$ 1.000,00: recusado; às 7h10 do dia seguinte: aceito           |
| Resultado incerto      | Banco fictício "Banco Exemplo" com `sem_resposta`: Pix de R$ 800,00 fica `processando`, depois `em_verificacao`            |
| Devolução parcial      | Ateliê Verde recebe R$ 300,00 e devolve R$ 100,00 e R$ 200,00; mais R$ 0,01 é recusado                                     |
| Agendado sem saldo     | Nova Rota agenda R$ 850,00 para 05/01/2027; na data só há R$ 200,00: nenhum débito, "não realizada"                        |
| Conta bloqueada recebe | Conta bloqueada de Atlas recebe R$ 450,00 do Banco Exemplo; não envia                                                      |
| Alçada                 | Operador com alçada R$ 10.000,00 envia R$ 12.000,00: aguarda aprovação; Marina Duarte (Master, alçada R$ 50.000,00) aprova |

(CNPJ e documentos de teste são inventados; conferir o dígito antes de usar.)

---

## 10. Perguntas ao Tide (cada uma com recomendação)

1. **Conta bloqueada recebe Pix?** A decisão de 22/12 foi para a TEF. **Recomendação:** vale também para o Pix (bloqueio só de saída), com `em_abertura` e `encerrada` recusando; Compliance confirma depois (N11). Inclui: conta bloqueada pode **cadastrar chave**? Recomendação: não.
2. ~~Agendamento do Pix~~ **Decidida em 23/12/2026** (ver "Decisões do Tide, 23/12/2026", abaixo).
3. ~~Início do noturno~~ **Decidida em 23/12/2026** (ver abaixo).
4. **Quem confere o texto vigente do MED (80 ou 90 dias, 72 h e 11 dias) e do MED 2.0 (Res. BCB 493)?** **Recomendação:** o PO de pagamentos abre o Guia MED e o Manual do DICT no texto integral antes de qualquer história de MED; até lá o MED fica fora.
5. **Excluir chave pede senha e token?** **Recomendação:** sim (E06 RN-6.2).
6. **Saldo e tarifa do Pix de PJ: conferir só o valor ou valor + tarifa?** E a tarifa padrão R$ 0,00? **Recomendação:** só o valor; R$ 0,00 até o parceiro configurar (D5-10).
7. **Participação no SPI e no DICT (D5-01) e ISPB por parceiro (D5-02).** **Recomendação:** nesta fase, só adaptadores fictícios e um ISPB fictício por parceiro; a escolha real vira SDD de integração, fora deste arquivo.
8. **Resultado incerto:** esperar 8 s, consultar a cada 30 s, `em_verificacao` aos 30 min, **sem estorno automático**, conciliação pela retaguarda (papel "operação financeira"). **Recomendação:** sim, como no D5-03.
9. **Portabilidade e reivindicação entram nesta rodada?** **Recomendação:** só o recorte mínimo de PX-04 (recusar e informar); o fluxo completo na Onda 3, com a integração.
10. **MED, QR Code de cobrança, `cobv` e devolução para conta encerrada:** confirmar que ficam **fora** desta rodada. **Recomendação:** fora; devolução para conta encerrada fica na posição com o SPI e a retaguarda paga por fora (D5-13).
11. **Pix na fila de aprovação reserva saldo? Pendência vencida expira ou executa atrasada?** **Recomendação:** não reservar (como no agendamento); **expirar** (como na TEF, D4-11).
12. **Limites do Pix de PJ e MEI:** qual o padrão noturno e diurno, se a devolução enviada consome limite, se a espera de 24 h vale para a retaguarda, e a validade e tentativas do código de posse. **Recomendação:** o padrão é definido pelo parceiro (nenhum número fixo no Core); devolução consome limite; a espera vale também para a retaguarda; posse com 10 minutos e 3 tentativas.
13. **Códigos P133 a P136 e P148 a P163.** Não os encontrei por esse código no repositório (só os que o P155, o P156, o P163 e os SDDs citam). **Recomendação:** o Tide confirma que o conteúdo é o do S04, S05 e dos rascunhos desta pasta, ou envia os cartões.

### Decisões do Tide, 23/12/2026 (15h06, "aceito recomendações")

Fonte: `comunicacao/26-decisoes-tide-sprint1-core-22-12.md`, seção 12, itens 4 e 5. Saíram da lista acima (perguntas 2 e 3) e já estão nos textos de PX-11 e PX-13 e dos conflitos C2 e C3.

- **Pergunta 2, agendamento do Pix:** igual à TEF: **até 365 dias**, **3 tentativas por dia (6h, 12h e 16h)**, **sem reservar saldo**. Prazo, horas e número de tentativas ficam em configuração. A norma não fixa o prazo máximo (N10).
- **Pergunta 3, início do noturno:** o parceiro escolhe **20h ou 22h**, até o Compliance confirmar outros valores (19h e 21h só com essa confirmação). Campo do parceiro na retaguarda, **sem padrão fixo no código**. Fonte N8 (Requisitos Mínimos v7.3: 20h ou 22h) segue como está, com PJ, MEI e a vigência da v7.4 em **"verificar"**.
