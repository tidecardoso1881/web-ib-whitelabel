# Regras de negócio: pagamento de boleto e DDA

**Área:** transferencias-e-pagamentos (PO-pagamentos). **Cartão:** P50-PO-BOLETO-DDA. **Data do documento:** 18/12/2026.
**Público:** o arquiteto, que escreve o SDD do core a partir destas regras. Este documento não define API, tabelas nem telas.

## Como ler

- Cada regra tem número (RN-BD-nn), texto, **fonte** e **data da consulta**.
- Status da regra: **[firme]** (confirmada em texto oficial lido), **[mercado]** (padrão Febraban/Núclea conhecido, ainda sem o texto oficial lido nesta consulta, portanto **verificar**) ou **[aberto]** (decisão pendente, sem invenção).
- Nada aqui é valor regulatório inventado. Onde a fonte oficial não foi lida, está escrito "verificar".
- Empresas e pessoas dos exemplos são fictícias (Atlas Comércio, Nova Rota, Ateliê Verde, Marina Duarte).

## Fontes consultadas em 18/12/2026

| Sigla | Fonte                                                                                                                                                       | Situação da leitura                                                                                                                                                                                       |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1    | Resolução BCB nº 443, de 12/12/2024 (arranjo do boleto de pagamento; DOU 16/12/2024; vigência 03/02/2025), lida em cópia de terceiros (normasbrasil.com.br) | Lida na íntegra. Conferir no site oficial do BCB (normativos.bcb.gov.br) antes de citar em contrato.                                                                                                      |
| F2    | Convenção do boleto / manuais da Núclea (nuclea.com.br), Nova Plataforma de Cobrança (NPC), Base Centralizada, DDA                                          | **Não lidos no texto oficial.** A Núclea exige credenciamento para os manuais completos. Só material secundário (cartilhas de bancos e manuais de implementação). Tudo que depende de F2 é **verificar**. |
| F3    | Manual de Padrões para Emissão de Boleto, Febraban (leiaute do código de barras e da linha digitável)                                                       | Não lido nesta consulta. Regras de leiaute vêm do conhecimento de mercado: **verificar**.                                                                                                                 |
| F4    | BCB, apresentação "Boleto de Pagamento" (Fórum SPB), PDF                                                                                                    | Ilegível na extração (imagem). Não usado.                                                                                                                                                                 |
| F5    | Blogs e manuais de bancos (Nubank, Bradesco, Asaas)                                                                                                         | Apenas pista. Não são fonte normativa.                                                                                                                                                                    |

Dependência: a Res. BCB 443 remete horários, prazos operacionais, devoluções e tarifas à **convenção do boleto** (art. 20). Logo, a parte operacional (horário de corte, ondas de registro, DDA) está na Núclea e só pode ser fechada com o manual dela.

---

## 1. Identificação do boleto: código de barras e linha digitável

**RN-BD-01 — Entrada aceita.** O pagamento aceita a linha digitável (digitada, colada) ou o código de barras (leitura de câmera ou arquivo). Ambos levam ao mesmo boleto. _Fonte:_ F3 + F1 art. 6º (o boleto segue o modelo da convenção). **[mercado, verificar]**. _Consulta:_ 18/12/2026.

**RN-BD-02 — Tamanho.** Código de barras de boleto de cobrança tem 44 posições; sua linha digitável tem 47 dígitos. Boleto de arrecadação (tributos e convênios, começa com "8") tem 44 posições no código e 48 dígitos na linha. O sistema ignora espaços, pontos e traços na digitação. _Fonte:_ F3. **[mercado, verificar]**. _Consulta:_ 18/12/2026.

**RN-BD-03 — Dígitos verificadores.** Antes de qualquer consulta à base, o core valida os dígitos verificadores (módulo 10 nos campos da linha digitável e módulo 11 no DV geral do código de barras, para cobrança; arrecadação usa módulo 10 ou 11 conforme o identificador de valor efetivo). Falhou: rejeita com a mensagem "Código inválido. Confira os números e tente de novo." e não consulta a base. _Fonte:_ F3. **[mercado, verificar]**. _Consulta:_ 18/12/2026.

