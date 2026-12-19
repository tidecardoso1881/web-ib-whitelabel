# Especificação funcional · Saldo e extrato

> Documento do piloto, escrito pela área de produto (Onboarding e Conta) para o Tide ler de ponta a ponta, sem termo técnico. Parte do caso de uso [UC-01](../casos-de-uso/uc-01-saldo-extrato.md), que não foi alterado. Consulta às fontes oficiais: **19/12/2026**.

---

## 1. Identificação

| Campo                   | Conteúdo                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tema**                | Saldo e extrato da conta corrente PJ                                                                                                                    |
| **Código**              | EF-01 (especificação funcional do tema do caso de uso UC-01)                                                                                            |
| **Versão**              | 0.1 (piloto, para aprovação do Tide)                                                                                                                    |
| **Data**                | 19/12/2026                                                                                                                                              |
| **Autor**               | PO de Onboarding e Conta                                                                                                                                |
| **Épico de origem**     | CORE-NEG (visão de negócio do core), com [E05 · Extrato e comprovantes](../epicos/E05-extrato.md) e [E17 · Core banking](../epicos/E17-core-banking.md) |
| **Histórias de origem** | H5.1 a H5.6 (E05); H17.1 e H17.12 (E17); H14.12 e RN-31 a RN-33 (E14, permissões); H16.3 (app)                                                          |
| **Base técnica**        | [SDD-03 · Contas e extrato](../../arquitetura/sdd/SDD-03-contas-extrato.md), regras C-01 a C-14, C-22, C-32                                             |
| **Status**              | **Rascunho para aprovação.** As seis histórias do E05 estão "em dev" (código entregue, falta o aceite do Tide). Há dúvidas abertas na seção 11.         |

---

## 2. Objetivo

- **Como:** o cliente PJ abre o Extrato no portal (ou no app) e vê o saldo no topo e a lista de movimentações da conta escolhida, com filtros, totais, comprovante e exportação.
- **O quê:** consultar o **saldo certo e o extrato certo**: o mesmo número que a retaguarda vê, calculado num lugar só (o core do banco), achar uma movimentação, tirar o comprovante e levar o extrato para a contabilidade.
- **Para quê:** o financeiro da empresa saber quanto tem em caixa, conferir o que entrou e saiu, provar um pagamento a um fornecedor e fechar a contabilidade sem digitar nada.
- **Resultado de negócio:** menos chamados de "o saldo está diferente", menos pedido de extrato por e-mail à retaguarda, comprovantes que o fornecedor aceita e uma consulta que serve de vitrine na demonstração do banco do parceiro. Para o banco, o extrato é o primeiro lugar que o cliente olha: se o número estiver errado, a confiança acaba.

---

## 3. Escopo

| Dentro                                                            | Fora                                                                                             |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Saldo contábil, bloqueado e disponível no topo                    | Executar transferência, Pix, boleto (casos de uso próprios; aqui só a regra do saldo disponível) |
| Lista de movimentações realizadas e futuras (agendadas), por dia  | Cancelar agendamento (é do caso de uso de Pix e agendamentos)                                    |
| Abas Tudo, Entradas, Saídas, Futuros                              | Tela Multicontas e consolidado entre contas (Master; E14 Q14.15)                                 |
| Filtros (período, canal, tipo, faixa de valor, busca)             | Tarifas e extrato anual de tarifas (caso de uso de tarifas)                                      |
| Consolidado diário e mensal                                       | Mensagem de sessão expirada (SDD-01, acesso)                                                     |
| Comprovante (ver, baixar PDF, copiar identificador, compartilhar) | Ajuste de saldo e baixa de boleto pela retaguarda (caso de uso de retaguarda)                    |
| Exportar em PDF e planilha (CSV)                                  | Exportar OFX, alertas, conciliação com ERP: oportunidades, ainda sem decisão (seção 11)          |
| Ocultar valores                                                   | Extrato de cartão e de crédito                                                                   |
| Consulta da retaguarda, com motivo e trilha                       | Conta encerrada visível no IB (dúvida P-4)                                                       |

---

## 4. Atores e perfis

| Ator                        | Quem é                                             | O que faz neste tema                                            |
| --------------------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| **Usuário da empresa (PJ)** | Ex.: Marina Duarte, Master da Atlas Comércio Ltda. | Consulta saldo e extrato, filtra, tira comprovante, exporta     |
| **Core do banco**           | Sistema que guarda contas e lançamentos            | Calcula saldo e extrato; fonte única                            |
| **Retaguarda Sinergia**     | Equipe do banco                                    | Consulta o extrato do cliente, **sempre com motivo registrado** |
| **Módulo de agendamentos**  | Sistema dos Pix agendados                          | Fornece os lançamentos futuros                                  |

### O que cada perfil de permissão enxerga

| Perfil                                               | Saldo                                                       | Extrato e comprovante | Exportar   | Botões que mexem no dinheiro (ex.: cancelar agendamento) |
| ---------------------------------------------------- | ----------------------------------------------------------- | --------------------- | ---------- | -------------------------------------------------------- |
| **Master** (Marina Duarte)                           | Vê                                                          | Vê                    | Sim        | Vê, conforme as outras permissões                        |
| **Operador com Transacional › Extrato › Visualizar** | Vê (até o Tide responder P-3)                               | Vê                    | Sim        | **Não vê**                                               |
| **Pessoa sem a permissão Extrato**                   | Menu nem mostra o Extrato; pelo endereço, o servidor recusa | Não                   | Não        | Não                                                      |
| **Pessoa sem vínculo ativo com a conta**             | A conta se comporta como inexistente                        | Não                   | Não        | Não                                                      |
| **Retaguarda Sinergia**                              | Vê, com motivo                                              | Vê, com motivo        | Sob pedido | Não neste tema                                           |

Extrato é só **Visualizar**: não existe "executar" nesta área (E14 RN-31 e RN-33).

---

## 5. Diagrama de casos de uso

```mermaid
flowchart LR
  P([Usuário da empresa PJ])
  R([Retaguarda Sinergia])
  C([Core do banco])
  G([Módulo de agendamentos])

  subgraph EF01["Saldo e extrato"]
    U1((UC-01.1 Consultar saldo))
    U2((UC-01.2 Consultar e filtrar extrato))
    U3((UC-01.3 Ver consolidado diário e mensal))
    U4((UC-01.4 Abrir comprovante))
    U5((UC-01.5 Exportar extrato))
    U6((UC-01.6 Consultar extrato pela retaguarda))
  end

  P --> U1
  P --> U2
  P --> U3
  P --> U4
  P --> U5
  R --> U6
  U2 -. inclui .-> U1
  U3 -. estende .-> U2
  U4 -. estende .-> U2
  U5 -. estende .-> U2
  U1 --- C
  U2 --- C
  U2 --- G
  U6 --- C
```

**Legenda (texto):** à esquerda estão os atores humanos (o usuário da empresa e a retaguarda) e à direita os sistemas de apoio (core e módulo de agendamentos). Os círculos são os casos de uso do tema. "Inclui" quer dizer que consultar o extrato sempre mostra o saldo; "estende" quer dizer que consolidado, comprovante e exportação partem da tela do extrato. O core serve a todos os casos de uso; só a consulta do extrato também busca os lançamentos futuros no módulo de agendamentos.

---

## 6. Especificação de cada caso de uso

### UC-01.1 · Consultar saldo

| Campo                | Conteúdo                                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ator**             | Usuário da empresa (PJ) com Extrato › Visualizar                                                                                               |
| **Pré-condição**     | Logado; conta da sessão escolhida; vínculo ativo com a conta, no mesmo parceiro; empresa não suspensa; conta não encerrada; permissão marcada. |
| **Pós-condição**     | Nada muda no dinheiro (só consulta). O saldo mostrado é o do core, na hora da consulta.                                                        |
| **Regras aplicadas** | RN-01, RN-02, RN-03, RN-04, RN-06, RN-19                                                                                                       |
| **Telas**            | T-01 Extrato (topo), T-07 Extrato no app (saldos)                                                                                              |

