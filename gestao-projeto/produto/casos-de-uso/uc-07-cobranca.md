# UC-07 · Cobrança: emitir e receber boletos

**Para:** Tide · **Autor:** po-cobranca · **Data:** 19/12/2026 · **Cartão:** P94-PO-UC-COBRANCA
**Origem:** SDD-07 (`arquitetura/sdd/SDD-07-cobranca.md`), regras `produto/regras/cobranca.md` (RC-nn, A-nn), épico E08 (`produto/epicos/E08-cobranca.md`, histórias H8.1 a H8.11).

Este documento conta, sem termo técnico, como a empresa cliente cobra os seus clientes por boleto e recebe o dinheiro na conta. Depois do caso de uso vêm os diagramas e a seção **Potencial de negócio**, que é a parte para decisão.

---

## 1. Caso de uso

| Campo                       | Conteúdo                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Código**                  | UC-07                                                                                                                                                                                                                                            |
| **Nome**                    | Cobrança: emitir e receber boletos                                                                                                                                                                                                               |
| **Ator principal**          | Usuário da empresa cliente com permissão de **Emissão** (só emite) ou de **Gestão** (vê, altera, cancela, protesta). O **Master** tem tudo.                                                                                                      |
| **Outros atores**           | Pagador (quem deve; paga em qualquer banco ou pelo link), Aprovador (outro usuário da empresa, com permissão de aprovar em Cobrança), Núclea (registro e baixa dos boletos, **simulada nesta versão**), Retaguarda do banco (resolve diferenças) |
| **Objetivo**                | A empresa emite boletos para os seus clientes, acompanha quem pagou e quem atrasou, age sobre os vencidos e recebe o valor creditado na conta, com tarifa separada.                                                                              |
| **Pré-condições**           | 1) Conta da empresa ativa. 2) Produto Cobrança ligado para o parceiro. 3) Pelo menos um cedente (beneficiário) ativo na conta, criado pela retaguarda. 4) Usuário com a permissão da ação.                                                       |
| **Pós-condição de sucesso** | Boleto registrado e "a vencer"; ou, após o pagamento, boleto "pago", valor creditado e tarifa lançada à parte. Tudo no histórico, com quem fez e quando.                                                                                         |
| **Pós-condição de falha**   | Nada é gravado pela metade na emissão. Instrução negada ou reprovada não muda o boleto.                                                                                                                                                          |

### 1.1 Fluxo principal (emitir, registrar, receber)

1. O usuário abre Cobrança e escolhe **Emitir boleto**.
2. Escolhe o **cedente** (quem cobra) entre os ativos da conta.
3. Escolhe o **pagador**: um já cadastrado ou um novo (CPF ou CNPJ, nome, e-mail, CEP e endereço). Pode marcar "Salvar pagador".
4. Escolhe o tipo: **simples**, **parcelado** ou **recorrente** (de 2 a 120 boletos por pedido).
5. Informa, para cada boleto: valor (R$ 1,00 a R$ 99.999.999,99), vencimento (dia útil), descrição, juros (0 a 1% ao mês), multa (0 a 2%) e desconto por antecipação (0 a 99%, com data até o vencimento).
6. Confere o resumo e confirma. O sistema valida tudo **antes** de gravar: se um boleto está errado, nenhum é emitido.
7. O sistema dá a cada boleto um **nosso número** que nunca se repete e gera a **linha digitável** e o **código de barras**.
8. O boleto é enviado ao registro. Aceito, vira **"a vencer"** e conta a tarifa de emissão. O usuário vê os boletos emitidos.
9. O usuário envia por e-mail ao pagador (quem só emite pode enviar os que acabou de emitir).
10. O pagador paga em qualquer banco. O pagamento chega ao banco como **baixa efetiva**.
11. O sistema credita na conta da empresa o **valor realmente pago**, marca o boleto como **pago**, lança a tarifa em linha separada e grava no histórico.
12. Todo dia útil, o sistema confere boletos, baixas e créditos. Diferença vira pendência para a retaguarda, nunca é corrigida em silêncio.

### 1.2 Fluxos alternativos

**A1. Gerir boletos vencidos ou em aberto** (Gestão). Escolhe de 1 a 120 boletos da conta e uma ação:

| Ação                 | Quando pode                                             | Aprovação                                      |
| -------------------- | ------------------------------------------------------- | ---------------------------------------------- |
| Cancelar             | boleto em aberto                                        | não precisa                                    |
| Prorrogar vencimento | nova data maior que a atual, a partir de hoje, dia útil | precisa se Operador, ou Master acima da alçada |
| Abater valor         | só vencido; sobra pelo menos R$ 1,00                    | idem                                           |
| Protestar            | vencido há pelo menos N dias (hoje 5)                   | idem                                           |
| Negativar            | vencido e ainda não negativado                          | idem                                           |
| Trocar cedente       | cedente ativo da mesma conta; boleto não protestado     | idem                                           |