**RN-BD-04 — Fator de vencimento.** O vencimento do boleto de cobrança vem do fator de vencimento (4 dígitos) do código de barras, contado em dias desde a data-base 07/10/1997. O fator reiniciou em 1000 em 22/02/2025, e o ciclo passou a ser reaproveitado. O core deve converter o fator na janela correta (a mais próxima da data de hoje) e, para boleto registrado, **usar a data de vencimento retornada pela base centralizada, não o fator**. _Fonte:_ F3 e comunicado Febraban sobre o reinício do fator. **[mercado, verificar a data e a regra de janela]**. _Consulta:_ 18/12/2026.

**RN-BD-05 — Boleto sem valor no código.** Se o código vier com valor zerado ("valor livre"), o pagador informa o valor, respeitando o intervalo que a base devolver (RN-BD-11). Sem registro na base, não se paga (RN-BD-07). _Fonte:_ F3. **[mercado, verificar]**. _Consulta:_ 18/12/2026.

## 2. Consulta à base centralizada (registro)

**RN-BD-06 — Todo pagamento de boleto de cobrança consulta a base.** O boleto de cobrança é registrado na base centralizada (Núclea) e o pagamento só segue com a consulta bem-sucedida, que devolve beneficiário, pagador, valor, vencimento, juros, multa, desconto, regras de valor mínimo e máximo e se aceita pagamento parcial. _Fonte:_ F1 art. 3º, VIII e §2º (a base centralizada integra o arranjo) e art. 12 (o registro leva as informações do boleto); detalhe da consulta em F2. **[firme no princípio; detalhe de F2 verificar]**. _Consulta:_ 18/12/2026.

**RN-BD-07 — Boleto não encontrado.** Sem registro na base, o pagamento não é feito. Mensagem: "Não encontramos este boleto. Confira o código ou fale com quem o emitiu." _Fonte:_ F5 (material secundário) e lógica da NPC. **[mercado, verificar em F2]**. _Consulta:_ 18/12/2026.

**RN-BD-08 — Consulta e pagamento são passos separados.** Consultar não debita. O resultado da consulta tem identificação própria e validade curta. O core confirma o valor no momento do débito. Se o valor mudou entre a consulta e a confirmação, volta ao usuário com o novo valor antes de debitar. _Fonte:_ decisão de produto (PO), pela natureza dos encargos (RN-BD-12 a 15). Prazo de validade da consulta: **[aberto]** (ver Dúvidas). _Consulta:_ 18/12/2026.

**RN-BD-09 — Quem pode pagar.** Qualquer conta com permissão de pagar e saldo suficiente; o pagador não precisa ser o pagador indicado no boleto. Boleto com CPF ou CNPJ de pagador diferente é pago normalmente, mas o comprovante mostra o pagador do boleto e quem pagou. _Fonte:_ F5 e prática de mercado. **[mercado, verificar em F2]**. _Consulta:_ 18/12/2026.

**RN-BD-10 — Boleto já pago ou baixado.** Se a base indicar baixa ou liquidação, bloquear: "Este boleto já foi pago ou cancelado." Não há pagamento duplicado. _Fonte:_ F1 art. 12, §1º, IV (a baixa é uma das informações do registro). **[firme no princípio; códigos de baixa verificar em F2]**. _Consulta:_ 18/12/2026.

## 3. Valores: mínimo, máximo, parcial, encargos

**RN-BD-11 — Valor a pagar vem da base.** O valor é o calculado pela base na data do pagamento (valor original mais juros e multa menos desconto). O core **não calcula encargos por conta própria**: usa o valor e os componentes devolvidos. Se a base devolver faixa (mínimo e máximo), o valor digitado deve estar nela. Mensagem fora da faixa: "O valor deve estar entre R$ <mínimo> e R$ <máximo>." _Fonte:_ F2 (parâmetros de pagamento divergente e parcial na NPC) e F5. **[mercado, verificar em F2]**. _Consulta:_ 18/12/2026.

**RN-BD-12 — Desconto.** Desconto por pagamento antecipado, se existir, está no registro e vale até a data limite do desconto. _Fonte:_ F1 art. 7º, V (o boleto deve trazer as condições de desconto em caso de pagamento antecipado). **[firme]**. _Consulta:_ 18/12/2026.

