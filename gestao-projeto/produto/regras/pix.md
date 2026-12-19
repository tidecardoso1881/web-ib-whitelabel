# Regras de negócio do Pix (core)

**Cartão P49-PO-PIX · área transferências e pagamentos · autor: PO · data: 18/12/2026**
Insumo para o arquiteto escrever o SDD do core. Aqui só há regra de negócio: sem API, sem tabelas, sem tela.

## Como ler

- **Fonte oficial:** Regulamento do Pix, anexo à Resolução BCB nº 1/2020, na versão consolidada em bcb.gov.br/estabilidadefinanceira/pix, com seus manuais (Manual de Padrões para Iniciação do Pix, Manual Operacional do DICT, Requisitos Mínimos para a Experiência do Usuário, Manual de Resolução de Disputa, Guia MED).
- **Data da consulta:** 18/12/2026 em todas as regras. A consulta desta rodada foi por busca em fontes oficiais e confirmou só parte dos números.
- **Status de cada regra:**
  - **confirmada:** a norma citada apareceu na consulta com o conteúdo descrito.
  - **verificar:** o conteúdo é o padrão de mercado que o PO conhece, mas **o número do artigo ou o valor exato precisa ser conferido no texto consolidado vigente antes de virar código**. Não tratar como definitivo.
  - **decisão de produto:** escolha da Sinergia, não exigência do Bacen.
- O Regulamento do Pix muda com frequência (instruções normativas de 2025 e 2026 alteraram DICT e MED). Toda regra "verificar" deve ser fechada contra a versão vigente na data do desenvolvimento.
- Onde o texto diz "PSP", leia: o banco do parceiro, operando sobre o core da Sinergia. A participação direta ou indireta no SPI/DICT é decisão do arquiteto [aberto, ver D-01].

## 1. Princípios gerais

**RN-PIX-01 · Funcionamento 24x7x365.** O envio e o recebimento de Pix funcionam todos os dias, a qualquer hora, inclusive feriados. O core não pode ter janela de indisponibilidade para Pix prevista em regra de negócio.
Fonte: Regulamento Pix (Res. BCB 1/2020), disposições gerais sobre disponibilidade. Artigo: verificar. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-02 · Valor.** Mínimo R$ 0,01, duas casas decimais, sempre em reais. Valor zero ou negativo é recusado com a mensagem "Informe um valor maior que zero.". O valor nunca é arredondado: o que o usuário digitou é o que sai.
Fonte: Manual de Padrões para Iniciação do Pix. Consulta: 18/12/2026. Status: verificar (valor mínimo). Exemplo: R$ 0,01 aceito; R$ 0,00 recusado; R$ 10,005 recusado por ter três casas.

**RN-PIX-03 · Identificador da transação (EndToEndId).** Toda transação Pix liquidada tem um identificador fim a fim de 32 caracteres: "E" + ISPB do recebedor da ordem (8 dígitos) + data AAAAMMDD + hora e minuto hhmm (UTC) + 11 caracteres alfanuméricos. É único e vai no comprovante, no extrato e na devolução.
Fonte: Manual de Padrões para Iniciação do Pix e especificação do SPI. Consulta: 18/12/2026. Status: verificar (composição exata).
Exemplo: `E12345678202612181430a1B2c3D4e5F` (inventado).

**RN-PIX-04 · Liquidação em tempo real e resposta.** O Pix é liquidado de forma individual e imediata. O core deve tratar três estados do envio: processando, liquidado, rejeitado. O usuário só vê "Pix enviado" quando liquidado. Rejeição devolve o valor à conta na hora e informa o motivo. O tempo máximo de resposta do SPI e a conduta quando não há resposta (estado "em verificação", sem duplicar o débito) são do SDD [aberto, ver D-02].
Fonte: Regulamento Pix, Cap. de liquidação; Manual do SPI. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-05 · Idempotência (decisão de produto).** Repetir o mesmo pedido (mesmo identificador de pedido do cliente) não pode gerar segundo débito. Vale para duplo clique, repetição de rede e reenvio do BFF.
Fonte: decisão de produto. Consulta: não se aplica (decisão de produto). Status: decisão de produto.