Se a ação precisa de aprovação, o pedido vai para a fila de Aprovações, o boleto **não muda** até a decisão e fica travado para outra instrução. Outro usuário (nunca quem pediu) aprova ou reprova. Aprovado, o sistema confere de novo o boleto antes de aplicar.

**A2. Parcelado e recorrente.** Os vencimentos precisam ser diferentes entre si; cada parcela é um boleto próprio, numerado de 1 a N.

**A3. Pagador novo.** Com "Salvar pagador" o cadastro é criado junto; sem, o dado só fica fotografado no boleto.

**A4. Link de pagamento.** O usuário de Gestão cria um link (valor ou valor aberto, validade, meios). O pagador abre a página pública, informa só nome, documento e e-mail, e gera um boleto. Pago por um meio, os outros deixam de valer.

**A5. Pagamento diferente do esperado ou repetido.** Ver erros E8 a E10: o valor entra na conta e a retaguarda recebe uma pendência.

**A6. Demonstração.** Em ambiente de demonstração, o usuário pode **simular o pagamento** de um boleto aberto, para mostrar o crédito.

### 1.3 Erros e o que o cliente vê

| #   | Situação                                                      | Mensagem ao cliente                                                                                                                 | Regra         |
| --- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| E1  | Vencimento em fim de semana ou feriado nacional               | "Escolha um dia útil."                                                                                                              | RC-07, CB-06  |
| E2  | Desconto sem data, ou data depois do vencimento               | "Informe uma data de desconto até o vencimento."                                                                                    | RC-18, CB-08  |
| E3  | CPF ou CNPJ com dígito inválido                               | "Confira o CPF ou CNPJ."                                                                                                            | RC-05, CB-09  |
| E4  | Valor acima do limite do banco ou do parceiro                 | "Informe um valor entre R$ 1,00 e R$ 99.999.999,99." (o limite menor, quando houver, vale)                                          | RC-06, CB-05  |
| E5  | Parcelas com o mesmo vencimento, ou fora de 2 a 120           | "Confira as parcelas: cada uma precisa de um vencimento diferente."                                                                 | CB-10         |
| E6  | Cedente desativado                                            | "Este cedente não está ativo."                                                                                                      | CB-01         |
| E7  | Registro recusado pela Núclea                                 | O boleto aparece como **recusado**, com o motivo; não gera tarifa; não aceita ação nem pagamento                                    | RC-12, CB-17  |
| E8  | Pagamento de valor diferente do calculado                     | Crédito do valor pago; pendência `valor_divergente` para a retaguarda (dúvida A-08)                                                 | CB-42         |
| E9  | Boleto já pago e pago de novo                                 | Não credita de novo; pendência `pagamento_duplicado`; devolução ao pagador pela retaguarda                                          | CB-43         |
| E10 | Pago depois de cancelado (corrida)                            | Credita, continua "cancelado", pendência `pago_apos_baixa`                                                                          | CB-44         |
| E11 | Ação em boleto que não está em aberto                         | "A ação só pode ser feita em boletos em aberto."                                                                                    | CB-30         |
| E12 | Prorrogação com data ruim                                     | "Escolha uma data após o vencimento atual e a partir de hoje."                                                                      | CB-31         |
| E13 | Abatimento que deixa menos de R$ 1,00                         | "O abatimento deve deixar um saldo de pelo menos R$ 1,00 no boleto vencido."                                                        | CB-31         |
| E14 | Protesto antes do prazo                                       | "O protesto está disponível após N dias de atraso."                                                                                 | CB-31         |
| E15 | Negativação em boleto não vencido ou já negativado            | "Selecione um boleto vencido que ainda não foi negativado."                                                                         | CB-31         |
| E16 | Boleto já tem instrução esperando aprovação                   | "Este boleto já tem uma instrução aguardando aprovação."                                                                            | CB-34         |
| E17 | Aprovada, mas o boleto foi pago ou cancelado nesse meio tempo | Histórico: "Instrução aprovada. Boleto indisponível para a ação."                                                                   | CB-35         |
| E18 | Usuário sem permissão                                         | Ação não aparece; se forçada, o servidor nega e registra a tentativa                                                                | RN-38, SDD-02 |
| E19 | Link vencido, pago ou desativado                              | "Este link não aceita mais pagamentos."                                                                                             | CB-56         |
| E20 | Meio de pagamento do link não liberado (cartão)               | "Este meio de pagamento não está disponível."                                                                                       | CB-55         |
| E21 | Conta bloqueada ou encerrada                                  | A emissão é recusada: conta indisponível                                                                                            | CB-13         |
| E22 | Registradora fora do ar                                       | O boleto fica "em registro" e o sistema tenta de novo (1, 5, 15, 60 min, depois a cada hora); passadas 24 h, a retaguarda é avisada | CB-18         |