**RN-BD-13 — Multa e juros após o vencimento.** Boleto vencido continua pagável em qualquer instituição, com valor atualizado pela base conforme os parâmetros do beneficiário (multa e juros). A Res. 443 **não** fixa percentuais nem fórmula; o percentual é do beneficiário, dentro do que a lei e o contrato permitem. _Fonte:_ F1 (silente sobre encargos, lida na íntegra); F2/F5 para o cálculo pela base. **[firme que a norma não fixa; cálculo verificar em F2]**. _Consulta:_ 18/12/2026.

**RN-BD-14 — Limite legal dos encargos (informativo).** Multa moratória em contratos de consumo é limitada a 2% (Código de Defesa do Consumidor, art. 52, §1º). Juros e multa de contrato empresarial seguem o contrato. Cabe ao beneficiário e à emissora, não ao pagador, garantir isso. O pagador não contesta no momento do pagamento. _Fonte:_ Lei 8.078/1990, art. 52, §1º (conhecimento de mercado; **verificar** o texto atual). _Consulta:_ 18/12/2026.

**RN-BD-15 — Pagamento parcial e divergente.** A base informa se o boleto aceita pagamento parcial, quantas parcelas parciais e o tipo (valor mínimo e máximo, ou percentual). Sem autorização expressa na base, só se paga o valor integral. A Res. 443 não trata desse tema. _Fonte:_ F2 (NPC: tipos de cálculo e autorização de pagamento divergente). **[mercado, verificar em F2]**. _Consulta:_ 18/12/2026.

**RN-BD-16 — Valor máximo por tipo de canal.** A Res. 443 **não** fixa valor mínimo nem máximo de pagamento de boleto. O único valor numérico é o **VR-Boleto de R$ 250.000,00** (art. 19), que decide a liquidação (RN-BD-21). O teto de pagamento no Portal IB é um limite **do banco** (limite de transação e diário da conta), não da norma. _Fonte:_ F1 arts. 16 e 19. **[firme]**. _Consulta:_ 18/12/2026.

**RN-BD-17 — Valor mínimo prático.** Não há valor mínimo regulatório. Valor mínimo de R$ 0,01 é o da moeda; boleto com valor zero após descontos: pagamento recusado pela base, repassar a mensagem. _Fonte:_ F1 (a Res. 443 não fixa valor mínimo, lida na íntegra) e decisão de produto (PO). **[aberto]** se o banco quer um piso próprio (ver Dúvidas). _Consulta:_ 18/12/2026.

## 4. Horário de corte e data de liquidação

**RN-BD-18 — Pagamento a qualquer hora.** Boleto registrado pode ser **pago e aceito a qualquer hora e dia** do calendário, inclusive fim de semana e feriado, pelo pagador; a **liquidação** financeira ocorre no dia útil conforme RN-BD-21. _Fonte:_ mercado (pagamento 24x7 do boleto na NPC), F2. A Res. 443 delega horários à convenção (art. 20, III). **[mercado, verificar o texto da convenção e a data de início]**. _Consulta:_ 18/12/2026.

**RN-BD-19 — Corte do dia.** Pagamento feito até o corte do banco conta como pago **no mesmo dia útil**; depois do corte, a data de pagamento do comprovante é a do dia útil seguinte para fins de liquidação. O corte do banco do parceiro **não** vem da norma. Hipótese de trabalho: seguir o corte da liquidação do arranjo (compensação do boleto), a confirmar. _Fonte:_ F1 art. 20, III (horários delegados à convenção), F5 e decisão de produto (PO). **[aberto]** (ver Dúvidas). Referência de mercado, não regra: bancos usam entre 16h e 22h conforme tipo de boleto (F5). _Consulta:_ 18/12/2026.

**RN-BD-20 — Boleto vencido em dia não útil.** Boleto que vence em sábado, domingo ou feriado nacional pode ser pago no dia útil seguinte **sem encargos**. O core usa o calendário de dias úteis nacional (Febraban). _Fonte:_ prática Febraban/NPC. **[mercado, verificar em F2/F3]**. _Consulta:_ 18/12/2026.

