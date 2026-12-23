# Core · histórias e requisitos de cobrança (emissão, acompanhamento e baixa)

> **PLANEJADO, NÃO LIBERADO PARA IMPLEMENTAÇÃO.** Rascunho de produto (P156), só redação. Não inicia sprint nem Program Board: a largada é do Tide, depois do P147.

**Autor:** po-cobranca · **Data:** 22/12/2026 · **Cartão:** P156-PO-CORE-HISTORIAS-COBRANCA · **Pedido:** Tide, 22/12 (comunicacao/17) · **Épico:** CORE-F

## 0. Como ler

**Escopo.** Só o Core: regra de negócio, comportamento das APIs do Core e critérios que se verificam chamando essas APIs. Não há telas, UX, BFF, portal, retaguarda visual nem painel. As mensagens de erro citadas são as já registradas nas fontes; o texto final do que o usuário vê é de quem faz a tela.

**Nada novo foi inventado.** Este documento organiza em histórias o que já existe nas fontes abaixo. Nomes de rota, código de erro e campo vêm do SDD-07 e são **proposta do arquiteto, não contrato fechado** (o pacote `packages/contratos` não foi tocado). O que as fontes não decidem aparece em "Decisão pendente" com recomendação, e só nela.

**Fontes (sigla → arquivo, a partir de `gestao-projeto/`):**