### 1.4 Regras aplicadas

Boleto e emissão: RC-01 a RC-15 (SDD CB-01 a CB-13). Encargos: RC-16 a RC-21 (CB-20 a CB-22). Instruções, protesto e negativação: RC-22 a RC-32 (CB-30 a CB-36). Liquidação e conciliação: RC-33 a RC-38 (CB-40 a CB-49). Link: RC-42, RC-43 (CB-55 a CB-60). Permissão e auditoria: RC-44, RC-45; E14 RN-31, RN-35, RN-37, RN-38.

### 1.5 Histórias e SDD de origem

Épico E08: H8.1 (carteira), H8.2 (emitir), H8.3 (gerir em lote), H8.4 (instruções, protesto, negativação, trocar cedente), H8.6 (pagadores e grupos), H8.7 (link). Fora desta versão: H8.5 (planilha), H8.8 (CNAB), H8.9 (perfis), H8.10 (lembretes), H8.11 (pagar boleto como pagador, que é do UC de pagamentos). SDD: SDD-07 (principal), SDD-02 (permissões), SDD-03 (tarifas), SDD-04 (aprovações), SDD-05 (Pix, para o link).

---

## 2. Diagramas de atividade

### 2.1 Emitir e registrar

**Legenda.** Retângulo: passo. Losango: decisão do sistema. Raias: quem faz. Verde = fim com sucesso; vermelho = fim com erro. **Origem:** SDD-07 seções 5 (CB-01 a CB-19) e 4.2; histórias H8.1, H8.2, H8.6; regras RC-05 a RC-15, RC-41.

```mermaid
flowchart TD
  subgraph U["Usuário da empresa"]
    A["Escolhe cedente, pagador, tipo e dados dos boletos"]
    Z1["Vê os boletos a vencer e pode enviar por e-mail"]
    Z2["Vê o erro e corrige"]
  end
  subgraph S["Sistema do banco"]
    B{"Tem permissão de Emissão?"}
    C{"Conta ativa e cedente ativo?"}
    D{"Valor dentro do limite do banco e do parceiro?"}
    E{"Vencimento em dia útil, não passado?"}
    F{"Desconto com data até o vencimento?"}
    G{"CPF ou CNPJ válido?"}
    H{"Série correta: 2 a 120, vencimentos diferentes?"}
    I["Grava tudo ou nada: nosso número, linha digitável, código de barras"]
    J["Envia ao registro"]
    K["Tarifa de emissão e histórico: emitido e registrado"]
    L["Boleto recusado com motivo, sem tarifa"]
    M["Em registro: tenta de novo e avisa a retaguarda após 24 h"]
  end
  subgraph N["Núclea simulada"]
    R{"Aceita o registro?"}
    T{"Responde?"}
  end
  A --> B
  B -- "não" --> Z2
  B -- "sim" --> C
  C -- "não" --> Z2
  C -- "sim" --> D
  D -- "não" --> Z2
  D -- "sim" --> E
  E -- "não" --> Z2
  E -- "sim" --> F
  F -- "não" --> Z2
  F -- "sim" --> G
  G -- "não" --> Z2
  G -- "sim" --> H
  H -- "não" --> Z2
  H -- "sim" --> I
  I --> J
  J --> T
  T -- "não" --> M
  M --> T
  T -- "sim" --> R
  R -- "sim" --> K
  R -- "não" --> L
  K --> Z1
  L --> Z2
```

### 2.2 Instruções com limite, alçada e aprovação

**Legenda.** Mesma notação. A decisão "precisa de aprovação" é: Operador sempre; Master só se o valor total passa da própria alçada; cancelar nunca precisa. **Origem:** SDD-07 CB-30 a CB-36; SDD-02 R-12 (alçada); SDD-04 (fila); histórias H8.3 e H8.4; E14 RN-35, RN-38; regras RC-22 a RC-30 e RC-44. A política exata é a dúvida **D-04** abaixo.

