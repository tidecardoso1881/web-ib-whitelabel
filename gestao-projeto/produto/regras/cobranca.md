# Regras de negócio de cobrança (boleto, liquidação, híbrido e link)

Área: cobrança (E08). Autor: po-cobranca. Consulta às fontes: **18/12/2026**. Público: arquiteto (SDD do core). Aqui só regra; API e tabelas são do arquiteto.

**Como ler.** Cada regra (RC-nn) traz **Fonte** (ato ou manual e data de consulta) e um **Status**:

- **confirmada**: lida em fonte oficial ou em contrato já existente do repositório.
- **verificar**: prática de mercado ou resultado de busca que não li no texto oficial. O arquiteto não deve fixar valor sem conferir.
- **[aberto]**: decisão ou dado que falta (ver bloco final).

Nada aqui foi inventado como norma. Onde a fonte é secundária (imprensa, cartilha de banco), está dito.

## Fontes consultadas (18/12/2026)

| Sigla | Fonte                                                                                                                                                       | Uso                                       |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| F1    | Circular Bacen 3.598/2012 (institui o boleto de pagamento), bcb.gov.br                                                                                      | conceito, vencimento como prazo de aceite |
| F2    | Circular Bacen 3.656/2013 (altera a 3.598: emissão, apresentação, liquidação), bcb.gov.br                                                                   | conteúdo mínimo, apresentação eletrônica  |
| F3    | Circular Bacen 3.956/2019 (altera a 3.598: beneficiário e pagador), via legisweb                                                                            | papéis                                    |
| F4    | Resolução BCB 443/2024 (12/12/2024): QR Code Pix no boleto; pagamento por Pix desde 03/02/2025 (imprensa; **verificar** no texto)                           | boleto com Pix                            |
| F5    | Resolução BCB 587/2026 (18/09/2026): cobrança híbrida, art. 11-AA do Regulamento do Pix; vigência 01/02/2027 (resumos de terceiros; **verificar** no texto) | híbrido                                   |
| F6    | Núclea, "Modernização da Cobrança": cartilha de transição e manuais citados na TOTVS TDN (MAPX-OP084/2019, atas de 2023)                                    | baixa operacional e efetiva               |
| F7    | Febraban, convenção e cartilhas da Nova Plataforma de Cobrança (via Bradesco e Sicredi)                                                                     | cálculo de encargos                       |
| F8    | `packages/contratos/src/cobranca.ts`, `core-boletos.ts`, `regrasBoleto.ts`                                                                                  | regra já assumida pelo portal             |
| F9    | Épico E08 (`produto/epicos/E08-cobranca.md`)                                                                                                                | escopo                                    |

Não consegui abrir o site da Núclea nem os manuais completos (restritos a participantes). Tudo de F6 e F7 é secundário: **verificar** antes do SDD (ver A-01).

---

## 1. Papéis e conceitos

**RC-01. Papéis.** Beneficiário (empresa que cobra; o "cedente" do portal), pagador (quem deve), instituição recebedora (o banco whitelabel, que registra e liquida) e instituição destinatária (banco onde o pagador paga).
Fonte: F3, 18/12/2026. Status: confirmada (termos); "cedente" é só rótulo de tela.

**RC-02. Boleto é registrado.** Todo boleto emitido é registrado na base centralizada da Núclea antes de ser entregue ao pagador. Boleto não registrado não circula.
Fonte: F1, F2, F6, 18/12/2026. Status: verificar (artigo exato).

**RC-03. Pagar o boleto é aceitar a obrigação; o vencimento é o prazo final de aceite.**
Fonte: F2 (resumo de busca), 18/12/2026. Status: verificar artigo.

**RC-04. Conteúdo mínimo.** O boleto mostra ao menos: beneficiário e pagador (nome e documento), valor, vencimento, nosso número, linha digitável, código de barras e as condições de desconto por pagamento antecipado, quando houver.
Fonte: F2, 18/12/2026. Status: confirmada para pagador, valor, vencimento e desconto; demais campos, verificar.

## 2. Emissão e registro

