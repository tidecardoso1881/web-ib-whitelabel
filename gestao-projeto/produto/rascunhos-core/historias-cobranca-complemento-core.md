# Core · cobrança: complemento às histórias CC-01 a CC-19 (CNAB, perfis, régua, troca de cedente)

> **PLANEJADO, NÃO LIBERADO PARA IMPLEMENTAÇÃO.** Rascunho de produto (P167), só redação. Não cria cartão, não mexe no Program Board e não libera nada para a fila nem para a main.

**Autor:** po-cobranca · **Data:** 22/12/2026 · **Cartão:** P167-PO-CORE-COBRANCA-COMPLEMENTO · **Épico:** CORE-F · **Pedido:** Tide, 22/12 (decisão 7, `comunicacao/26`) e complemento da PI Planning (`comunicacao/25`, nove itens)

## 0. Como ler

**Ajustes T-C1 (23/12/2026), a pedido do mapa de aderência ([`core-mapa-aderencia-cobranca.md`](../../arquitetura/core-mapa-aderencia-cobranca.md), seção 4.4).** Só texto. Na fase 1 só o Master age (D1): os critérios de só Emissão, só visualizar ou Operador (CX-01 critério 7, CX-02 critério 6, CX-03 critério 8, CX-04 critério 9, CX-05 critério 9, CX-06 critério 5, C3-04, C3-07) **ficam fora do aceite da fase 1** e voltam com as permissões detalhadas. O `409 conta_trocada` não aparece neste arquivo: sem `X-Sessao`, a conta de outro vira `404 conta_inexistente` (RN-CC18-03 do arquivo principal); `400 motivo_obrigatorio` vira `400 entrada_invalida` (D7). Tarifa fora das ondas 1 e 2 até o tarifário (D6; ver RN-CX02-06 e a pergunta 10 do P156). As recomendações Q-C1 a Q-C5 do mapa são do arquiteto, **não decisões do Tide**, e seguem como perguntas na seção 5.4 de [`historias-cobranca-core.md`](historias-cobranca-core.md).

**Escopo.** Só o Core: regra de negócio, comportamento das APIs e critérios que se verificam chamando essas APIs. Sem tela, BFF, web, mobile, crédito ou cartões. "Régua" aqui não tem canal visual: é regra, agendamento e histórico.

**Nada foi inventado.** As histórias novas usam o que está em E08 (H8.8, H8.9, H8.10), `regras/cobranca.md` (RC-23, RC-27, RC-37, A-18), SDD-07 (4.6, D7-10, D7-18) e UC-07. O que as fontes não decidem virou pergunta ao Tide (seção 5), com recomendação. Onde há regra de E08 marcada "proposta do PO", ela é só isso: proposta, ainda não decidida.

**Contrato proposto.** Em cada história nova, a linha "Contrato proposto" lista **operações, campos e erros necessários**, e é **proposta do arquiteto, não contrato fechado**: os nomes são ilustrativos, **não existem no SDD-07** e o pacote `packages/contratos` não foi tocado. O arquiteto confirma ou troca.

**Relação com P156/P162/P163.** Convenções (D/Q/E, centavos inteiros, ordem de respostas 401 → 409 → 403 → 404 → 422, isolamento por parceiro e conta) são as de [`historias-cobranca-core.md`](historias-cobranca-core.md); o mock da Núclea está em [`mock-nuclea-core.md`](mock-nuclea-core.md). Nada daqui repete CC-xx: o que já está lá é citado, e só o que falta é escrito.

**Códigos novos.** CX-01 a CX-06 (histórias novas) e a seção 3 (critérios que faltam nos CC existentes, com código CC-xx+n).

## 1. Quadro de comparação: os 9 itens do arquivo 25 × CC-01 a CC-19

| #   | Item do arquivo 25                                                     | Situação                                                         | Coberto por                                                                                                                | Critério de aceite que falta nos CC (seção 3)                                                                                                                           |
| --- | ---------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Emissão de boleto                                                      | **Coberto**                                                      | CC-03 (emissão), CC-04 (linha e código), CC-05 (registro simulado e retorno), CC-06 (valor)                                | CC-03: recusa de vencimento anterior a hoje (RN-CC03-02) e de valor acima do limite do parceiro (RN-CC03-01), sem critério hoje. Ver C3-01 e C3-02.                     |
| 2   | Carga de arquivo CNAB                                                  | **Novo**                                                         | Só citado como "fora" (CC, seção 0.2; RC-37; SDD-07 "SDD de arquivos", A-18)                                               | CX-01 (carga) e CX-02 (retorno por registro).                                                                                                                           |
| 3   | Link de pagamento                                                      | **Coberto**                                                      | CC-17 (criar, validade, gerar boleto, estado pago, vínculo com a cobrança)                                                 | CC-17: desativar o link (RN-CC17-05), sem permissão para criar e o que a consulta pública mostra (RN-CC17-06). Ver C3-06 a C3-08.                                       |
| 4   | Gestão de boletos (consultar, baixar, cancelar, acompanhar, conciliar) | **Coberto**                                                      | CC-07 (consultar e acompanhar), CC-08 (baixa operacional), CC-13 (baixa efetiva), CC-14 e CC-15 (conciliar)                | CC-07: filtro por cedente e período e limite de página (RN-CC07-05) sem critério. Ver C3-03.                                                                            |
| 5   | Instruções de cobrança e aprovações                                    | **Coberto**                                                      | CC-09 (alterar), CC-10 (protesto e negativação), CC-11 (aprovação), CC-18 (permissão e auditoria)                          | CC-09: sem critério de "sem permissão" e de troca para o mesmo cedente (RN-CC09-03). Ver C3-04 e C3-05. O resto (alçada, quem aprova) segue com as perguntas 6 de P156. |
| 6a  | Troca de cedente **no envio**                                          | **Parcialmente coberto; o "envio" não está definido nas fontes** | CC-09 (RN-CC09-03, trocar cedente em boleto aberto), CC-11 (aprovação), CC-05 (RN-CC05-07, recusa da registradora)         | CX-05 escreve o que as fontes permitem e abre pergunta 1 sobre o que "no envio" significa. Nada além de CC-09 foi inventado.                                            |
| 6b  | Troca de cedente **no recebimento**                                    | **Novo e sem fonte**                                             | Nenhuma. RC-23 só cobre boleto "não pago e sem protesto". O que acontece com a troca depois do pagamento não está escrito. | CX-06 é apenas o esqueleto com **hipótese** e critérios condicionais; depende da resposta à pergunta 1.                                                                 |
| 7   | Pagadores e beneficiários (cadastro e relacionamento)                  | **Coberto em parte**                                             | CC-02 (pagadores e grupos), CC-01 (cedentes = beneficiários da conta)                                                      | Falta o "relacionamento" (vínculo pagador × cedente, desativar ou excluir pagador): não há regra escrita; vira pergunta 6. Critério faltante de cedente: C3-09.         |
| 8   | Perfis de cobrança (parâmetros e vigência)                             | **Novo**                                                         | Só RC-27, H8.9 e D7-10 ("próxima versão")                                                                                  | CX-03.                                                                                                                                                                  |
| 9   | Régua de comunicação (eventos, regras, agendamento, histórico)         | **Novo** (CC-12 registra só o envio do boleto por e-mail)        | Só H8.10 (RN-8.62 a 8.67). CC-12 não é régua.                                                                              | CX-04.                                                                                                                                                                  |