```mermaid
flowchart TD
  subgraph U["Gestão (quem pede)"]
    A["Escolhe de 1 a 120 boletos e a ação"]
    Z1["Vê o resultado no histórico"]
    Z2["Vê a mensagem de erro"]
  end
  subgraph S["Sistema do banco"]
    B{"Tem permissão de Gestão: incluir?"}
    C{"Todos os boletos estão em aberto e são da conta?"}
    D{"Regra da ação ok? prazo de protesto, vencido, data, saldo mínimo"}
    E{"Ação é cancelar?"}
    F{"Quem pede é Operador, ou valor total acima da alçada do Master?"}
    G{"Já existe instrução pendente nesse boleto?"}
    H["Envia ao registro e aplica: baixa, nova versão, protesto, negativação"]
    I["Põe na fila de Aprovações. Nada muda no boleto"]
    J["Confere de novo cada boleto e aplica o que ainda vale"]
    K["Instrução reprovada, boleto intacto"]
  end
  subgraph P["Aprovador (outra pessoa)"]
    L{"Tem permissão de aprovar e alçada? Não é quem pediu?"}
    M{"Aprova?"}
  end
  A --> B
  B -- "não" --> Z2
  B -- "sim" --> C
  C -- "não" --> Z2
  C -- "sim" --> D
  D -- "não" --> Z2
  D -- "sim" --> E
  E -- "sim" --> H
  E -- "não" --> F
  F -- "não" --> H
  F -- "sim" --> G
  G -- "sim" --> Z2
  G -- "não" --> I
  I --> L
  L -- "não" --> I
  L -- "sim" --> M
  M -- "não" --> K
  M -- "sim" --> J
  H --> Z1
  J --> Z1
  K --> Z1
```

### 2.3 Receber: liquidação e conciliação

**Legenda.** Mesma notação. "Baixa efetiva" é o aviso de que o boleto foi pago. **Origem:** SDD-07 CB-40 a CB-49 e seção 6; regras RC-28, RC-29, RC-33 a RC-36; manuais Núclea (via fontes secundárias, ver seção 3).

```mermaid
flowchart TD
  subgraph PG["Pagador e Núclea"]
    A["Pagador paga em qualquer banco"]
    B["Núclea envia a baixa efetiva"]
  end
  subgraph S["Sistema do banco"]
    C{"Baixa já processada antes?"}
    D{"Boleto conhecido?"}
    E{"Situação do boleto"}
    F["Calcula o valor esperado do dia: desconto, multa, juros"]
    G["Credita o valor pago na conta e lança a tarifa em linha separada"]
    H{"Valor pago igual ao esperado?"}
    I["Boleto pago, histórico e extrato com duas linhas"]
    J["Pendência: valor divergente"]
    K["Pendência: pagamento duplicado, não credita"]
    L["Pendência: baixa sem boleto, não credita"]
    M["Credita, continua cancelado, pendência: pago após baixa"]
    N["Conferência diária, dia útil 07h: boletos x baixas x créditos"]
  end
  subgraph R["Retaguarda"]
    X["Resolve a pendência com texto; devolução ou ajuste por operação própria"]
  end
  A --> B --> C
  C -- "sim" --> Fim["Ignora, já tratada"]
  C -- "não" --> D
  D -- "não" --> L
  D -- "sim" --> E
  E -- "em registro ou recusado" --> L
  E -- "pago" --> K
  E -- "cancelado" --> M
  E -- "aberto" --> F
  F --> G --> H
  H -- "sim" --> I
  H -- "não" --> J
  J --> I
  I --> N
  K --> X
  L --> X
  M --> X
  J --> X
  N -- "diferença" --> X
```

### 2.4 Link de pagamento

**Legenda.** Mesma notação. **Origem:** SDD-07 CB-55 a CB-60, rotas públicas 4.3; história H8.7; regras RC-42, RC-43. Pix e cartão no link dependem do SDD-05 e de decisão (D-07).

```mermaid
flowchart TD
  subgraph U["Gestão da empresa"]
    A["Cria o link: valor ou aberto, validade, meios"]
    B{"Validade a partir de hoje e meio liberado?"}
    C["Link ativo com endereço público"]
    Z["Vê o erro"]
  end
  subgraph P["Pagador sem login"]
    D["Abre o link"]
    E{"Link ativo e dentro da validade?"}
    F["Informa nome, documento e e-mail e o valor, se aberto"]
    G{"Meio permitido e valor válido?"}
    H["Recebe o boleto para pagar"]
    X["Vê: este link não aceita mais pagamentos"]
  end
  subgraph S["Sistema do banco"]
    I["Emite um boleto simples pelo fluxo 2.1, sem salvar o pagador"]
    J["Pagou: link vira pago e os outros boletos do link são baixados"]
  end
  A --> B
  B -- "não" --> Z
  B -- "sim" --> C --> D --> E
  E -- "não" --> X
  E -- "sim" --> F --> G
  G -- "não" --> X
  G -- "sim" --> I --> H --> J
```

---

## 3. Potencial de negócio