**Fluxo básico**

1. A pessoa abre **Extrato** (ou a tela de saldos no app).
2. O sistema confere login, vínculo com a conta, situação da empresa e permissão. (RN-02, RN-03)
3. O sistema lê o saldo contábil, o valor bloqueado e o disponível no core. (RN-01, RN-04)
4. O sistema mostra o **saldo** em destaque no topo. (RN-04)
5. Se há valor bloqueado, mostra também **Bloqueado** e **Disponível** abaixo do saldo. (RN-06)
6. A pessoa lê o saldo e segue para o extrato (UC-01.2) ou sai. Nenhum dinheiro foi movido.

**Fluxos alternativos**

| Código | Sai do passo | Quando                                                                     | O que acontece                                                                                              |
| ------ | ------------ | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| A1     | 5            | Conta com **valor bloqueado** (ordem judicial, administrativa ou garantia) | Mostra Bloqueado e Disponível; o cliente vê só o total, **sem o número do processo** (P-5).                 |
| A2     | 4            | Conta **bloqueada** pela retaguarda                                        | O saldo e o extrato abrem normalmente; a conta continua **recebendo**; só a saída é recusada (SDD-03 C-01). |
| A3     | 4            | **Ocultar valores** ligado                                                 | O saldo aparece como "R$ •••". (RN-19)                                                                      |
| A4     | 3            | Conta recém-aberta, sem lançamento                                         | Mostra R$ 0,00 e o estado vazio do extrato.                                                                 |

**Fluxos de exceção**

| Código | Sai do passo | Situação                                         | O que o cliente vê                                                                                           |
| ------ | ------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| E1     | 2            | Sem a permissão Extrato                          | O menu não mostra o Extrato; pelo endereço, o servidor recusa.                                               |
| E2     | 2            | Empresa suspensa                                 | Bloqueio depois do login (tela do acesso, SDD-01); o saldo não abre.                                         |
| E3     | 2            | Conta encerrada, de outra empresa ou sem vínculo | A conta se comporta como **inexistente** (não revela que existe).                                            |
| E4     | 3            | Core fora do ar                                  | "Não conseguimos carregar o extrato agora" + botão **Tentar de novo**; **nenhum saldo é mostrado no lugar**. |

---

### UC-01.2 · Consultar e filtrar o extrato

| Campo                | Conteúdo                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| **Ator**             | Usuário da empresa (PJ) com Extrato › Visualizar                                                |
| **Pré-condição**     | As mesmas do UC-01.1.                                                                           |
| **Pós-condição**     | Nada muda no dinheiro. Os filtros ficam no endereço da página (podem ser copiados e reabertos). |
| **Regras aplicadas** | RN-01, RN-05, RN-07 a RN-12, RN-15, RN-16, RN-18, RN-19, RN-20, RN-21, RN-22                    |
| **Telas**            | T-01 Extrato, T-02 Filtros, T-03 Lista, T-07 e T-08 (app)                                       |

**Fluxo básico**

1. A pessoa abre **Extrato** (o saldo aparece pelo UC-01.1).
2. O sistema usa o período padrão: **últimos 30 dias contando hoje**. (RN-05)
3. O sistema lista as movimentações **do mais recente ao mais antigo**, agrupadas por dia, com hora, descrição, contraparte, canal e valor com "+" (entrada) ou "−" (saída). (RN-07, RN-08)
4. O sistema mostra a quantidade por aba (**Tudo, Entradas, Saídas, Futuros**) e os totais de entradas e saídas do **período inteiro**, não só da página. (RN-09, RN-10)
5. A pessoa refina: período (7, 15, 30, 90 dias ou datas), canais, tipo, faixa de valor e busca por nome. (RN-11)
6. O sistema atualiza lista, contagens e totais e grava os filtros no endereço. (RN-12)
7. A pessoa carrega mais itens ("Carregar mais") até achar o que procura.
8. A pessoa pode abrir um comprovante (UC-01.4), ver o consolidado (UC-01.3) ou exportar (UC-01.5).

**Fluxos alternativos**

| Código | Sai do passo | Quando                                      | O que acontece                                                                                                                     |
| ------ | ------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| A1     | 4            | Pix agendado ativo ou lançamento **futuro** | Aparece na aba **Futuros**, fora do saldo do dia e fora do consolidado; clicar abre o agendamento, sem comprovante. (RN-16, RN-20) |
| A2     | 3            | **Ocultar valores** ligado                  | Saldos do dia, linhas, totais e exportação mostram "R$ •••". (RN-19)                                                               |
| A3     | 3            | Pessoa só com **Visualizar**                | Vê tudo, mas não vê botão que mexe no dinheiro (cancelar agendamento). (RN-03)                                                     |
| A4     | 3            | Devolução de Pix                            | Devolução de Pix recebido conta como **Saída**; devolução de Pix enviado que voltou conta como **Entrada**. (RN-09)                |
| A5     | 5            | Conta com **valor bloqueado**               | O saldo inicial e final do período seguem o contábil; Bloqueado e Disponível seguem no topo.                                       |
| A6     | 6            | Voltar do comprovante                       | A lista volta com os mesmos filtros e o mesmo ponto. (RN-12)                                                                       |

**Fluxos de exceção**

| Código | Sai do passo | Situação                                                      | O que o cliente vê                                                                                                                                                         |
| ------ | ------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1     | 2            | Sem permissão, conta inexistente, empresa suspensa            | Mesmos do UC-01.1 (E1, E2, E3).                                                                                                                                            |
| E2     | 4            | Sem movimentação no período                                   | "Nenhuma movimentação neste período" + **Limpar filtros** ou **Ver 90 dias**.                                                                                              |
| E3     | 6            | Filtros não acham nada                                        | Estado vazio com **Limpar filtros** (volta aos 30 dias).                                                                                                                   |
| E4     | 5            | Data inicial depois da final, ou intervalo maior que 366 dias | Erro no campo da data; a lista não muda. (RN-21)                                                                                                                           |
| E5     | 5            | Valor mínimo maior que o máximo                               | "O valor mínimo não pode ser maior que o máximo". (RN-22)                                                                                                                  |
| E6     | 4            | Aba sem itens (ex.: nenhum Futuro)                            | "Nenhum lançamento futuro", contagem 0.                                                                                                                                    |
| E7     | 3            | Core fora do ar                                               | "Não conseguimos carregar o extrato agora" + **Tentar de novo**; nenhum saldo no lugar.                                                                                    |
| E8     | 3            | Módulo de agendamentos fora do ar                             | Os lançamentos realizados aparecem; a aba Futuros mostra "Não conseguimos carregar os lançamentos futuros" + **Tentar de novo**. **Decisão do PO, a confirmar (ver P-9).** |

---

### UC-01.3 · Ver consolidado diário e mensal

| Campo                | Conteúdo                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------- |
| **Ator**             | Usuário da empresa (PJ) com Extrato › Visualizar                                              |
| **Pré-condição**     | As do UC-01.1.                                                                                |
| **Pós-condição**     | Nada muda no dinheiro.                                                                        |
| **Regras aplicadas** | RN-01, RN-10, RN-16, RN-19, RN-23                                                             |
| **Telas**            | T-04 Consolidado (portal), T-09 Consolidado no app (a criar o desenho do mensal, ver seção 9) |

**Fluxo básico**

1. Na tela do extrato, a pessoa escolhe a visão **Consolidado**.
2. O sistema mostra uma linha por **dia** (padrão) com entradas, saídas e **saldo de fechamento**. (RN-23)
3. A pessoa alterna para **mensal**.
4. O sistema mostra uma linha por mês com os mesmos três valores e o gráfico de saldo.
5. A pessoa volta à lista ou exporta.