| Sigla  | Arquivo                                                                          | O que é                                                             |
| ------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| RC/A   | [`produto/regras/cobranca.md`](../regras/cobranca.md)                            | Regras do PO (P51): RC-01 a RC-45 e dúvidas A-01–A-21               |
| UC-07  | [`produto/casos-de-uso/uc-07-cobranca.md`](../casos-de-uso/uc-07-cobranca.md)    | Caso de uso (P94): fluxos, erros E1–E22, dúvidas D-01–D-10          |
| SDD-07 | [`arquitetura/sdd/SDD-07-cobranca.md`](../../arquitetura/sdd/SDD-07-cobranca.md) | Desenho do core (P54): CB-01 a CB-62, rotas, erros, D7-01–D7-19     |
| E08    | [`produto/epicos/E08-cobranca.md`](../epicos/E08-cobranca.md)                    | Épico e histórias H8.1–H8.11 (visão do cliente)                     |
| E17    | [`produto/epicos/E17-core-banking.md`](../epicos/E17-core-banking.md)            | Épico do Core (cobrança "vira feature aqui quando houver SDD")      |
| Anexos | `C:\orquestracao-agentes\fila\anexos\` (`LEIA-ME.md`, handoff, E14, E15, matriz) | Decisões do Tide de 18/12 e permissões (RN-31, RN-35, RN-37, RN-38) |

**Relação com o que existe.** Cada história traz **Relação**: **completa** (acrescenta o que falta a algo existente), **corrige** (muda o que está escrito) ou **cria** (não havia). Corrigir aqui significa só **propor** a correção: nenhum documento existente foi alterado.

**Norma e data.** Normas e manuais citados (Circular Bacen 3.598/2012 e alterações, Res. BCB 443/2024 e 587/2026, Regulamento do Pix art. 11-AA, Núclea, Febraban, Lei 9.492/1997, CDC, Súmula 359 STJ, LGPD) foram consultados em **18 e 19/12/2026** por P51 e P94, sempre por fonte secundária onde está dito. **Em 22/12/2026 (P162)** foram conferidas na web, em fonte oficial (bcb.gov.br, normativos.bcb.gov.br, planalto.gov.br), a Circular 3.598/2012, a Res. BCB 443/2024, a Res. BCB 587/2026, a Lei 9.492/1997 e a Circular BCB 3.978/2020: ver o quadro 0.3. O site e os manuais da Núclea não são acessíveis sem ser participante, e o texto integral de artigos não foi relido: toda regra que depende deles continua **"verificar"** (RC/A-01). Nenhum artigo, prazo ou valor regulatório foi acrescentado aqui.

**Decisões do Tide de 22/12/2026** (comunicacao/23, itens 8 a 11) já estão incorporadas nas histórias CC-10, CC-13, CC-19 e nos requisitos não funcionais; o resumo está na seção 5.

**Ajustes T-C1 (23/12/2026), a pedido do mapa de aderência ([`core-mapa-aderencia-cobranca.md`](../../arquitetura/core-mapa-aderencia-cobranca.md), seção 4.4).** Só texto; nenhuma regra de negócio nova.

- **Fase 1 só com o Master (D1, comunicação 26, item 3).** Toda rota de cobrança do IB exige o ator Master vinculado à conta, sem `X-Sessao`. Como o Master tem todas as permissões, os critérios de recusa `403 sem_permissao` que testam só Emissão, só visualizar ou Operador (CC-02 critério 5, CC-03 critério 10, CC-07 critério 4, CC-08 critério 6, CC-10 critério 6, CC-12 critério 2, CC-16 critério 5, CC-18 critério 2; no complemento, CX-01 a CX-06, C3-04 e C3-07) **ficam fora do aceite da fase 1** e voltam com as permissões detalhadas; estão marcados "fora da fase 1" onde aparecem. O CC-18 critério 1 fica, com o Master como ator. O `409 conta_trocada` vira `404 conta_inexistente` (CC-07 critério 6; RN-CC18-03).
- **Erro de entrada (D7, comunicação 26, item 10 (P-12)).** `400 entrada_invalida` no lugar de `400 motivo_obrigatorio` (CC-14 critério 6; CC-18 critério 4).
- **Tarifa fora até o tarifário (D6, comunicação 26, item 10 (P-6)).** A tarifa de emissão (RN-CC05-03) e a de liquidação (RN-CC13-05) **não** entram nas ondas 1 e 2; os critérios com tarifa estão marcados "depois do tarifário". Hoje o Core não tem tarifário (P178). A pergunta 10 (seção 5.2) segue aberta.
- **Q-C1 a Q-C5 do mapa são recomendações do arquiteto, não decisões do Tide.** Seguem como perguntas, com a recomendação, na seção 5.4 (Q-C1 a Q-C5). Nada nelas foi aplicado como decidido.

**Decisões fechadas, não reabertas.** Fluxo B na abertura PJ (conta só nasce depois da aprovação do pedido) e agendamento sem reserva. P136 é referência de produto e não muda o escopo do P147. **Efeito na cobrança:** a emissão exige conta `ativa` (CB-13); sob o Fluxo B isso só acontece depois da aprovação do pedido de abertura, então nenhuma história aqui cria cedente nem emite boleto para conta ainda não aprovada. Agendamento sem reserva não toca a cobrança.

### 0.1 Simulação × integração real

| Parte                                | Nesta versão (planejada)                                                                       | Depende de integração real e fica pendente                                                       |
| ------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Registro do boleto                   | Registradora **simulada** atrás de uma porta trocável (SDD-07 4.6)                             | Núclea (Base Centralizada): manual, homologação, códigos de recusa (A-01, A-05)                  |
| Baixa efetiva (pagamento)            | Só por **simulação de pagamento** em ambiente `demo` (CB-48)                                   | Arquivo/mensagem de baixa da Núclea e liquidação por compensação (A-13, A-15)                    |
| Baixa operacional e seu cancelamento | Cancelar grava baixa operacional interna; sem prazo D+2 nem decurso                            | Regras de D+2 úteis, decurso de prazo, códigos (A-13)                                            |
| Campo livre e nosso número           | Formato de simulação (CB-03); 10 dígitos                                                       | Formato do convênio com o banco (A-04)                                                           |
| Protesto e negativação               | Só pagador **pessoa física** (decisão 22/12); só estado e evento; a "simulada" marca no aceite | Cartório/instituto de protesto e bureau (A-11, A-12); aviso prévio é do bureau                   |
| Conciliação                          | Só o lado interno (boleto pago × operação)                                                     | Arquivo da Núclea (A-17)                                                                         |
| Boleto híbrido, Pix, cartão no link  | Fora (Pix é do SDD-05; cartão recusado)                                                        | Res. BCB 587/2026 (vigência 01/02/2027, data de risco, ver 0.3), SDD-05, adquirente (A-19, A-20) |
| CNAB 240/400, planilha               | Fora; chamariam a mesma função de emissão                                                      | Layout e versão do banco (A-18)                                                                  |

**Consequência declarada:** sem a Núclea real o boleto **não circula de verdade** entre bancos. Este conjunto de histórias entrega o comportamento do Core com registradora simulada. **Decisão do Tide, 22/12:** abrir o processo de homologação com a Núclea. Ver história CC-19.

### 0.3 Normas conferidas na fonte oficial (consulta de 22/12/2026)

A conferência usou busca na web restrita aos sites oficiais; o resultado traz título, data e resumo, **não o texto integral dos artigos**. Onde o artigo não foi lido, está **"verificar"**.

| Norma                                        | Conferido                                                                                                                                                                                                             | Trecho/uso nesta história                                                                                                                                                                                       | Situação                                                                                                                                                                                                      | Link                                                                                                                                                                                                               |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Circular Bacen 3.598, de 6/6/2012            | Número e data confirmados. Cria o boleto de pagamento (substitui o bloqueto de cobrança); liquidação de boleto a partir de R$ 250.000 pelo STR no mesmo dia; alterada pelas Circ. 3.656/2013 e 3.956/2019.            | Base do boleto de pagamento (RC-02, CC-05). Artigos exatos: **verificar**.                                                                                                                                      | O Voto 221/2024-BCB a lista entre normas a revogar pela nova regulação do boleto: se está **revogada ou substituída pela Res. BCB 443/2024, verificar** no normativo consolidado antes de citar como vigente. | [Circ. 3.598](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/49169/Circ_3598_v3_P.pdf); [Voto 221/2024](https://normativos.bcb.gov.br/Votos/BCB/2024221/Voto_do_BC_221_2024.pdf)                       |
| Res. BCB 443, de 12/12/2024 (DOU 16/12/2024) | Número e data confirmados pelo Voto 221/2024. Disciplina o arranjo de pagamento do boleto: espécies, emissão, apresentação e liquidação; cria o boleto de cobrança dinâmico (hipótese a validar no texto).            | Base do arranjo de boleto (CC-05, CC-13, CC-19). Artigos exatos e alterações (inclusive prorrogação do prazo da convenção, proposta no Voto 44/2025): **verificar**. O texto da resolução em si não foi aberto. | Vigente; consolidado a conferir.                                                                                                                                                                              | [Voto 221/2024](https://normativos.bcb.gov.br/Votos/BCB/2024221/Voto_do_BC_221_2024.pdf); [Voto 44/2025](https://normativos.bcb.gov.br/Votos/BCB/202544/Voto_do_BC_44_2025.pdf)                                    |
| Res. BCB 587, de 18/9/2026                   | Confirmada como a resolução que consolida as mudanças do Pix e traz a **cobrança híbrida** (boleto com código de barras e QR Code Pix; paga por um meio, o outro é recusado/cancelado, § 7º segundo o Voto 105/2026). | Boleto híbrido (fora do escopo desta versão, SDD-05). Número do artigo: **verificar**. Não confundir com a Res. BCB 587 de 31/01/2025 (Open Finance).                                                           | Ver vigência abaixo.                                                                                                                                                                                          | [Voto 105/2026](https://normativos.bcb.gov.br/Votos/BCB/2026105/Voto_do_BC_105_2026.pdf); [Fórum Pix, 26/11/2026](https://bcb.gov.br/content/estabilidadefinanceira/pix/Forum_Pix_Plenaria/20261126-Forum_Pix.pdf) |
| Lei 9.492, de 10/9/1997                      | Texto oficial no Planalto; define protesto e disciplina os serviços notariais; alterada (Lei 12.767/2012, Lei 14.711/2023).                                                                                           | Protesto (CC-10, RN-CC10-04). Artigo por artigo: **verificar**.                                                                                                                                                 | Vigente.                                                                                                                                                                                                      | [Lei 9.492](https://www.planalto.gov.br/ccivil_03/leis/l9492.htm)                                                                                                                                                  |
| Circular BCB 3.978, de 23/1/2020             | Confirmada como a norma de PLD/FT das instituições autorizadas (política, procedimentos, monitoramento, prazo de até 45 dias de análise). Há voto de 22/9/2026 propondo ajustes, publicação **não confirmada**.       | Contexto de PLD/FT (monitoramento de operações de cobrança); não cria regra própria nas histórias. Artigos: **verificar**.                                                                                      | Vigente, com alterações; consolidado a conferir.                                                                                                                                                              | [Circ. 3.978](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50905/Circ_3978_v6_P.pdf); [Voto 107/2026](https://normativos.bcb.gov.br/Votos/BCB/2026107/Voto_do_BC_107_2026.pdf)                       |

**Vigência do boleto híbrido com Pix.** A fonte oficial encontrada (slide "Cobrança Híbrida" do Fórum Pix do Bacen, arquivo de 26/11/2026, bcb.gov.br) indica **01/02/2027**. **Não foi encontrada fonte oficial que indique 01/07/2027**; essa data só aparecia em uma fonte secundária (RC/A-19), que não foi confirmada. Fica: **01/02/2027 como data de risco** (decisão do Tide, 22/12), com **"verificar"** no texto publicado da Res. BCB 587/2026 antes de qualquer compromisso de prazo. Consulta de 22/12/2026.

### 0.2 Mapa das histórias

| Código | História                                          | Relação  |
| ------ | ------------------------------------------------- | -------- |
| CC-01  | Cedentes e nosso número                           | completa |
| CC-02  | Pagadores e grupos                                | completa |
| CC-03  | Emitir boletos (simples, parcelado, recorrente)   | corrige  |
| CC-04  | Linha digitável e código de barras                | completa |
| CC-05  | Registrar o boleto (registradora simulada)        | corrige  |
| CC-06  | Calcular o valor a pagar (encargos)               | corrige  |
| CC-07  | Acompanhar a carteira (lista, detalhe, resumo)    | completa |
| CC-08  | Cancelar boleto (baixa operacional)               | completa |
| CC-09  | Alterar boleto: prorrogar, abater, trocar cedente | corrige  |
| CC-10  | Protestar e negativar                             | completa |
| CC-11  | Instruções sujeitas a aprovação                   | completa |
| CC-12  | Registrar o envio do boleto por e-mail            | completa |
| CC-13  | Baixa efetiva e liquidação                        | completa |
| CC-14  | Pagamentos fora do esperado e pendências          | completa |
| CC-15  | Conciliação diária                                | completa |
| CC-16  | Simular pagamento (só demonstração)               | completa |
| CC-17  | Link de pagamento                                 | completa |
| CC-18  | Isolamento, permissão e auditoria                 | completa |
| CC-19  | Integração real com a Núclea (pendente)           | cria     |

Fora desta versão, sem história aqui: planilha (H8.5), CNAB (H8.8), perfis de cobrança (H8.9, RC-27), lembretes (H8.10), pagar boleto como pagador (H8.11, é do UC de pagamentos e do SDD-06), conceder desconto e alterar encargos como instrução (D7-18), boleto híbrido e Pix (SDD-05). Cada um está em E08/SDD-07 e segue lá; ver pergunta 12.

---

## 1. Histórias

Convenção dos critérios: **D**ado / **Q**uando / **E**ntão. "Sucesso" e "Recusa" indicam o caminho. Dinheiro em centavos inteiros (SDD-00). Dados de exemplo são inventados (Atlas Comércio Ltda, Nova Rota Transportes, Ateliê Verde, Marina Duarte).

### CC-01 · Cedentes e nosso número

**Objetivo.** O Core mantém os cedentes (beneficiários) de cada conta e dá a cada boleto um nosso número que nunca se repete.

**Relação:** **completa** `RC-09` e `SDD-07 CB-01, CB-02, 3.1, 4.4`; cria as rotas de cedente da retaguarda (hoje "não existe", SDD-07 4.4). Links: [RC-09](../regras/cobranca.md), [CB-01/CB-02](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 pré-condição 3](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC01-01.** Só se emite em cedente `ativo` da própria conta (CB-01).
- **RN-CC01-02.** Nosso número tem 10 dígitos, é gerado pelo Core, único por cedente e **nunca reutilizado**, nem após cancelamento ou recusa (RC-09, CB-02).
- **RN-CC01-03.** Esgotado o número (acima de 9.999.999.999), o Core recusa a emissão naquele cedente (CB-02).
- **RN-CC01-04.** O código do cedente é único no parceiro (SDD-07 4.4).
- **RN-CC01-05.** Criar e desativar cedente é ação da retaguarda (papel Operador Sinergia), com `X-Motivo` quando houver leitura de dado de cliente (SDD-07 2.3).

**Critérios.**

1. _Sucesso._ **D** conta ativa e cedente ativo "Faturamento principal" da Atlas Comércio; **Q** o Core emite um boleto; **E** o boleto recebe o nosso número seguinte, com 10 dígitos, e esse número fica registrado como usado.
2. _Sucesso._ **D** um boleto cancelado com nosso número 0000000007; **Q** outro boleto é emitido no mesmo cedente; **E** o novo não recebe 0000000007.
3. _Recusa._ **D** cedente desativado; **Q** chega pedido de emissão nele; **E** o Core responde `422 cedente_inativo`, "Este cedente não está ativo.", e nada é gravado.
4. _Recusa._ **D** cedente de outra conta ou de outro parceiro; **Q** o pedido o usa; **E** `404 cedente_inexistente`, igual ao de um id inventado.
5. _Recusa._ **D** cedente com nosso número em 9.999.999.999; **Q** o pedido chega; **E** `422 nosso_numero_esgotado` e nada é gravado.
6. _Recusa._ **D** código de cedente já usado no parceiro; **Q** a retaguarda cria outro com o mesmo código; **E** `409 codigo_cedente_em_uso`.

**Dependências para começar.** Conta existente e `ativa` (sob o Fluxo B, só após aprovação do pedido); fundação do Core (SDD-00 F0 a F2) e sessão/permissões (SDD-01, SDD-02). **Para aceitar.** Teste de duas emissões simultâneas no mesmo cedente sem número repetido; semente de demonstração com um cedente por conta.

**Decisões pendentes.** D7-03 (quem cria cedente e se passa por workflow): **recomendo** Sinergia cria no Onboarding e em Gestão de contas, sem workflow, e a conta nova ganha um cedente com o nome da empresa. D7-05 (esgotamento): **recomendo** recusar e a retaguarda cria outro cedente. A-04 (formato real do nosso número no convênio): depende do banco, pendente.

---

### CC-02 · Pagadores e grupos

**Objetivo.** O Core guarda os pagadores da conta (com histórico de versões) e os grupos, para a emissão e a consulta.

**Relação:** **completa** `H8.6`, `RC-05` e `SDD-07 CB-09, 3.3, 3.4, 4.2`. Links: [H8.6](../epicos/E08-cobranca.md), [RC-05](../regras/cobranca.md), [CB-09](../../arquitetura/sdd/SDD-07-cobranca.md).

**Regras.**

- **RN-CC02-01.** Pagador exige CPF ou CNPJ com dígito verificador válido, nome, e-mail, CEP e endereço (RC-05).
- **RN-CC02-02.** Editar pagador cria nova versão; o boleto já emitido guarda a **fotografia** do pagador e não muda (CB-09).
- **RN-CC02-03.** Documento repetido na mesma conta é permitido (filiais, contatos diferentes); o Core não impede (D7-09).
- **RN-CC02-04.** Nome de grupo é único na conta; um grupo recebe de 1 a 100 pagadores por chamada (SDD-07 4.2).
- **RN-CC02-05.** Listar pagadores devolve até 100, com busca por nome ou documento.

**Critérios.**

1. _Sucesso._ **D** usuário com `cobranca.gestao.incluir`; **Q** salva Nova Rota Transportes (CNPJ válido, e-mail, CEP, endereço); **E** `201` com o pagador na versão 1.
2. _Sucesso._ **D** boleto já emitido para Nova Rota; **Q** o endereço do pagador é alterado; **E** o pagador ganha versão 2 e o boleto antigo continua com o endereço antigo.
3. _Recusa._ **D** CNPJ com dígito inválido; **Q** o pedido chega; **E** `400 entrada_invalida` com `detalhes` do campo, sem eco do valor (a mensagem "Confira o CPF ou CNPJ." é a de RC-41).
4. _Recusa._ **D** grupo "Clientes SP" já existe; **Q** é criado de novo; **E** `409 grupo_existente`.
5. _Recusa (fora da fase 1, D1)._ **D** usuário só com `cobranca.emissao.incluir`; **Q** tenta salvar pagador pela rota de pagadores; **E** `403 sem_permissao` (nota: a emissão grava o pagador pela opção "salvar" do próprio pedido, CC-03).
6. _Recusa._ **D** pagador de outra conta; **Q** é consultado ou editado; **E** `404 pagador_inexistente`.

**Dependências para começar.** CC-01 (conta), SDD-02 (permissões). **Para aceitar.** Paridade das validações com `novoPagadorSchema` e `documentoPagadorValido`.

**Decisões pendentes.** D7-09: **recomendo** permitir documento repetido. Retenção do dado do pagador (D-08): ver pergunta 11.

---

### CC-03 · Emitir boletos (simples, parcelado, recorrente)

**Objetivo.** O Core recebe um pedido de emissão, valida tudo antes de gravar e devolve os boletos, de forma idempotente.

**Relação:** **corrige** `RC-07/RC-08` (Core rejeita vencimento em dia não útil; a regra do PO propõe rejeitar e decisão do Tide de 23/12/2026: aceitar e pagar no próximo dia útil, ver 5.3) e **completa** `RC-05, RC-06, RC-13, RC-14, RC-15` com `SDD-07 CB-05 a CB-13, 6.2`. Também **corrige** a RC-12 ("boleto recusado não nasce"): ver CC-05. Links: [RC-05 a RC-15](../regras/cobranca.md), [CB-05 a CB-13](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 fluxo 1.1](../casos-de-uso/uc-07-cobranca.md), [H8.2](../epicos/E08-cobranca.md).

**Regras.**

- **RN-CC03-01.** Valor de cada boleto: de R$ 1,00 (100 centavos) a R$ 99.999.999,99; o limite do parceiro, quando menor, vale (RC-06, CB-05).
- **RN-CC03-02.** _(Decisão do Tide, 23/12/2026, muda RC-07, RC-08 e CB-06.)_ Vencimento em **dia não útil** (sábado, domingo ou feriado nacional da base de feriados) é **aceito**: o boleto guarda a data digitada como vencimento, é **pago no próximo dia útil sem encargo** (nem multa nem juros) e só depois disso passam a contar os encargos (RN-CC06-02, RN-CC06-05). Não há mais a recusa "Escolha um dia útil." na emissão. Vencimento anterior a hoje continua recusado (CB-07, recomendação do arquiteto, D7-15).
- **RN-CC03-12.** _(Decisão do Tide, 23/12/2026.)_ **Só feriado nacional** entra na base no início. **Feriado local (estadual ou municipal) não bloqueia nem prorroga:** se o parceiro tiver feriado local cadastrado no vencimento, a resposta traz um **aviso** (campo de avisos, sem recusa) e o boleto segue como em dia útil; texto proposto, a confirmar com o design: "O vencimento cai em feriado local. O pagamento não é prorrogado." Feriado local como prorrogação fica para depois, com decisão própria.
- **RN-CC03-03.** Com desconto maior que 0, a data do desconto é obrigatória e não posterior ao vencimento; senão "Informe uma data de desconto até o vencimento." (RC-18, CB-08).
- **RN-CC03-04.** Juros de 0 a 1% ao mês; multa de 0 a 2%; desconto de 0 a 99% (RC-16, RC-17, RC-18). Casas decimais dos percentuais: D7-08.
- **RN-CC03-05.** Tipos: simples (exatamente 1), parcelado e recorrente (de 2 a 120, vencimentos todos diferentes, numerados de 1 a N pelo Core) (RC-14, CB-10).
- **RN-CC03-06.** Emissão **tudo ou nada**: um boleto inválido recusa o pedido inteiro e nenhum nosso número é gasto (CB-11).
- **RN-CC03-07.** O boleto guarda a fotografia do pagador (CB-09); com "salvar pagador", grava o cadastro na mesma transação.
- **RN-CC03-08.** Conta tem de estar `ativa`; emitir não move dinheiro nem exige saldo (CB-13).
- **RN-CC03-09.** Idempotência: o mesmo `solicitacaoId` (ou `Idempotency-Key`) devolve os mesmos boletos, sem criar outros; se vierem os dois, têm de ser iguais (RC-13, SDD-07 4.2, 6.2).
- **RN-CC03-10.** Produto `cobranca` desligado no parceiro: `403 produto_indisponivel`.
- **RN-CC03-11.** Cancelar uma série cancela só os boletos não pagos (RC-15; ver CC-08).

**Critérios.**

1. _Sucesso._ **D** Atlas Comércio, conta ativa, cedente ativo, pagador Nova Rota, R$ 1.250,00, vencimento 15/01/2027 (dia útil), juros 1%, multa 2%; **Q** emite; **E** `201` com 1 boleto de 125000 centavos, nosso número, linha digitável e código de barras.
2. _Sucesso._ **D** pedido parcelado do Ateliê Verde com 3 parcelas de R$ 400,00 em 10/02, 10/03 e 10/04/2027; **Q** emite; **E** 3 boletos numerados 1/3, 2/3, 3/3, cada um com nosso número próprio.
3. _Sucesso (idempotência)._ **D** o mesmo `solicitacaoId` já foi emitido; **Q** o pedido se repete; **E** volta o mesmo conjunto de boletos (mesmos ids e nossos números) marcado como repetição, sem novo número gasto.
4. _Sucesso (dia não útil)._ **D** Atlas Comércio, pagador Nova Rota, R$ 1.250,00, vencimento sábado 16/01/2027; **Q** emite; **E** `201`, boleto com vencimento 16/01/2027, pagável sem encargo até segunda 18/01/2027, sem aviso e sem recusa.
5. _Recusa._ **D** desconto de 5% sem data, ou com data depois do vencimento; **Q** emite; **E** `422 desconto_invalido`.
6. _Recusa._ **D** parcelado com duas parcelas no mesmo vencimento, ou 121 boletos, ou "simples" com 2; **Q** emite; **E** `422 serie_invalida` e nada gravado.
7. _Recusa (tudo ou nada)._ **D** pedido com 3 boletos em que o 2º tem valor R$ 0,50; **Q** emite; **E** o pedido todo é recusado, nenhum nosso número é consumido e o erro aponta o boleto.
8. _Recusa._ **D** conta bloqueada ou encerrada; **Q** emite; **E** `422 conta_indisponivel`.
9. _Recusa._ **D** `solicitacaoId` diferente da `Idempotency-Key` no mesmo pedido; **Q** emite; **E** `400 entrada_invalida`.
10. _Recusa (fora da fase 1, D1)._ **D** usuário sem `cobranca.emissao.incluir`; **Q** emite; **E** `403 sem_permissao` e a tentativa é registrada (RN-38 do E14).
11. _Sucesso (feriado nacional)._ **D** vencimento em feriado nacional da base (ex.: sexta 01/01/2027); **Q** emite; **E** `201`, boleto aceito, pagável sem encargo até o próximo dia útil (segunda 04/01/2027).
12. _Sucesso com aviso (feriado local)._ **D** o parceiro cadastrou feriado local em 20/01/2027 (quarta); **Q** emite com vencimento nessa data; **E** `201` com o aviso de feriado local, sem prorrogação: pago em 21/01 já tem encargo.
13. _Recusa (passado)._ **D** vencimento anterior a hoje; **Q** emite; **E** `422 vencimento_invalido` e nada gravado (a recusa por dia não útil deixou de existir, a do passado fica).

**Dependências para começar.** CC-01, CC-02, CC-04 e CC-05 (a emissão grava o boleto "em registro"); tabela de feriados (D7-04); configuração do parceiro (limite, produto ligado). **Para aceitar.** Teste de repetição e de concorrência na mesma chave; teste de "tudo ou nada" sem nosso número gasto.

**Decisões do Tide (23/12/2026).** Dia não útil (D-03/A-03/D7-04), antiga pergunta 4: **aceitar e pagar no próximo dia útil, sem encargo**; só feriado nacional no início; feriado local só avisa (RN-CC03-02, RN-CC03-12, critérios 4, 11 e 12). Muda RC-07, RC-08 e CB-06: o SDD-07 e `regras/cobranca.md` têm de ser atualizados pelos donos (fora deste arquivo). A tabela de feriados (D7-04) continua dependência.

**Decisões pendentes.** D7-15 (vencimento no passado e prazo máximo): **recomendo** recusar anterior a hoje, sem prazo máximo até o banco definir. D7-08: **recomendo** limitar a 2 casas decimais. A-06 (recorrência: antecedência e ciclos): sem decisão, pendente. A-02 (limite por beneficiário): pendente.

---

### CC-04 · Linha digitável e código de barras

**Objetivo.** O Core gera e guarda a linha digitável (47 dígitos) e o código de barras (44 dígitos) de cada boleto, a partir dos mesmos dados.

**Relação:** **completa** `RC-10, RC-11` com `SDD-07 CB-03, CB-04`. Links: [RC-10, RC-11](../regras/cobranca.md), [CB-03, CB-04](../../arquitetura/sdd/SDD-07-cobranca.md).

**Regras.**

- **RN-CC04-01.** As duas representações saem da mesma função e dos mesmos dados: banco, moeda, fator de vencimento, valor, campo livre (RC-10, CB-03).
- **RN-CC04-02.** Linha digitável com 47 dígitos e código de barras com 44, com dígitos verificadores nos formatos do padrão Febraban (CB-03).
- **RN-CC04-03.** O fator de vencimento segue a regra vigente de reinício (CB-04); o texto da regra é **verificar** (RC-11).
- **RN-CC04-04.** O campo livre desta versão é de **simulação**; o formato real é do convênio (A-04, D7-01).

**Critérios.**

1. _Sucesso._ **D** boleto emitido; **Q** o boleto é lido; **E** linha digitável tem 47 dígitos, código de barras tem 44, e a linha corresponde ao código.
2. _Sucesso (paridade)._ **D** dados de teste do que o portal gera hoje (`gerarCodigoBoleto`); **Q** o Core gera para os mesmos dados; **E** o resultado é idêntico (teste de paridade, TC-21 do SDD-07).
3. _Sucesso._ **D** vencimento a partir de 22/02/2025; **Q** o fator é calculado; **E** segue a regra de reinício de CB-04.
4. _Recusa._ **D** valor acima do limite do campo (acima de 9.999.999.999 centavos); **Q** o pedido chega; **E** recusado na emissão (CC-03), nunca gera código truncado.

**Dependências para começar.** `configuracao.banco.codigo` do parceiro. **Para aceitar.** Teste de paridade com o gerador atual do portal. **Pendente de integração real:** composição do campo livre e do fator de vencimento pelo manual (A-04, RC-11).

**Decisões pendentes.** Fator de vencimento (RC-11, "verificar"): **recomendo** conferir o comunicado da Febraban antes de fechar o aceite; até lá vale CB-04.

---

### CC-05 · Registrar o boleto (registradora simulada)

**Objetivo.** O boleto só vira "a vencer" depois que a registradora aceita o registro; recusa e indisponibilidade têm tratamento definido.

**Relação:** **corrige** `RC-12` (diz "o boleto não nasce"; o SDD-07 guarda com situação `recusado`, V7/D7-19) e **completa** `RC-02` com `SDD-07 CB-12 a CB-19, 4.6`. Links: [RC-02, RC-12](../regras/cobranca.md), [CB-12 a CB-19, V7, D7-19](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 E7, E22](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC05-01.** Todo boleto nasce `em_registro` e só vira `aberto` com o aceite da registradora (RC-12, CB-12, CB-16).
- **RN-CC05-02.** A registradora é uma **porta trocável**; nesta versão, a implementação é simulada (SDD-07 4.6).
- **RN-CC05-03.** Aceito: evento `registrado` e a tarifa de emissão é cobrada **neste momento** (CB-16, serviço `boleto-emitido`). **Fora das ondas 1 e 2 (D6, T-C1):** sem tarifário no Core, a tarifa **não é lançada**; esta parte só entra depois do tarifário (P178) e da pergunta 10. O evento `registrado` vale já.
- **RN-CC05-04.** Recusado: situação `recusado` com o motivo; **sem tarifa**; fora da lista padrão e das contagens; não aceita instrução nem pagamento (CB-17).
- **RN-CC05-05.** Registradora fora do ar: o boleto fica `em_registro` e o Core tenta de novo em 1, 5, 15 e 60 minutos e depois a cada hora; passadas 24 h abre pendência `registro_sem_resposta` para a retaguarda, e continua tentando (CB-18).
- **RN-CC05-06.** Recusa de registro **não é erro HTTP**: o boleto volta com `situacao = recusado` e `motivoRecusa` (SDD-07 seção 7).
- **RN-CC05-07.** Se o registro de uma **alteração** (prorrogar, abater, trocar cedente) for recusado, a nova versão não vale e volta a anterior, com evento `instrucao_falhou` (CB-19).

**Critérios.**

1. _Sucesso._ **D** boleto recém-emitido e registradora simulada que aceita; **Q** o envio é processado; **E** a situação passa a `aberto`, há evento `registrado`. _(A tarifa de emissão lançada fica fora das ondas 1 e 2, D6: verificar só depois do tarifário.)_
2. _Recusa._ **D** registradora responde recusa com motivo; **Q** o envio é processado; **E** situação `recusado` com o motivo, nenhuma tarifa, e o nosso número continua gasto.
3. _Recusa._ **D** boleto `recusado`; **Q** chega instrução ou pagamento; **E** instrução devolve `422 acao_indisponivel`; pagamento real vira pendência (CC-14).
4. _Recusa (indisponível)._ **D** registradora sem resposta; **Q** passam 24 h; **E** o boleto continua `em_registro`, abre-se pendência `registro_sem_resposta` e o envio segue tentando.
5. _Sucesso (reprocesso)._ **D** o processo cai no meio do envio; **Q** a reserva vence e o envio é retomado; **E** não há registro duplicado: a registradora recebe o id do envio como chave de idempotência.
6. _Sucesso._ **D** alteração recusada pela registradora; **Q** a resposta chega; **E** o boleto volta à versão anterior de registro e o histórico traz o motivo.

**Dependências para começar.** CC-03, CC-04; cobrador de tarifas (SDD-03 C-17/C-18); tabela de envios. **Para aceitar.** Registradora simulada capaz de aceitar, recusar e falhar sob comando de teste. **Pendente de integração real:** tudo que diz respeito a códigos de recusa, mensagens e prazos da Núclea (A-01, A-05); a tarefa de registro tem de funcionar com a registradora real sem mudar o resto do Core.

**Decisões pendentes.** D7-19 (guardar o recusado × "não nasce"): **recomendo** manter o SDD (guardar com situação `recusado`, fora da lista padrão), porque o nosso número já foi gasto e nada se apaga; **pergunta 7** porque quebra o `statusBoletoSchema` do portal. D7-01: ver CC-19.

---

### CC-06 · Calcular o valor a pagar (encargos)

**Objetivo.** O Core calcula o valor a pagar de um boleto numa data e o devolve em toda leitura, de modo que nenhum consumidor recalcule.

**Relação:** **corrige** o simulado do portal (arredonda o percentual somado, V3) para a `RC-21` (arredonda cada encargo) e **completa** `RC-16 a RC-19` com `SDD-07 CB-20 a CB-22`. Links: [RC-16 a RC-21](../regras/cobranca.md), [CB-20 a CB-22, V3](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 N10](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC06-01.** Até a data do desconto (inclusive): valor − desconto (RC-18).
- **RN-CC06-02.** Até o vencimento efetivo: valor cheio. Vencimento efetivo = a data digitada se for dia útil; se cair em dia não útil, o **próximo dia útil** (decisão do Tide, 23/12/2026; RN-CC03-02). Os encargos contam só a partir do dia seguinte ao vencimento efetivo.
- **RN-CC06-03.** Depois do vencimento: valor + multa (uma vez, percentual sobre o valor) + juros por dia corrido, proporcional (pro rata), sem juros compostos (RC-16, RC-17, CB-20, CB-22).
- **RN-CC06-04.** Cada encargo é arredondado em centavos e o total é a soma dos valores já arredondados (RC-21).
- **RN-CC06-05.** Feriado criado depois da emissão: os encargos contam a partir do próximo dia útil (CB-20).
- **RN-CC06-06.** O valor usado na liquidação é o da **data do pagamento**, não a da chegada da baixa (UC-07, borda 5).
- **RN-CC06-07.** Abatimento muda o valor-base (nova versão), não é encargo (CB-22).

**Exemplo (do PO).** Atlas Comércio emite a Nova Rota R$ 1.000,00, vencimento 15/01/2027, juros 1% a.m., multa 2%, desconto de 5% até 08/01/2027. Pago em 08/01: R$ 950,00. Pago em 15/01: R$ 1.000,00. Pago em 25/01 (10 dias de atraso): 1.000,00 + 20,00 + 3,33 = **R$ 1.023,33** (RC/exemplo; base de 30 dias a **verificar**, A-09).

**Critérios.**

1. _Sucesso._ **D** o boleto do exemplo; **Q** o valor é calculado para 08/01/2027; **E** 95000 centavos.
2. _Sucesso._ **D** o mesmo boleto; **Q** calculado para 15/01/2027; **E** 100000 centavos.
3. _Sucesso._ **D** o mesmo boleto; **Q** calculado para 25/01/2027; **E** 102333 centavos (100000 + 2000 de multa + 333 de juros).
4. _Sucesso._ **D** boleto sem desconto, pago antes do vencimento; **Q** calculado; **E** valor cheio, sem encargo.
5. _Recusa._ **D** pedido de emissão com juros de 1,5% a.m. ou multa de 3%; **Q** emite; **E** recusado na validação de encargos (limites de RC-16 e RC-17).
6. _Sucesso (feriado novo)._ **D** vencimento 15/01 virou feriado depois da emissão; **Q** pago no dia útil seguinte; **E** sem multa nem juros.
7. _Sucesso (vencimento em sábado)._ **D** boleto de R$ 1.000,00 com vencimento sábado 16/01/2027; **Q** calculado para segunda 18/01/2027; **E** 100000 centavos, sem encargo. Para terça 19/01/2027: 100000 + multa 2000 + 1 dia de juros (33) = 102033 centavos (base de 30 dias, a **verificar**, A-09; o dia de atraso conta depois do vencimento efetivo).

**Dependências para começar.** CC-03. **Para aceitar.** Tabela de testes de borda (véspera do desconto, dia do vencimento, dia seguinte, fim de semana).

**Decisões pendentes.** A-09 (base de 30 ou 365 dias e arredondamento): **recomendo** manter 30 dias e arredondar cada encargo (RC-21, CB-20) e confirmar com a Núclea na homologação; **pergunta 5**. A-07 (mais de uma faixa de desconto): **recomendo** uma faixa só, como o contrato atual. RC-19 (cálculo do Core × cálculo da Núclea tem de bater): só se verifica com a Núclea real.

---

### CC-07 · Acompanhar a carteira (lista, detalhe, resumo)

**Objetivo.** O Core responde a consultas de boletos com status derivado, valor atual e histórico, para quem acompanha a cobrança.

**Relação:** **completa** `RC-31, RC-45`, `H8.1` e `SDD-07 CB-21, CB-24, CB-25, 4.2`. **Corrige** a divisão de status entre o Core e quem o consome, deixada em aberto (A-14): o SDD-07 responde que o Core deriva o status. Links: [RC-31, A-14](../regras/cobranca.md), [CB-23 a CB-25](../../arquitetura/sdd/SDD-07-cobranca.md), [H8.1](../epicos/E08-cobranca.md).

**Regras.**

- **RN-CC07-01.** Situação gravada: `em_registro`, `recusado`, `aberto`, `pago`, `cancelado`. Transições: `em_registro → aberto | recusado`; `aberto → pago | cancelado`; nada sai de `pago`, `cancelado` ou `recusado` (CB-23).
- **RN-CC07-02.** Status exibido, derivado no Core na data de hoje, nesta ordem: em registro, recusado, cancelado, pago, protestado, negativado, negociado, vencido, a vencer (CB-24). Protestado, negativado e negociado vão como indicadores separados, porque coexistem com vencido (RC-31).
- **RN-CC07-03.** "Vencido" é derivado: hoje maior que o vencimento efetivo e não pago.
- **RN-CC07-04.** Toda leitura devolve `valorAtualCentavos` (CC-06) e o detalhe devolve o histórico de eventos com quem fez, quando e de onde (RC-45).
- **RN-CC07-05.** Lista paginada com filtros (status, busca, cedente, período) e contagens vindas da **mesma consulta**, em leitura consistente (CB-25). Boleto `recusado` e `em_registro` ficam fora da lista padrão e das contagens (CB-17; UC-07 borda 13).
- **RN-CC07-06.** Resumo da carteira por período e cedente.
- **RN-CC07-07.** Leitura exige `cobranca.gestao.visualizar`; quem só tem Emissão não lê lista nem detalhe (E14 RN-31, RN-37; SDD-07 2.1).

**Critérios.**

1. _Sucesso._ **D** boleto aberto com vencimento 15/01/2027; **Q** consulto em 10/01/2027 e em 20/01/2027; **E** status `a-vencer` e depois `vencido`.
2. _Sucesso._ **D** boleto vencido e protestado; **Q** é lido; **E** status `protestado` com o indicador de vencido ainda verdadeiro.
3. _Sucesso._ **D** 3 boletos `aberto` e 1 `recusado`; **Q** listo sem filtro; **E** só os 3 aparecem e as contagens somam 3; com filtro `recusado`, aparece o 1.
4. _Recusa (fora da fase 1, D1; volta com as permissões detalhadas)._ **D** usuário só com Emissão; **Q** lista ou lê o detalhe; **E** `403 sem_permissao`.
5. _Recusa._ **D** id de boleto de outra conta; **Q** lê o detalhe; **E** `404 boleto_inexistente`, igual ao de um id inventado.
6. _Recusa._ **D** ator Master de uma conta e `{conta}` de outra na rota; **Q** consulta; **E** `404 conta_inexistente`, igual ao de uma conta inventada (T-C1: na fase 1 não há `X-Sessao`, então não há `409 conta_trocada`; D1).
7. _Sucesso (vazio)._ **D** conta sem boletos; **Q** lista e resumo; **E** lista vazia e contagens zeradas, sem erro.

**Dependências para começar.** CC-03, CC-05, CC-06. **Para aceitar.** Teste de que contagens e lista batem; teste de ordem de respostas 401 → 409 → 403 → 404 → 422 (SDD-02 R-10).

**Decisões pendentes.** A-14 respondida pelo SDD-07: **recomendo** ratificar. Dois status novos (`em-registro`, `recusado`) quebram o `statusBoletoSchema` do portal: ver pergunta 7.

---

### CC-08 · Cancelar boleto (baixa operacional)

**Objetivo.** O Core cancela boletos em aberto, tirando-os de circulação antes do pagamento.

**Relação:** **completa** `RC-28, RC-30` e `SDD-07 CB-30, CB-31 (cancelar), CB-32`. Links: [RC-28, RC-30](../regras/cobranca.md), [CB-30, CB-31](../../arquitetura/sdd/SDD-07-cobranca.md), [H8.3](../epicos/E08-cobranca.md).

**Regras.**

- **RN-CC08-01.** Uma instrução vale para 1 a 120 boletos da mesma conta, todos `aberto` (CB-30).
- **RN-CC08-02.** Cancelar gera baixa operacional, situação `cancelado` e evento "Baixado e cancelado"; boleto cancelado **não volta** a "a vencer"; para cobrar de novo, emite-se outro com nosso número novo (RC-30, CB-23).
- **RN-CC08-03.** Em lote, a regra é conferida em **todos** antes de aplicar; um boleto inválido recusa o lote inteiro e o erro aponta o boleto (`ids[n]`) (CB-32).
- **RN-CC08-04.** Cancelar não passa por aprovação nesta versão e vale também para boleto protestado (CB-31, CB-33; D7-14).
- **RN-CC08-05.** Cancelar uma série cancela só os não pagos (RC-15).
- **RN-CC08-06.** Depois da baixa operacional o boleto não pode mais ser pago; a janela para o cancelamento da baixa (D+2 úteis) e o decurso de prazo dependem da Núclea (RC-28, **verificar**).

**Critérios.**

1. _Sucesso._ **D** boleto `aberto` da Atlas Comércio; **Q** `cobranca.gestao.incluir` pede cancelar; **E** `200`, situação `cancelado`, evento no histórico com quem pediu.
2. _Recusa._ **D** lote de 3 boletos em que o 2º já está `pago`; **Q** pede cancelar; **E** `422 acao_indisponivel`, "A ação só pode ser feita em boletos em aberto.", nenhum é cancelado e `detalhes` aponta `ids[1]`.
3. _Recusa._ **D** boleto `cancelado`; **Q** pede cancelar de novo; **E** `422 acao_indisponivel`.
4. _Recusa._ **D** 121 boletos no pedido; **Q** envia; **E** `400 entrada_invalida`.
5. _Recusa._ **D** boleto de outra conta no pedido; **Q** envia; **E** `404 boleto_inexistente` para o pedido inteiro.
6. _Recusa (fora da fase 1, D1)._ **D** usuário só com Emissão; **Q** pede cancelar; **E** `403 sem_permissao`, registrando a tentativa.
7. _Sucesso (idempotência)._ **D** o mesmo `solicitacaoId` da instrução; **Q** repete; **E** devolve o mesmo resultado, sem novo evento.

**Dependências para começar.** CC-05. **Para aceitar.** Teste de lote atômico e de repetição.

**Decisões pendentes.** D7-14 / D-04: se cancelar acima de certo valor deve exigir aprovação: **recomendo** manter sem aprovação agora e, na pergunta 6, decidir um teto por parceiro, por ser a ação de maior risco de fraude interna. Cancelar boleto protestado antes de "cancelar protesto" (RC-25): **recomendo** manter como hoje até haver cartório real.

---

### CC-09 · Alterar boleto: prorrogar, abater, trocar cedente

**Objetivo.** O Core altera vencimento, valor ou cedente de boletos em aberto, com versão nova de registro e histórico.

**Relação:** **corrige** `RC-22` e `RC-23` (RC-22 aceita abatimento em qualquer boleto não pago; RC-23 mantém o nosso número na troca de cedente): o SDD-07 segue o comportamento do portal (abatimento só em vencido; nosso número novo na troca, V1, V2). Links: [RC-22, RC-23](../regras/cobranca.md), [CB-31, V1, V2, D7-06, D7-07](../../arquitetura/sdd/SDD-07-cobranca.md), [H8.3, H8.4](../epicos/E08-cobranca.md).

**Regras.**

- **RN-CC09-01.** **Prorrogar:** novo vencimento maior que o atual, a partir de hoje (dia não útil é aceito, com a mesma regra de RN-CC03-02); senão "Escolha uma data após o vencimento atual e a partir de hoje." Cria versão de registro (mesmo nosso número); boleto protestado não pode (CB-31).
- **RN-CC09-02.** **Abater:** só boleto vencido; o saldo tem de ficar de pelo menos R$ 1,00; senão "O abatimento deve deixar um saldo de pelo menos R$ 1,00 no boleto vencido." O boleto fica marcado como negociado (CB-31, V2).
- **RN-CC09-03.** **Trocar cedente:** destino ativo e da **mesma conta**, boleto não protestado; gera nosso número novo no destino; troca para o mesmo cedente é ignorada sem erro (CB-31, V1).
- **RN-CC09-04.** Instrução nunca muda a conta, o valor original nem a fotografia do pagador (CB-36).
- **RN-CC09-05.** Se a alteração precisar de aprovação, vale CC-11.
- **RN-CC09-06.** Se a registradora recusar a alteração, a versão volta (CC-05, RN-CC05-07).

**Critérios.**

1. _Sucesso._ **D** boleto de R$ 1.000,00 vencido em 15/01/2027, hoje 18/01/2027 (segunda), aprovação já dada se exigida; **Q** prorroga para 22/01/2027; **E** vencimento 22/01, versão de registro nova, nosso número igual, histórico com a mudança.
2. _Recusa._ **D** o mesmo boleto; **Q** prorroga para 14/01/2027 (antes do vencimento atual); **E** `422 prorrogacao_invalida` (data). Prorrogar para sábado deixou de ser recusa: é aceito e pago no próximo dia útil, sem encargo (decisão do Tide, 23/12/2026).
3. _Sucesso._ **D** boleto vencido de R$ 1.000,00; **Q** abate R$ 200,00; **E** novo valor-base R$ 800,00, indicador negociado, versão nova.
4. _Recusa._ **D** boleto vencido de R$ 1.000,00; **Q** abate R$ 999,50; **E** `422 abatimento_invalido`.
5. _Recusa._ **D** boleto ainda a vencer; **Q** abate; **E** `422 abatimento_invalido` (regra do portal, V2).
6. _Recusa._ **D** cedente de destino desativado; **Q** troca; **E** `422 cedente_inativo`; destino de outra conta: `404 cedente_inexistente`.
7. _Recusa._ **D** boleto protestado; **Q** prorroga ou troca de cedente; **E** `422 acao_indisponivel`.
8. _Recusa._ **D** a registradora recusa a nova versão; **Q** a resposta chega; **E** o boleto volta à versão anterior e o histórico mostra o motivo.

**Dependências para começar.** CC-05, CC-06; para os casos com aprovação, CC-11. **Para aceitar.** Testes com o relógio contábil fixo. **Pendente de integração real:** o que a Núclea aceita em cada situação do boleto (A-10).

**Decisões pendentes.** D7-06 / D-06 (troca de cedente mantém ou gera nosso número): **recomendo** gerar novo, pois o campo livre leva o código do cedente; **pergunta 8**. D7-07 (abatimento só em vencido): **recomendo** manter o comportamento do portal até o PO fechar o fluxo de negociação (RC-32). D7-18 (conceder desconto e alterar encargos como instrução): **recomendo** deixar fora desta versão.

---

### CC-10 · Protestar e negativar

**Objetivo.** O Core registra a instrução de protesto ou de negativação de boleto vencido, com os prazos mínimos, e mantém o estado resultante.

**Relação:** **completa** `RC-24, RC-25, RC-26` e `SDD-07 CB-31` (protestar, negativar) e `H8.4`. A integração real com cartório e bureau **cria** dependência nova (SDD próprio, fora). Links: [RC-24 a RC-26](../regras/cobranca.md), [CB-31, D7-02](../../arquitetura/sdd/SDD-07-cobranca.md), [H8.4](../epicos/E08-cobranca.md).

**Regras.**

- **RN-CC10-01.** **Protestar:** só boleto vencido, não protestado, com pelo menos N dias corridos de atraso, N vindo da configuração do parceiro (hoje 5 no portal); senão "O protesto está disponível após N dias de atraso." (RC-24, CB-31).
- **RN-CC10-02.** **Negativar:** só boleto vencido e ainda não negativado; senão "Selecione um boleto vencido que ainda não foi negativado." (CB-31).
- **RN-CC10-03.** Boleto protestado só é baixado por pagamento (com custas) ou por cancelamento do protesto (RC-25, **verificar**); nesta versão, ver D7-14.
- **RN-CC10-04.** Protesto segue a Lei 9.492/1997 e a lei da UF; negativação exige aviso prévio ao pagador (CDC art. 43 §2º, Súmula 359 do STJ, para consumidor). **Verificar** (não relido no texto). Na simulação, o Core só marca `protestado` ou `negativado` no aceite e **não** faz o aviso prévio, que é do bureau real (D7-02).
- **RN-CC10-05.** Protesto e negativação são ações próprias de permissão e, quando a política pedir, de aprovação (RC-44; CC-11).
- **RN-CC10-06.** _(Decisão do Tide, 22/12.)_ No início, protesto e negativação valem **só para pagador pessoa física** (CPF). Boleto cujo pagador é pessoa jurídica (CNPJ) é recusado nas duas ações com `422 acao_indisponivel`; a liberação para PJ é decisão futura do Tide, depois de parecer jurídico. O erro não ecoa o documento do pagador.

**Critérios.**

1. _Sucesso._ **D** boleto vencido há 7 dias, prazo mínimo 5; **Q** pede protestar; **E** instrução aplicada (ou enviada à aprovação, CC-11), indicador `protestado` após o aceite, evento no histórico.
2. _Recusa._ **D** boleto vencido há 3 dias; **Q** pede protestar; **E** `422 protesto_antecipado`, "O protesto está disponível após 5 dias de atraso."
3. _Recusa._ **D** boleto ainda a vencer, ou já negativado; **Q** pede negativar; **E** `422 negativacao_invalida`.
4. _Sucesso._ **D** boleto vencido e negativado que é pago; **Q** a baixa chega; **E** o boleto vira `pago` (liquidação, CC-13); o pedido de retirada da negativação é da integração real (pendente).
5. _Recusa._ **D** boleto `cancelado` ou `pago`; **Q** pede protestar; **E** `422 acao_indisponivel`.
6. _Recusa (fora da fase 1, D1)._ **D** usuário sem `cobranca.gestao.incluir`; **Q** pede protestar; **E** `403 sem_permissao`.
7. _Sucesso (PF)._ **D** boleto vencido há 7 dias cujo pagador é pessoa física (Helena Prado, CPF); **Q** pede protestar ou negativar; **E** segue os critérios 1 e 3.
8. _Recusa (PJ)._ **D** boleto vencido há 7 dias cujo pagador é pessoa jurídica (Nova Rota Transportes, CNPJ); **Q** pede protestar ou negativar; **E** `422 acao_indisponivel`, nada muda no boleto e a tentativa fica no histórico.

**Dependências para começar.** CC-05, CC-09/CC-11. **Para aceitar.** Prazo de protesto vindo da configuração do parceiro, não fixo no código. **Pendente de integração real:** convênio e custas do protesto (A-11); bureau, prazo de aviso e retirada em até 5 dias úteis após o pagamento (A-12, **verificar**).

**Decisões do Tide (22/12).** D-05/A-12: protesto e negativação **só para pessoa física** no início (RN-CC10-06); PJ depois de parecer jurídico. **Pendente:** A-11 (prazo mínimo após o vencimento e custas): sem decisão, fica com o convênio; **pergunta 9** (só a parte de prazo e custas).

---

### CC-11 · Instruções sujeitas a aprovação

**Objetivo.** Quando a política exigir, a instrução fica pendente de uma segunda pessoa; o boleto só muda depois da decisão.

**Relação:** **completa** `RC-44`, E14 RN-35/RN-38 e `SDD-07 CB-33 a CB-35`; depende do motor de aprovações do SDD-04, que está fora deste documento. Links: [RC-44](../regras/cobranca.md), [CB-33 a CB-35, D7-17](../../arquitetura/sdd/SDD-07-cobranca.md), [anexos: matriz e E14](C:\orquestracao-agentes\fila\anexos\), [UC-07 2.2](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC11-01.** Precisam de aprovação (comportamento do portal): prorrogar, abater, protestar, negativar e trocar cedente, quando quem pede é Operador, ou Master com valor total acima da própria alçada. Cancelar não passa por aprovação (CB-33).
- **RN-CC11-02.** A política fica numa função única, para mudar quando o Tide decidir a alçada (A-21, D7-17).
- **RN-CC11-03.** Indo para aprovação: a instrução fica `aguardando_aprovacao`, o boleto **não muda** e fica travado para outra instrução; segunda instrução pendente no mesmo boleto é recusada (CB-34). Resposta `202` com `aprovacaoId`; repetir a mesma chave devolve o mesmo `202`.
- **RN-CC11-04.** Ninguém aprova o que iniciou; o servidor recusa o que a matriz não libera e registra a tentativa (E14 RN-38).
- **RN-CC11-05.** Reprovada: boleto intacto. Aprovada: o Core **confere de novo** cada boleto; o que passa é aplicado, o que não passa vira "Instrução aprovada. Boleto indisponível para a ação." e a instrução fica `aplicada_em_parte` ou `falhou` (CB-35). O lote pode ficar em parte de propósito: uma aprovação não desfaz pagamento.

**Critérios.**

1. _Sucesso._ **D** Operador com Gestão pede abater um boleto vencido; **Q** a instrução é enviada; **E** `202` com `aprovacaoId`, boleto sem mudança, evento `instrucao_pendente`.
2. _Sucesso._ **D** instrução pendente e aprovador diferente de quem pediu, com alçada; **Q** aprova; **E** o Core reconfere, aplica e registra `aplicada`.
3. _Recusa._ **D** instrução pendente; **Q** o mesmo usuário que pediu tenta aprovar; **E** recusado e tentativa registrada.
4. _Recusa._ **D** boleto com instrução pendente; **Q** nova instrução no mesmo boleto; **E** `409 instrucao_pendente`, "Este boleto já tem uma instrução aguardando aprovação."
5. _Sucesso (reprova)._ **D** instrução pendente; **Q** é reprovada; **E** boleto intacto e evento `instrucao_reprovada`.
6. _Recusa (mudou o mundo)._ **D** instrução aprovada, mas o boleto foi pago nesse meio tempo; **Q** o Core reconfere; **E** o item vira `falhou`, o pagamento não é desfeito, o histórico traz "Instrução aprovada. Boleto indisponível para a ação."
7. _Recusa._ **D** aprovador sem `cobranca.gestao.aprovar` ou fora da alçada; **Q** aprova; **E** `403 sem_permissao`.

**Dependências para começar.** SDD-04 (motor de aprovações: `enfileirar` e `decidirInstrucao`), SDD-02 (`podeAprovar`, alçada); até o SDD-04 existir, uma fila mínima atrás da mesma interface (SDD-07 10.2, CB2). **Para aceitar.** Teste de lote em parte e de segunda instrução concorrente.

**Decisões pendentes.** A-21/D-04/D7-17 (alçada de protesto e negativação, cancelar com aprovação acima de valor): **recomendo** manter a política de hoje e abrir a pergunta 6.

---

### CC-12 · Registrar o envio do boleto por e-mail

**Objetivo.** O Core registra que o boleto foi enviado ao pagador e pede o envio ao módulo de notificações.

**Relação:** **completa** `SDD-07 CB-27` e a matriz de permissões 5.5. O envio do e-mail em si e o PDF ficam fora do Core de cobrança. Links: [CB-27](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 passo 9](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC12-01.** Grava o evento `enviado` em cada boleto e pede o envio às notificações.
- **RN-CC12-02.** Com `cobranca.gestao.incluir`, qualquer boleto `aberto` da conta. Só com Emissão: só os boletos que o **mesmo vínculo** emitiu **na sessão atual**; outro boleto, `403 sem_permissao`.
- **RN-CC12-03.** Boleto `recusado` ou `em_registro` é ignorado e não conta em `enviados`.
- **RN-CC12-04.** Pedido de 1 a 120 ids.

**Critérios.**

1. _Sucesso._ **D** usuária com Emissão emitiu 2 boletos agora; **Q** envia os 2; **E** `200` com `enviados: 2` e eventos `enviado`.
2. _Recusa (fora da fase 1, D1)._ **D** a mesma usuária; **Q** tenta enviar um boleto emitido por outra pessoa ou em outra sessão; **E** `403 sem_permissao`.
3. _Sucesso._ **D** pedido com 2 boletos abertos e 1 `recusado` (usuário de Gestão); **Q** envia; **E** `enviados: 2`.
4. _Recusa._ **D** id inexistente ou de outra conta; **Q** envia; **E** `404 boleto_inexistente`.
5. _Recusa._ **D** lista vazia ou com 121 ids; **Q** envia; **E** `400 entrada_invalida`.

**Dependências para começar.** CC-05; módulo de notificações (fora). **Para aceitar.** Teste do critério de sessão da Emissão. **Decisões pendentes:** nenhuma específica.

---

### CC-13 · Baixa efetiva e liquidação

**Objetivo.** Quando o pagamento chega, o Core credita o valor pago na conta do beneficiário, lança a tarifa em linha separada (a tarifa fica fora das ondas 1 e 2, D6; só depois do tarifário) e encerra o boleto como pago, sem repetir o processamento.

**Relação:** **completa** `RC-29, RC-33, RC-34` e `SDD-07 CB-40, CB-41, CB-47`; **corrige** o `compensar` de hoje do Core, que lança só na conta do cliente, sem contrapartida (SDD-07 10.1). Links: [RC-29, RC-33, RC-34](../regras/cobranca.md), [CB-40, CB-41, CB-47, 10.1](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 fluxo 1.1 passos 10 e 11](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC13-01.** Só a baixa efetiva encerra o boleto como pago (RC-29).
- **RN-CC13-02.** A baixa localiza o boleto pelo par (cedente, nosso número) ou pelo código de barras, em **qualquer versão** de registro (CB-40, CB-47).
- **RN-CC13-03.** A baixa é **idempotente** por (parceiro, origem, id externo): a mesma baixa recebida duas vezes é processada uma vez (CB-40).
- **RN-CC13-04.** Boleto `aberto`: credita-se o **valor pago** (não o esperado) em partidas dobradas contra a conta interna de cobrança do parceiro; lançamento do canal Cobrança, tipo "Boleto compensado", com o pagador como contraparte e a descrição "Boleto <nosso número>" (RC-34, CB-41).
- **RN-CC13-05.** _(Fora das ondas 1 e 2, D6, T-C1: a baixa credita o valor pago e **não lança tarifa** até o tarifário, P178, e a pergunta 10.)_ A tarifa de cobrança sai em lançamento **separado** (duas linhas no extrato) (RC-34, CB-41). _(Decisão do Tide, 22/12.)_ **O parceiro define o valor da tarifa de cobrança por serviço; o banco define só o piso.** O Core recusa configurar tarifa abaixo do piso do banco. Não há valor fixo no Core.
- **RN-CC13-06.** O boleto passa a `pago` com data, valor pago e a baixa que o encerrou; evento `pago` (CB-41).
- **RN-CC13-07.** O valor esperado é o da **versão vigente** na data do pagamento; pagar pela linha de versão antiga vale como pagamento (CB-47).
- **RN-CC13-08.** Se o boleto veio de link, aplica-se também CC-17.
- **RN-CC13-09.** Data de crédito por canal (D0, D+1): fora de escopo até A-15 ser respondida.

**Exemplo.** Marina Duarte (Nova Rota Transportes) paga em 25/01/2027 o boleto do exemplo de CC-06: o Core credita R$ 1.023,33 à Atlas Comércio, e o boleto vira `pago`; a tarifa (valor por A-16, em linha separada) só entra depois do tarifário (D6).

**Critérios.**

1. _Sucesso._ **D** boleto `aberto` esperado em 102333 centavos e baixa efetiva de 102333; **Q** `receberBaixa` é executado; **E** conta da Atlas creditada em 102333, conta interna debitada no mesmo valor, boleto `pago`, evento `pago`; a tarifa em lançamento à parte fica fora das ondas 1 e 2 (D6), depois do tarifário.
2. _Sucesso (idempotência)._ **D** a baixa acima já processada; **Q** o mesmo `id externo` chega de novo; **E** nenhum crédito novo e nenhum erro (já tratada).
3. _Sucesso._ **D** pagamento pela linha digitável anterior à prorrogação; **Q** a baixa chega; **E** vale como pagamento do boleto, contra o valor da versão vigente.
4. _Recusa._ **D** boleto em `em_registro` ou `recusado`, ou baixa de boleto desconhecido; **Q** baixa real chega; **E** não credita e abre pendência `baixa_sem_boleto` (CC-14).
5. _Recusa._ **D** valor pago que estoura o limite seguro de inteiros; **Q** chega; **E** `422 saldo_invalido` e pendência.
6. _Recusa (consistência)._ **D** falha após creditar e antes de marcar `pago`; **Q** a transação termina; **E** nada fica pela metade: ou tudo é gravado ou nada.
7. _Sucesso (tarifa; depois do tarifário, D6)._ **D** tarifa de liquidação do parceiro Atlas configurada acima do piso do banco; **Q** a baixa é liquidada; **E** a tarifa lançada é a do parceiro, em linha separada.
8. _Recusa (piso; depois do tarifário, D6)._ **D** o parceiro tenta configurar tarifa de cobrança abaixo do piso do banco; **Q** salva; **E** recusado, sem alterar a tarifa vigente. (Rota e código de erro: a definir pelo arquiteto; não inventados aqui.)

**Dependências para começar.** CC-05, CC-06; SDD-00 (partidas dobradas, contas internas) e SDD-03 (`registrarUso` e cobrador de tarifas). **Para aceitar.** Teste de duas baixas simultâneas do mesmo boleto; teste de saldo da conta interna.

**Pendente de integração real.** A fonte da baixa efetiva é a Núclea (arquivo ou mensagem, leiaute MAPX, RC-29, A-01, A-13, A-15): nesta versão só chega por simulação (CC-16). O volume real pode exigir processamento em lote por conta (SDD-07 6.1, "gargalo").

**Decisões do Tide (22/12).** A-16: o parceiro define a tarifa por serviço e o banco fixa só o piso (RN-CC13-05). **Pendente:** A-15 (data de crédito por canal); e se a emissão é grátis com tarifa só na liquidação (D-10, sugestão do PO, **não decidida**) e o valor do piso: **pergunta 10**.

---

### CC-14 · Pagamentos fora do esperado e pendências

**Objetivo.** Todo pagamento que foge ao caso normal é tratado de forma previsível e vira pendência para a operação, sem correção silenciosa.

**Relação:** **completa** `RC-20, RC-35, RC-36` e `SDD-07 CB-42 a CB-46, 4.4` (pendências da retaguarda); resolve na prática E8 a E10 do UC-07. Links: [RC-20, RC-35, RC-36, A-08](../regras/cobranca.md), [CB-42 a CB-46, D7-02](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 E8 a E10](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC14-01.** Valor pago diferente do esperado (a menor ou a maior): credita o valor pago **e** abre pendência `valor_divergente` com os dois valores (CB-42).
- **RN-CC14-02.** Boleto já pago e nova baixa efetiva: **não credita**; abre pendência `pagamento_duplicado`; a devolução ao pagador é feita pela retaguarda, fora do Core (CB-43, RC-36).
- **RN-CC14-03.** Boleto cancelado e baixa efetiva chegando (corrida): **credita**, **mantém `cancelado`** e abre pendência `pago_apos_baixa` (CB-44).
- **RN-CC14-04.** Baixa real sem boleto, ou para boleto `em_registro`/`recusado`: não credita; pendência `baixa_sem_boleto` (CB-45).
- **RN-CC14-05.** Resolver pendência exige texto de resolução e **não move dinheiro**; devolução ou ajuste usa o ajuste ou o estorno do SDD-00, e a resolução referencia a operação (SDD-07 4.4).
- **RN-CC14-06.** Pendência resolvida não é resolvida de novo (`409 pendencia_resolvida`).
- **RN-CC14-07.** Pendências são lidas e resolvidas só pela retaguarda, com ator e motivo.

**Critérios.**

1. _Sucesso._ **D** boleto esperado em 102333 e pago 100000; **Q** a baixa chega; **E** crédito de 100000, pendência `valor_divergente` com os dois valores, evento `pagamento_divergente`.
2. _Sucesso._ **D** boleto `pago`; **Q** nova baixa efetiva com outro `id externo`; **E** sem crédito, pendência `pagamento_duplicado`.
3. _Sucesso._ **D** boleto `cancelado` ontem; **Q** chega baixa efetiva; **E** crédito, situação continua `cancelado`, pendência `pago_apos_baixa`.
4. _Sucesso._ **D** baixa com nosso número que não existe; **Q** chega; **E** sem crédito, pendência `baixa_sem_boleto`.
5. _Recusa._ **D** pendência já resolvida; **Q** resolve de novo; **E** `409 pendencia_resolvida`.
6. _Recusa._ **D** consulta de pendências sem `X-Motivo` ou com token do IB; **Q** lê; **E** `400 entrada_invalida` (T-C1, D7: o mesmo `X-Motivo` de Contas, P151) ou `401`/`403`.
7. _Recusa._ **D** `id` de pendência inexistente; **Q** resolve; **E** `404 pendencia_inexistente`.

**Dependências para começar.** CC-13; ajuste e estorno do SDD-00. **Para aceitar.** Teste de cada tipo de pendência.

**Decisões pendentes.** D-09/A-08/D7-02 (aceitar a menor, a maior e após vencimento): **recomendo** creditar o que foi pago quando o boleto está aberto ou cancelado, nunca creditar duplicado, e sempre abrir pendência; permitir parcial como opção por cedente depois. Prazo e canal de devolução ao pagador: sem decisão, pendente (RC-36). Quem decide em quanto tempo no "pago após baixa": **pergunta 3**.

---

### CC-15 · Conciliação diária

**Objetivo.** Todo dia útil o Core compara boletos, baixas e créditos, e transforma toda diferença em pendência.

**Relação:** **completa** `RC-35` e `SDD-07 CB-49`. Links: [RC-35, A-17](../regras/cobranca.md), [CB-49](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 2.3](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC15-01.** Tarefa diária em dia útil, 07h no fuso do parceiro (horário do SDD-07, proposta do arquiteto): compara boletos `aberto` × baixas efetivas recebidas, e `pago` × operação de compensação de mesmo valor.
- **RN-CC15-02.** Toda diferença vira pendência do tipo `conciliacao`; **nunca** se corrige em silêncio.
- **RN-CC15-03.** Há uma só instância da tarefa por vez.
- **RN-CC15-04.** Nesta versão, só o lado interno é conferido; a lista da Núclea entra quando houver (A-17).

**Critérios.**

1. _Sucesso._ **D** boletos e créditos consistentes; **Q** a tarefa roda; **E** nenhuma pendência nova.
2. _Sucesso._ **D** boleto `pago` sem operação de compensação, ou operação sem boleto; **Q** roda; **E** abre pendência `conciliacao` descrevendo a diferença, sem alterar saldo nem boleto.
3. _Sucesso._ **D** boleto `aberto` com baixa efetiva já recebida; **Q** roda; **E** pendência `conciliacao`.
4. _Recusa._ **D** a tarefa já roda em outra instância; **Q** outra inicia; **E** a segunda não executa.
5. _Sucesso (idempotência)._ **D** a mesma diferença já tem pendência aberta; **Q** a tarefa roda de novo; **E** não abre pendência duplicada da mesma diferença. (**A confirmar com o arquiteto**: o SDD-07 não diz como evita duplicar.)

**Dependências para começar.** CC-13, CC-14. **Para aceitar.** Teste com divergência injetada. **Pendente de integração real:** arquivo, horário e leiaute da Núclea (A-17).

**Decisões pendentes.** A-17: sem decisão, pendente; **recomendo** definir na homologação com a Núclea. O critério 5 é pergunta ao arquiteto (sem custo ao Tide; pergunta 14).

---

### CC-16 · Simular pagamento (só demonstração)

**Objetivo.** Em ambiente de demonstração, permitir simular a chegada de um pagamento para demonstrar o crédito, sem confundir com dinheiro real.

**Relação:** **completa** `SDD-07 CB-48` e `UC-07 A6`; **corrige** o `compensar` simulado atual (sem partidas dobradas), que passa a chamar a mesma liquidação de CC-13. Links: [CB-48](../../arquitetura/sdd/SDD-07-cobranca.md), [UC-07 A6](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC16-01.** Só com `CORE_AMBIENTE=demo`; em outro ambiente a rota não responde (SDD-00 R-23).
- **RN-CC16-02.** Monta uma baixa de origem `simulacao` e chama a mesma liquidação de CC-13; data = a informada ou hoje; valor = o informado ou o valor atual do dia.
- **RN-CC16-03.** Boleto `em_registro` ou `recusado`: `422 acao_indisponivel`, sem baixa, sem pendência, sem crédito (a simulação é pedido de quem usa o portal, não dinheiro que chegou).
- **RN-CC16-04.** Boleto já `pago`: devolve o boleto como está (`200`), sem pendência.
- **RN-CC16-05.** Exige `cobranca.gestao.incluir` (IB) ou Operador Sinergia (retaguarda).

**Critérios.**

1. _Sucesso._ **D** ambiente `demo` e boleto `aberto`; **Q** simula pagamento sem informar valor; **E** liquida pelo valor atual do dia, igual a CC-13.
2. _Recusa._ **D** ambiente que não é `demo`; **Q** chama a rota; **E** recusado (rota indisponível), sem efeito.
3. _Recusa._ **D** boleto `em_registro`; **Q** simula; **E** `422 acao_indisponivel`, "A ação só pode ser feita em boletos em aberto.", sem baixa nem crédito.
4. _Sucesso._ **D** boleto já `pago`; **Q** simula; **E** `200` com o boleto como está e nenhum novo crédito.
5. _Recusa (fora da fase 1, D1)._ **D** usuário sem permissão; **Q** simula; **E** `403 sem_permissao`.

**Dependências para começar.** CC-13. **Para aceitar.** Prova de que, em ambiente que não é `demo`, a rota não existe. **Pendente de integração real:** nenhuma; a simulação some quando a baixa vier da Núclea.

**Decisões pendentes.** Nenhuma.

---

### CC-17 · Link de pagamento

**Objetivo.** O Core cria e desativa links de pagamento e, pela rota pública, gera para o pagador um boleto ligado ao link.

**Relação:** **completa** `RC-42, RC-43`, `H8.7` e `SDD-07 CB-55 a CB-60, 4.3`. Pix e cartão no link ficam fora (SDD-05, A-20). Links: [RC-42, RC-43](../regras/cobranca.md), [CB-55 a CB-60, D7-11 a D7-13](../../arquitetura/sdd/SDD-07-cobranca.md), [H8.7](../epicos/E08-cobranca.md), [UC-07 A4](../casos-de-uso/uc-07-cobranca.md).

**Regras.**

- **RN-CC17-01.** Criar link: validade a partir de hoje; meios sem repetição; `cartao` recusado e `pix` recusado até o SDD-05 existir; cedente padrão = o cedente ativo mais antigo da conta (CB-55).
- **RN-CC17-02.** Gerar cobrança (rota pública, sem login): o link tem de estar ativo e dentro da validade; o meio tem de estar nos meios do link; link de valor aberto exige o valor do pagador entre R$ 1,00 e R$ 99.999.999,99 (CB-56).
- **RN-CC17-03.** Meio boleto: emite **um boleto simples** pela mesma função de CC-03, com os dados do pagador **só fotografados no boleto, nunca salvos como pagador da conta**; encargos zerados; vencimento = a validade do link, nunca antes de hoje; se a validade cair em dia não útil, vale RN-CC03-02 (aceito e pago no próximo dia útil, sem encargo), em vez do antigo "dia útil anterior" (CB-57, D7-11; ajustado pela decisão do Tide de 23/12/2026).
- **RN-CC17-04.** Pago um boleto do link, o link vira `pago` e os outros boletos abertos dele recebem baixa operacional; outro boleto do mesmo link pago depois cai em pagamento fora do esperado (CC-14) (CB-58).
- **RN-CC17-05.** Desativar: só link ativo ou expirado; já pago ou desativado devolve como está. Desativar **não** cancela boletos já gerados (CB-59).
- **RN-CC17-06.** A rota pública devolve `404 link_inexistente` igual para link que não existe, de outro parceiro ou desativado (não revela); link pago ou expirado aparece com a situação. Mostra só descrição, valor, validade, meios, situação e o **nome** do cedente; nunca conta nem documento do cedente (CB-60, SDD-07 4.3).
- **RN-CC17-07.** Só os dados necessários do pagador (nome, documento, e-mail); dado de cartão nunca passa pelo Core (RC-43, LGPD, **verificar**).

**Critérios.**

1. _Sucesso._ **D** usuária de Gestão da Atlas; **Q** cria link "Mensalidade de janeiro" de R$ 400,00, validade 31/01/2027, meio boleto; **E** `201`, link ativo com id aleatório.
2. _Sucesso._ **D** link ativo; **Q** o pagador gera a cobrança com nome, documento e e-mail; **E** `201` com um boleto simples do cedente do link, e o pagador não aparece no cadastro de pagadores da conta.
3. _Recusa._ **D** link vencido, pago ou desativado; **Q** o pagador gera a cobrança; **E** `422 link_indisponivel`, "Este link não aceita mais pagamentos.", ou `404` quando desativado.
4. _Recusa._ **D** criação com meio `cartao`; **Q** cria; **E** `422 meio_indisponivel`, "Este meio de pagamento não está disponível."
5. _Recusa._ **D** validade no passado; **Q** cria; **E** `422 validade_invalida`.
6. _Recusa._ **D** link de valor aberto; **Q** o pagador informa R$ 0,50; **E** `422 valor_invalido`.
7. _Sucesso._ **D** dois boletos gerados pelo mesmo link e um é pago; **Q** a liquidação ocorre; **E** o link fica `pago` e o outro boleto aberto recebe baixa operacional.
8. _Recusa._ **D** link de outro parceiro; **Q** consulta pública; **E** `404 link_inexistente`, sem revelar o motivo.
9. _Sucesso (idempotência)._ **D** a mesma chave de geração; **Q** o pagador repete o pedido; **E** devolve a mesma cobrança. (Chaves iguais de pagadores diferentes dão `409 chave_em_uso`.)

**Dependências para começar.** CC-03, CC-13; configuração `hostLinks` do parceiro. **Para aceitar.** Teste de concorrência de duas gerações no mesmo link; confirmação de que o Core recebe e grava o IP de origem do pedido público (o limite de taxa fica fora deste documento). **Pendente de integração real:** Pix (SDD-05) e cartão (adquirente, A-20).

**Decisões pendentes.** D-07/D7-12 (Pix e cartão): **recomendo** Pix com o SDD-05 e cartão depois. D7-11 (regras que o PO não fixou: encargos zerados, vencimento = validade, desativar não cancela): **recomendo** as de CB-56 a CB-59. D7-13 (endereço público): **recomendo** subdomínio do parceiro. **Pergunta 12.**

---

### CC-18 · Isolamento, permissão e auditoria

**Objetivo.** Garantir, em toda rota de cobrança do Core, a separação entre parceiros e contas, a permissão por ação e o rastro de tudo o que muda.

**Relação:** **completa** `RC-44, RC-45`, E14 RN-05, RN-25, RN-31, RN-35, RN-37, RN-38 e `SDD-07 CB-61, CB-62, 2, 8`. Links: [RC-44, RC-45](../regras/cobranca.md), [CB-61, CB-62, seção 8](../../arquitetura/sdd/SDD-07-cobranca.md), [anexos: E14 e matriz](C:\orquestracao-agentes\fila\anexos\).

**Regras.**

- **RN-CC18-01.** Cobrança tem duas linhas: **Emissão** (só incluir) e **Gestão** (visualizar, incluir, aprovar). Quem só tem Emissão não lista nem lê boletos (E14 RN-31, RN-37).
- **RN-CC18-02.** O servidor confere a permissão em toda rota e registra a tentativa negada (E14 RN-38).
- **RN-CC18-03.** Ordem das respostas: 401, 409 `conta_trocada`, 403, 404, 422 (SDD-02 R-10). **Fase 1 (D1, T-C1):** sem `X-Sessao` não há 409; a conta da rota que não é a do Master vira `404 conta_inexistente`. O 409 volta com a sessão.
- **RN-CC18-04.** Boleto, pagador, cedente e link de outra conta ou parceiro: `404` igual ao de id inventado (CB-61).
- **RN-CC18-05.** Todo evento de boleto grava quem, quando, o que mudou e de onde, e não se edita nem apaga (RC-45).
- **RN-CC18-06.** CPF/CNPJ do pagador fica só nos lugares definidos; nunca em trilha, log técnico, pedido de operação ou na resposta guardada para repetição (que o guarda mascarado) (CB-62).
- **RN-CC18-07.** Retaguarda lê dado de cliente só com `X-Motivo`.

**Critérios.**

1. _Sucesso._ **D** usuário com a permissão da ação (na fase 1, o Master; D1); **Q** executa; **E** o evento fica no histórico com ator, data e canal.
2. _Recusa (fora da fase 1, D1)._ **D** usuário sem permissão; **Q** força a chamada; **E** `403 sem_permissao` e a tentativa registrada.
3. _Recusa._ **D** parceiro A com boleto; **Q** parceiro B pede o id; **E** `404`, indistinguível de id inventado.
4. _Recusa._ **D** retaguarda; **Q** lê boleto sem `X-Motivo`; **E** `400 entrada_invalida` (T-C1, D7).
5. _Sucesso._ **D** uma emissão com pagador; **Q** examino trilha, log técnico e resposta guardada; **E** nenhum contém o documento do pagador em claro.
6. _Recusa._ **D** parceiro com produto `cobranca` desligado; **Q** qualquer rota do IB; **E** `403 produto_indisponivel`.

**Dependências para começar.** SDD-01, SDD-02, SDD-10 (trilha). **Para aceitar.** Teste de isolamento com dois parceiros e duas contas. **Decisões pendentes:** retenção do dado (D-08), pergunta 11.

---

### CC-19 · Integração real com a Núclea (pendente)

**Objetivo.** Registrar, como história habilitadora, o que falta para o boleto circular de verdade. **Não é desenvolvimento autorizado**: depende de decisão do Tide e do acesso como participante.

**Relação:** **cria** (a integração é só citada como "SDD próprio" em SDD-07 seção 1 e D7-01). Links: [SDD-07 1 e 4.6, D7-01](../../arquitetura/sdd/SDD-07-cobranca.md), [RC A-01, A-05, A-13, A-17](../regras/cobranca.md), [UC-07 D-01](../casos-de-uso/uc-07-cobranca.md).

**Regras (o que já se sabe, todas "verificar").**

- **RN-CC19-01.** Todo boleto é registrado na base centralizada antes de circular (RC-02).
- **RN-CC19-02.** Baixa operacional e baixa efetiva são mensagens distintas; há cancelamento da baixa operacional (D+2 úteis) e decurso de prazo (RC-28, RC-29). Fonte: material secundário hospedado por terceiros; manual vigente a obter.
- **RN-CC19-03.** A troca da registradora simulada pela real **não pode mudar** as histórias CC-03 a CC-17 (porta trocável, SDD-07 4.6).
- **RN-CC19-04.** _(Decisão do Tide, 22/12.)_ **Abrir o processo de homologação com a Núclea**, em paralelo ao desenvolvimento. Vigência do boleto híbrido com Pix: **01/02/2027 como data de risco** (quadro 0.3; confirmar no texto da Res. BCB 587/2026). O Tide também propôs um **serviço mockado que simula a Núclea**; **a decidir** em cartão próprio (não é criado por estas histórias; a registradora simulada de CC-05 já é a porta onde ele entraria).

**Critérios (aceite futuro, só valem quando a integração for liberada).**

1. **D** manual vigente e acesso de participante; **Q** o Core registra um boleto na base real; **E** só assim o boleto passa a `aberto` (CC-05).
2. **D** registro recusado com código real; **Q** a resposta chega; **E** o Core guarda `recusado` com o motivo traduzido do código (códigos a levantar, A-05).
3. **D** baixa efetiva real; **Q** o arquivo ou mensagem chega; **E** a liquidação (CC-13) ocorre sem alterar o contrato do Core, com a conciliação (CC-15) comparando com a lista da Núclea.
4. _Recusa._ **D** acesso não concedido ou manual não obtido; **Q** alguém tenta liberar a integração; **E** continua a simulada e as regras "verificar" permanecem assim.

**Dependências para começar.** Início do processo de homologação (decidido pelo Tide em 22/12); acesso como participante ou parceria com banco participante; manual vigente. **Para aceitar.** Homologação da Núclea. **Decisões pendentes.** Só o serviço mockado da Núclea (cartão a decidir) e o modelo de acesso (participante direto ou banco participante), que o Tide não definiu.

---

## 2. Requisitos não funcionais (do Core de cobrança)

- **Dinheiro:** centavos inteiros em todo o Core; conversão para reais só fora (SDD-00).
- **Consistência:** emissão tudo ou nada; liquidação em transação única com contas travadas em ordem fixa; idempotência em toda escrita (SDD-07 6).
- **Segurança:** isolamento por parceiro e conta (CC-18); documento do pagador fora de log e trilha.
- **Auditoria:** histórico imutável por boleto; trilha de toda ação e de toda tentativa negada.
- **Desempenho e capacidade:** **sem meta numérica agora** (decisão do Tide, 22/12); nenhum critério de aceite desta versão cita tempo ou volume. O SDD-07 só diz que o volume atual é baixo e que a Núclea real pode trazer milhares de baixas por dia (6.1).
- **Disponibilidade da registradora:** o Core tolera indisponibilidade com nova tentativa e alerta em 24 h (CC-05).

## 3. Dados de exemplo (inventados)

| Papel        | Dado                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Beneficiário | Atlas Comércio Ltda, cedente "Faturamento principal"                                                                |
| Pagador      | Nova Rota Transportes (contato: Marina Duarte)                                                                      |
| Série        | Ateliê Verde: 3 parcelas de R$ 400,00 em 10/02, 10/03 e 10/04/2027                                                  |
| Cálculo      | R$ 1.000,00, vencimento 15/01/2027, juros 1% a.m., multa 2%, desconto 5% até 08/01; 95000, 100000 e 102333 centavos |

## 4. Quadro da relação com o que existe

| Item  | Relação  | O que muda ou acrescenta                                                                                 |
| ----- | -------- | -------------------------------------------------------------------------------------------------------- |
| CC-01 | completa | rotas de cedente da retaguarda e esgotamento do nosso número (SDD-07 4.4, CB-02)                         |
| CC-02 | completa | versões do pagador e grupos (H8.6, CB-09)                                                                |
| CC-03 | corrige  | RC-07/RC-08/CB-06 (dia não útil: aceita e paga no próximo dia útil, 23/12); RC-12 (recusado "não nasce") |
| CC-04 | completa | paridade com o gerador do portal; fator de vencimento                                                    |
| CC-05 | corrige  | RC-12 pelo SDD-07 (V7); situação `em_registro`/`recusado`                                                |
| CC-06 | corrige  | simulado do portal (arredonda o percentual somado) → RC-21 (cada encargo)                                |
| CC-07 | completa | responde A-14: Core deriva o status                                                                      |
| CC-08 | completa | cancelamento em lote e sem aprovação (CB-31, D7-14)                                                      |
| CC-09 | corrige  | RC-22 (abatimento só em vencido) e RC-23 (nosso número novo na troca de cedente)                         |
| CC-10 | completa | prazos mínimos e estados de protesto e negativação (simulação); só pagador PF (22/12)                    |
| CC-11 | completa | política de alçada em função única; depende do SDD-04                                                    |
| CC-12 | completa | CB-27 e matriz 5.5                                                                                       |
| CC-13 | completa | liquidação com partidas dobradas e tarifa separada; substitui o `compensar` simples de hoje              |
| CC-14 | completa | tipos de pendência e resolução sem mover dinheiro                                                        |
| CC-15 | completa | conferência do lado interno                                                                              |
| CC-16 | completa | simulação só em `demo`                                                                                   |
| CC-17 | completa | regras do link que o PO não fixou (D7-11)                                                                |
| CC-18 | completa | isolamento e auditoria transversais                                                                      |
| CC-19 | cria     | história habilitadora da integração real                                                                 |

Nenhuma história **duplica** outra: onde o SDD-07 já escreve a regra (CB-nn), a história a referencia e reúne os critérios de aceite que o SDD espalha em 9 (casos de teste TC-nn).

## 5. Decisões do Tide, 22/12/2026, e perguntas abertas

### 5.1 Decisões do Tide, 22/12/2026 (comunicacao/23)

Saíram da lista de perguntas abertas (a numeração da seção 5.2 foi mantida, por causa das remissões nas histórias):

- **Antiga pergunta 1 (Núclea real) → decidida em parte (item 8):** abrir a homologação com a Núclea. Vale em CC-19 (RN-CC19-04) e no quadro 0.1. O serviço mockado que simula a Núclea é proposta do Tide, **a decidir** em cartão próprio; o modelo de acesso (participante direto ou banco participante) segue sem decisão.
- **Antiga pergunta 2 (híbrido e Pix) → decidida (item 8):** 01/02/2027 é a data de risco; conferência na fonte no quadro 0.3 (fonte oficial só indica 01/02/2027; 01/07/2027 não achada, **verificar** no texto da Res. BCB 587/2026). O híbrido segue fora do escopo desta versão (depende do SDD-05).
- **Antiga pergunta 9, parte da PJ → decidida (item 9):** protesto e negativação só pessoa física no início (CC-10, RN-CC10-06, critérios 7 e 8). Resta a parte de prazo mínimo e custas.
- **Antiga pergunta 10, parte de quem define → decidida (item 10):** o parceiro define a tarifa de cobrança; o banco define só o piso (CC-13, RN-CC13-05, critérios 7 e 8). Restam: emissão grátis × tarifa só na liquidação e o valor do piso.
- **Antiga pergunta 13 (desempenho) → decidida (item 11):** sem meta de desempenho agora (seção 2).

### 5.3 Decisões do Tide, 23/12/2026 (comunicacao/26, seção 12)

- **Antiga pergunta 4 (vencimento em dia não útil e feriado) → decidida (item 2, "aceito recomendações", 15h06):** o boleto com vencimento em dia não útil é **aceito e pago no próximo dia útil, sem encargo**; só feriado nacional na base no início; feriado local só avisa. Vale em CC-03 (RN-CC03-02, RN-CC03-12, critérios 4, 11, 12 e 13), CC-06 (RN-CC06-02, critério 7), CC-09 (RN-CC09-01, critério 2) e CC-17 (RN-CC17-03). Muda RC-07, RC-08 e CB-06; quem mantém `regras/cobranca.md` e o SDD-07 precisa ajustar (fora deste cartão). Pendente de fonte: confirmar com a Núclea (**verificar**) como a registradora trata vencimento em dia não útil (data de vencimento e fator no código de barras) na homologação, CC-19.

### 5.2 Perguntas abertas ao Tide, cada uma com recomendação

Resumo; o detalhe e a fonte de cada uma estão nas histórias. Os números 2, 4 e 13 foram resolvidos acima; o 1 ficou só com o modelo de acesso. Os números são escritos à mão para bater com as remissões nas histórias.

**1.** **Modelo de acesso à Núclea:** participante direto ou banco participante? O Tide decidiu abrir a homologação (item 8), mas não este ponto. _Recomendo_ banco participante no início, pelo menor custo e prazo, e rever o participante direto quando o volume justificar; confirmar com a Núclea (**verificar**) (CC-19, RN-CC19-04).

**3.** **Pagamento fora do esperado:** aceitar a menor, a maior ou após o vencimento, e quem decide o "pago após baixa"? _Recomendo_ creditar o que foi pago em boleto aberto ou cancelado, nunca creditar duplicado, sempre abrir pendência, e permitir parcial por cedente depois (D-09, A-08, D7-02).

**4.** _Decidida em 23/12/2026; ver seção 5.3._

**5.** **Juros:** base de 30 ou 365 dias e arredondamento? _Recomendo_ 30 dias e arredondar cada encargo, e confirmar na homologação com a Núclea (A-09).

**6.** **Alçada:** quem aprova protesto e negativação e se **cancelar** acima de um valor exige aprovação? _Recomendo_ manter a política atual (Operador sempre, Master acima da alçada) e exigir aprovação para cancelar acima de um teto por parceiro (D-04, A-21, D7-14, D7-17).

**7.** **Boleto recusado:** guardar com situação `recusado` (como o SDD) ou "não nasce" (RC-12)? _Recomendo_ guardar, fora da lista padrão, pois o nosso número já foi gasto e nada se apaga; o custo é criar `em-registro` e `recusado` no status do portal (D7-19).

**8.** **Trocar cedente:** manter ou gerar nosso número novo? _Recomendo_ gerar novo no destino, que é o que o portal faz e o par (cedente, número) precisa continuar único (D-06, D7-06).

**9.** **Prazo e custas do protesto:** qual o prazo mínimo após o vencimento e as custas? _Recomendo_ fechar com o convênio (A-11, A-12). (PJ: decidido, só pessoa física no início.)

**10.** **Tarifa (aberta; fora das ondas 1 e 2 até o tarifário, D6):** a emissão é grátis com tarifa só na liquidação, e qual o piso do banco? _Recomendo_ emissão grátis e tarifa na liquidação (D-10, A-16). (Quem define: decidido, parceiro define e banco fixa o piso.)

**11.** **Retenção:** por quanto tempo guardar boletos e o CPF/CNPJ do pagador do link? _Recomendo_ o prazo de guarda fiscal e contábil do banco, a confirmar com compliance, e do link só o necessário (D-08).

### 5.4 Perguntas do mapa de aderência (Q-C1 a Q-C5), ainda sem decisão do Tide

Vieram do mapa do arquiteto (23/12/2026). **São recomendações do arquiteto, não decisões do Tide.** Nada nas histórias depende delas como decididas.

**Q-C1.** **Como construir o mock da Núclea** (D8). _Recomendação do arquiteto:_ dentro do Core, como a implementação simulada da porta 4.6 do SDD-07, sem serviço separado; a troca pela Núclea fica só na configuração.

**Q-C2.** **Instruções sem aprovação na fase 1** (prorrogar, abater, trocar cedente, protestar e negativar pedidas pelo Master). _Recomendação:_ aplicar na hora, com trilha e histórico; CC-11 só com o workflow (DL-2) e a resposta da pergunta 6; antes de qualquer uso real a aprovação tem de existir.

**Q-C3.** **Documento do pagador na massa** (RN-CC02-01 exige dígito válido; a massa atual usa dígito errado de propósito). _Recomendação:_ lista curta de documentos com dígito válido, conferida pelo Tide, só na semente, nunca em log, trilha ou resposta guardada (CB-62).

**Q-C4.** **Baixa para conta que não está `ativa`.** _Recomendação:_ conta bloqueada recebe o crédito; conta encerrada não recebe e abre pendência para a retaguarda; até a fatia BS-1 nenhuma conta da massa fica bloqueada.

**Q-C5.** **Cobrança sem tarifa até o tarifário.** _Recomendação:_ as ondas 1 e 2 não lançam tarifa (nem na emissão, nem na liquidação); a tarifa entra depois do tarifário (P178) e da resposta da pergunta 10. _(O texto das histórias já marca a tarifa como fora das ondas 1 e 2 por D6, comunicação 26, item 10 (P-6); o que segue pergunta é só a recomendação.)_

**12.** **O que fica para depois:** confirmar que planilha, CNAB, perfis de cobrança, lembretes, instruções "conceder desconto" e "alterar encargos" (D7-18), cartão no link e antecipação de recebíveis ficam fora desta lista de histórias. _Recomendo_ confirmar; cada um segue nas fontes e ganha história própria quando for liberado.

**14.** **Para o arquiteto, sem custo ao Tide:** como a conciliação evita pendência duplicada da mesma diferença (CC-15, critério 5)? _Recomendo_ registrar a regra no SDD-07.

---

_Fim. Rascunho de produto, **planejado, não liberado para implementação**. Nenhum código, contrato novo ou dado real foi criado ou alterado._