**RN-PIX-06 · Quem pode usar.** Só conta ativa, não bloqueada e não encerrada pode enviar. Conta bloqueada por decisão judicial, por suspeita de fraude ou por PLD/FT pode receber ou não, conforme o tipo de bloqueio; a política é definida pela área de risco [aberto, ver D-03]. Mensagem de envio recusado por bloqueio: "Esta conta está bloqueada para enviar Pix. Fale com o banco.".
Fonte: Regulamento Pix, obrigações do PSP; Res. BCB 238/2022 e correlatas. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-07 · Tarifa.** Pessoa física não paga tarifa de envio nem de recebimento de Pix. Pessoa jurídica pode ser tarifada pelo banco conforme a tabela de tarifas do parceiro; a tarifa é informada antes da confirmação e lançada como lançamento próprio. Pix de PJ para PF e entre contas de um mesmo titular seguem a tabela. A tarifa padrão do whitelabel é **R$ 0,00** até o parceiro configurar outra.
Fonte: Regulamento Pix, regras de tarifação (isenção para PF). Consulta: 18/12/2026. Status: verificar. A tarifa padrão é decisão de produto.

## 2. Chaves Pix (DICT)

**RN-PIX-10 · Tipos de chave.** Cinco tipos: CPF, CNPJ, celular, e-mail e chave aleatória (EVP, UUID v4). Formatos:

- CPF: 11 dígitos com dígitos verificadores válidos.
- CNPJ: 14 dígitos com dígitos verificadores válidos.
- Celular: formato internacional `+55` + DDD + número com 9 dígitos (ex.: `+5511987654321`).
- E-mail: até 77 caracteres, com `@` e domínio.
- Aleatória: UUID gerado pelo DICT, minúsculas.
  Fonte: Manual Operacional do DICT; Regulamento Pix, Cap. de chaves. Consulta: 18/12/2026. Status: verificar (limites de tamanho). Já existe validação equivalente em `packages/contratos/src/chavePix.ts`; o core deve repetir as mesmas conferências, sem confiar no cliente.

**RN-PIX-11 · Quem pode ter qual chave.** Chave CPF só para titular pessoa física, com o próprio CPF. Chave CNPJ só para titular pessoa jurídica, com o próprio CNPJ. Celular, e-mail e aleatória: qualquer titular. Uma chave CPF/CNPJ não pode ser registrada em conta de outro titular.
Mensagem: "O CPF/CNPJ da chave precisa ser o do titular da conta.".
Fonte: Regulamento Pix, Cap. de chaves. Consulta: 18/12/2026. Status: verificar (artigo).

**RN-PIX-12 · Limite de chaves por conta.** Pessoa física: até **5** chaves por conta. Pessoa jurídica: até **20** chaves por conta. Chave aleatória conta no limite. Ao atingir: "Você atingiu o limite de chaves desta conta.".
Fonte: Regulamento Pix, Cap. de chaves (limites por conta). Consulta: 18/12/2026. Status: verificar (a consulta não confirmou os números nem o artigo).

**RN-PIX-13 · Unicidade.** Uma chave só existe em uma conta de um PSP em todo o ecossistema. Registrar chave já existente em outra conta dispara o fluxo de reivindicação (RN-PIX-16 ou RN-PIX-17), nunca cria duplicidade. Se a chave já está na própria conta: "Esta chave já está cadastrada na sua conta.".
Fonte: Manual Operacional do DICT. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-14 · Validação de posse (celular e e-mail).** Para registrar celular ou e-mail, o banco envia um código ao número ou ao e-mail e o usuário o digita. A chave só entra em vigor após a validação. Código errado ou vencido: "Código inválido ou expirado. Peça um novo.". Prazo de validade e número de tentativas: verificar no Manual Operacional do DICT e nas regras de segurança do parceiro [aberto, ver D-04].
Fonte: Regulamento Pix, validação de posse; Manual Operacional do DICT. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-15 · Registro.** Chave CPF, CNPJ e aleatória não exigem código. O registro é imediato no DICT. Se o DICT estiver indisponível, a chave fica "pendente" e o core tenta de novo; o usuário vê "Chave em registro".
Fonte: Manual Operacional do DICT. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-16 · Reivindicação de posse.** Quando a chave (celular ou e-mail) está em nome de outra pessoa, o verdadeiro dono pode reivindicá-la.

- O banco do reivindicador abre o processo no DICT.
- O reivindicado (o PSP atual) tem **7 dias** para confirmar ou recusar a reivindicação; sem resposta, o processo pode ser concluído a favor do reivindicador (a conduta exata de fim de prazo: verificar).
- O reivindicador precisa confirmar a posse ativamente até o **30º dia** após o início; sem isso, o processo é cancelado. O prazo de 30 dias aparece no changelog do Manual Operacional do DICT consultado.
- Enquanto o processo corre, a chave continua funcionando na conta atual.
  Fonte: Manual Operacional do DICT (changelog, validação ativa até o 30º dia); Regulamento Pix, Cap. de chaves. Consulta: 18/12/2026. Status: 30 dias confirmada (manual); 7 dias e conduta de fim de prazo, verificar.
  Observação: a consulta apontou voto do Bacen de 2025 sobre restringir reivindicação de posse de chave e-mail; ver D-05.