Resumo: **4 itens cobertos** (1, 3, 4, 5), **1 coberto em parte** (7), **3 novos com história** (2, 8, 9), e a **troca de cedente** como duas histórias (6a, 6b), das quais a 6b não tem fonte.

## 2. Histórias novas

Convenção: **D**ado / **Q**uando / **E**ntão. Dinheiro em centavos. Dados inventados (Atlas Comércio Ltda, Nova Rota Transportes, Ateliê Verde, Marina Duarte, Helena Prado).

### CX-01 · Carga de arquivo CNAB (remessa)

**Objetivo.** O Core recebe um arquivo CNAB de remessa, valida, e transforma os registros em pedidos de emissão pela **mesma função de CC-03**.

**Relação:** **cria**. Referências: [RC-37, A-18](../regras/cobranca.md), [E08 H8.8, RN-8.51 a 8.55](../epicos/E08-cobranca.md), SDD-07 "SDD de arquivos" (remessa vira chamada da emissão, CB-11). Antes tratada como "fora desta versão"; entra por decisão do Tide de 22/12 (decisão 7). **Decisão do Tide de 23/12/2026 (seção 5.3):** só o layout **CNAB 240 da Febraban**; o **400 fica de fora**.

**Dono:** po-cobranca (regra); backend de cobrança (Core); QA. **Dependências para começar:** CC-01, CC-03, CC-05; versão do 240 aceita pelo banco definida (**verificar**); documento de arquitetura de arquivos (A-18, SDD de arquivos), que **ainda não existe e precisa nascer antes do código** (decisão do Tide, 23/12/2026). **Para aceitar:** cenários de QA da carga antes do código (decisão 5 do Tide).

**Contrato proposto (proposta do arquiteto, a confirmar).** Operação de **enviar arquivo de remessa** (conteúdo, nome, cedente, `solicitacaoId`) e operação de **consultar o resultado** da carga (resumo e lista por registro). Erros necessários: arquivo estruturalmente inválido, tipo de arquivo não aceito, arquivo já processado, sem permissão, conta ou cedente inexistente.

**Regras.**

- **RN-CX01-01.** O arquivo é validado **inteiro** antes de registrar qualquer boleto: cabeçalho de arquivo e de lote, trailer, tamanho de linha (**só 240 posições**; o layout 400 não é aceito, decisão do Tide de 23/12/2026), quantidade de registros e soma de valores (E08 RN-8.52, proposta do PO). Erro de estrutura recusa o arquivo todo.
- **RN-CX01-02.** Erro em **um registro** rejeita só aquele registro, que volta com o código de ocorrência (CX-02); os demais seguem (E08 RN-8.52). Cada registro válido é um pedido de emissão e obedece a **todas** as regras de CC-03 (valor, vencimento, encargos, pagador). A regra "tudo ou nada" de CC-03 vale **por registro**, não pelo arquivo.
- **RN-CX01-03.** Reenviar o mesmo arquivo não duplica boleto: a duplicidade é reconhecida pelo (cedente, número do documento do arquivo) e pelo `solicitacaoId` de cada registro (E08 RN-8.53, proposta do PO; idempotência de CC-03 RN-CC03-09). A chave exata de duplicidade é **pergunta 3**.
- **RN-CX01-04.** Vencimento em dia não útil vindo de CNAB segue CC-03 (RN-CC03-02 e RN-CC03-12, decisão do Tide de 23/12/2026, que resolve a pergunta 4 de P156 e a pergunta 4 deste arquivo): o registro é **aceito**, o boleto é pago no próximo dia útil sem encargo, só feriado nacional na base, e feriado local só gera aviso no resultado do registro. Não há rejeição em massa por dia não útil.
- **RN-CX01-05.** Só quem tem Gestão › incluir envia remessa (E08 RN-8.55; E14 RN-34); retorno só se lê com visualizar (CX-02).
- **RN-CX01-06.** O arquivo e o CPF/CNPJ que ele traz não vão para log nem trilha em claro (CC-18, RN-CC18-06); retenção do arquivo: pergunta 11 de P156 (E08 RN-8.55: "verificar").
- **RN-CX01-07.** Nesta versão há só **carga manual de arquivo**; transmissão automática (host to host, API com ERP) está fora (E08 H8.8).
- **RN-CX01-08.** Tamanho máximo do arquivo e quantidade máxima de registros: **sem fonte**; pergunta 3.

**Critérios.**