Consulta às fontes em **19/12/2026**. Quando só achei fonte secundária (imprensa, material de banco ou de ERP, manuais hospedados por terceiros), está dito e a regra fica **verificar**. Não consegui abrir o site da Núclea nem os manuais completos (acesso de participante).

### 3.1 Regras de negócio e normas oficiais

| #   | Regra                                                                                                                                                                                                                                                                              | Fonte e data                                                                                                                                                                                              | Status                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N1  | Boleto é registrado numa base centralizada antes de circular; vencimento é o prazo de aceite; conteúdo mínimo definido                                                                                                                                                             | Circular Bacen 3.598/2012, alterada pelas 3.656/2013 e 3.956/2019, bcb.gov.br; lidas em 18/12/2026 (regras/cobranca.md RC-01 a RC-04)                                                                     | confirmada o conceito; artigo exato, **verificar**                                                                                                                        |
| N2  | Baixa **operacional** (tira o boleto de circulação) e baixa **efetiva** (registra o pagamento) são mensagens separadas; há cancelamento da baixa operacional, decurso de prazo da operacional sem efetiva e decurso da efetiva. Prazo para cancelar a baixa operacional: D+2 úteis | Manual de Operações da Base Centralizada de Cobrança (MAPX-OP084/2019 v12) e leiautes DDA (MAPX-OP016), Núclea, hospedados em tdn.totvs.com; FAQ Febraban "Modernização da Cobrança"; busca de 19/12/2026 | **verificar** (fonte secundária; manual vigente é A-01)                                                                                                                   |
| N3  | Pix no boleto: Res. BCB 443/2024 (QR Code Pix no boleto)                                                                                                                                                                                                                           | bcb.gov.br, via imprensa; 18/12/2026                                                                                                                                                                      | **verificar** no texto                                                                                                                                                    |
| N4  | **Cobrança híbrida** (art. 11-AA do Regulamento do Pix, Res. BCB 587 de 18/09/2026): só Pix Cobrança **com vencimento**; oferta **facultativa** ao banco; pago pelo boleto, o Pix correspondente é cancelado (§ 7º); duplicidade devolvida em até 24 h                             | Texto reproduzido em contadores.cnt.br, resumos de compliasset.com, velloza.com.br e cesconbarrieu.com.br; busca de 19/12/2026                                                                            | **verificar** no BCB. **Divergência de data:** quase todas as fontes dizem vigência em **01/02/2027**; uma tabela de consultoria lista o item em **01/07/2027**. Ver D-02 |
| N5  | Protesto segue a Lei 9.492/1997 e a lei da UF; custas do devedor                                                                                                                                                                                                                   | Lei 9.492/1997, não relida no texto; 18/12/2026                                                                                                                                                           | **verificar**                                                                                                                                                             |
| N6  | Negativação exige aviso prévio ao devedor (CDC art. 43 §2º; Súmula 359 STJ, para consumidor). Retirada em até 5 dias úteis após o pagamento                                                                                                                                        | CDC e STJ, não relidos no texto; 18/12/2026                                                                                                                                                               | **verificar**; vale para pagador PJ? (D-05)                                                                                                                               |
| N7  | Multa de até 2% (teto do CDC art. 52 §1º, para consumidor) e juros de até 1% ao mês, sem juros compostos, são o limite que o **portal** adota                                                                                                                                      | contratos do portal (`packages/contratos`); CDC; 18/12/2026                                                                                                                                               | confirmada no portal; base legal para PJ, **verificar**                                                                                                                   |
| N8  | Dados do pagador no link: só o necessário; cartão nunca passa pelo core                                                                                                                                                                                                            | LGPD, Lei 13.709/2018; 18/12/2026                                                                                                                                                                         | **verificar**                                                                                                                                                             |
| N9  | O portal rejeita vencimento em dia não útil; a prática do mercado é aceitar e pagar no dia útil seguinte sem encargo                                                                                                                                                               | RC-07, RC-08, Febraban (cartilha da Nova Plataforma de Cobrança, via Bradesco); 18/12/2026                                                                                                                | decisão do produto, D-03                                                                                                                                                  |
| N10 | Cálculo do dia: desconto até a data; vencido = valor + multa (uma vez) + juros pro rata por dia corrido, cada um arredondado em centavos. Exemplo: R$ 1.000,00, 15/01/2027, pago 25/01: 1.000,00 + 20,00 + 3,33 = **R$ 1.023,33**                                                  | RC-16 a RC-21; SDD CB-20; 18 e 19/12/2026                                                                                                                                                                 | base de 30 dias e arredondamento: **verificar** (A-09)                                                                                                                    |

### 3.2 Riscos e como o fluxo os trata