**RN-PIX-17 · Portabilidade.** A chave de uma conta em outro PSP pode ser trazida para esta conta (ou levada daqui) por portabilidade, quando o usuário continua sendo o dono da chave. Regras:

- O pedido parte do PSP que vai receber a chave.
- O PSP doador confirma ou recusa em até **7 dias**; sem resposta, o reivindicador pode concluir (verificar).
- O usuário doador pode ser avisado pelo banco antes do prazo (decisão de produto: notificação na entrada).
- Cancelamento pelo usuário enquanto pendente: permitido.
  Fonte: Regulamento Pix, Cap. de chaves; Manual Operacional do DICT. Consulta: 18/12/2026. Status: verificar (prazo e artigo).

**RN-PIX-18 · Disponibilidade dos pedidos de chave.** Cadastro, exclusão, portabilidade e reivindicação de chave devem estar disponíveis ao usuário todos os dias do ano das **8h às 20h** (Brasília). Fora da faixa, o IB e o app mostram: "Este pedido funciona das 8h às 20h. Tente de novo nesse horário.". Consulta e uso da chave em pagamento seguem 24x7.
Fonte: Regulamento Pix com a redação da Res. BCB 103/2021 (art. 80, segundo a consulta). Consulta: 18/12/2026. Status: confirmada pela consulta, mas conferir o artigo na versão vigente (a numeração mudou com consolidações).

**RN-PIX-19 · Exclusão.** O titular pode excluir a chave a qualquer momento; a exclusão é imediata no DICT. A chave deixa de existir para pagamentos novos. Exclusão de chave com agendamento pendente que a usava: o agendamento segue pelos dados bancários já resolvidos no ato do agendamento (ver RN-PIX-52). Exclusão automática: ao encerrar a conta, todas as chaves da conta são excluídas antes do encerramento.
Fonte: Manual Operacional do DICT. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-20 · Verificação periódica das chaves.** O banco precisa conferir, em ciclo definido pelo Bacen, que as chaves registradas ainda pertencem ao titular (celular e e-mail em especial) e sincronizar com o DICT; chaves com dado desatualizado são retiradas. Periodicidade: verificar.
Fonte: Manual Operacional do DICT (verificação e sincronização). Consulta: 18/12/2026. Status: verificar.

**RN-PIX-21 · Consulta de chave (antes de pagar).** Ao digitar uma chave, o core consulta o DICT e devolve ao usuário: nome do titular, documento mascarado e instituição. CPF aparece mascarado (`***.123.456-**`); CNPJ aparece completo. Chave inexistente: "Chave Pix não encontrada.". O core limita a taxa de consultas por usuário (proteção contra varredura de chaves); o limite é regra do Bacen para o PSP e do parceiro para o usuário [aberto, ver D-06].
Fonte: Manual Operacional do DICT; Requisitos Mínimos para a Experiência do Usuário. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-22 · Chave em conta fechada ou titular falecido.** Chaves de contas encerradas são excluídas. Troca de titularidade exige novo registro. Tratamento de falecimento: segue a retaguarda [aberto, ver D-03].
Fonte: Manual Operacional do DICT (exclusão de chave por encerramento de conta; capítulo exato: verificar); tratamento de falecimento é decisão de produto. Consulta: 18/12/2026. Status: verificar.

## 3. Envio de Pix

**RN-PIX-30 · Formas de iniciação.** O envio parte de: chave Pix; dados bancários (ISPB, agência, conta, tipo de conta, titular e documento); QR Code estático ou dinâmico; Pix Copia e Cola. Todas resultam na mesma ordem de pagamento no core.
Fonte: Manual de Padrões para Iniciação do Pix. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-31 · Tipos de conta de destino (dados bancários).** Conta corrente (CACC), conta poupança (SVGS), conta de pagamento (TRAN) e conta salário (SLRY, só para recebimento do próprio empregador, nunca como destino de envio comum: verificar).
Fonte: Manual de Padrões para Iniciação do Pix. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-32 · Confirmação ao pagador antes de enviar.** O usuário vê, antes de confirmar: nome do recebedor, documento (mascarado quando CPF), instituição, valor, tarifa se houver, data e mensagem. Sem esses dados, o envio não é confirmado. Para chave, os dados vêm do DICT (RN-PIX-21); para QR, do código; para dados bancários, do que o usuário digitou.
Fonte: Requisitos Mínimos para a Experiência do Usuário. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-33 · Autenticação da operação.** O envio exige autenticação forte conforme a política de segurança. Para PJ, a operação passa pela alçada e pela aprovação do E09 quando o valor ultrapassa a alçada do usuário. O Pix de PJ pendente de aprovação **não** debita nem reserva saldo (decisão de produto, vale reconfirmar com o E09) [aberto, ver D-07].
Fonte: decisão de produto; Res. CMN 4.893 e Res. BCB 85 (segurança cibernética), mapeamento: verificar. Consulta: 18/12/2026. Status: decisão de produto.