**Fluxos alternativos**

| Código | Sai do passo | Quando                      | O que acontece                                                                                         |
| ------ | ------------ | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| A1     | 2            | Filtros aplicados           | O consolidado respeita o período, mas o **saldo de fechamento continua o real** do dia. (RN-10, RN-23) |
| A2     | 2            | Existem lançamentos futuros | Ficam de fora do consolidado. (RN-16)                                                                  |
| A3     | 2            | **Ocultar valores** ligado  | Valores e gráfico mostram "R$ •••". (RN-19)                                                            |

**Fluxos de exceção**

| Código | Sai do passo | Situação                 | O que o cliente vê                                               |
| ------ | ------------ | ------------------------ | ---------------------------------------------------------------- |
| E1     | 2            | Período sem movimentação | "Nenhuma movimentação neste período" + **Ver 90 dias**.          |
| E2     | 2            | Core fora do ar          | "Não conseguimos carregar o extrato agora" + **Tentar de novo**. |

---

### UC-01.4 · Abrir comprovante

| Campo                | Conteúdo                                                                  |
| -------------------- | ------------------------------------------------------------------------- |
| **Ator**             | Usuário da empresa (PJ) com Extrato › Visualizar                          |
| **Pré-condição**     | As do UC-01.1; o lançamento é **realizado** e pertence à conta da sessão. |
| **Pós-condição**     | Nada muda no dinheiro. O PDF baixado fica com a pessoa.                   |
| **Regras aplicadas** | RN-01, RN-03, RN-13, RN-19, RN-24                                         |
| **Telas**            | T-05 Comprovante (portal), T-10 Detalhe e comprovante no app              |

**Fluxo básico**

1. Na lista, a pessoa clica numa linha **realizada**.
2. O sistema confere que o lançamento é da conta da sessão. (RN-02)
3. O sistema mostra o comprovante com valor, origem, destino, data e hora de Brasília, canal, situação e identificador; documento do favorecido **mascarado**. (RN-13)
4. A pessoa baixa o PDF, copia o identificador ou compartilha.
5. A pessoa volta ao extrato com os mesmos filtros. (RN-12)

**Fluxos alternativos**

| Código | Sai do passo | Quando                         | O que acontece                                               |
| ------ | ------------ | ------------------------------ | ------------------------------------------------------------ |
| A1     | 1            | Linha **futura** (agendamento) | Abre o agendamento, sem comprovante. (RN-20)                 |
| A2     | 3            | **Ocultar valores** ligado     | O comprovante também oculta o valor. (RN-19)                 |
| A3     | 3            | Lançamento é um Pix            | Mostra o identificador completo do Pix (EndToEndId). (RN-24) |

**Fluxos de exceção**

| Código | Sai do passo | Situação                                  | O que o cliente vê                                                                |
| ------ | ------------ | ----------------------------------------- | --------------------------------------------------------------------------------- |
| E1     | 2            | Comprovante de outra conta ou inexistente | "Comprovante não encontrado" + **Voltar ao extrato**; nenhum dado de outra conta. |
| E2     | 4            | Falha ao gerar o PDF                      | "Não conseguimos gerar o arquivo" + tentar de novo, sem arquivo pela metade.      |
| E3     | 1            | Sem permissão Extrato                     | O servidor recusa o endereço do comprovante.                                      |

---

### UC-01.5 · Exportar extrato

| Campo                | Conteúdo                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------- |
| **Ator**             | Usuário da empresa (PJ) com Extrato › Visualizar                                          |
| **Pré-condição**     | As do UC-01.1; período e filtros já escolhidos no UC-01.2.                                |
| **Pós-condição**     | Arquivo entregue à pessoa. **Registro de auditoria** com quem, quando, período e formato. |
| **Regras aplicadas** | RN-01, RN-10, RN-14, RN-19, RN-25                                                         |
| **Telas**            | T-06 Exportar (portal)                                                                    |

**Fluxo básico**

1. Na tela do extrato, a pessoa pede **Exportar** e escolhe PDF ou planilha (CSV).
2. O sistema reúne **todas as páginas** do período e dos filtros, não só a que está na tela. (RN-14)
3. O sistema gera o arquivo (planilha: ponto e vírgula, vírgula decimal, acentos corretos). (RN-14)
4. O sistema grava a auditoria (quem, quando, período, formato). (RN-14)
5. O arquivo é entregue.

**Fluxos alternativos**

| Código | Sai do passo | Quando                                  | O que acontece                                                                             |
| ------ | ------------ | --------------------------------------- | ------------------------------------------------------------------------------------------ |
| A1     | 2            | **Ocultar valores** ligado              | O arquivo traz "R$ •••". (RN-19)                                                           |
| A2     | 5            | Período grande (acima de 10 mil linhas) | **Recomendação, ainda não decidida (P-1):** gerar em segundo plano e avisar quando pronto. |

**Fluxos de exceção**

| Código | Sai do passo | Situação                 | O que o cliente vê                                                                                  |
| ------ | ------------ | ------------------------ | --------------------------------------------------------------------------------------------------- |
| E1     | 3            | Falha ao gerar           | "Não conseguimos gerar o arquivo" + tentar de novo, sem arquivo pela metade.                        |
| E2     | 1            | Sem permissão Extrato    | O servidor recusa.                                                                                  |
| E3     | 1            | Período sem movimentação | "Nenhuma movimentação neste período"; o arquivo não é gerado vazio. **Decisão do PO, a confirmar.** |

---

### UC-01.6 · Consultar extrato pela retaguarda

| Campo                | Conteúdo                                                                     |
| -------------------- | ---------------------------------------------------------------------------- |
| **Ator**             | Retaguarda Sinergia                                                          |
| **Pré-condição**     | Funcionário logado na retaguarda, com perfil que permite consultar clientes. |
| **Pós-condição**     | Acesso registrado na trilha com quem, quando, conta e **motivo**.            |
| **Regras aplicadas** | RN-01, RN-17, RN-18                                                          |
| **Telas**            | T-11 Consulta com motivo (retaguarda, **a criar**)                           |

**Fluxo básico**

1. O funcionário escolhe a conta do cliente.
2. O sistema pede o **motivo** da consulta.
3. O funcionário informa o motivo.
4. O sistema grava o acesso na trilha e mostra saldo e extrato, com o mesmo número que o cliente vê. (RN-01, RN-17)

**Fluxos alternativos**

| Código | Sai do passo | Quando                                   | O que acontece                         |
| ------ | ------------ | ---------------------------------------- | -------------------------------------- |
| A1     | 4            | Cliente pediu extrato de conta encerrada | A retaguarda exporta sob pedido (P-4). |

**Fluxos de exceção**

| Código | Sai do passo | Situação         | O que o funcionário vê                                           |
| ------ | ------------ | ---------------- | ---------------------------------------------------------------- |
| E1     | 3            | Motivo em branco | "Informe o motivo da consulta"; nada é mostrado.                 |
| E2     | 4            | Core fora do ar  | "Não conseguimos carregar o extrato agora" + **Tentar de novo**. |

---

## 7. Regras de negócio