| Risco                                                            | Tipo                    | Como o fluxo trata                                                                                                            | Falta                                                                                |
| ---------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Pagamento duplicado ou fora do valor                             | operacional             | Baixa idempotente; duplicado não credita e vira pendência; valor pago diferente credita e vira pendência (CB-42, CB-43)       | Prazo e canal para devolver ao pagador                                               |
| Corrida: pago depois de cancelado                                | operacional             | Credita, mantém cancelado, pendência (CB-44)                                                                                  | Regra de quem decide e em quanto tempo                                               |
| Divergência com a Núclea                                         | operacional             | Conferência diária; nada é corrigido em silêncio (CB-49)                                                                      | Hoje só confere o lado interno; falta arquivo da Núclea (A-17)                       |
| Nosso número repetido                                            | operacional             | Registro de todo número já usado; nunca reaproveita (CB-02)                                                                   | Esgota em 9.999.999.999 por cedente (raro)                                           |
| Registro recusado ou fora do ar                                  | operacional             | Situações "recusado" e "em registro", nova tentativa e alerta em 24 h (CB-17, CB-18)                                          | Códigos reais de recusa (A-05)                                                       |
| Fraude do funcionário (cancelar, prorrogar, abater em conluio)   | fraude                  | Permissões separadas por ação; Operador sempre com aprovação; ninguém aprova o que iniciou; histórico imutável (RN-38, CB-33) | Alçada de protesto e negativação (D-04)                                              |
| Boleto falso com a marca do cliente (golpe do boleto adulterado) | fraude                  | Registro obrigatório na base: boleto adulterado não bate com o registro e o banco do pagador recusa                           | Orientar o pagador a conferir o beneficiário no app (DDA)                            |
| Link público adivinhado ou abusado                               | fraude                  | Endereço aleatório, resposta igual para link inexistente ou desativado, limite por IP no BFF (CB-60, SDD-B1)                  | Captcha, se houver abuso                                                             |
| Vazamento de CPF/CNPJ do pagador                                 | regulatório (LGPD)      | Documento só em lugares definidos, nunca em log ou trilha (CB-62)                                                             | Política de retenção (D-08)                                                          |
| Protesto ou negativação indevidos                                | regulatório             | Só vencido; prazo mínimo; aprovação; aviso prévio é do bureau real                                                            | Regras para pagador PJ e convênio (A-11, A-12)                                       |
| Híbrido: duplicidade Pix mais boleto                             | regulatório             | Devolução em até 24 h prevista (RC-39)                                                                                        | Texto oficial e data de vigência (D-02)                                              |
| Núclea real ainda não integrada                                  | regulatório/operacional | Registradora simulada atrás de uma porta trocável (SDD 4.6)                                                                   | **Sem a Núclea, o boleto não circula de verdade.** É o maior risco do produto (D-01) |

### 3.3 Exceções e casos de borda do dia a dia da empresa

1. **Vencimento em feriado local.** O portal só conhece feriado nacional. Uma empresa em cidade com feriado municipal emite para esse dia, e o pagador local não consegue pagar no banco. Recomendo avisar, não bloquear (D-03).
2. **Feriado criado depois da emissão.** Os encargos só contam a partir do próximo dia útil (CB-20).
3. **Pagador com filiais.** Mesmo CNPJ, e-mails diferentes: o cadastro permite documento repetido (SDD 3.3, D7-09).
4. **Cliente paga o boleto da parcela errada.** Pagou a parcela 3 antes da 2: cada parcela é um boleto independente; sem pendência.
5. **Pagou na véspera com desconto, mas o banco do pagador processa no dia seguinte.** O valor esperado usa a **data do pagamento**, não a da chegada.
6. **Pagador pede segunda via ou nova data após o vencimento.** A empresa prorroga (com aprovação) ou emite outro boleto; "negociado" liga o antigo ao novo.
7. **Troca de cedente.** Gera nosso número novo (o portal de hoje) e a regra do PO diz que mantém: divergência, ver D-06.
8. **Instrução em lote com um boleto já pago.** Antes de aplicar, se um falha, o lote inteiro é recusado e aponta o boleto; na aprovação, o lote pode ficar **em parte** de propósito, para não desfazer um pagamento.
9. **Troca de conta durante a sessão.** O pedido é recusado (conta trocada), nunca grava na conta errada.
10. **Link com valor aberto.** O pagador digita o valor; o limite protege contra R$ 0,01 e contra valores absurdos.
11. **Link pago duas vezes** (dois boletos gerados): o segundo vira pagamento duplicado (CB-44).
12. **Recorrência de 120 boletos** com o cliente desistindo no meio: cancelar a série cancela só os não pagos (RC-15).
13. **Boleto recusado fica fora da lista padrão** e das contagens, para não poluir; só aparece no filtro "recusado".
14. **Valor pago maior que o devido** (cliente arredondou para cima). Credita; a regra de aceitar ou devolver é do cadastro do beneficiário (A-08).