**RN-PIX-34 · Saldo.** O envio só ocorre com saldo disponível ≥ valor + tarifa. Falha: "Saldo insuficiente.". Cheque especial e limite de crédito só entram se o produto de crédito estiver ativo na conta e o parceiro permitir [aberto, ver D-08].
Fonte: decisão de produto. Status: decisão de produto.

**RN-PIX-35 · Débito e crédito.** No envio liquidado, o core debita a conta do pagador, credita o recebedor (se for conta interna, ver RN-PIX-36) e grava um lançamento de saída com EndToEndId, valor, recebedor e mensagem. Mensagem livre: até 140 caracteres.
Fonte: Manual de Padrões para Iniciação do Pix (campo de informação ao recebedor). Consulta: 18/12/2026. Status: verificar (tamanho do campo).

**RN-PIX-36 · Pix entre contas do mesmo banco (liquidação interna).** Se pagador e recebedor têm conta no mesmo parceiro, o Pix pode ser liquidado internamente, sem passar pelo SPI, desde que respeite todas as regras do Pix (limites, MED, devolução, comprovante com EndToEndId). A liquidação interna é permitida pelo Regulamento; o formato do EndToEndId e o registro interno: verificar.
Fonte: Regulamento Pix, transações no mesmo PSP. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-37 · Comprovante.** Após a liquidação, o comprovante traz: valor, data e hora, pagador, recebedor, chave ou conta, instituição, EndToEndId e mensagem. Visível no IB e no app, com copiar do identificador.
Fonte: Requisitos Mínimos para a Experiência do Usuário. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-38 · Rejeição.** O pagamento pode ser rejeitado pelo PSP recebedor (conta inexistente ou encerrada, titular não confere, conta bloqueada, valor acima do aceito). O core estorna o débito ao pagador e mostra o motivo em linguagem simples. Mensagem padrão: "Não foi possível concluir o Pix. O valor voltou para a sua conta.".
Fonte: Manual do SPI (códigos de rejeição). Consulta: 18/12/2026. Status: verificar.

**RN-PIX-39 · Recebimento.** O core credita o Pix recebido imediatamente. A conta recebedora que está bloqueada ou encerrada recusa o crédito (RN-PIX-38 do lado do pagador). Regras de risco do parceiro podem colocar o valor em análise (bloqueio cautelar, RN-PIX-82).
Fonte: Regulamento Pix, obrigações do PSP recebedor. Consulta: 18/12/2026. Status: verificar.

## 4. QR Code e Pix Copia e Cola

**RN-PIX-40 · Padrão do código.** O QR Code Pix segue o padrão EMV QRCPS (BR Code): campos em TLV, merchant account com o domínio "br.gov.bcb.pix", CRC16-CCITT nos quatro últimos caracteres. Código com CRC errado ou formato inválido: "Código Pix inválido.". O Pix Copia e Cola é o mesmo texto do QR.
Fonte: Manual de Padrões para Iniciação do Pix. Consulta: 18/12/2026. Status: verificar (versão do manual).

**RN-PIX-41 · QR estático.** Gerado pelo recebedor, reutilizável. Pode ter valor definido ou sem valor (o pagador digita). Contém a chave, o nome do recebedor (até 25 caracteres), a cidade (até 15 caracteres) e, opcionalmente, um identificador (txid, até 25 caracteres). Não tem vencimento nem controle de pagamento único: o mesmo código pode ser pago várias vezes.
Fonte: Manual de Padrões para Iniciação do Pix. Consulta: 18/12/2026. Status: verificar (limites de tamanho).
Exemplo: Atlas Comércio Ltda, Campinas, chave CNPJ, sem valor.