| Código | Regra                                                                                                                                                                                      | Fonte                                                                                                      | Data       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ---------- |
| RN-01  | O saldo e o extrato vêm do **core**, a única fonte; portal, app e retaguarda veem o mesmo número.                                                                                          | SDD-03 (objetivo); H17.1                                                                                   | 19/12/2026 |
| RN-02  | Só vê a conta quem tem vínculo ativo nela, no mesmo parceiro; nada de um parceiro aparece para outro. Conta encerrada, de outra empresa ou sem vínculo se comporta como inexistente.       | SDD-03 C-04, C-22, C-32; E14 RN-05                                                                         | 19/12/2026 |
| RN-03  | Extrato é só **Visualizar**; não existe "executar" nesta área. Quem só visualiza não vê botão que mexe no dinheiro.                                                                        | E14 RN-31, RN-33; E05 RN-5.5                                                                               | 19/12/2026 |
| RN-04  | Saldo contábil = o que está na conta. O IB chama de "saldo" o contábil até a dúvida P-3 ser respondida.                                                                                    | SDD-03 C-09 (D3-01 aberta)                                                                                 | 19/12/2026 |
| RN-05  | Abertura padrão: últimos 30 dias contando hoje.                                                                                                                                            | E05 RN-5.6; SDD-03 C-11                                                                                    | 19/12/2026 |
| RN-06  | **Disponível = saldo − bloqueado.** Toda saída exige valor ≤ disponível; o disponível é calculado na hora, nunca gravado. A mensagem de saldo insuficiente não revela bloqueio.            | SDD-03 C-06, C-08                                                                                          | 19/12/2026 |
| RN-07  | Ordem do mais recente ao mais antigo, sempre a mesma em duas consultas iguais.                                                                                                             | SDD-03 C-12                                                                                                | 19/12/2026 |
| RN-08  | "+" e "−" além da cor, para quem não distingue cores.                                                                                                                                      | E05 RN-5.8                                                                                                 | 19/12/2026 |
| RN-09  | Abas Tudo, Entradas, Saídas, Futuros. Devolução de Pix recebido conta como Saída; devolução de Pix enviado que voltou conta como Entrada.                                                  | E05 RN-5.14, RN-5.15                                                                                       | 19/12/2026 |
| RN-10  | Totais, contagem e saldos inicial e final são do período inteiro, não da página; saldo inicial e final **não** mudam com os outros filtros. Página e totais saem da mesma fotografia.      | SDD-03 C-14, seção 6, TC-31                                                                                | 19/12/2026 |
| RN-11  | Filtros combinados com "e": canais, tipo, entradas/saídas, faixa de valor (sobre o valor sem sinal, pontas incluídas) e busca sem acento nem maiúscula.                                    | SDD-03 C-13; E05 RN-5.18                                                                                   | 19/12/2026 |
| RN-12  | Os filtros ficam no endereço da página, para voltar do comprovante com a mesma lista e copiar o link.                                                                                      | E05 RN-5.19                                                                                                | 19/12/2026 |
| RN-13  | Comprovante com valor, origem, destino, data e hora de Brasília, canal, situação e identificador; documento do favorecido **mascarado**.                                                   | E05 RN-5.22, RN-5.24; Regulamento Pix, Requisitos Mínimos (N-4)                                            | 19/12/2026 |
| RN-14  | A exportação cobre **todas as páginas** do período e dos filtros; planilha com ponto e vírgula, vírgula decimal e acentos certos; fica na auditoria (quem, quando, período, formato).      | E05 RN-5.28 a RN-5.31                                                                                      | 19/12/2026 |
| RN-15  | O mesmo lançamento nunca aparece duas vezes (Pix, TED, TEF, boleto, convênio e cobrança no mesmo livro).                                                                                   | E05 RN-5.3; H17.12                                                                                         | 19/12/2026 |
| RN-16  | O extrato do core lista só o que **já aconteceu**; o futuro vem do módulo de agendamentos e o BFF junta. Futuro não entra no saldo nem no consolidado.                                     | SDD-03 C-10; E05 RN-5.4 (decisão do Tide, 12/12/2026)                                                      | 19/12/2026 |
| RN-17  | A retaguarda lê dado de cliente **com motivo e trilha**.                                                                                                                                   | SDD-03 2.2, TC-35; E14 Q14.6                                                                               | 19/12/2026 |
| RN-18  | O texto digitado na busca (nome de cliente) **não vai para o registro técnico** do sistema.                                                                                                | SDD-03 TC-37; LGPD Lei 13.709/2018, art. 6º, III (**verificar** se virar decisão jurídica)                 | 19/12/2026 |
| RN-19  | O controle global **Ocultar valores** vale para saldo, saldos do dia, linhas, totais, gráfico, comprovante e exportação ("R$ •••").                                                        | E05 RN-5.2; E03                                                                                            | 19/12/2026 |
| RN-20  | Lançamento futuro (Pix agendado ativo) abre o agendamento, sem comprovante; cancelado sai da lista.                                                                                        | E05 RN-5.4, RN-5.9, RN-5.13                                                                                | 19/12/2026 |
| RN-21  | O intervalo máximo de consulta é **366 dias** e a data inicial não pode ser depois da final. O E05 diz "um ano"; vale 366 (cobre ano bissexto).                                            | SDD-03 C-11, D3-07 (aberta)                                                                                | 19/12/2026 |
| RN-22  | Valor mínimo do filtro não pode ser maior que o máximo.                                                                                                                                    | E05 RN-5.20                                                                                                | 19/12/2026 |
| RN-23  | O consolidado mostra uma linha por dia ou mês com entradas, saídas e o **saldo real de fechamento**, mesmo com filtro; o saldo do dia vem do core, a tela só exibe.                        | E05 H5.2; SDD-03 C-07                                                                                      | 19/12/2026 |
| RN-24  | O comprovante do Pix mostra o identificador completo (EndToEndId); em QR dinâmico não mostra chave Pix nem agência e conta do recebedor. Conferir com a versão em vigor antes de produção. | Regulamento Pix, Requisitos Mínimos v7.3 (**verificar** versão em vigor); Manual de Padrões do Pix v2.11.0 | 19/12/2026 |
| RN-25  | O arquivo exportado traz a data e hora em que foi gerado, para a contabilidade saber a fotografia. **Proposta do PO, depende de P-1.**                                                     | Decisão pendente (caso de borda B-6)                                                                       | 19/12/2026 |
| RN-26  | Conta **bloqueada** pela retaguarda continua recebendo crédito e mostrando extrato; só a saída do cliente é recusada.                                                                      | SDD-03 C-01                                                                                                | 19/12/2026 |
| RN-27  | Data do lançamento no extrato: dia contábil no fuso de Brasília; hora do comprovante em Brasília.                                                                                          | SDD-03 (data contábil do parceiro); Regulamento Pix, Requisitos Mínimos v7.3                               | 19/12/2026 |

---

## 8. Critérios de aceite