### 3.4 Oportunidades (o que os melhores bancos PJ oferecem e o que pode diferenciar)

| #   | Oportunidade                                                                                                                                                                                                                | Evidência de mercado                                                                                                                                                                         | Fonte e data                                                                                                                                                                    | Esforço                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| O1  | **Boleto com QR Code Pix (híbrido) desde o primeiro dia**, com liquidação imediata quando o pagador usa Pix e conciliação automática. Quem oferecer primeiro ganha, porque a oferta é facultativa.                          | Cora inclui o QR Pix em todos os boletos; Omie descreve liquidação em D0 e conciliação automática no ERP; Res. BCB 587 cria a cobrança híbrida e deixa em aberto qual banco oferece primeiro | cora.com.br/blog/conta-pj-cora-facilita-cobrancas; omie.com.br/blog/bolecode-automatize-a-conciliacao-e-antecipe-o-caixa; cesconbarrieu.com.br (Res. 587); buscas de 19/12/2026 | Alto: depende do SDD-05 e do BCB |
| O2  | **Régua de cobrança automática**: lembretes antes, no dia e depois do vencimento por e-mail e WhatsApp, reduz atraso sem trabalho manual. Já está no épico (H8.10).                                                         | Cora descreve notificações automáticas antes, no dia e após o vencimento; Conta Azul tem módulo de automação de cobranças                                                                    | cora.com.br/blog/guia-gestao-de-cobrancas; contaazul.com/automacao-cobrancas; 19/12/2026                                                                                        | Médio                            |
| O3  | **Conciliação automática para o ERP** (integração da conta com o sistema de gestão da empresa; baixa do título assim que o boleto é pago). É o que o cliente PJ mais valoriza e o que faz trocar de banco.                  | Cora afirma integração conta e ERP com emissão, conciliação e controle de recebíveis; Omie e Conta Azul vendem a mesma promessa                                                              | cora.com.br/blog/conta-pj-integrada-sistema-cobranca; omie.com.br/blog/pix-empresarial-automatize-cobrancas-e-conciliacao; 19/12/2026                                           | Médio: expor retorno e API       |
| O4  | **Pix Automático para recorrência B2B**, como alternativa ao boleto recorrente: o pagador autoriza uma vez. Bancos já cobram em média de R$ 0,20 a R$ 0,50 por transação, o que é receita.                                  | Cora compara boleto recorrente e Pix Automático e cita a tarifa; Itaú e C6 têm conteúdo para empresas                                                                                        | cora.com.br/blog/boletos-recorrentes-vs-pix-automatico; blog.itau.com.br/empresas/pix-automatico; c6bank.com.br/blog/pix-automatico-empresas; 19/12/2026                        | Alto: SDD-05                     |
| O5  | **Emissão gratuita como isca e tarifa na liquidação** (modelo da Cora: boleto grátis; ganho em serviços). Como o produto é whitelabel, o parceiro define a tarifa por serviço (já existe `boleto-emitido` e `boleto-pago`). | Cora anuncia emissão gratuita de boletos simples, recorrentes e parcelados                                                                                                                   | cora.com.br/blog/conta-pj-cora-facilita-cobrancas; 19/12/2026                                                                                                                   | Baixo: configuração do parceiro  |
| O6  | **Recebível visível e previsto**: painel com "a receber nos próximos 30 dias", vencidos, taxa de atraso por pagador, e alerta de pagador que atrasa sempre. É dado que o banco já tem.                                      | Guias de gestão de cobrança de bancos digitais priorizam a carteira e o prazo médio                                                                                                          | cora.com.br/blog/guia-gestao-de-cobrancas; 19/12/2026                                                                                                                           | Baixo a médio                    |
| O7  | **Antecipação de recebíveis** sobre boletos a vencer, como porta de entrada do crédito (E de crédito).                                                                                                                      | Prática de bancos PJ; **verificar** com fonte oficial antes de prometer                                                                                                                      | a levantar                                                                                                                                                                      | Alto: crédito e risco            |

### 3.5 Dúvidas para o Tide, cada uma com recomendação