**RN-BD-21 — Liquidação entre instituições.** Boleto de valor **igual ou acima de R$ 250.000,00** é transferido pelo STR **no mesmo dia** do recebimento, em no máximo **60 minutos** do pagamento (pode exceder pelo tempo estritamente necessário para apurar indício de irregularidade). Boleto abaixo disso liquida por compensação multilateral ou pelo mesmo procedimento do STR, a critério da recebedora. _Fonte:_ Res. BCB 443, art. 16, I, II, §§1º a 3º, e art. 19. **[firme]**. _Consulta:_ 18/12/2026. Efeito para o core: o core do banco-pagador precisa registrar a recebedora (o banco do parceiro) e o horário de recebimento, para provar o prazo.

**RN-BD-22 — Devolução e acerto.** Devoluções e acertos de diferença usam o sistema da liquidação original; feitos pelo STR, até as 12h; quando detectável por automação, até o dia útil seguinte. _Fonte:_ Res. BCB 443, art. 18, §§1º e 2º. **[firme]**. _Consulta:_ 18/12/2026.

**RN-BD-23 — Limite noturno.** O limite reduzido de períodos noturnos (Pix e TED) **não** foi confirmado para boleto. Um blog de banco cita R$ 1.000 entre 20h e 6h para boleto via Pix/TED, mas a Res. 443 não traz isso. Pista para verificar: a Res. BCB nº 142/2021 pode ter criado limite noturno (R$ 1.000, das 20h às 6h) para Pix, TED, liquidação de boleto e outros; texto não conferido, **verificar**. Não implementar como regra de norma até confirmar. _Fonte:_ F5; Res. BCB 142/2021 só como pista. **[aberto, verificar em normativos.bcb.gov.br]** (ver Dúvidas). _Consulta:_ 18/12/2026.

## 5. Agendamento e débito

**RN-BD-24 — Pagar agora e agendar.** Pagar agora debita na hora. Agendar permite data futura em dia útil até o vencimento ou o limite de pagamento do boleto (o que for menor). Não agendar além do último dia pagável. No dia, o core reconsulta a base: valor mudou, falhou ou já pago, não paga e avisa. _Fonte:_ decisão de produto, com consulta de F2 por RN-BD-08. Janela máxima de agendamento: **[aberto]**. _Consulta:_ 18/12/2026.

**RN-BD-25 — Saldo e limites.** Débito só com saldo (mais limite, se houver) e dentro dos limites do canal (RN-BD-16). Saldo insuficiente: "Saldo insuficiente para este pagamento." Nada é debitado e o boleto não é marcado como pago. _Fonte:_ decisão de produto (PO). _Consulta:_ 18/12/2026.

**RN-BD-26 — Idempotência.** O mesmo pedido (mesma chave de idempotência) repetido não debita duas vezes. O mesmo boleto não pode ter dois pagamentos em curso na mesma conta. _Fonte:_ decisão de produto, requisito do core (PO). _Consulta:_ 18/12/2026.

**RN-BD-27 — Aprovação.** Pagamento em conta com alçada segue a dupla aprovação da área de aprovações. O débito só ocorre após a aprovação final, e a reconsulta à base (RN-BD-08) é refeita nesse momento. _Fonte:_ épico E09 e decisão de produto (PO). _Consulta:_ 18/12/2026.

**RN-BD-28 — Comprovante.** Mostra: beneficiário e CNPJ ou CPF, pagador do boleto, valor original, juros, multa, desconto, valor pago, data de vencimento, data e hora do pagamento, autenticação e linha digitável. _Fonte:_ prática de mercado (cartilhas NPC mostram juros, multa e desconto no comprovante: F5). **[mercado]**. _Consulta:_ 18/12/2026.

**RN-BD-29 — Estorno.** Boleto pago com sucesso **não** se cancela pelo canal. Erro do banco ou pagamento indevido segue o fluxo de devolução e acerto (RN-BD-22) e o atendimento. _Fonte:_ F1 art. 18. **[firme no princípio]**. _Consulta:_ 18/12/2026.