| Código | Verifica                         | Dado                                                                                              | Quando                                                                                               | Então                                                                                                                                              |
| ------ | -------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-01  | RN-01, UC-01.1 fluxo básico      | Dado que o core registra saldo de R$ 18.250,00 para a conta 12345-6 da Atlas Comércio Ltda.       | Quando Marina Duarte abre o Extrato no portal e depois no app, e a retaguarda consulta a mesma conta | Então os três mostram R$ 18.250,00.                                                                                                                |
| CA-02  | RN-02, UC-01.1 E3                | Dado que um operador não tem vínculo ativo com a conta, ou a conta é de outro parceiro            | Quando ele tenta abrir o extrato dessa conta                                                         | Então o sistema trata a conta como inexistente e não mostra nenhum dado.                                                                           |
| CA-03  | RN-03, UC-01.1 E1                | Dado que o operador não tem Extrato › Visualizar                                                  | Quando ele olha o menu e tenta abrir o endereço do extrato                                           | Então o menu não mostra Extrato e o servidor recusa o endereço.                                                                                    |
| CA-04  | RN-03, UC-01.2 A3                | Dado que o operador só tem Visualizar e existe um Pix agendado                                    | Quando ele abre a aba Futuros                                                                        | Então vê o agendamento, mas não vê o botão de cancelar.                                                                                            |
| CA-05  | RN-04, UC-01.1                   | Dado a conta com saldo contábil R$ 18.250,00                                                      | Quando o extrato abre                                                                                | Então o número grande do topo é R$ 18.250,00.                                                                                                      |
| CA-06  | RN-05                            | Dado que hoje é 19/12/2026                                                                        | Quando a pessoa abre o Extrato sem escolher período                                                  | Então a lista cobre de 20/11/2026 a 19/12/2026 (30 dias contando hoje).                                                                            |
| CA-07  | RN-06, UC-01.1 A1                | Dado saldo R$ 18.250,00 e bloqueado R$ 3.000,00                                                   | Quando o extrato abre                                                                                | Então aparecem Bloqueado R$ 3.000,00 e Disponível R$ 15.250,00.                                                                                    |
| CA-08  | RN-06                            | Dado disponível de R$ 15.250,00                                                                   | Quando é pedida uma saída de R$ 16.000,00                                                            | Então o sistema responde "Saldo insuficiente", sem dizer que há bloqueio.                                                                          |
| CA-09  | RN-07, RN-08                     | Dado um Pix recebido de R$ 4.200,00 às 14:10 e uma TED enviada de R$ 380,00 às 09:30 no mesmo dia | Quando a lista abre duas vezes seguidas                                                              | Então a Pix aparece antes da TED nas duas vezes, com "+ R$ 4.200,00" e "− R$ 380,00".                                                              |
| CA-10  | RN-09                            | Dado um Pix recebido de Nova Rota Ltda. e depois devolvido                                        | Quando a pessoa olha as abas                                                                         | Então a devolução aparece em Saídas, e uma devolução de Pix enviado que voltou aparece em Entradas.                                                |
| CA-11  | RN-10, UC-01.2 fluxo 4           | Dado 120 lançamentos no período e página de 50                                                    | Quando a pessoa olha os totais                                                                       | Então o total de entradas, de saídas e a contagem das abas são do período inteiro (120), não da página.                                            |
| CA-12  | RN-10, RN-11                     | Dado saldo inicial de R$ 10.000,00 no período                                                     | Quando a pessoa filtra só por canal Pix                                                              | Então o saldo inicial e o final continuam os mesmos.                                                                                               |
| CA-13  | RN-11                            | Dado lançamentos de "Ateliê Verde Ltda."                                                          | Quando a pessoa busca "atelie verde" (sem acento, minúsculas) e valor entre R$ 100,00 e R$ 500,00    | Então a TED de R$ 380,00 aparece, e um lançamento de exatamente R$ 500,00 também.                                                                  |
| CA-14  | RN-12                            | Dado filtros de 90 dias e canal Pix aplicados                                                     | Quando a pessoa abre um comprovante e clica em Voltar                                                | Então a lista volta com os mesmos filtros, e o link copiado reabre a mesma lista.                                                                  |
| CA-15  | RN-13, UC-01.4                   | Dado um lançamento realizado de TED                                                               | Quando a pessoa abre o comprovante                                                                   | Então vê valor, origem, destino, data e hora de Brasília, canal, situação e identificador, com o documento do favorecido mascarado.                |
| CA-16  | RN-14, UC-01.5                   | Dado 120 lançamentos no período filtrado e página de 50                                           | Quando a pessoa exporta em planilha                                                                  | Então o arquivo traz as 120 linhas, com ponto e vírgula, vírgula decimal e acentos certos, e a auditoria registra quem, quando, período e formato. |
| CA-17  | RN-15                            | Dado um Pix, uma TED, um boleto e uma TEF no mesmo dia                                            | Quando a lista abre                                                                                  | Então cada um aparece uma única vez.                                                                                                               |
| CA-18  | RN-16, RN-20, UC-01.2 A1         | Dado um Pix agendado para 22/12/2026                                                              | Quando a pessoa abre o extrato                                                                       | Então o Pix aparece só na aba Futuros, não entra no saldo nem no consolidado, e ao clicar abre o agendamento, sem comprovante.                     |
| CA-19  | RN-17, UC-01.6                   | Dado um funcionário da retaguarda                                                                 | Quando ele tenta abrir o extrato sem informar o motivo, e depois informando                          | Então sem motivo nada é mostrado ("Informe o motivo da consulta"), e com motivo o acesso fica na trilha.                                           |
| CA-20  | RN-18                            | Dado que a pessoa busca "Ateliê Verde"                                                            | Quando a busca é feita                                                                               | Então o texto digitado não aparece no registro técnico do sistema.                                                                                 |
| CA-21  | RN-19                            | Dado Ocultar valores ligado                                                                       | Quando a pessoa vê saldo, linhas, comprovante e exporta                                              | Então tudo mostra "R$ •••".                                                                                                                        |
| CA-22  | RN-21, UC-01.2 E4                | Dado data inicial 10/12/2026 e final 01/12/2026, ou um intervalo de 400 dias                      | Quando a pessoa aplica o período                                                                     | Então aparece erro no campo e a lista não muda.                                                                                                    |
| CA-23  | RN-22, UC-01.2 E5                | Dado valor mínimo R$ 500,00 e máximo R$ 100,00                                                    | Quando a pessoa aplica                                                                               | Então aparece "O valor mínimo não pode ser maior que o máximo".                                                                                    |
| CA-24  | RN-23, UC-01.3                   | Dado um dia com entradas de R$ 4.200,00 e saídas de R$ 388,90 e filtro só de entradas             | Quando a pessoa abre o consolidado diário                                                            | Então a linha do dia mostra o saldo real de fechamento do core, e não o recalculado pelo filtro.                                                   |
| CA-25  | RN-24, UC-01.4 A3                | Dado um Pix recebido                                                                              | Quando a pessoa abre o comprovante                                                                   | Então ele mostra o identificador completo do Pix (EndToEndId), e, se vier de QR dinâmico, não mostra a chave Pix nem agência e conta do recebedor. |
| CA-26  | RN-25, UC-01.5                   | Dado que a pessoa exporta o extrato às 10:05                                                      | Quando abre o arquivo                                                                                | Então ele traz "gerado em dd/mm/aaaa às 10:05". (Vale se o Tide aprovar a proposta.)                                                               |
| CA-27  | RN-26, UC-01.1 A2                | Dado uma conta bloqueada pela retaguarda                                                          | Quando entra um Pix e o cliente pede uma TED                                                         | Então o extrato abre, o Pix aparece como Entrada e a TED é recusada.                                                                               |
| CA-28  | RN-27                            | Dado um Pix liquidado às 23:59 e outro às 00:00                                                   | Quando a pessoa abre o extrato                                                                       | Então cada um aparece no seu dia de Brasília, com a hora em Brasília no comprovante.                                                               |
| CA-29  | RN-01, UC-01.2 E7                | Dado que o core está fora do ar                                                                   | Quando a pessoa abre o extrato                                                                       | Então vê "Não conseguimos carregar o extrato agora" e o botão **Tentar de novo**, sem saldo no lugar.                                              |
| CA-30  | UC-01.2 E2, E3                   | Dado uma conta recém-aberta, ou filtros que não acham nada                                        | Quando o extrato abre ou o filtro é aplicado                                                         | Então vê "Nenhuma movimentação neste período" com **Limpar filtros** ou **Ver 90 dias**.                                                           |
| CA-31  | UC-01.4 E1                       | Dado o identificador de um comprovante de outra conta                                             | Quando a pessoa abre o endereço                                                                      | Então vê "Comprovante não encontrado" e **Voltar ao extrato**, sem dado de outra conta.                                                            |
| CA-32  | UC-01.5 E1                       | Dado que a geração do arquivo falha                                                               | Quando a pessoa exporta                                                                              | Então vê "Não conseguimos gerar o arquivo", pode tentar de novo e não recebe arquivo pela metade.                                                  |
| CA-33  | UC-01.1 E2                       | Dado que a empresa Atlas está suspensa                                                            | Quando Marina entra e abre o extrato                                                                 | Então é bloqueada depois do login e o extrato não abre.                                                                                            |
| CA-34  | Acessibilidade (RN-08, seção 10) | Dado a lista de extrato                                                                           | Quando uma pessoa usa só o teclado e leitor de tela                                                  | Então alcança filtros, linhas e comprovante, e o leitor anuncia "entrada" ou "saída" além da cor.                                                  |