1. _Sucesso._ **D** remessa 240 com 30 registros válidos da Atlas Comércio, cedente ativo; **Q** o arquivo é enviado; **E** resumo com 30 lidos e 30 aceitos, 30 boletos criados em `em_registro` pela função de CC-03 e nosso número próprio em cada um.
2. _Sucesso (rejeição parcial)._ **D** remessa com 30 registros em que 3 têm valor menor que R$ 1,00; **Q** é enviada; **E** 27 aceitos, 3 rejeitados com código de ocorrência e motivo, nenhum nosso número gasto pelos 3.
3. _Recusa (estrutura)._ **D** trailer com soma de valores diferente da soma dos registros; **Q** é enviado; **E** o arquivo é recusado inteiro, nenhum boleto é criado, e o erro informa que a soma não confere.
4. _Recusa (tipo)._ **D** arquivo `.pdf`; **Q** é enviado; **E** recusado como tipo não aceito, sem leitura do conteúdo.
5. _Sucesso (idempotência)._ **D** o arquivo do critério 1 já processado; **Q** o mesmo arquivo é enviado de novo; **E** nenhum boleto novo, nenhum nosso número gasto, e a resposta aponta o processamento anterior.
6. _Recusa (cedente)._ **D** arquivo cujo cedente é de outra conta ou está desativado; **Q** é enviado; **E** `404` igual ao de id inventado (outra conta) ou recusa de cedente inativo (CC-01), nada gravado.
7. _Recusa (sem permissão; fora da fase 1, D1)._ **D** usuário só com visualizar; **Q** envia remessa; **E** `403 sem_permissao`, tentativa registrada.
8. _Recusa (formato)._ **D** arquivo com linhas de 241 posições; **Q** é enviado; **E** recusado como estrutura inválida, indicando a linha.
9. _Recusa (conta)._ **D** conta bloqueada ou encerrada; **Q** é enviado; **E** recusado como em CC-03 (`conta_indisponivel`), nada gravado.
10. _Recusa (layout 400)._ **D** arquivo no layout CNAB 400 (linhas de 400 posições); **Q** é enviado; **E** recusado como layout não aceito, nada gravado, com a indicação de que só o CNAB 240 é aceito.
11. _Sucesso (dia não útil)._ **D** remessa 240 com 1 registro da Ateliê Verde com vencimento em sábado 16/01/2027; **Q** é enviada; **E** registro aceito, boleto criado com vencimento 16/01/2027, pagável sem encargo até segunda 18/01/2027.