## 6. DDA (Débito Direto Autorizado)

Observação: a Res. 443 **não menciona o DDA** (lida na íntegra). As regras do DDA estão na Núclea (manual de leiaute e operação do DDA) e nos normativos Febraban. Tudo abaixo vem de F2/F5 e é **verificar**.

**RN-BD-30 — O que é.** O DDA entrega ao pagador, eletronicamente, os boletos registrados contra o seu CPF ou CNPJ, pelo banco em que ele aderiu, sem o papel. _Fonte:_ F2/F5. **[mercado, verificar]**. _Consulta:_ 18/12/2026.

**RN-BD-31 — Adesão.** A adesão é por CPF ou CNPJ, feita pelo cliente (empresa: por quem tem poder), com consentimento registrado (data, hora, quem aderiu e versão do termo). O cliente só pode ter **uma instituição** ativa por CPF/CNPJ no DDA (a inclusão em outro banco substitui a anterior, pela regra da Núclea). Termo de adesão: Nubank e Bradesco publicam o seu; o do banco do parceiro: **[aberto]**. _Fonte:_ F2/F5. **[mercado, verificar]**. _Consulta:_ 18/12/2026.

**RN-BD-32 — Cancelamento da adesão.** O cliente cancela a qualquer momento. Cancelada a adesão, os boletos deixam de aparecer; os já pagos permanecem no histórico. _Fonte:_ F5. **[mercado, verificar]**. _Consulta:_ 18/12/2026.

**RN-BD-33 — Consulta.** A lista DDA vem da carga da Núclea, atualizada em ondas durante o dia (frequência: **verificar em F2**). Cada item mostra beneficiário, vencimento, valor e situação. Situações que a tela e o contrato atual do repositório já usam: a vencer, vence hoje, vencido, pago, em aprovação (`packages/contratos/src/dda.ts`). O core deriva "a vencer, vence hoje, vencido" da data de vencimento e do calendário de dias úteis (RN-BD-20), e "pago" e "em aprovação" do estado do pagamento. _Fonte:_ contrato atual do repositório (leitura) e F2. **[verificar a frequência em F2]**. _Consulta:_ 18/12/2026.

**RN-BD-34 — Autorização de pagamento DDA.** O DDA lista e dá acesso ao boleto, **mas não debita sozinho**. Cada pagamento exige a ação do usuário (ou a aprovação, RN-BD-27). O "Débito Direto Autorizado" automático (débito sem ação, por autorização prévia em lote) não está no escopo desta fase. _Fonte:_ decisão de produto (PO), a confirmar pelo Tide. **[aberto]**. _Consulta:_ 18/12/2026.

**RN-BD-35 — Pagar um ou vários.** Pagar mais de um boleto DDA de uma vez (até 100 por pedido, conforme o contrato atual) debita cada um **separadamente**, e o resultado é por item: pagos, recusados e motivo. Um erro não derruba os demais. _Fonte:_ `packages/contratos/src/dda.ts` (limite 100) e decisão de produto (PO). _Consulta:_ 18/12/2026.

**RN-BD-36 — Boleto DDA obedece às regras de pagamento.** Toda consulta, valor, encargos, horário e liquidação são os das seções 2 a 5; o DDA só muda a forma de **chegar** ao boleto. _Fonte:_ decisão de produto (PO). _Consulta:_ 18/12/2026.

**RN-BD-37 — Segregação por conta e multiempresa.** A lista DDA é do CNPJ titular da conta; um usuário só vê os boletos do titular a que tem acesso (ADR-001, multitenant e autorização). Um parceiro não vê dados de outro. _Fonte:_ ADR-001 (anexos de 18/12/2026). _Consulta:_ 18/12/2026.

**RN-BD-38 — LGPD.** O DDA expõe dados de terceiros (beneficiário, valores). Acesso registrado em auditoria (quem, quando, o quê); retenção conforme a política do banco. _Fonte:_ Lei 13.709/2018 (LGPD). **[verificar prazo de retenção]**. _Consulta:_ 18/12/2026.

## 7. Auditoria e erros (resumo para o core)