**RN-PIX-42 · QR dinâmico.** Gerado pelo recebedor para uma cobrança específica. O código aponta para uma URL do PSP do recebedor que devolve o payload assinado (JWS) com valor, vencimento, devedor e identificador (txid). Uma cobrança dinâmica tem estado: ativa, concluída (paga), removida pelo usuário recebedor, removida pelo PSP. Só pode ser paga uma vez. Pagar uma cobrança já concluída: "Esta cobrança já foi paga.". Cobrança removida: "Esta cobrança não está mais disponível.".
Fonte: Manual de Padrões para Iniciação do Pix; API Pix. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-43 · Cobrança com vencimento (cobv).** QR dinâmico com data de vencimento pode ter juros, multa, desconto e abatimento calculados pelo recebedor. O valor final é o que a URL devolve **na data do pagamento**; o pagador não altera. Prazo de validade após o vencimento (dias em que ainda aceita pagar): definido pelo recebedor no QR.
Fonte: Manual de Padrões para Iniciação do Pix. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-44 · Leitura do código no pagador.** O core valida o BR Code antes de mostrar o recebedor: CRC, tipo, chave existente (consulta DICT), valor. O valor de um QR que traz valor fixo **não** pode ser alterado. QR sem valor: o usuário digita. Exceções: Pix Troco e Pix Saque (modalidades com valor alterável, ver RN-PIX-48).
Fonte: Manual de Padrões para Iniciação do Pix. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-45 · Conciliação do recebedor.** Para cada cobrança, o core guarda o txid e o associa ao Pix recebido (EndToEndId). O extrato do recebedor mostra o txid quando houver. Pix recebido sem txid conhecido entra como "recebimento sem identificação".
Fonte: decisão de produto sobre o Manual de Padrões. Status: decisão de produto.

**RN-PIX-46 · Validade do QR Code gerado no IB.** Decisão de produto para a tela Cobrar: QR dinâmico nasce com validade de 24 horas, ajustável pelo usuário de 1 hora a 30 dias; passada a validade, vira "Expirado" e deixa de aceitar pagamento. QR estático não expira.
Fonte: decisão de produto. Status: decisão de produto; conferir com o E06 (H6.5).

**RN-PIX-47 · Pix por aproximação.** Pagamento por NFC (iniciação por aproximação) está fora desta rodada.
Fonte: Regulamento Pix (iniciação por aproximação). Consulta: 18/12/2026. Status: fora do escopo.

**RN-PIX-48 · Pix Saque e Pix Troco.** Modalidades em que o estabelecimento entrega dinheiro em espécie. Fora da rodada; o core não os expõe, mas deve não quebrar ao ler um BR Code com o campo de saque/troco: responde "Este tipo de Pix não é aceito aqui.".
Fonte: Regulamento Pix (Pix Saque e Pix Troco). Consulta: 18/12/2026. Status: fora do escopo.

## 5. Agendamento

**RN-PIX-50 · Agendar.** O usuário programa um Pix para uma data futura (a partir do dia seguinte) ou recorrente. Na data, o core executa o envio como um Pix normal. Antecedência máxima: decisão de produto, **730 dias** (2 anos) [aberto, ver D-09]. Data no passado ou hoje: tratada como envio imediato.
Fonte: Regulamento Pix, Cap. de iniciação (Pix agendado); decisão de produto no prazo. Consulta: 18/12/2026. Status: verificar (norma) e decisão de produto (prazo).

**RN-PIX-51 · Quando executa.** O agendamento é executado no dia agendado, inclusive sábado, domingo e feriado, na primeira hora do dia (a hora exata é decisão do arquiteto; o Bacen exige a execução na data, não a hora). Falha por saldo: tenta de novo mais uma vez no mesmo dia e, se falhar, marca "não realizado" e avisa o usuário. Quantidade de tentativas: verificar.
Fonte: Regulamento Pix; Requisitos Mínimos para a Experiência do Usuário. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-52 · Dados guardados no agendamento.** No ato de agendar, o core consulta a chave e guarda o destino resolvido (instituição, agência, conta, nome). Se a chave mudar de dono antes da data, o core reconsulta o DICT na execução e, se o titular for outro, **não paga** e avisa: "O destino da chave mudou. O Pix agendado não foi enviado.". (Proteção do pagador.)
Fonte: Requisitos Mínimos para a Experiência do Usuário; decisão de produto. Status: verificar.

**RN-PIX-53 · Cancelar e editar.** O usuário cancela um agendamento ativo até o dia anterior (decisão de produto: até as 23h59 do dia anterior à execução). Editar valor ou data equivale a cancelar e criar outro. Cancelado, não há tarifa.
Fonte: Regulamento Pix (cancelamento do Pix agendado: verificar o prazo mínimo exigido). Consulta: 18/12/2026. Status: verificar.

**RN-PIX-54 · Reserva de saldo.** O agendamento não reserva saldo; o saldo é conferido na execução. O extrato mostra o agendamento como lançamento futuro (E06, H6.7), sem alterar o saldo.
Fonte: decisão de produto. Status: decisão de produto.

**RN-PIX-55 · Recorrente.** Frequência: semanal, quinzenal, mensal, bimestral, trimestral, semestral, anual, com data final ou número de ocorrências. Dia 31 em mês sem 31: executa no último dia do mês. É o cliente que programa; **não confundir** com o Pix Automático (seção 9).
Fonte: decisão de produto, com base no Regulamento Pix (Pix agendado recorrente: verificar). Status: decisão de produto.

## 6. Limites e horário noturno