**Norma e layout (consulta de 22/12/2026).** Layout **Febraban CNAB 240** cobrança: a página oficial de layouts da Febraban lista versões publicadas (V10.9 de 14/10/2021, V10.10 de 30/08/2022 e uma V10.11 como a mais recente oferecida; a data da V10.11 **não foi confirmada**). Fonte: [portal.febraban.org.br/pagina/3053/33/pt-br/layout-240](https://portal.febraban.org.br/pagina/3053/33/pt-br/layout-240). **Verificar:** versão que o banco aceita (cada serviço de cobrança tem convênio próprio), campos obrigatórios e códigos de ocorrência. **CNAB 400:** não é padrão Febraban, é do convênio de cada banco; **fora desta versão** por decisão do Tide de 23/12/2026. A **versão do 240 que o banco aceita continua "verificar"**, e o documento de arquitetura de arquivos (A-18) precisa nascer antes do código. Nada do conteúdo dos PDFs foi lido nesta consulta.

---

### CX-02 · Retorno CNAB por registro

**Objetivo.** Para cada remessa e para cada movimento (registro, liquidação, baixa, rejeição), o Core produz um **retorno** por registro, em arquivo sequencial, que o beneficiário baixa.

**Relação:** **cria** (E08 RN-8.54; RC-37). **Dono:** po-cobranca; backend. **Dependências para começar:** CX-01, CC-05, CC-13. **Para aceitar:** cenários de QA do retorno; layout fechado (pergunta 2).

**Contrato proposto (proposta do arquiteto, a confirmar).** Operação de **listar e baixar retornos** por período e cedente, com número sequencial por arquivo; resposta por registro com identificação do boleto, ocorrência e motivo.

**Regras.**

- **RN-CX02-01.** O retorno é gerado quando há movimento: registro aceito, registro recusado, liquidação, baixa operacional e rejeição de instrução (E08 RN-8.54). Cada movimento vira **uma linha** por boleto.
- **RN-CX02-02.** Cada arquivo de retorno tem **número sequencial** por cedente, sem repetição nem salto (E08 RN-8.54, proposta do PO).
- **RN-CX02-03.** O retorno reflete a situação **do Core** (CC-05, CC-13, CC-14); não inventa ocorrência. Os códigos de ocorrência do layout são **verificar** (CX-01); enquanto não definidos, não há mapeamento escrito.
- **RN-CX02-04.** Registro rejeitado na carga volta com o motivo seguro para o cliente (mesmas mensagens de CC-03), nunca com eco do documento do pagador.
- **RN-CX02-05.** Quem tem visualizar baixa retorno; só quem tem incluir envia remessa (E08 RN-8.55).
- **RN-CX02-06.** Retorno de boleto `recusado` pela registradora (CC-05) carrega o motivo; sem tarifa. (Nas ondas 1 e 2 nenhum retorno lança tarifa: D6, até o tarifário.)

**Critérios.**

1. _Sucesso._ **D** a carga de CX-01 critério 2 (27 aceitos, 3 rejeitados); **Q** baixa o retorno; **E** 30 linhas: 27 de registro aceito e 3 de rejeição com ocorrência e motivo.
2. _Sucesso._ **D** dois boletos liquidados no dia pela baixa efetiva (CC-13); **Q** baixa o retorno do dia; **E** uma linha de liquidação por boleto, valor pago em centavos, número sequencial seguinte ao último.
3. _Sucesso (vazio)._ **D** dia sem movimento; **Q** baixa o retorno do período; **E** lista vazia, sem arquivo e sem erro, e o sequencial não avança.
4. _Recusa._ **D** período maior que o limite definido ou datas invertidas; **Q** consulta; **E** `400 entrada_invalida` (limite: pergunta 3).
5. _Recusa._ **D** cedente de outra conta; **Q** baixa; **E** `404`, igual ao de id inventado.
6. _Recusa (sem permissão; fora da fase 1, D1)._ **D** usuário sem visualizar em Gestão; **Q** baixa; **E** `403 sem_permissao`.
7. _Sucesso (consistência)._ **D** baixa efetiva idempotente repetida (CC-13 critério 2); **Q** baixa o retorno; **E** uma só linha de liquidação por boleto.

**Norma e layout.** Igual a CX-01; códigos de ocorrência de retorno: **verificar** no layout da versão adotada. A baixa efetiva real depende da Núclea (CC-13, A-13); no mock da Núclea (M6) a liquidação existe, e o retorno CNAB não está em M1 a M10 (o mock "não simula CNAB", seção 3 do mock).

---

### CX-03 · Perfis de cobrança (parâmetros e vigência)

**Objetivo.** O Core guarda perfis de cobrança por cedente (juros, multa, desconto, protesto e negativação padrão) e os aplica a boletos **novos**, com vigência.

**Relação:** **cria**; **completa** RC-27, E08 H8.9 (RN-8.56 a 8.61) e SDD-07 D7-10 ("próxima versão"; hoje o pedido de emissão já traz os encargos). **Dono:** po-cobranca; backend. **Dependências para começar:** CC-01, CC-03, CC-06. **Para aceitar:** teste de que mudar o perfil não altera boleto emitido.

**Contrato proposto (proposta do arquiteto, a confirmar).** Operações de criar, alterar, listar, consultar e desativar perfil por cedente, com `vigenciaInicio` e `vigenciaFim` (campos ilustrativos), perfil padrão marcado, e a emissão (CC-03) passando a aceitar "usar perfil" além dos encargos explícitos. Erros: perfil inexistente, parâmetro fora do limite, vigência inválida ou sobreposta, perfil em uso, sem permissão.

**Regras.**

- **RN-CX03-01.** Parâmetros do perfil: juros ao mês (percentual), multa (percentual ou valor), desconto (percentual ou valor, com data limite), protesto (automático ou não, e dias) e negativação (automática ou não, e dias) (E08 RN-8.56, proposta do PO).
- **RN-CX03-02.** Os limites são os de CC-03: juros de 0 a 1% ao mês, multa de 0 a 2%, desconto de 0 a 99%, até 2 casas decimais (RN-CC03-04). Teto legal por tipo de contrato: **verificar** (pergunta 5; E08 RN-8.57 cita o CDC art. 52 §1º só para consumidor, não relido na fonte).
- **RN-CX03-03.** Cada cedente tem **um perfil padrão** por vez; pode haver outros nomeados (E08 RN-8.58). A emissão sem encargos explícitos herda o padrão vigente **na data da emissão**; os encargos informados no pedido sobrescrevem campo a campo (RC-27).
- **RN-CX03-04.** **Vigência:** o perfil vale de uma data de início, inclusive, até a de fim, ou sem fim. Dois perfis padrão do mesmo cedente não se sobrepõem no tempo. O boleto guarda o perfil e os valores aplicados na emissão; mudar ou encerrar o perfil **nunca** altera boleto já emitido (RC-27, E08 RN-8.58).
- **RN-CX03-05.** Perfil com protesto ou negativação automáticos só é gravado por quem pode aprovar a instrução automática, ou entra em aprovação como em CC-11 (E08 RN-8.60). Valem as restrições de CC-10 (só pagador pessoa física, RN-CC10-06): o perfil não faz a automação alcançar pagador PJ.
- **RN-CX03-06.** Toda alteração de perfil grava ator, data e valores antes e depois, sem edição nem apagamento (E08 RN-8.61; CC-18).
- **RN-CX03-07.** Perfil em uso por boletos já emitidos não é apagado: só desativado (consequência de RN-CX03-04; confirmar na pergunta 7).
- **RN-CX03-08.** Quem tem visualizar lê os perfis; só quem tem incluir cria e altera (E08 H8.9 g).

**Critérios.**

1. _Sucesso._ **D** cedente "Faturamento principal" da Atlas Comércio sem perfil; **Q** cria o padrão com juros 1% a.m., multa 2%, desconto 5% até 5 dias antes do vencimento, vigente a partir de 04/01/2027; **E** `201`, perfil padrão com vigência.
2. _Sucesso (herança)._ **D** o perfil do critério 1 vigente; **Q** a emissão de CC-03 chega sem encargos, em 05/01/2027; **E** o boleto sai com juros 1%, multa 2% e desconto 5%, e guarda o perfil aplicado.
3. _Sucesso (sobrescreve)._ **D** o mesmo perfil; **Q** a emissão traz multa de 1%; **E** o boleto leva multa 1% e juros e desconto do perfil.
4. _Sucesso (vigência)._ **D** boleto emitido em 05/01/2027 com o perfil A; **Q** em 10/01/2027 cria-se o perfil B como padrão a partir de 11/01/2027; **E** o boleto antigo continua com os valores de A; uma emissão em 12/01/2027 usa B.
5. _Recusa (limite)._ **D** perfil com multa de 3% ou juros de 1,5% a.m. ou valor negativo; **Q** salva; **E** `422` de parâmetro inválido apontando o campo, nada gravado.
6. _Recusa (vigência)._ **D** perfil com fim anterior ao início, ou segundo padrão que se sobrepõe ao vigente; **Q** salva; **E** `422` de vigência inválida, nada gravado.
7. _Recusa (cedente)._ **D** cedente desativado ou de outra conta; **Q** cria perfil; **E** `422 cedente_inativo` ou `404 cedente_inexistente`.
8. _Recusa (sem permissão; fora da fase 1, D1)._ **D** usuário só com visualizar; **Q** altera o perfil; **E** `403 sem_permissao`, tentativa registrada.
9. _Sucesso (auditoria)._ **D** perfil alterado de multa 2% para 1%; **Q** consulta a trilha; **E** ator, data, valor antes e depois.
10. _Sucesso (vazio)._ **D** cedente sem perfil; **Q** emite sem encargos; **E** o boleto sai sem encargos e sem erro (comportamento atual do pedido, D7-10).

**Norma.** Teto de multa e juros por tipo de contrato e **limites do Bacen/lei**: **verificar** em fonte oficial (nesta consulta de 22/12 não foi relido o texto do CDC nem da Lei de Usura; E08 cita a consulta de 19/12/2026 sem texto integral). Não se criou limite novo.

---

### CX-04 · Régua de comunicação (regras, agendamento e histórico)

**Objetivo.** O Core mantém réguas (sequência de lembretes ligados ao vencimento), decide **quais lembretes são devidos em cada dia**, pede o envio ao módulo de notificações e grava o histórico no boleto. Sem tela, sem canal visual.

**Relação:** **cria**; **completa** E08 H8.10 (RN-8.62 a 8.67) e a integração de CC-12 (pedido de envio às notificações, fora do Core de cobrança). **Dono:** po-cobranca; backend; notificações (fora). **Dependências para começar:** CC-01, CC-02 (grupos), CC-05, CC-07; módulo de notificações (SDD próprio, fora); eventos de boleto de CC-18. **Para aceitar:** relógio contábil fixo nos testes; envio simulado.

**Contrato proposto (proposta do arquiteto, a confirmar).** Operações de criar, alterar, listar e desativar régua por cedente ou por grupo de pagadores; consulta do **histórico de lembretes** de um boleto; e uma **tarefa diária** que apura os lembretes devidos e pede o envio. Eventos novos no histórico do boleto (nomes ilustrativos): lembrete agendado, enviado, interrompido, ignorado.

**Regras.**

- **RN-CX04-01.** Régua é uma lista de passos, cada um com deslocamento em dias em relação ao vencimento efetivo (antes, no dia, depois), canal e modelo de mensagem. Exemplos de E08: D−5, D−1, D0, D+1, D+5, D+10 (proposta do PO); os passos que o banco permite são a **pergunta 8**.
- **RN-CX04-02.** A régua vale por **cedente** ou por **grupo de pagadores** (CC-02) e só dispara para boleto `aberto`; `pago`, `cancelado` ou baixado **interrompe** os passos seguintes e registra "Interrompido" com o motivo (E08 RN-8.63).
- **RN-CX04-03.** Agendamento: a apuração roda em dia útil; passo que cai em domingo ou feriado nacional vai para o próximo dia útil (E08 RN-8.64). Horário padrão de envio 9h de Brasília (E08 RN-8.64, proposta do PO; confirmar na pergunta 8). O vencimento efetivo é o de CC-06 (feriado criado depois).
- **RN-CX04-04.** Cada passo gera **no máximo um** envio por boleto: reapuração no mesmo dia não duplica (idempotência por boleto + passo + data).
- **RN-CX04-05.** O pagador que pediu para não receber fica de fora, com o motivo registrado (E08 RN-8.65, LGPD art. 18). O Core precisa de uma **marca "não receber"** no pagador (CC-02): a fonte não diz onde nem como ela é gravada: **pergunta 9**.
- **RN-CX04-06.** Toda mensagem leva o aviso de descadastramento; modelo sem ele é recusado ao salvar (E08 RN-8.65).
- **RN-CX04-07.** Cada lembrete fica no histórico do boleto com data, canal e resultado, sem edição (E08 RN-8.66; CC-18). O texto da mensagem **não** guarda CPF/CNPJ em claro (CC-18, RN-CC18-06).
- **RN-CX04-08.** O envio é pedido ao módulo de notificações e **não é feito pelo Core** (como CC-12); em demonstração o envio é simulado (E08 RN-8.67). Canal: e-mail; SMS é só proposta, a decidir (pergunta 8).
- **RN-CX04-09.** Limites de frequência e de horário: **sem fonte**; pergunta 8 (E08: "verificar com o jurídico").
- **RN-CX04-10.** Só quem tem incluir em Gestão cria e altera régua; visualizar só lê (E08 H8.10 h).

**Critérios.**

1. _Sucesso (agendamento)._ **D** régua da Atlas com D−3 e D+2 por e-mail; boleto aberto de R$ 1.000,00 vencendo em 15/01/2027; **Q** a apuração roda em 12/01/2027; **E** um pedido de envio ao módulo de notificações, evento "enviado" no histórico do boleto com data, canal e resultado.
2. _Sucesso (dia não útil)._ **D** passo D−3 de boleto com vencimento em 14/01/2027 (quinta), o que dá 11/01/2027 (segunda), e outro com vencimento em 11/01/2027, o que dá 08/01/2027 (sexta) e, num terceiro com vencimento em 12/01/2027, 09/01/2027 (sábado); **Q** a apuração roda; **E** o do sábado só é enviado na segunda 11/01/2027 (próximo dia útil, RN-CX04-03), e os demais nas próprias datas.
3. _Sucesso (interrompe)._ **D** boleto pago em 14/01/2027; **Q** a apuração roda em 17/01 para o passo D+2; **E** nenhum envio, histórico "Interrompido: boleto pago".
4. _Sucesso (idempotência)._ **D** o passo D−3 já enviado hoje; **Q** a apuração roda de novo no mesmo dia; **E** nenhum segundo envio.
5. _Sucesso (descadastro)._ **D** pagador Nova Rota com a marca "não receber"; **Q** a apuração roda; **E** sem envio, e o histórico registra "Ignorado" com o motivo.
6. _Recusa (modelo)._ **D** modelo sem aviso de descadastramento; **Q** salva a régua; **E** `422` apontando o campo, nada gravado.
7. _Recusa (passo)._ **D** passo duplicado (dois D+2) ou deslocamento fora do que o banco permite; **Q** salva; **E** `422` de passo inválido.
8. _Recusa (boleto)._ **D** boleto `recusado`, `em_registro` ou `cancelado`; **Q** a apuração roda; **E** nenhum lembrete, sem erro.
9. _Recusa (sem permissão; fora da fase 1, D1)._ **D** usuário só com visualizar; **Q** cria régua; **E** `403 sem_permissao`, tentativa registrada.
10. _Recusa (outra conta)._ **D** régua de outra conta; **Q** consulta ou altera; **E** `404`, igual ao de id inventado.
11. _Sucesso (vazio)._ **D** régua desativada ou conta sem boleto aberto; **Q** a apuração roda; **E** nenhum pedido de envio, sem erro.

**Normas (consulta de 22/12/2026: não relidas na fonte).** LGPD, Lei 13.709/2018, art. 18 (direitos do titular, descadastro) e CDC, Lei 8.078/1990, art. 42 (cobrança sem constrangimento): citados em E08 com consulta de 19/12/2026 **por fonte não oficial** e **não conferidos hoje no Planalto**; **verificar** o texto e a regra de horário e frequência com o jurídico. Nenhum limite foi criado aqui.

---

### CX-05 · Troca de cedente "no envio"

**Aviso.** As fontes **não definem** "troca de cedente no envio" nem "no recebimento". O que existe é a instrução "trocar cedente" (RC-22, RC-23, CB-31, CC-09). Para não inventar, esta história trata **só do que já está escrito**: trocar o cedente de um boleto **antes do pagamento**, isto é, enquanto ele ainda circula para o pagador. Se o Tide quis dizer outra coisa, a história muda (pergunta 1).

**Relação:** **completa** CC-09 (RN-CC09-03), CC-11 e CC-05 (RN-CC05-07); **corrige** nada. **Dono:** po-cobranca; backend. **Dependências para começar:** CC-01, CC-05, CC-09, CC-11. **Para aceitar:** cenários de QA da troca com registradora simulada e com o mock da Núclea (M4, recusa de alteração).

**Contrato proposto (proposta do arquiteto, a confirmar).** É a instrução de trocar cedente já proposta em SDD-07 CB-31; esta história não cria rota. Acrescenta apenas o **efeito sobre o histórico** (cedente de origem, cedente de destino, nosso número antigo e novo) e o erro de estado.

**Regras.**

- **RN-CX05-01.** **Autoridade:** quem tem permissão de trocar cedente (ação própria, RC-44) e, quando a alçada pedir, a aprovação de CC-11 (Operador sempre; Master acima da alçada, RN-CC11-01). Ninguém aprova o que iniciou.
- **RN-CX05-02.** **Estado:** só boleto `aberto`, **não protestado**, de uma conta, e cedente de destino `ativo` da **mesma conta** (RN-CC09-03). Boleto `em_registro`, `recusado`, `pago` ou `cancelado`: `422 acao_indisponivel`.
- **RN-CX05-03.** **Efeitos:** gera nosso número novo no destino; o antigo fica registrado e **nunca é reutilizado** (RN-CC01-02); gera nova versão de registro na registradora; o histórico guarda origem, destino e os dois números; valor, vencimento e fotografia do pagador não mudam (RN-CC09-04). Pagamento pela linha digitável antiga continua valendo como pagamento do boleto (RN-CC13-07).
- **RN-CX05-04.** Se a registradora recusar a nova versão, volta a anterior, com evento `instrucao_falhou` (RN-CC05-07).
- **RN-CX05-05.** Troca para o **mesmo** cedente é ignorada sem erro (RN-CC09-03).
- **RN-CX05-06.** Troca entre contas diferentes **não existe**: o cedente de outra conta dá `404 cedente_inexistente`.
- **RN-CX05-07.** Se a troca entrar em aprovação, o boleto fica travado para outra instrução (RN-CC11-03) e a segunda troca devolve `409 instrucao_pendente`.

**Critérios.**

1. _Sucesso._ **D** boleto aberto de R$ 1.250,00 da Atlas no cedente "Faturamento principal"; destino "Loja filial" ativo, mesma conta; operação com permissão e aprovação, se exigida; **Q** troca; **E** nova versão de registro, nosso número novo no destino, o antigo registrado, histórico com origem e destino.
2. _Sucesso (efeito no pagamento)._ **D** o boleto do critério 1; **Q** chega baixa efetiva pela linha antiga; **E** vale como pagamento, contra o valor da versão vigente (RN-CC13-07).
3. _Sucesso (idempotência)._ **D** o mesmo `solicitacaoId`; **Q** repete; **E** mesmo resultado, nenhum nosso número novo.
4. _Sucesso._ **D** destino igual à origem; **Q** troca; **E** `200`, sem versão nova e sem número gasto.
5. _Recusa (destino)._ **D** destino desativado; **Q** troca; **E** `422 cedente_inativo`; de outra conta: `404 cedente_inexistente`.
6. _Recusa (estado)._ **D** boleto `pago`, `cancelado`, `recusado`, `em_registro` ou protestado; **Q** troca; **E** `422 acao_indisponivel`.
7. _Recusa (registradora)._ **D** o mock da Núclea no modo M4 (recusa de alteração); **Q** a resposta chega; **E** o boleto volta à versão anterior, evento `instrucao_falhou` e motivo no histórico.
8. _Recusa (aprovação)._ **D** troca pendente; **Q** o mesmo usuário tenta aprovar; **E** recusado e tentativa registrada.
9. _Recusa (sem permissão; fora da fase 1, D1)._ **D** usuário só com Emissão; **Q** troca; **E** `403 sem_permissao`, tentativa registrada.

**Fonte.** SDD-07 CB-31, V1, D7-06; RC-22, RC-23, RC-44; P156 CC-09. **O que a Núclea aceita** quando o beneficiário muda (baixa do registro antigo e novo registro, ou alteração): **verificar** no manual da registradora da Núclea (consulta de 22/12/2026: o manual [MAPX-OP096-2021 Manual de Operações da Registradora Núclea](https://www2.nuclea.com.br/Compliance/MAPX-OP096-2021%20-%20Manual%20de%20Opera%C3%A7%C3%B5es%20Registradora%20N%C3%BAclea.pdf) aparece no site da Núclea, **não foi lido** e não se sabe se cobre troca de beneficiário). O Catálogo de Serviços do SFN do Bacen refere um cadastro centralizado de clientes beneficiários de cobrança, cuja regra de troca de beneficiário **não foi lida** (verificar).

---

### CX-06 · Troca de cedente "no recebimento" (esqueleto, sem fonte)

**Aviso.** **Não há regra escrita** para esta história. As fontes dizem só que a troca vale para boleto **não pago** (RC-23); o que acontece depois do pagamento, ou no fluxo de recebimento, **não está definido**. O arquivo 25 pede esclarecer "autoridade, estado e efeitos, sem inventar regra". Aqui só se fixa o que já é regra do Core e se **formula a hipótese**, para o Tide dizer se é isso.

**Hipótese a confirmar (pergunta 1).** "No recebimento" = depois que a baixa efetiva já chegou (boleto `pago`, com crédito feito, CC-13), mudar **a qual cedente o recebimento é atribuído** para fins de conciliação e retorno, **sem mover dinheiro**. Se a hipótese for outra (por exemplo, trocar o cedente que **recebe o crédito** na liquidação), a história muda e envolve o razão (SDD-00), e deve ser retomada com o arquiteto.

**Relação:** **cria**, condicional. **Dono:** po-cobranca; backend; arquiteto (para o razão). **Dependências para começar:** resposta à pergunta 1; CC-13, CC-14, CC-15. **Para aceitar:** não há; não é aceitável antes da decisão. **Contrato proposto:** **nenhum**; com a hipótese, só uma instrução de "reatribuir" em boleto `pago`, a desenhar pelo arquiteto.

**Regras que já valem (não são novas).**

- **RN-CX06-01.** Boleto `pago` não muda de situação: nada sai de `pago` (RN-CC07-01).
- **RN-CX06-02.** Valor pago, crédito e tarifa não mudam por instrução (RN-CC09-04; RN-CC14-05: resolver pendência não move dinheiro). Qualquer ajuste de dinheiro usa o ajuste ou o estorno do SDD-00.
- **RN-CX06-03.** Toda alteração fica no histórico com ator, data e motivo, e vale o isolamento por conta (CC-18); a troca nunca atravessa contas.

**Critérios condicionais (valem só se a hipótese da pergunta 1 for confirmada).**

1. _Sucesso._ **D** boleto `pago` do cedente "Faturamento principal" e pedido de reatribuir para "Loja filial" da mesma conta, com permissão e aprovação; **Q** é aplicado; **E** o histórico guarda origem e destino, e o crédito, o valor pago e a tarifa **não mudam**.
2. _Recusa (estado)._ **D** boleto `aberto`, `cancelado`, `recusado` ou `em_registro`; **Q** pede a reatribuição; **E** `422 acao_indisponivel` (para `aberto` vale CX-05).
3. _Recusa (outra conta)._ **D** destino de outra conta; **Q** pede; **E** `404 cedente_inexistente`.
4. _Recusa (dinheiro)._ **D** o pedido tenta mudar valor pago ou conta creditada; **Q** é enviado; **E** recusado, nada gravado.
5. _Recusa (sem permissão; fora da fase 1, D1)._ **D** usuário sem a permissão da ação ou sem alçada; **Q** pede; **E** `403 sem_permissao`, tentativa registrada.

**Fonte.** Nenhuma. Pergunta 1.

---

## 3. Critérios que faltam nos CC existentes

Cada item cita a regra que já existe e **não tem critério**. Não alteram nenhuma regra; só acrescentam verificação.

| Código | História | Regra sem critério                                            | Critério acrescentado (D/Q/E)                                                                                                                                                                                                 |
| ------ | -------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C3-01  | CC-03    | RN-CC03-02 (vencimento anterior a hoje; CB-07, D7-15)         | _Recusa._ **D** hoje 18/01/2027; **Q** emite com vencimento 15/01/2027; **E** `422 vencimento_invalido`, nada gravado.                                                                                                        |
| C3-02  | CC-03    | RN-CC03-01 (limite do parceiro, teto de R$ 99.999.999,99)     | _Recusa._ **D** limite do parceiro em R$ 50.000,00; **Q** emite R$ 60.000,00, e também R$ 100.000.000,00; **E** os dois recusados com erro de valor, nada gravado, nenhum nosso número gasto.                                 |
| C3-03  | CC-07    | RN-CC07-05 (filtros por cedente e período; página de até 100) | _Sucesso._ **D** 2 cedentes com boletos em janeiro e fevereiro de 2027; **Q** lista filtrando cedente A e janeiro; **E** só os do A e de janeiro, contagens batendo; **Q** pede 101 por página; **E** `400 entrada_invalida`. |
| C3-04  | CC-09    | permissão por ação (RC-44, RN-CC18-01)                        | _Recusa (fora da fase 1, D1)._ **D** usuário só com Emissão; **Q** prorroga, abate ou troca cedente; **E** `403 sem_permissao`, tentativa registrada.                                                                         |
| C3-05  | CC-09    | RN-CC09-03 (troca para o mesmo cedente é ignorada)            | _Sucesso._ **D** boleto aberto no cedente A; **Q** troca para A; **E** `200`, sem versão nova e sem nosso número gasto.                                                                                                       |
| C3-06  | CC-17    | RN-CC17-05 (desativar link)                                   | _Sucesso._ **D** link ativo com um boleto aberto gerado; **Q** a Gestão desativa o link; **E** link desativado, o boleto continua aberto; **Q** a Gestão desativa o mesmo link de novo; **E** devolve como está.              |
| C3-07  | CC-17    | permissão de criar link                                       | _Recusa (fora da fase 1, D1)._ **D** usuário só com visualizar; **Q** cria link; **E** `403 sem_permissao`, tentativa registrada.                                                                                             |
| C3-08  | CC-17    | RN-CC17-06 (o que a rota pública mostra)                      | _Sucesso._ **D** link ativo; **Q** consulta pública; **E** só descrição, valor, validade, meios, situação e **nome** do cedente; sem conta nem documento do cedente.                                                          |
| C3-09  | CC-01    | RN-CC01-05 (só a retaguarda cria e desativa cedente)          | _Recusa._ **D** usuário do IB (portal) sem papel de Operador Sinergia; **Q** cria ou desativa cedente; **E** `403 sem_permissao`, tentativa registrada.                                                                       |
| C3-10  | CC-08    | RC-30 / RN-CC08-02 (cancelado não volta)                      | _Recusa._ **D** boleto `cancelado`; **Q** chega pedido de pagamento simulado (CC-16); **E** `422 acao_indisponivel`, sem baixa. Sobre baixa **real** a boleto cancelado: já está em CC-14, critério 3.                        |
| C3-11  | CC-12    | RN-CC12-02 (permissão)                                        | Já tem recusa. Nada a acrescentar.                                                                                                                                                                                            |

CC-02, CC-04, CC-05, CC-06, CC-10, CC-11, CC-13 a CC-16 e CC-18 já trazem recusa, sucesso e sem permissão nos critérios existentes; **não foi encontrado critério faltante** nelas além do que está nas perguntas já abertas de P156.

## 4. Requisitos não funcionais e dados de exemplo

- **Dinheiro:** centavos inteiros (SDD-00). **Idempotência:** em toda escrita (carga CNAB por registro, apuração da régua por boleto + passo + data). **Auditoria:** perfis, régua, trocas de cedente e cargas gravam ator, data, antes e depois, sem edição nem apagamento. **Segurança:** documento do pagador fora de log, trilha, arquivo de retorno e mensagem da régua em claro (CC-18). **Desempenho:** sem meta numérica agora (decisão 11 do Tide).
- **Dados de exemplo (inventados):** Atlas Comércio Ltda (cedentes "Faturamento principal" e "Loja filial"); pagadora Nova Rota Transportes (contato Marina Duarte); Ateliê Verde; pagadora pessoa física Helena Prado. Valores como em P156 (R$ 1.000,00, vencimento 15/01/2027).

## 5. Normas, fontes e perguntas (com recomendação)

### 5.1 Fonte e data de cada ponto de norma ou layout

| Ponto                                             | Fonte consultada (22/12/2026)                                                                                                                                                                                                                                                                                                        | Situação                                                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Layout CNAB 240 cobrança                          | Página oficial [Febraban, Layout CNAB 240](https://portal.febraban.org.br/pagina/3053/33/pt-br/layout-240): lista V10.9 (14/10/2021), V10.10 (30/08/2022) e V10.11 como a mais recente                                                                                                                                               | Versão mais nova **sem data confirmada**; conteúdo dos PDFs não lido; convênio do banco: **verificar**        |
| CNAB 400                                          | Nenhuma fonte oficial achada; não é padrão Febraban                                                                                                                                                                                                                                                                                  | **Fora desta versão** (decisão do Tide, 23/12/2026); só o 240                                                 |
| Registro, baixa e troca de beneficiário na Núclea | Site da Núclea (manuais MAPX, ex.: MAPX-OP096-2021 da Registradora Núclea); apresentação do Bacen sobre a plataforma centralizada de boletos ([bcb.gov.br](https://www.bcb.gov.br/content/estabilidadefinanceira/Documents/sistema_pagamentos_brasileiro/Forum_SPB/Plataforma_centralizada_de_registro_de_boletos_de_pagamento.pdf)) | Documentos localizados, **não lidos**; a regra de troca de beneficiário **não foi encontrada**: **verificar** |
| Res. BCB 443/2024 e Circ. 3.598/2012 (boleto)     | Conferidas em P162 (22/12/2026); ver quadro 0.3 de P156                                                                                                                                                                                                                                                                              | Artigos: **verificar**, como em P156                                                                          |
| LGPD art. 18 e CDC art. 42 (régua)                | E08 (consulta de 19/12/2026, fonte não oficial)                                                                                                                                                                                                                                                                                      | **Não reconferidas hoje**; **verificar**                                                                      |
| Limites de multa e juros                          | E08 RN-8.57 (CDC art. 52 §1º)                                                                                                                                                                                                                                                                                                        | **Verificar** em fonte oficial                                                                                |

### 5.3 Decisões do Tide, 23/12/2026 (comunicacao/26, seção 12, "aceito recomendações", 15h06)

- **Pergunta 2 (CNAB) → decidida (item 3):** só o layout **CNAB 240 da Febraban**; o **400 fica de fora** (CX-01, RN-CX01-01, critério 10; CX-02 acompanha o mesmo layout). A **versão do 240 aceita pelo banco continua "verificar"** (a V10.11 da página da Febraban segue sem data confirmada, quadro 5.1). O **documento de arquitetura de arquivos (A-18, SDD de arquivos) precisa nascer antes do código** da carga e do retorno.
- **Pergunta 4 (dia não útil na carga) → decidida (item 2, mesma decisão de CC-03):** aceitar e pagar no próximo dia útil, sem encargo; só feriado nacional no início; feriado local só avisa (CX-01, RN-CX01-04, critério 11).
- As perguntas 1, 3 e 5 em diante seguem abertas, com a recomendação de cada uma; os números foram mantidos por causa das remissões.

### 5.2 Perguntas ao Tide (cada uma com recomendação)

**1. Troca de cedente "no envio" e "no recebimento":** o que cada uma significa? As fontes só têm a troca de cedente antes do pagamento (CC-09). _Recomendo_ manter CX-05 como a troca antes do pagamento e **não construir CX-06** até o Tide dizer o fluxo; se for trocar quem recebe o crédito, é história do razão (arquiteto), e o que a Núclea aceita é "verificar".

**2.** _Decidida em 23/12/2026 (seção 5.3): só CNAB 240 Febraban, 400 fora; versão aceita pelo banco segue "verificar"._

**3. Duplicidade e limites da carga CNAB:** qual a chave de duplicidade (cedente + número do documento, cedente + nosso número da remessa, ou hash do arquivo), e tamanho máximo do arquivo, de registros e do período do retorno? _Recomendo_ cedente + número do documento por registro, mais `solicitacaoId`; limites a definir com o arquiteto, sem número no texto até lá.

**4.** _Decidida em 23/12/2026 (seção 5.3), pela mesma decisão da pergunta 4 de P156._

**5. Teto de multa e juros no perfil:** limitar a 2% e 1% ao mês em todos os perfis, ou depender do contrato (consumidor ou não)? _Recomendo_ manter 2% e 1% (os limites de CC-03) até o jurídico confirmar a fonte.

**6. Pagadores e beneficiários, "relacionamento":** o pagador pode ser desativado ou excluído, e há vínculo pagador × cedente (por exemplo, "este pagador só recebe deste cedente")? As fontes não dizem. _Recomendo_ **desativar, nunca excluir** (o boleto guarda a fotografia), e **sem vínculo pagador × cedente** nesta versão.

**7. Perfil em uso e vigência:** pode apagar perfil usado por boletos já emitidos, e dois perfis vigentes ao mesmo tempo no mesmo cedente? _Recomendo_ nunca apagar (só desativar) e um único padrão por vez, como em RN-CX03-04.

**8. Régua: passos, canal, horário e frequência:** quais deslocamentos (D−5 a D+10 são proposta do PO), e-mail só ou também SMS, horário de 9h e limite de lembretes por boleto? _Recomendo_ **só e-mail** na primeira versão, os passos de E08, 9h de Brasília, e máximo de 1 lembrete por dia por boleto; os limites jurídicos de horário e frequência ficam "verificar".

**9. Marca "não receber" do pagador:** onde mora e quem registra (pagador, módulo de notificações, canal de descadastro)? _Recomendo_ campo do pagador do Core (CC-02), gravado quando o módulo de notificações informar o pedido; o desenho final é do arquiteto.

**10. Prioridade e ordem:** com as 4 histórias de CNAB, perfis e régua mais as 2 de troca, qual a ordem? _Recomendo_ perfis (CX-03), depois CNAB (CX-01 e CX-02, que reaproveita CC-03 e CX-03), depois régua (CX-04, que depende do módulo de notificações), e CX-05; CX-06 só depois da pergunta 1.

**11. Para o arquiteto, sem custo ao Tide:** confirmar nomes de rota, campos e códigos de erro das seis histórias (todos "proposta do arquiteto") e a interface que o mock da Núclea terá para CNAB (nenhuma hoje, mock seção 3).

---

## 6. Sugestão de cartões (não criados)

Só sugestão para o orquestrador; **nenhum cartão foi criado** e nada foi liberado.

| História      | Papel                       | Dependências                         |
| ------------- | --------------------------- | ------------------------------------ |
| CX-03 Perfis  | backend (Core)              | CC-01, CC-03, CC-06                  |
| CX-01 e CX-02 | backend (Core), QA primeiro | CX-03, CC-05, CC-13, SDD de arquivos |
| CX-04 Régua   | backend (Core)              | CC-02, CC-07, módulo de notificações |
| CX-05         | backend (Core)              | CC-09, CC-11                         |
| CX-06         | nenhum                      | pergunta 1                           |

_Fim. Rascunho de produto, **planejado, não liberado para implementação**. Nenhum código, contrato novo ou dado real foi criado ou alterado._