**RC-05. Dados obrigatórios do pedido.** Beneficiário, pagador (CPF ou CNPJ válido, nome, e-mail, CEP e endereço), valor, vencimento, descrição e encargos.
Fonte: F8 (`novoPagadorSchema`, `documentoPagadorValido`), 18/12/2026. Status: confirmada (contrato do portal).
Exemplo: Atlas Comércio Ltda cobra Nova Rota Transportes, R$ 1.250,00, vencimento 15/01/2027.

**RC-06. Valor.** Mínimo R$ 1,00; máximo R$ 99.999.999,99; duas casas decimais (centavos inteiros no core).
Fonte: F8 (`valorSchema`), 18/12/2026. Status: confirmada para o portal. O limite do banco pode ser menor por beneficiário (A-02).

**RC-07. Vencimento em dia útil.** O portal só aceita vencimento de segunda a sexta. O core deve validar também feriado nacional e bancário, não só fim de semana.
Fonte: F8 (`diaUtil`), 18/12/2026. Status: confirmada (fim de semana); feriados, verificar calendário oficial (A-03).

**RC-08. Vencimento em dia não útil vindo de CNAB ou planilha.** Prática de mercado: o pagador paga no primeiro dia útil seguinte sem encargos. Proposta: o core **rejeita** na emissão (mensagem de RC-41) e, para boleto já emitido cujo vencimento caiu em feriado criado depois, prorroga o cálculo de encargos.
Fonte: F7 (prática), 18/12/2026. Status: verificar.

**RC-09. Nosso número.** Identificador do boleto dentro do beneficiário e do convênio, gerado pelo core, único e nunca reutilizado, mesmo após cancelamento. No portal tem 10 dígitos; o formato final no código de barras depende do convênio com o banco.
Fonte: F8 (`nossoNumero`), 18/12/2026. Status: confirmada para o portal; convênio, verificar (A-04).

**RC-10. Linha digitável e código de barras.** Código de barras com 44 dígitos; linha digitável com 47, com dígitos verificadores. Contêm banco, moeda, fator de vencimento, valor e campo livre. O core gera os dois a partir dos mesmos dados e os guarda.
Fonte: F8 (regex 47 e 44), padrão Febraban de cobrança, 18/12/2026. Status: confirmada (tamanhos); composição do campo livre, verificar no manual do banco.

**RC-11. Fator de vencimento.** Quatro dígitos, em dias desde a data-base Febraban. O contador chegou a 9999 em fevereiro de 2025 e foi reiniciado; o core usa a regra vigente de reinício.
Fonte: comunicado Febraban (não lido no texto), 18/12/2026. Status: verificar.

**RC-12. Registro na Núclea antes de entregar.** O boleto só vira "a vencer" depois que a Núclea aceita o registro. Se recusar, o boleto não nasce e o beneficiário vê o motivo.
Fonte: F6, 18/12/2026. Status: verificar (códigos de recusa, A-05).

**RC-13. Idempotência da emissão.** Cada pedido tem `solicitacaoId`; repetir o mesmo id devolve o boleto já criado, não cria outro.
Fonte: F8 (`solicitacaoIdSchema`), 18/12/2026. Status: confirmada.

**RC-14. Tipos.** Simples (um boleto), parcelado (série com `numero` e `total`) e recorrente (série em ciclo). Máximo de 120 boletos por pedido.
Fonte: F8, 18/12/2026. Status: confirmada.
Exemplo: Ateliê Verde cobra 3 parcelas de R$ 400,00 em 10/02, 10/03 e 10/04/2027.

**RC-15. Recorrência.** Cada boleto da série é um boleto registrado próprio. Cancelar a série cancela só os não pagos. Antecedência de emissão e limite de ciclos: A-06.
Fonte: F9, 18/12/2026. Status: verificar.

## 3. Encargos: juros, multa e desconto

**RC-16. Juros de mora.** Percentual ao mês, de 0% a 1% a.m. no portal (padrão 1%). Contados por dia corrido, **pro rata** (1% a.m. = 1/30% ao dia; base de 30 dias, verificar), sobre o valor original, a partir do dia seguinte ao vencimento. Sem juros compostos.
Fonte: F8 (`juros`), F7 (cálculo pelo sistema da plataforma, conforme parâmetros do emissor), 18/12/2026. Status: confirmada (limites do portal); fórmula, verificar.
Exemplo: R$ 1.000,00 pago 10 dias depois: 1.000 × 1%/30 × 10 = R$ 3,33.