**RN-BD-39 — Registro.** Todo pagamento grava: usuário, conta, identificação da consulta, código, valor pago e componentes, data e hora, resultado, e o que a base devolveu. _Fonte:_ decisão de produto (PO), requisito de auditoria do core (LGPD, RN-BD-38). _Consulta:_ 18/12/2026.

**RN-BD-40 — Falha da base.** Se a Núclea estiver indisponível, não debita e informa: "Não foi possível consultar o boleto agora. Tente de novo em instantes." Não existe pagamento "às cegas". _Fonte:_ decisão de produto (PO), com base em RN-BD-06. _Consulta:_ 18/12/2026.

---

## Exemplos (dados inventados)

| #   | Caso                     | Dados                                                                                                                                                                                                | Resultado esperado                                                                                       |
| --- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1   | Boleto no vencimento     | Atlas Comércio paga duplicata da Ateliê Verde, original R$ 1.250,00, vence 22/12/2026, paga 22/12                                                                                                    | Valor R$ 1.250,00 (RN-BD-11)                                                                             |
| 2   | Vencido com encargos     | Original R$ 1.250,00, vencido 5 dias, multa 2% (R$ 25,00) e juros de 1% ao mês pro rata, calculados pela base: R$ 1.250,00 + 25,00 + R$ 2,08 = R$ 1.277,08 (valor ilustrativo, o core usa o da base) | Paga R$ 1.277,08 (RN-BD-13)                                                                              |
| 3   | Desconto por antecipação | Nova Rota, R$ 800,00 com 5% até 15/12; paga em 14/12                                                                                                                                                 | R$ 760,00 (RN-BD-12)                                                                                     |
| 4   | Vence no sábado          | Vence sáb. 19/12/2026, paga seg. 21/12/2026                                                                                                                                                          | Sem encargos (RN-BD-20)                                                                                  |
| 5   | Código inválido          | DV não confere                                                                                                                                                                                       | Rejeita sem consultar (RN-BD-03)                                                                         |
| 6   | Parcial                  | Marina Duarte paga R$ 300,00 de R$ 1.000,00 num boleto que aceita parcial com mínimo de R$ 200,00                                                                                                    | Aceita; saldo continua devido (RN-BD-15)                                                                 |
| 7   | Valor alto               | Boleto de R$ 300.000,00                                                                                                                                                                              | Valor acima do VR-Boleto, liquidação STR em até 60 min (RN-BD-21), sujeito ao limite da conta (RN-BD-16) |

---

## Dúvidas e pendências **[aberto]**

1. **Manual da Núclea (convenção, NPC, DDA).** Sem credenciamento não li o texto oficial. Todo item marcado "verificar em F2" depende disso. _Pergunta ao Tide:_ o banco tem acesso (como participante) ao manual atual?
2. **Horário de corte do banco do parceiro** (RN-BD-19): usar o corte da compensação do arranjo ou definir o do banco? Quem decide: Tide com a operação.
3. **Limite noturno para boleto** (RN-BD-23): existe norma? Verificar a Res. BCB nº 142/2021 (pista, texto não conferido) e confirmar em normativos.bcb.gov.br e com o Compliance. Até lá, não aplicar.
4. **Validade da consulta** (RN-BD-08) e **janela máxima de agendamento** (RN-BD-24): definir em minutos e em dias.
5. **Piso de valor próprio** (RN-BD-17) e **tetos por perfil/canal** (RN-BD-16): vêm da área de limites.
6. **DDA automático** (débito sem ação, RN-BD-34): entra em outra fase? Hoje o contrato só lista e paga por ação.
7. **Termo de adesão do DDA** e retenção de dados (RN-BD-31 e 38): texto jurídico, prazos LGPD.
8. **Fator de vencimento** (RN-BD-04): confirmar a regra de janela na comunicação oficial da Febraban.
9. **Res. BCB nº 339/2023**: citada em material secundário como anterior; a 443 não a cita nem revoga. Confirmar qual norma está em vigor para os temas não cobertos pela 443.
10. **Arrecadação** (tributos e convênios, linha de 48 dígitos): fora desta peça. Pede regras próprias (horário da arrecadadora, sem base Núclea). Abrir cartão à parte?