---

## 9. Telas e protótipo

Protótipo aprovado (PNG, só leitura): `.figma-cache/app/extrato/png/` ("Extrato 5", "Extrato Consolidado diario", "Detalhe da transacao", "Comprovante de transferencia (sheet)") e `.figma-cache/app/comprovantes/png/Comprovante Pix.png`. Para o portal, o desenho é o do épico E05 (telas "Últimas transações, Recebidos, Enviados, Agendados, consolidados"); o código está no inventário.

| Código | Tela                                                | Onde está                                                                                                                              | Campos e estados                                                                                                                                                                                                                                                                                                    |
| ------ | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-01   | **Extrato (portal)**: topo, saldo e abas            | `apps/ib/src/features/extrato/ExtratoPage.tsx`; rota em `ExtratoRoutes.tsx` (`/extrato`)                                               | **Campos:** saldo, Bloqueado, Disponível, abas com contagem, totais de entradas e saídas, botão Exportar, controle Ocultar valores. **Vazio:** "Nenhuma movimentação neste período". **Carregando:** esqueleto no lugar do saldo e da lista. **Erro:** "Não conseguimos carregar o extrato agora" + Tentar de novo. |
| T-02   | **Filtros**                                         | `apps/ib/src/features/extrato/filtros/ExtratoFiltros.tsx` (regras em `filtrosExtrato.ts`, `consultarExtrato.ts`)                       | **Campos:** período (7, 15, 30, 90 dias ou datas), canais, tipo, valor mínimo e máximo, busca. **Erro:** datas invertidas ou acima de 366 dias; valor mínimo maior que o máximo. **Vazio:** Limpar filtros.                                                                                                         |
| T-03   | **Lista de movimentações**                          | `apps/ib/src/features/extrato/lista/ExtratoLista.tsx`                                                                                  | **Campos:** dia, hora, descrição, contraparte, canal, valor com "+" ou "−". **Estados:** carregando, vazio por aba ("Nenhum lançamento futuro"), "Carregar mais".                                                                                                                                                   |
| T-04   | **Consolidado diário e mensal**                     | `apps/ib/src/features/extrato/consolidado/ExtratoConsolidado.tsx`, `SaldoGrafico.tsx`                                                  | **Campos:** dia ou mês, entradas, saídas, saldo de fechamento, gráfico. **Estados:** vazio, erro, valores ocultos.                                                                                                                                                                                                  |
| T-05   | **Comprovante (portal)**                            | `apps/ib/src/features/extrato/comprovante/ExtratoComprovantePage.tsx` (rota `extrato/comprovante/:id`; dados em `dadosComprovante.ts`) | **Campos:** valor, origem, destino, data e hora, canal, situação, identificador, documento mascarado; ações baixar PDF, copiar identificador, compartilhar. **Erro:** "Comprovante não encontrado".                                                                                                                 |
| T-06   | **Exportar (portal)**                               | `apps/ib/src/features/extrato/exportar/ExtratoExportar.tsx` (`arquivosExtrato.ts`, `extratoPdf.ts`)                                    | **Campos:** formato PDF ou planilha, resumo do período. **Estados:** gerando, erro "Não conseguimos gerar o arquivo".                                                                                                                                                                                               |
| T-07   | **Saldos (app)**                                    | `apps/app/src/extrato/Saldos.tsx`, dentro da tela `apps/app/src/app/extrato.tsx`                                                       | Saldo, bloqueado, disponível; estados vazio, carregando e erro como no portal. Protótipo: "Extrato 5.png".                                                                                                                                                                                                          |
| T-08   | **Lista do extrato (app)**                          | `apps/app/src/extrato/Lista.tsx`, regras em `regras.ts`                                                                                | Mesmos campos da T-03. Protótipo: "Extrato 5.png".                                                                                                                                                                                                                                                                  |
| T-09   | **Consolidado (app)**                               | Protótipo "Extrato Consolidado diario.png"; **o mensal no app: a criar** (não achei tela no app)                                       | Entradas, saídas e saldo por dia.                                                                                                                                                                                                                                                                                   |
| T-10   | **Detalhe e comprovante (app)**                     | `apps/app/src/extrato/Detalhes.tsx` (`baixar.ts`, `baixar.web.ts`); Pix em `apps/app/src/pix/Comprovante.tsx`                          | Protótipos: "Detalhe da transacao.png", "Comprovante de transferencia (sheet).png", "Comprovante Pix.png".                                                                                                                                                                                                          |
| T-11   | **Consulta com motivo (retaguarda)**                | **A criar.** A retaguarda hoje só tem contas com ajuste de saldo, boletos e restaurar semente (`apps/retaguarda/src`)                  | Campos: conta, motivo (obrigatório); depois saldo e extrato. Erro: "Informe o motivo da consulta".                                                                                                                                                                                                                  |
| T-12   | **Lançamento futuro (agendamento)**                 | Parte do fluxo de Pix agendado (`apps/ib/src/features/pix`); este tema só faz o link                                                   | Descrito no caso de uso de Pix.                                                                                                                                                                                                                                                                                     |
| T-13   | **Selo "Encerrada" e histórico de conta encerrada** | **A criar**, só se o Tide aprovar P-4                                                                                                  | Extrato em leitura.                                                                                                                                                                                                                                                                                                 |

Fora da lista: `apps/ib/src/features/pix/extrato/ExtratoPixPage.tsx` é o extrato específico do Pix (caso de uso de Pix), não deste tema.

---

## 10. Requisitos não funcionais do tema

| Tipo                | Requisito                                                                                                                                                                                                                              | Fonte                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Desempenho**      | Meta: extrato de conta com 100 mil lançamentos responde em até 500 ms. É meta, não regra. Filtro e paginação feitos no banco de dados. Página padrão de 50 na tela (máximo do core: 100; padrão do core: 20).                          | SDD-03 TC-36, C-14; E05 RN-5.10 (dúvida DV-1 resolvida) |
| **Consistência**    | Página, totais, saldo inicial e final saem da mesma fotografia. Nenhum saldo "chutado" quando o serviço cai.                                                                                                                           | SDD-03 seção 6; E05 H5.1-h                              |
| **Segurança**       | Permissão por pessoa; documento do favorecido mascarado; só conta com vínculo ativo; um parceiro nunca vê o outro; conta alheia responde como inexistente.                                                                             | SDD-03 C-22, C-32; E14                                  |
| **Auditoria**       | Exportação grava quem, quando, período e formato; leitura da retaguarda grava motivo. Lançamento é imutável (nada apagado). Registros de PLD/FT ficam no mínimo 10 anos (Circular 3.978/2020, art. 67; versão vigente: **verificar**). | RN-14, RN-17; SDD-00 P4                                 |
| **Privacidade**     | A busca digitada (nome de cliente) não vai ao registro técnico.                                                                                                                                                                        | SDD-03 TC-37; LGPD                                      |
| **Acessibilidade**  | "+" e "−" além da cor; navegação por teclado; leitor de tela anuncia entrada ou saída; foco visível; teste automático de acessibilidade (axe-core) nas telas T-01 a T-06.                                                              | E05 RN-5.8; padrão do projeto                           |
| **Disponibilidade** | Falha do core mostra mensagem clara e **Tentar de novo**. Meta de disponibilidade: SDD-00 (**a confirmar**).                                                                                                                           | E05 H5.1-h                                              |
| **Compatibilidade** | Portal e app mostram o mesmo número; texto em português do Brasil; valores em reais com vírgula decimal.                                                                                                                               | RN-01, RN-14                                            |

---

## 11. Dúvidas para o Tide