**RN-PIX-60 · Limites configuráveis.** Todo cliente tem limite de Pix por transação, por dia e, para o período noturno, por transação e por dia (RN-PIX-62). O cliente ajusta os limites dentro do teto definido pelo banco para o seu perfil (PF, PJ, MEI). O core aplica o menor limite aplicável a cada operação.
Fonte: Regulamento Pix, Cap. de segurança; Res. BCB 142/2021 e Res. BCB 238/2022. Consulta: 18/12/2026. Status: verificar (artigos e conteúdo exato).

**RN-PIX-61 · Redução e aumento de limite.** Redução vale na hora. Aumento só vale após um prazo de espera (padrão de mercado: 24 horas) para reduzir fraudes. O valor do prazo e as exceções: verificar.
Fonte: Res. BCB 142/2021 e Res. BCB 238/2022. Consulta: 18/12/2026. Status: verificar. A consulta não confirmou.

**RN-PIX-62 · Período noturno.** O período noturno vai das **20h às 6h** (Brasília) e tem limite próprio. O cliente pode ajustar o limite noturno, e o início do período noturno pode ser configurado dentro de uma faixa de horário [aberto, ver D-10]; as opções que o contrato do Pix do repositório já prevê são início às 19h, 20h, 21h ou 22h (`INICIOS_NOTURNO` em `packages/contratos/src/limites.ts`) e devem ser conferidas contra a norma antes de virarem regra.
Fonte: Res. BCB 142/2021. Consulta: 18/12/2026. Status: **verificar**. A consulta desta rodada não encontrou fonte para o horário nem para o valor.

**RN-PIX-63 · Limite noturno padrão.** Se o cliente não definiu, o limite noturno inicial é **R$ 1.000,00** por transação e por dia para pessoa física. O valor de pessoa jurídica e MEI é decisão do parceiro. Pix agendado para o período noturno entra na regra no momento da **execução**, não do agendamento.
Fonte: Res. BCB 142/2021. Consulta: 18/12/2026. Status: **verificar** (valor e público). Não codificar como fixo sem conferir.
Exemplo: Marina Duarte tenta enviar R$ 1.500,00 às 22h40 sem ter ajustado o limite: recusado. Às 7h10 do dia seguinte, o mesmo Pix é aceito.

**RN-PIX-64 · Mensagem de limite.** Recusa por limite diz qual limite estourou e quanto sobra: "Este Pix passa do seu limite noturno. Disponível agora: R$ 1.000,00. Você pode ajustar o limite em Limites da conta.". Recusa por limite diário: "Este Pix passa do seu limite diário. Disponível hoje: R$ <valor>.".
Fonte: Requisitos Mínimos para a Experiência do Usuário (informação ao usuário); texto: decisão de produto. Status: decisão de produto.

**RN-PIX-65 · Contas novas.** Contas abertas há pouco tempo têm teto menor nos primeiros dias, e o aumento de limite sofre espera (RN-PIX-61). Prazo e valor: verificar.
Fonte: Res. BCB 238/2022 (medidas contra fraude, segundo conhecimento do PO). Consulta: 18/12/2026. Status: verificar. Não confirmada.

**RN-PIX-66 · Limite por dia.** O dia do limite diário é o dia civil em Brasília. Pix recusado ou devolvido na hora devolve o limite consumido. Pix devolvido depois **não** devolve limite (decisão de produto).
Fonte: decisão de produto. Status: decisão de produto.

## 7. Devolução

**RN-PIX-70 · Devolução pelo recebedor.** O recebedor pode devolver um Pix recebido, total ou parcialmente, em até **90 dias** da liquidação do Pix original. Devoluções parciais somadas nunca passam do valor original. A devolução é um novo Pix, com EndToEndId próprio (começa com "D") e referência ao original.
Fonte: Regulamento Pix, Cap. de devolução. Consulta: 18/12/2026. Status: verificar (prazo, texto do artigo e prefixo do identificador).
Exemplo: Atlas recebe R$ 300,00; devolve R$ 100,00 e, depois, R$ 200,00: aceito. Tentar mais R$ 0,01: recusado ("O valor devolvido passa do valor recebido.").