**RC-17. Multa.** Percentual único (não diário), de 0% a 2% do valor original (padrão 2%), cobrado uma vez a partir do dia seguinte ao vencimento. O teto de 2% coincide com o do CDC para consumidor (art. 52, §1º, Lei 8.078/1990); o portal usa 2% como teto único.
Fonte: F8 (`multa`), CDC art. 52 §1º, 18/12/2026. Status: confirmada (portal); base legal, verificar.
Exemplo: R$ 1.000,00 vencido: multa de R$ 20,00.

**RC-18. Desconto por antecipação.** De 0% a 99% do valor, com data `descontoAte` obrigatória quando houver desconto e **não posterior ao vencimento**. Depois da data, volta ao valor cheio.
Fonte: F8 (`encargosBoletoSchema`, `superRefine`), F2, 18/12/2026. Status: confirmada.
Exemplo: R$ 1.000,00 com 5% até 08/01/2027, vencimento 15/01/2027: R$ 950,00 até 08/01; R$ 1.000,00 de 09 a 15/01. Várias faixas de desconto: A-07.

**RC-19. Valor a pagar na consulta.** Na consulta do pagador (DDA ou pagamento), a Núclea devolve o valor atualizado com desconto, juros e multa do dia. O cálculo do core e o da Núclea precisam bater.
Fonte: F7, 18/12/2026. Status: verificar.

**RC-20. Pagamento parcial, a menor ou a maior.** Permitido ou não por cadastro do beneficiário: A-08.
Fonte: F6, 18/12/2026. Status: verificar.

**RC-21. Arredondamento.** Cada encargo em centavos, arredondado ao centavo mais próximo; o total é a soma dos valores já arredondados.
Fonte: proposta do PO, sem norma lida, 18/12/2026. Status: verificar com a Núclea (A-09).

## 4. Instruções, protesto, negativação e baixa

**RC-22. Instruções.** Em boleto não pago, o beneficiário pode: alterar vencimento, conceder abatimento ou desconto, alterar encargos, trocar de cedente, protestar, negativar e cancelar. Cada instrução gera evento no histórico, com usuário e data.
Fonte: F9 (H8.4), F8 (`historico`), 18/12/2026. Status: confirmada (escopo); o que a Núclea aceita em cada situação, verificar (A-10).

**RC-23. Trocar de cedente.** Só em boleto não pago e sem protesto. Mantém o nosso número e muda o beneficiário; exige permissão e, se a alçada pedir, aprovação.
Fonte: F9, 18/12/2026. Status: verificar.

**RC-24. Protesto.** Só para boleto vencido, não pago, de valor determinado. Prazos de envio ao cartório e de pagamento após intimação seguem a Lei 9.492/1997 e a lei da UF; as custas são do devedor, com adiantamento conforme a UF. Dias após o vencimento para poder protestar: configurável no perfil de cobrança.
Fonte: Lei 9.492/1997 (não relida no texto), 18/12/2026. Status: verificar. Convênio com cartório ou instituto de protesto: A-11.

**RC-25. Efeitos do protesto.** Status "protestado". Boleto protestado só é baixado por pagamento (com custas) ou cancelamento do protesto, que é instrução própria.
Fonte: prática de mercado, 18/12/2026. Status: verificar.

**RC-26. Negativação.** Só com boleto vencido e não pago, e **com aviso prévio ao pagador**. Para pessoa física consumidora, o aviso decorre do CDC art. 43 §2º e da Súmula 359 do STJ. Prazo entre aviso e inclusão (prática: 10 dias) e retirada em até 5 dias úteis após o pagamento: **verificar**.
Fonte: CDC art. 43; Súmula 359 STJ (não relidos no texto), 18/12/2026. Status: verificar. Bureau e contrato: A-12.

**RC-27. Perfis de cobrança.** O beneficiário define perfil com juros, multa, desconto e negativação padrão; boleto novo herda o perfil e pode sobrescrever campo a campo. Mudar o perfil **não** altera boleto já emitido.
Fonte: F9 (H8.9), 18/12/2026. Status: confirmada (escopo).