| Código | Dúvida                                                                                                             | Recomendação do PO                                                                                                                                                                    | Se não responder                             |
| ------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| P-1    | Por quanto tempo o cliente vê e exporta o extrato, e há teto de linhas por arquivo? (E05 Pergunta 2; SDD-03 D3-07) | Cliente vê **5 anos** (**verificar** a norma de guarda), em consultas de até 366 dias; arquivo gerado em segundo plano acima de 10 mil linhas; arquivo traz a data e hora de geração. | Vale 366 dias por consulta.                  |
| P-2    | Entra OFX (formato que o ERP e o contador importam) na exportação?                                                 | **Sim**, junto com PDF e planilha, na primeira versão do banco real.                                                                                                                  | Fica só PDF e planilha.                      |
| P-3    | Qual é o "saldo" do topo (contábil ou disponível) e quem o vê? (D3-01, E14 Q14.14)                                 | Contábil em destaque, com Bloqueado e Disponível quando houver; quem tem Extrato › Visualizar vê o saldo.                                                                             | Vale a recomendação.                         |
| P-4    | A conta encerrada aparece no IB? (D3-03)                                                                           | Aparece com selo "Encerrada", só leitura de extrato (o PJ precisa do histórico para contabilidade e Fisco).                                                                           | Some do IB; a retaguarda exporta sob pedido. |
| P-5    | O cliente vê a origem do bloqueio (processo, ofício)? (D3-04)                                                      | Não vê o número; vê o valor e "Bloqueio por ordem legal ou administrativa. Fale com o atendimento". **Jurídico confirma.**                                                            | Só o total bloqueado.                        |
| P-6    | Mostrar "tarifa a cobrar" e TED "em processamento" na aba Futuros?                                                 | **Sim**, com texto claro.                                                                                                                                                             | Cliente só vê quando liquidar.               |
| P-7    | Comprovante com verificação pública (código ou QR) entra na primeira versão real?                                  | Sim, depois da autenticação real do core; o jurídico define o que a página mostra.                                                                                                    | Fica o comprovante de demonstração.          |
| P-8    | Prioridade de alertas e de API para ERP?                                                                           | Alertas na fase 2; API na fase 2 ou 3, conforme o parceiro.                                                                                                                           | Fora do escopo atual.                        |
| P-9    | Se o módulo de agendamentos cair, o extrato mostra o realizado e avisa só na aba Futuros?                          | Sim (UC-01.2, E8).                                                                                                                                                                    | Vale a recomendação.                         |
| P-10   | Intervalo máximo: "um ano" (E05) ou 366 dias (SDD-03)?                                                             | **366 dias**; ajustar o texto do E05.                                                                                                                                                 | Vale 366 dias.                               |

---

## 12. Rastreabilidade

| História                                               | Caso de uso                        | Regras                                   | Critérios de aceite                        |
| ------------------------------------------------------ | ---------------------------------- | ---------------------------------------- | ------------------------------------------ |
| H5.1 Ver as movimentações do período                   | UC-01.1, UC-01.2                   | RN-01 a RN-08, RN-15, RN-26, RN-27       | CA-01 a CA-09, CA-17, CA-27 a CA-30, CA-33 |
| H5.2 Ver totais por dia e por mês                      | UC-01.3                            | RN-10, RN-16, RN-19, RN-23               | CA-11, CA-12, CA-24                        |
| H5.3 Filtrar por tipo (recebidos, enviados, agendados) | UC-01.2                            | RN-09, RN-16, RN-20                      | CA-10, CA-18                               |
| H5.4 Filtrar por período, tipo e valor e buscar        | UC-01.2                            | RN-05, RN-11, RN-12, RN-18, RN-21, RN-22 | CA-06, CA-13, CA-14, CA-20, CA-22, CA-23   |
| H5.5 Abrir, baixar e compartilhar o comprovante        | UC-01.4                            | RN-13, RN-19, RN-24                      | CA-15, CA-21, CA-25, CA-31                 |
| H5.6 Exportar em PDF ou planilha                       | UC-01.5                            | RN-14, RN-19, RN-25                      | CA-16, CA-21, CA-26, CA-32                 |
| H17.1 Core como fonte única de saldo e lançamentos     | UC-01.1, UC-01.2, UC-01.6          | RN-01, RN-04, RN-06                      | CA-01, CA-05, CA-07, CA-08                 |
| H17.12 Lançamento único no mesmo livro                 | UC-01.2                            | RN-15                                    | CA-17                                      |
| H14.12 e E14 RN-31 a RN-33 (permissões)                | UC-01.1, UC-01.2                   | RN-02, RN-03                             | CA-02, CA-03, CA-04                        |
| Retaguarda lê com motivo (SDD-03 2.2)                  | UC-01.6                            | RN-17, RN-18                             | CA-19, CA-20                               |
| H16.3 (app)                                            | UC-01.1, UC-01.2, UC-01.3, UC-01.4 | RN-01, RN-13                             | CA-01, CA-15                               |
| Acessibilidade (RN-5.8)                                | Todos                              | RN-08                                    | CA-34                                      |

---

## Potencial de negócio

### Normas oficiais aplicáveis (consulta 19/12/2026)

Onde o texto vigente não foi confirmado, está marcado **verificar**. Nada foi inventado. Os manuais da Núclea não foram consultados, pois o extrato só **exibe** o resultado de boleto e DDA; se o extrato passar a mostrar "baixa efetiva" ou "baixa operacional", **verificar** o manual da Nova Plataforma de Cobrança em nuclea.com.br.