| #        | Dúvida                                                                                                                                             | Recomendação                                                                                                                                                            |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D-01** | Quando contratar o acesso à **Núclea** real? Sem ele o boleto é só simulado e não circula entre bancos.                                            | Abrir já o processo de homologação como participante (ou parceria com um banco já participante) em paralelo ao desenvolvimento; é o caminho mais longo do produto.      |
| **D-02** | **Vigência do híbrido**: 01/02/2027 (maioria das fontes) ou 01/07/2027 (uma consultoria)? O banco oferece o híbrido?                               | Tratar 01/02/2027 como data de risco, confirmar no texto da Res. BCB 587 e decidir oferecer **logo no início**, pelo ganho competitivo (O1).                            |
| **D-03** | Vencimento em dia não útil: **rejeitar** (como o portal hoje) ou **aceitar** e pagar no dia útil seguinte (prática do mercado)? Feriado municipal? | Aceitar e prorrogar sem encargo, como o mercado, e avisar feriado local. Rejeitar causa atrito com cliente que importa planilha e CNAB. Exige mudar RC-07 e CB-06.      |
| **D-04** | **Quem aprova** protesto e negativação, e em que valor? Hoje: Operador sempre, Master acima da própria alçada, cancelar nunca.                     | Manter, e exigir também aprovação para **cancelar boleto acima de um valor** (ação que mais abre fraude interna sem trilha de aprovação). Valor a definir por parceiro. |
| **D-05** | Negativação vale para pagador **PJ**? O aviso prévio do CDC é para consumidor.                                                                     | Liberar só para pagador pessoa física no início, e PJ após parecer jurídico.                                                                                            |
| **D-06** | Trocar cedente: **mantém** o nosso número (RC-23) ou **gera novo** (portal de hoje)?                                                               | Gerar novo, que é o que o portal e a Núclea suportam com baixa e novo registro; ajustar o texto da RC-23.                                                               |
| **D-07** | **Cartão e Pix no link** entram nesta versão?                                                                                                      | Pix no link junto com o SDD-05; cartão fica para depois (exige adquirente, A-20).                                                                                       |
| **D-08** | Por quanto tempo guardar o CPF/CNPJ do pagador do link e os boletos?                                                                               | Boletos pelo prazo de guarda fiscal e contábil do banco (a confirmar com compliance); dado do pagador do link só o necessário e sem cadastro.                           |
| **D-09** | Pagamento a menor, a maior ou após o vencimento: aceitar (A-08)?                                                                                   | Aceitar só o valor calculado (padrão do mercado) e levar a divergência à retaguarda; permitir parcial como opção por cedente depois.                                    |
| **D-10** | **Tarifa** de emissão e de liquidação: quem define (banco ou parceiro)? (A-16)                                                                     | O parceiro define por serviço; o banco fixa só o piso. Sugerir emissão grátis e tarifa na liquidação (O5).                                                              |

### 3.6 Pontos em que as fontes divergem

| #   | Divergência                                                                                        | Resolução provisória                                         |
| --- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| V1  | Vigência do híbrido: 01/02/2027 × 01/07/2027                                                       | D-02                                                         |
| V2  | Troca de cedente: RC-23 mantém o nosso número × portal gera novo                                   | D-06                                                         |
| V3  | Abatimento: RC-22 aceita em qualquer boleto não pago × portal só em vencido                        | vale o portal (SDD V2); validar                              |
| V4  | Arredondamento: RC-21 cada encargo × portal arredonda o percentual somado                          | vale RC-21 (SDD V3)                                          |
| V5  | RC-12 "boleto recusado não nasce" × SDD guarda com situação "recusado"                             | vale o SDD, pois nada se apaga e o nosso número já foi gasto |
| V6  | Instruções "conceder desconto" e "alterar encargos" existem na RC-22 mas não no contrato do portal | fora desta versão (SDD V6)                                   |

---

**Referências consultadas em 19/12/2026 (fontes secundárias, todas "verificar"):** [Núclea e Febraban, manuais e FAQ hospedados na TOTVS](https://tdn.totvs.com.br/download/attachments/686483313/FAQ%20-%20Moderniza%C3%A7%C3%A3o%20da%20Cobran%C3%A7a%20-%20FEBRABAN.pdf?api=v2) · [Res. BCB 587/2026](https://www.contadores.cnt.br/legislacoes/resolucao-bcb-no-587-de-18-09-2026.html) · [Análise da Res. 587](https://cesconbarrieu.com.br/resolucao-bcb-no-587-2026-novas-obrigacoes-e-impactos-para-participantes-do-pix/) · [Cora: cobranças](https://www.cora.com.br/blog/conta-pj-cora-facilita-cobrancas/) · [Cora: gestão de cobranças](https://www.cora.com.br/blog/guia-gestao-de-cobrancas/) · [Cora: boleto recorrente x Pix Automático](https://www.cora.com.br/blog/boletos-recorrentes-vs-pix-automatico/) · [Omie: boleto com QR Pix](https://www.omie.com.br/blog/bolecode-automatize-a-conciliacao-e-antecipe-o-caixa/) · [Itaú: Pix Automático](https://blog.itau.com.br/empresas/pix-automatico).