**RC-28. Baixa operacional.** Tira o boleto de circulação **antes** do pagamento (cancelamento, troca, decurso). Depois dela, não pode mais ser pago. O destinatário pode enviar o cancelamento da baixa até **D+2 úteis** do processamento. Baixa operacional não confirmada por baixa efetiva cai por decurso de prazo.
Fonte: F6 (informativo de contingência e cartilha de transição, via TDN), 18/12/2026. Status: verificar (prazo e códigos, A-13).

**RC-29. Baixa efetiva.** Registra o pagamento: data, valor pago, canal e banco destinatário. Só ela encerra o boleto como "pago".
Fonte: F6, 18/12/2026. Status: verificar.

**RC-30. Cancelar boleto.** Só se não pago. Gera baixa operacional (RC-28) e status "cancelado". Não volta a "a vencer"; para cobrar de novo, emite-se outro (nosso número novo, RC-09).
Fonte: F8 (status), 18/12/2026. Status: confirmada (portal).

**RC-31. Status.** Portal: `a-vencer`, `vencido`, `pago`, `protestado`, `negativado`, `negociado`, `cancelado`. "Vencido" é derivado (hoje > vencimento e não pago); protestado e negativado coexistem com vencido. Core hoje: `aberto`, `compensado`, `cancelado`. Divisão entre core e BFF: A-14.
Fonte: F8 (`statusBoletoSchema`, `boletoCoreSchema`), 18/12/2026. Status: confirmada (listas).

**RC-32. Negociado.** Boleto vencido que originou novo boleto ou acordo; o antigo é cancelado e ligado ao novo.
Fonte: F9 (H8.3), 18/12/2026. Status: verificar fluxo.

## 5. Liquidação e conciliação

**RC-33. Liquidação.** Pagamento em qualquer banco chega por compensação como baixa efetiva (RC-29); o banco recebedor credita o beneficiário e o boleto vira pago. Data de crédito por canal: A-15.
Fonte: F2 (sistemática de liquidação), F6, 18/12/2026. Status: verificar.

**RC-34. Crédito na conta.** Credita-se o **valor pago** e, se houver, lança-se a tarifa de cobrança à parte; extrato com duas linhas. Tarifa: A-16.
Fonte: proposta do PO, 18/12/2026. Status: verificar.

**RC-35. Conciliação.** Todo dia útil o core compara boletos abertos com as baixas da Núclea e com os créditos lançados. Divergência (pago na Núclea e aberto no core, valor diferente, crédito sem boleto) vira pendência para a retaguarda; nunca se corrige em silêncio.
Fonte: proposta do PO, sem norma, 18/12/2026. Status: verificar frequência e arquivo (A-17).

**RC-36. Pagamento duplicado.** Boleto já pago e pago de novo: o segundo valor volta ao pagador. Híbrido: RC-39. Boleto simples: prazo, verificar.
Fonte: F5, 18/12/2026. Status: verificar.

**RC-37. CNAB.** O beneficiário importa remessa CNAB 240/400 (vira pedido de emissão e segue este documento) e baixa retorno com registro, liquidação, baixa e protesto.
Fonte: F9 (H8.8), layout Febraban, 18/12/2026. Status: confirmada (escopo); layout do banco, verificar (A-18).

**RC-38. Recebimento após o vencimento.** Prazo máximo e eventual limite de valor: verificar. F7 cita liberação por "ondas de valor" em 2017 e 2018; hoje, sem confirmação.
Fonte: F7, 18/12/2026. Status: verificar.

## 6. Boleto híbrido e link de pagamento

**RC-39. Boleto com QR Code Pix.** O boleto pode trazer QR Code Pix e ser pago pelo código de barras ou por Pix. Foi opcional, por acordo entre beneficiário e banco. Se o Pix vinculado não puder ser cancelado após pagamento pelo boleto, o valor duplicado volta ao pagador em **até 24 horas**.
Fonte: F4 e F5 (resumos), 18/12/2026. Status: verificar prazo e artigo no texto oficial.