| #   | Norma                                                                                                              | Como entra neste tema                                                                                                                                                                                                                    | Fonte                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N-1 | **Resolução CMN 3.919/2010**, arts. 17 e 19                                                                        | Tarifa de pessoa natural deve aparecer de forma clara no extrato. Para PJ, obrigação equivalente: **verificar**. O fluxo mostra a tarifa como lançamento com nome do serviço e competência (SDD-03 C-18).                                | [bcb.gov.br · Res. 3.919](https://www.bcb.gov.br/pre/normativos/res/2010/pdf/res_3919_v4_p.pdf)                                                                                         |
| N-2 | **Circular BCB 3.978/2020**, art. 67                                                                               | Registros de PLD/FT ficam à disposição do BC por no mínimo dez anos. Por isso extrato e trilha não são apagados. Versão vigente: **verificar**.                                                                                          | [bcb.gov.br · Circ. 3.978](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50905/Circ_3978_v3_P.pdf)                                                                         |
| N-3 | **Resolução BCB 96/2021**                                                                                          | Contas de pagamento: se o parceiro for instituição de pagamento, valem as regras de disponibilização de saldo e extrato; artigo exato **não confirmado: verificar**. Mudanças propostas em 2023 e 2025: **verificar** se estão em vigor. | [Voto 183/2023-BCB](https://normativos.bcb.gov.br/Votos/BCB/2023183/Voto_do_BC_183_2023.pdf); [Voto 64/2025-BCB](https://normativos.bcb.gov.br/Votos/BCB/202564/Voto_do_BC_64_2025.pdf) |
| N-4 | **Regulamento Pix · Requisitos Mínimos para a Experiência do Usuário** (v7.3 na consulta; v7.4 em versões futuras) | Conteúdo mínimo do comprovante: nome, CPF/CNPJ, instituição, descrição, identificador (EndToEndId), valor e data e hora da liquidação em Brasília. Versão em vigor: **verificar**. Compara com RN-13 e RN-24.                            | [bcb.gov.br · Requisitos mínimos](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/IV_RequisitosMinimosparaExperienciadoUsuario.pdf)                           |
| N-5 | **Manual de Padrões para Iniciação do Pix** (v2.11.0)                                                              | O EndToEndId identifica a transação: é a chave para o cliente conciliar o Pix no extrato.                                                                                                                                                | [bcb.gov.br · Manual de Padrões](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf)                                    |
| N-6 | **LGPD (Lei 13.709/2018), art. 6º, III** (necessidade)                                                             | Mostrar só o necessário: documento mascarado, busca fora do log, retaguarda com motivo. Texto da lei não reconsultado hoje: **verificar** se for decisão jurídica.                                                                       | E05 RN-5.24                                                                                                                                                                             |

**Regras internas decididas pelo negócio (não são norma):** disponível = saldo − bloqueado; lançamento nunca é editado nem apagado; saldo nunca fica abaixo do bloqueado; conta bloqueada recebe mas não paga; mensagem de saldo insuficiente não revela bloqueio.

### Riscos

| Tipo         | Risco                                                                                                | Tratamento                                                                     | Falta decidir                                           |
| ------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Fraude       | Acesso indevido usa o extrato para descobrir saldo e fornecedores e montar golpe de falso fornecedor | Permissão por pessoa, documento mascarado, trilha de exportação, vínculo ativo | Aviso ao Master em exportação grande ou fora do horário |
| Fraude       | Comprovante falso enviado ao fornecedor                                                              | Identificador da transação; autenticação real no banco real                    | Página pública de verificação (P-7)                     |
| Operacional  | Saldo diferente entre portal, app e retaguarda                                                       | Um só cálculo no core; mesma fotografia                                        | —                                                       |
| Operacional  | Lançamento duplicado ou sumido                                                                       | Idempotência e RN-15; conferência diária do core (C-29)                        | —                                                       |
| Operacional  | Extrato lento em conta com muitas movimentações                                                      | Filtro no banco, período máximo                                                | Teto de linhas por exportação (P-1)                     |
| Regulatório  | Tarifa sem origem clara; comprovante Pix incompleto                                                  | Tarifa como lançamento nomeado; lista mínima do N-4                            | Confirmar regra PJ (N-1); versão do Pix                 |
| Regulatório  | Bloqueio judicial: cliente vê origem ou não                                                          | Hoje só o total (P-5)                                                          | Jurídico                                                |
| Privacidade  | Retaguarda lê sem motivo; busca vai ao log                                                           | Motivo obrigatório e trilha; busca fora do log                                 | —                                                       |
| Continuidade | Extrato fora do ar na hora de conferir caixa                                                         | Mensagem clara, Tentar de novo, nunca saldo "chutado"                          | Meta de disponibilidade                                 |

### Casos de borda do cliente PJ

| #    | Caso                                                                                    | Como o fluxo trata                                                                    | Lacuna                                            |
| ---- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------- |
| B-1  | Virada do dia: Pix às 23h50 de sexta                                                    | Data contábil no fuso de Brasília (RN-27)                                             | Teste com 23:59 e 00:00 (CA-28)                   |
| B-2  | Fim de semana e feriado: TED e boleto só liquidam em dia útil; Pix, todo dia            | Extrato só mostra o liquidado; o que falta vai para Futuros                           | "Em processamento" para TED fora do horário (P-6) |
| B-3  | Bloqueio judicial parcial: saldo R$ 5.000,00, ordem R$ 4.000,00, disponível R$ 2.000,00 | Bloqueia o que couber (R$ 2.000,00) (SDD-03 C-26, D3-05)                              | Texto de ajuda ao cliente (P-5)                   |
| B-4  | Tarifa pendente sem saldo                                                               | Fica na fila e é cobrada inteira quando houver saldo (C-18)                           | "Tarifa a cobrar" (P-6)                           |
| B-5  | Estorno ou devolução de Pix                                                             | Lançamento próprio, sem apagar o original (RN-09)                                     | Ligar visualmente à origem                        |
| B-6  | Lançamento nasce depois de exportado (tarifa até 1 minuto depois)                       | O extrato do dia pode ganhar linha                                                    | "Gerado em" no arquivo (RN-25)                    |
| B-7  | Contabilidade pede o ano fechado                                                        | Máximo 366 dias                                                                       | Exportação anual direta e envio ao contador       |
| B-8  | Duas pessoas olham ao mesmo tempo que entra um Pix                                      | Cada tela é uma fotografia                                                            | Aviso "há lançamentos novos"                      |
| B-9  | Empresa com várias contas (Atlas Matriz e Atlas Filial)                                 | Cada extrato é da conta da sessão; consolidado entre contas é do Multicontas (Master) | Q14.15                                            |
| B-10 | Ocultar valores ligado e o cliente precisa provar o valor                               | Comprovante também oculta                                                             | "Mostrar só neste comprovante" com confirmação    |
| B-11 | Contraparte homônima ("Ateliê Verde" e "Atelie Verde Design")                           | Busca "contém", sem acento                                                            | Busca por documento (hoje mascarado)              |
| B-12 | Conta recém-aberta                                                                      | Estado vazio, saldo R$ 0,00 (CA-30)                                                   | Boas-vindas com próximos passos                   |

**Dados de exemplo (inventados):** Atlas Comércio Ltda., conta 12345-6, saldo contábil R$ 18.250,00, bloqueado R$ 3.000,00, disponível R$ 15.250,00. Entrada de R$ 4.200,00 por Pix de Nova Rota Ltda.; saída de R$ 380,00 por TED para Ateliê Verde Ltda.; tarifa "TED" de R$ 8,90. Usuária: Marina Duarte (Master) e um operador só com Visualizar.

### O que os melhores bancos PJ oferecem (e onde o Sinergia pode se diferenciar)

As comparações vêm de conteúdo de fornecedores de ERP e contabilidade e **precisam ser conferidas nos sites dos bancos antes de virar argumento comercial**.

| #   | Oferta do mercado                                                                                                    | Por que vale                                                                                        | Fonte                                                                                                                                                                                                 | Recomendação                                                         |
| --- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| O-1 | **Exportar OFX**, além de PDF e planilha                                                                             | É o formato padrão para o cliente importar no ERP e conciliar; sem ele o contador digita            | [Conta Azul · OFX](https://contaazul.com/blog/o-que-e-extrato-ofx-e-como-utilizar/); [Omie · extrato integrado](https://www.omie.com.br/blog/extrato-bancario-integrado-ao-erp-automacao-financeira/) | Entrar na primeira versão real (P-2)                                 |
| O-2 | **Conciliação automática com ERP** (API ou Open Finance, com autorização)                                            | Evolução em três fases: planilha, OFX, integração direta; só alguns bancos grandes têm a automática | [Omie](https://www.omie.com.br/blog/extrato-bancario-integrado-ao-erp-automacao-financeira/); [Itaú Empresas](https://blog.itau.com.br/empresas/conciliacao-bancaria-para-empresas)                   | Fase 2, começando por Conta Azul, Omie e escritórios contábeis (P-8) |
| O-3 | **Comprovante verificável** (código ou QR numa página pública)                                                       | Combate comprovante falso, fraude comum contra fornecedor PJ                                        | [bcb.gov.br · Requisitos mínimos](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/IV_RequisitosMinimosparaExperienciadoUsuario.pdf)                                         | Diferencial barato; jurídico revê o que a página mostra (P-7)        |
| O-4 | **Alertas e filtros salvos** (saldo disponível abaixo de R$ 5.000,00, entrada acima de R$ 10.000,00, tarifa cobrada) | Evita ficar sem caixa e ajuda a achar movimentação estranha                                         | Prática de mercado; fonte nos bancos PJ: **verificar**                                                                                                                                                | Piloto com 3 alertas (P-8)                                           |
| O-5 | **Histórico de contas encerradas e envio ao contador**                                                               | O PJ precisa do histórico para contabilidade e Fisco                                                | [Omie · multiempresa](https://www.omie.com.br/blog/conciliacao-bancaria-multiempresa-como-consolidar-no-erp/)                                                                                         | Selo "Encerrada" (P-4)                                               |
| O-6 | **Categorizar lançamentos** (etiquetas "Fornecedor", "Imposto") e exportar com a etiqueta                            | Reduz o trabalho da conciliação                                                                     | Prática dos ERPs citados; **verificar** oferta dos bancos PJ                                                                                                                                          | Etiqueta livre, sem regra automática no início                       |