**RN-PIX-71 · Motivo da devolução.** Toda devolução leva um motivo padronizado. Os motivos que o core precisa distinguir, no mínimo: solicitada pelo pagador por erro operacional; erro do banco; fraude (via MED); solicitada pelo recebedor. Os códigos oficiais (ISO 20022, p. ex. MD06, BE08, FR01, SL02) devem ser conferidos no Manual do SPI.
Fonte: Manual do SPI; Regulamento Pix. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-72 · Devolução sem crédito rejeitado.** A devolução não pode ser recusada pelo PSP que a recebe, a menos que a conta de destino esteja encerrada. Nesse caso, o valor aguarda a conclusão pela retaguarda (E14/E15) [aberto, ver D-11].
Fonte: Regulamento Pix. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-73 · Pedido de devolução do pagador.** O pagador pode pedir ao recebedor a devolução de um Pix (por erro ou por não reconhecer). O pedido gera aviso ao recebedor, que decide; a decisão do recebedor não é obrigatória fora do MED (seção 8).
Fonte: Regulamento Pix, Manual de Resolução de Disputa. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-74 · Prazo de crédito.** A devolução é creditada ao pagador original em tempo real, como qualquer Pix.
Fonte: Regulamento Pix. Status: verificar.

## 8. MED (Mecanismo Especial de Devolução)

O MED vale para fraude e falha operacional. Os prazos e o fluxo mudaram com o MED 2.0 (Guia MED versão 4.1, em vigor desde 23/11/2025, segundo a consulta); tudo abaixo deve ser fechado contra o guia vigente antes do SDD.

**RN-PIX-80 · Quando cabe.** O pagador pode abrir uma contestação no MED quando foi vítima de fraude (acesso indevido à conta, golpe) ou houve falha operacional que gerou a transação. O prazo para abrir a contestação, a partir da transação, é de **90 dias** segundo a consulta (Res. BCB 103/2021 e atualizações); o valor original do MED foi 80 dias. Fechar o número vigente.
Fonte: Res. BCB 103/2021; Guia MED. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-81 · Abertura.** O pagador relata o caso ao próprio banco. O banco registra a contestação, avalia e, se houver indício, comunica o PSP do recebedor pelo fluxo do MED, que pode bloquear cautelarmente o valor na conta recebedora.
Fonte: Guia MED. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-82 · Bloqueio cautelar.** O PSP que recebe a notificação bloqueia o valor (ou o que sobrar dele) na conta do recebedor. O prazo para análise e para devolver ou liberar, nos dois sentidos (pagador e recebedor), vem do Guia MED (referência de memória do PO: bloqueio por até 72 horas de análise e devolução em até 11 dias; **não usar sem conferir**). O recebedor não consegue mexer no valor bloqueado.
Fonte: Guia MED; Regulamento Pix. Consulta: 18/12/2026. Status: **verificar**.

**RN-PIX-83 · MED 2.0, rastreamento.** Com o MED 2.0, quando o valor já saiu da conta do recebedor, o fluxo permite rastrear e bloquear os valores nas contas seguintes da cadeia da fraude. O core precisa guardar a cadeia de transações recebidas e enviadas para isso. Detalhe e prazos: verificar no Guia MED vigente.
Fonte: Guia MED 4.1 (segundo a consulta). Consulta: 18/12/2026. Status: verificar.

**RN-PIX-84 · Recebedor.** Quem recebe uma notificação de MED vê o valor bloqueado, o motivo e o prazo e pode se defender, apresentando justificativa. A decisão final é do banco do recebedor conforme o Guia MED.
Fonte: Guia MED. Consulta: 18/12/2026. Status: verificar.

**RN-PIX-85 · Resultado.** Devolução total ou parcial ao pagador, ou liberação ao recebedor. Cada resultado vira lançamento próprio no extrato dos dois, com o EndToEndId original. A soma de todas as devoluções do mesmo Pix, inclusive as do MED, **nunca** passa do valor original (RN-PIX-70). O prazo do MED é separado do prazo de 90 dias da devolução comum: uma devolução comum fora do prazo de 90 dias não impede um bloqueio e devolução pelo MED dentro do prazo próprio dele, desde que o saldo devolvível do Pix permita.
Fonte: Guia MED; Regulamento Pix. Consulta: 18/12/2026. Status: verificar.

## 9. Pix Automático (cabe como regra, mas fora desta rodada)

**RN-PIX-90 · O que é.** O Pix Automático é o produto do Bacen em que o pagador autoriza um recebedor a emitir cobranças recorrentes que debitam a conta dele sem nova autenticação a cada vez. Funciona por autorização (mandato) do pagador, cobrança do recebedor com antecedência mínima e possibilidade de recusar cada cobrança. **É diferente do Pix agendado** (RN-PIX-55), conforme decisão do Tide em 12/12.
Fonte: regulamentação do Pix Automático (resolução do Bacen e manual próprio; número exato: verificar). Consulta: 18/12/2026. Status: verificar. A consulta desta rodada não abriu a norma.