**RC-40. Cobrança híbrida (Res. BCB 587/2026).** Vale para Pix Cobrança **com vencimento**, não para cobrança imediata. Oferta **facultativa** ao banco. Pago por um canal, o outro é cancelado. Vigência **01/02/2027**. O core trata como uma cobrança lógica com dois canais, e os encargos do Pix seguem o mesmo cálculo do boleto (RC-16 a RC-21).
Fonte: F5, art. 11-AA do Regulamento do Pix, 18/12/2026. Status: verificar texto e manual do BCB (A-19). O Voto do BC 105/2026 propõe ajustes (boleto de proposta; Pix pago isoladamente); não sei se foram aprovados.

**RC-41. Mensagens padrão.** Vencimento: "Escolha um dia útil." Desconto: "Informe uma data de desconto até o vencimento." Documento: "Confira o CPF ou CNPJ." Demais recusas: definir no SDD.
Fonte: F8, 18/12/2026. Status: confirmada.

**RC-42. Link de pagamento.** Página pública com valor, descrição, validade e meios (boleto, Pix, cartão). Cada pagamento cria a cobrança correspondente e segue as regras acima. Link vencido ou pago não aceita novo pagamento; pago por um meio, os outros deixam de valer. Cartão: A-20.
Fonte: F9 (H8.7), 18/12/2026. Status: confirmada (escopo); resto, verificar.

**RC-43. Link: dados do pagador.** Se o beneficiário não cadastrou, o pagador informa nome, documento e e-mail, sem login. Só dados necessários (LGPD, Lei 13.709/2018); dados de cartão nunca passam pelo core.
Fonte: Lei 13.709/2018, 18/12/2026. Status: verificar.

## 7. Permissões e auditoria

**RC-44. Permissões.** Emitir, cancelar, protestar, negativar e trocar cedente são ações separadas por perfil; o banco pode exigir aprovação (E09) para protesto e negativação (A-21).
Fonte: F9, 18/12/2026. Status: verificar.

**RC-45. Auditoria.** Todo evento de boleto grava quem, quando, o que mudou e de onde, e não se apaga.
Fonte: proposta do PO, 18/12/2026. Status: confirmada (princípio).

---

## Exemplo completo (valores fictícios)

Atlas Comércio emite a Nova Rota Transportes: R$ 1.000,00, vencimento 15/01/2027, juros 1% a.m., multa 2%, desconto de 5% até 08/01.

- Pago em 08/01: R$ 950,00.
- Pago em 15/01: R$ 1.000,00.
- Pago em 25/01 (10 dias): 1.000,00 + multa 20,00 + juros 3,33 = **R$ 1.023,33** (juros por RC-16, verificar).
- No híbrido, pago por Pix e de novo pelo código de barras: o segundo valor volta em até 24 horas.

## Dúvidas [aberto]

- **A-01** Manual vigente da Núclea (Base Centralizada de Cobrança) e acesso como participante. Sem ele, RC-02, 12, 19, 28, 29 e 33 seguem "verificar".
- **A-02** Limite de valor por beneficiário e por banco.
- **A-03** Feriados: rejeitar ou prorrogar? Qual calendário?
- **A-04** Formato do nosso número e do campo livre do convênio.
- **A-05** Códigos de recusa de registro da Núclea e mensagens ao usuário.
- **A-06** Recorrência: antecedência de emissão e limite de ciclos.
- **A-07** Mais de uma faixa de desconto?
- **A-08** Pagamento parcial, a menor ou a maior após o vencimento?
- **A-09** Arredondamento e base de juros (30 ou 365 dias).
- **A-10** Instruções que a Núclea aceita em cada situação do boleto.
- **A-11** Protesto: convênio, custas e prazo mínimo após o vencimento.
- **A-12** Negativação: bureau, prazo de aviso e retirada; vale para pagador PJ?
- **A-13** Baixa operacional: códigos, prazo de decurso e D+2 úteis.
- **A-14** Quais status ficam no core e quais no BFF.
- **A-15** Data de crédito ao beneficiário por canal.
- **A-16** Tarifa de cobrança e quem a define (banco whitelabel ou parceiro).
- **A-17** Arquivo e horário da conciliação com a Núclea.
- **A-18** Layout e versão do CNAB 240/400 do banco.
- **A-19** Texto oficial da Res. BCB 587/2026 e manual do Pix; o banco vai oferecer o híbrido?
- **A-20** Cartão no link: qual adquirente.
- **A-21** Alçada de aprovação para protesto e negativação.