**RN-PIX-91 · Escopo.** Fora da rodada atual. Quando entrar, as regras mínimas são: autorização com consentimento e valor ou teto definidos; limites; cancelamento pelo pagador a qualquer momento; aviso antes de cada cobrança; recusa de cobrança individual. O atalho "Pix automático" do IB mostra "Em breve".
Fonte: a mesma da RN-PIX-90 (regulamentação do Pix Automático; número exato: verificar). Consulta: 18/12/2026. Status: fora do escopo; pedir ao PO detalhar quando o épico entrar [aberto, ver D-12].

## 10. Auditoria e retenção

**RN-PIX-95 · Trilha.** Toda operação de Pix (envio, recebimento, devolução, MED, chave, limite, agendamento) guarda: quem pediu, quando, valor, EndToEndId, resultado e IP/dispositivo. Imutável. Alteração de limite e de chave guarda o valor antes e depois.
Fonte: decisão de produto; Res. BCB 85/2021 e Res. CMN 4.893/2021 (segurança cibernética: verificar). Status: decisão de produto.

**RN-PIX-96 · Retenção.** Registros de Pix ficam por, no mínimo, **5 anos** (referência de mercado; norma exata: verificar, p. ex. Lei 9.613/1998 e normas de PLD/FT).
Fonte: Lei 9.613/1998 art. 10 e Circ. BCB 3.978/2020 (verificar). Consulta: 18/12/2026. Status: verificar.

**RN-PIX-97 · Dado pessoal.** Nome e documento do recebedor mostrados na consulta de chave obedecem à LGPD: só o necessário, CPF mascarado. O core não devolve ao usuário dado do DICT além do previsto.
Fonte: Lei 13.709/2018; Manual Operacional do DICT. Status: verificar.

## Dados de exemplo (fictícios)

| Cenário           | Dados                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| Chave CNPJ        | Atlas Comércio Ltda, chave `12.345.678/0001-95` (inventada, conferir dígito antes de usar em teste) |
| Chave celular     | Marina Duarte, `+5511987654321`                                                                     |
| Chave e-mail      | Ateliê Verde, `financeiro@atelieverde.example`                                                      |
| Pix imediato      | Atlas paga R$ 1.280,50 à Nova Rota às 14h20, liquidado                                              |
| Limite noturno    | Marina, 22h40, R$ 1.500,00, sem ajuste: recusado (RN-PIX-63)                                        |
| Devolução parcial | Ateliê Verde recebe R$ 300,00 e devolve R$ 100,00 + R$ 200,00 (RN-PIX-70)                           |
| Agendado          | Nova Rota agenda R$ 850,00 para 05/01/2027; saldo insuficiente na data: "não realizado"             |
| QR dinâmico       | Atlas cobra R$ 450,00, validade 24h, já pago: segundo pagamento recusado                            |

## Dúvidas [aberto]

- **D-01 [aberto]** O core entra no SPI/DICT como participante direto ou usa um parceiro liquidante? Muda quem implementa o DICT, a liquidação e o MED.
- **D-02 [aberto]** Estado do envio quando o SPI não responde no tempo: "em verificação" por quanto tempo, e quem concilia.
- **D-03 [aberto]** Política de bloqueio por tipo (judicial, fraude, PLD/FT): a conta pode receber Pix? Falecimento do titular.
- **D-04 [aberto]** Validade e tentativas do código de posse (celular e e-mail), no Manual do DICT.
- **D-05 [aberto]** Regra vigente de reivindicação de e-mail (voto do Bacen de 2025 sobre restringir) e fim de prazo de 7 dias.
- **D-06 [aberto]** Limite de consultas de chave por usuário e por banco (anti-varredura).
- **D-07 [aberto]** Pix de PJ pendente de aprovação reserva saldo ou não (E09)? Qual o prazo de validade da pendência?
- **D-08 [aberto]** Cheque especial e crédito entram no saldo para Pix? Depende do E11 e do parceiro.
- **D-09 [aberto]** Antecedência máxima do agendamento (proposta: 730 dias).
- **D-10 [aberto]** O início do período noturno é configurável pelo cliente (19h a 22h, como o contrato prevê) ou fixo em 20h? Valor padrão de PJ e MEI.
- **D-11 [aberto]** Devolução para conta encerrada: fluxo da retaguarda.
- **D-12 [aberto]** Quando o Pix Automático entra e quais regras (resolução, manual e prazos a consultar).
- **D-13 [aberto]** Confirmar o artigo e o texto vigentes de cada regra marcada "verificar" no Regulamento consolidado, antes do SDD. O PO fecha o que o arquiteto apontar como bloqueante.
- **D-14 [aberto]** Tarifa de Pix para PJ: tabela inicial do parceiro e se o IB mostra a tarifa antes da confirmação.

## O que ficou fora

Pix por aproximação, Pix Saque e Pix Troco, Pix Garantido, Pix Parcelado e Pix Automático (só regra de princípio). API, tabelas e telas: do arquiteto e dos devs.
