# UC-01 · Saldo e extrato

**Área:** Onboarding e Conta · **Épico de origem:** CORE-NEG (visão de negócio do core) · **Histórias:** H5.1 a H5.6 ([E05](../epicos/E05-extrato.md)), H17.1 e H17.12 ([E17](../epicos/E17-core-banking.md)) · **SDD de origem:** [SDD-03 · Contas e extrato](../../arquitetura/sdd/SDD-03-contas-extrato.md) (regras C-01 a C-14, C-22, C-32) e SDD-00 (fundação) · **Consulta às fontes:** 19/12/2026 · **Escrito para o Tide:** sem termo técnico.

---

## 1. O caso de uso

| Campo               | Conteúdo                                                                                                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Código**          | UC-01                                                                                                                                                                                                                                            |
| **Nome**            | Consultar saldo e extrato da conta                                                                                                                                                                                                               |
| **Ator principal**  | Usuário da empresa (PJ) com a permissão **Transacional › Extrato › Visualizar** (o Master tem todas). Exemplo: Marina Duarte, da Atlas Comércio Ltda.                                                                                            |
| **Atores de apoio** | Core do banco (calcula saldo e extrato); Sinergia (retaguarda), que também consulta, mas **sempre com motivo registrado** (ver 4.2).                                                                                                             |
| **Objetivo**        | Que o cliente veja, no portal e no app, **o saldo certo e o extrato certo** da conta: o mesmo número que a retaguarda vê, calculado num lugar só, e que ele consiga achar uma movimentação, tirar o comprovante e exportar para a contabilidade. |
| **Pré-condições**   | 1) A pessoa está logada e escolheu a conta da sessão. 2) Ela tem vínculo ativo com a conta, no mesmo parceiro. 3) A empresa não está suspensa. 4) A conta não está encerrada. 5) A caixa Extrato › Visualizar está marcada para ela.             |
| **Pós-condição**    | Nada muda no dinheiro: é só consulta. Fica registro de auditoria quando é retaguarda lendo, e na exportação.                                                                                                                                     |

### Fluxo principal (ver saldo e extrato)

1. A pessoa abre **Extrato**.
2. O sistema confere o login, o vínculo com a conta, a situação da empresa e a permissão. (RN-02, RN-03)
3. O sistema mostra o **saldo no topo** e o período padrão, **últimos 30 dias contando hoje**. (RN-04, RN-05)
4. Quando há valor bloqueado, mostra também **Bloqueado** e **Disponível** logo abaixo do saldo. (RN-06)
5. O sistema lista as movimentações **do mais recente ao mais antigo**, agrupadas por dia, com hora, descrição, contraparte, canal e valor com "+" (entrada) ou "−" (saída). (RN-07, RN-08)
6. O sistema mostra as quantidades por aba (**Tudo, Entradas, Saídas, Futuros**) e os totais de entradas e saídas do período inteiro, não só da página. (RN-09, RN-10)
7. A pessoa refina: período (7, 15, 30, 90 dias ou datas), canais, faixa de valor, busca por nome. A lista e as contagens se atualizam e os filtros ficam no endereço da página. (RN-11, RN-12)
8. A pessoa clica numa linha realizada e abre o **comprovante**; pode baixar PDF, copiar o identificador e compartilhar. (RN-13)
9. Se precisar, **exporta** o período filtrado em PDF ou planilha, e o sistema registra a exportação. (RN-14)
10. A pessoa encerra a consulta. Nenhum dinheiro foi movido.

### Fluxos alternativos

| Código | Quando                                                                     | O que acontece                                                                                                                                              |
| ------ | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1     | Conta tem **valor bloqueado** (ordem judicial, administrativa ou garantia) | O saldo continua sendo o contábil; aparecem Bloqueado e Disponível. O cliente vê só o total bloqueado, **sem o número do processo** (D3-04, dúvida abaixo). |
| A2     | Conta **bloqueada** pela retaguarda                                        | O extrato abre normalmente e a conta **continua recebendo** crédito; só a saída é recusada. (SDD-03 C-01)                                                   |
| A3     | Pessoa só tem **Visualizar**                                               | Vê saldo, extrato, comprovante e exporta; não vê botão que mexe no dinheiro (por exemplo, cancelar agendamento). (E05 RN-5.5)                               |
| A4     | Lançamento **futuro** (Pix agendado)                                       | Aparece na aba **Futuros**, fora do saldo do dia e fora do consolidado. Clicar abre o agendamento, sem comprovante. (E05 RN-5.4, 5.9, 5.13)                 |
| A5     | **Ocultar valores** ligado                                                 | Saldo, saldos do dia, linhas, comprovante e exportação mostram "R$ •••". (E05 RN-5.2)                                                                       |
| A6     | Visão **Consolidado** (diário ou mensal)                                   | Uma linha por dia ou mês com entradas, saídas e **saldo real de fechamento**, mesmo com filtro. (E05 H5.2)                                                  |
| A7     | **Retaguarda** consulta                                                    | Precisa informar o **motivo**; o acesso fica na trilha. (SDD-03 2.2, TC-35)                                                                                 |
| A8     | Várias contas da mesma pessoa                                              | A tela Multicontas é do Master e lista só contas em que ela pode ver extrato (RN-40 do E14; dúvida Q14.15). Fora deste caso de uso.                         |

### Erros e mensagens que o cliente vê

| Situação                                                                       | Mensagem ao cliente                                                                                     | Origem                   |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ------------------------ |
| Serviço de lançamentos fora do ar                                              | "Não conseguimos carregar o extrato agora" + botão **Tentar de novo**; nenhum saldo é mostrado no lugar | E05 H5.1-h               |
| Sem movimentação no período                                                    | "Nenhuma movimentação neste período" + **Limpar filtros** ou **Ver 90 dias**                            | E05 H5.1-g               |
| Filtros não acham nada                                                         | Estado vazio com **Limpar filtros** (volta aos 30 dias)                                                 | E05 H5.4-f               |
| Data inicial depois da final, ou intervalo maior que o máximo                  | Erro no campo; a lista não muda                                                                         | E05 H5.4-b; SDD-03 C-11  |
| Valor mínimo maior que o máximo                                                | "O valor mínimo não pode ser maior que o máximo"                                                        | E05 RN-5.20              |
| Aba sem itens (ex.: nenhum Futuro)                                             | "Nenhum lançamento futuro", contagem 0                                                                  | E05 H5.3-d               |
| Comprovante de outra conta ou inexistente                                      | "Comprovante não encontrado" + **Voltar ao extrato**; nenhum dado de outra conta                        | E05 H5.5-f; SDD-03 TC-33 |
| Falha ao gerar o arquivo                                                       | "Não conseguimos gerar o arquivo" + tentar de novo, sem arquivo pela metade                             | E05 H5.6-f               |
| Sem permissão de Extrato                                                       | O menu nem mostra o Extrato; pelo endereço, o servidor recusa                                           | E05 H5.6-g; E14          |
| Conta encerrada, de outra empresa ou sem vínculo                               | A conta se comporta como **inexistente** (não revela que existe)                                        | SDD-03 C-04, C-22        |
| Empresa suspensa                                                               | Bloqueio depois do login (tela do SDD-01); o extrato não abre                                           | SDD-03 C-05; E14 Q14.11  |
| Tentativa de saída com disponível insuficiente (vista de quem olhou o extrato) | "Saldo insuficiente", **sem dizer que há bloqueio**                                                     | SDD-03 C-08              |

> A mensagem de "sessão expirada" é do caso de uso de acesso (SDD-01), não deste.

### Regras de negócio aplicadas (resumo para o Tide)

| Código | Regra                                                                                                                                                                          | Fonte                        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| RN-01  | O saldo e o extrato vêm do **core**, que é a única fonte; portal, app e retaguarda veem o mesmo número.                                                                        | SDD-03 objetivo; H17.1       |
| RN-02  | Só vê a conta quem tem vínculo ativo nela, no mesmo parceiro; nada de um parceiro aparece para outro.                                                                          | SDD-03 C-22, C-32; E14 RN-05 |
| RN-03  | Extrato é só **Visualizar**; não existe "executar" nesta área.                                                                                                                 | E14 RN-31, RN-33             |
| RN-04  | Saldo contábil = o que está na conta. O IB chama de "saldo" o contábil até a dúvida D3-01 ser respondida.                                                                      | SDD-03 C-09                  |
| RN-05  | Abertura padrão: últimos 30 dias contando hoje.                                                                                                                                | E05 RN-5.6; SDD-03 C-11      |
| RN-06  | **Disponível = saldo − bloqueado.** Toda saída exige valor ≤ disponível; o disponível nunca é gravado, é calculado na hora.                                                    | SDD-03 C-06, C-08            |
| RN-07  | Ordem do mais recente ao mais antigo, sempre a mesma em duas consultas iguais.                                                                                                 | SDD-03 C-12                  |
| RN-08  | "+" e "−" além da cor (acessibilidade).                                                                                                                                        | E05 RN-5.8                   |
| RN-09  | Abas Tudo, Entradas, Saídas, Futuros. Devolução de Pix recebido conta como Saída; devolução de Pix enviado que voltou conta como Entrada.                                      | E05 RN-5.14, 5.15            |
| RN-10  | Totais, contagem e saldos inicial e final são do período inteiro, não da página. Saldo inicial e final **não** mudam com os outros filtros.                                    | SDD-03 C-14                  |
| RN-11  | Filtros combinados com "e": canais, tipo, entradas/saídas, faixa de valor (sobre o valor sem sinal, pontas incluídas) e busca sem acento nem maiúscula.                        | SDD-03 C-13; E05 RN-5.18     |
| RN-12  | Filtros ficam no endereço, para voltar do comprovante com a mesma lista e copiar o link.                                                                                       | E05 RN-5.19                  |
| RN-13  | Comprovante com valor, origem, destino, data e hora de Brasília, canal, situação e identificador; documento do favorecido **mascarado**.                                       | E05 RN-5.22, 5.24            |
| RN-14  | Exportação cobre **todas as páginas** do período e dos filtros; CSV com ponto e vírgula, vírgula decimal e acentos certos; fica na auditoria (quem, quando, período, formato). | E05 RN-5.28 a 5.31           |
| RN-15  | O mesmo lançamento nunca aparece duas vezes (Pix, TED, TEF, boleto, convênio e cobrança no mesmo livro).                                                                       | E05 RN-5.3; H17.12           |
| RN-16  | O extrato do core lista só o que **já aconteceu**; o futuro vem do módulo de agendamentos e o BFF junta.                                                                       | SDD-03 C-10                  |
| RN-17  | Retaguarda lê dado de cliente com motivo e trilha.                                                                                                                             | SDD-03 2.2; E14 Q14.6        |
| RN-18  | O texto digitado na busca (nome de cliente) **não vai para o registro técnico** do sistema.                                                                                    | SDD-03 TC-37; LGPD           |

---

## 2. Diagrama de atividade

**Legenda (texto):** as raias são os atores (Cliente, Portal/BFF, Core). Losangos são decisões; retângulos arredondados são o início e o fim; **vermelho** = erro com mensagem ao cliente; **verde** = fim com sucesso; **amarelo** = decisão de limite, alçada ou aprovação. **Nesta consulta não há limite de valor, alçada nem aprovação** (é só leitura): os losangos amarelos são as travas de **acesso** e **período**, e o diagrama 2.2 mostra onde o saldo disponível passaria a pesar numa saída. **Origem:** SDD-03, regras C-01 a C-14 e C-22; histórias H5.1 a H5.6 do E05 e H17.12 do E17.

### 2.1 Consulta de saldo e extrato (principal, alternativos e erros)

```mermaid
flowchart TD
  subgraph Cliente
    A([Abre o Extrato]):::ini
    F[Escolhe período, canais, valor, busca]
    G[Clica numa linha]
    H[Pede exportar PDF ou planilha]
    Z([Fim da consulta]):::ok
  end

  subgraph Portal_BFF["Portal e BFF"]
    B{Logado, com permissão Extrato Visualizar?}:::dec
    E1[/Menu sem Extrato; servidor recusa o endereço/]:::erro
    C{Empresa suspensa?}:::dec
    E2[/Bloqueio depois do login/]:::erro
    L{Aba Futuros ou status futuro?}:::dec
    M[Busca agendamentos no módulo de agendamentos]
    N[Junta efetivados e futuros; esconde valores se Ocultar ligado]
    O{Linha é futura?}:::dec
    P[Mostra o agendamento, sem comprovante]
    Q[Abre o comprovante com documento mascarado]
    R[Gera arquivo com todas as páginas e grava auditoria]
    S{Geração deu certo?}:::dec
    E5[/Não conseguimos gerar o arquivo/]:::erro
  end

  subgraph Core
    D{Conta do mesmo parceiro, vínculo ativo e conta não encerrada?}:::dec
    E3[/Conta tratada como inexistente/]:::erro
    I{Período válido: início antes do fim e até 366 dias?}:::dec
    E4[/Erro no campo de data; lista não muda/]:::erro
    J[Lê saldo contábil, bloqueado e disponível]
    K[Lê extrato filtrado, totais, saldo inicial e final, na mesma fotografia]
    T{Serviço respondeu?}:::dec
    E6[/Não conseguimos carregar o extrato agora/]:::erro
    U{Lançamento é da conta?}:::dec
    E7[/Comprovante não encontrado/]:::erro
  end

  A --> B
  B -- não --> E1
  B -- sim --> C
  C -- sim --> E2
  C -- não --> D
  D -- não --> E3
  D -- sim --> I
  I -- não --> E4
  E4 --> F
  I -- sim --> T
  T -- não --> E6
  E6 --> A
  T -- sim --> J
  J --> K
  K --> L
  L -- sim --> M
  M --> N
  L -- não --> N
  N --> F
  F --> I
  N --> G
  G --> O
  O -- sim --> P
  O -- não --> U
  U -- não --> E7
  U -- sim --> Q
  P --> Z
  Q --> H
  Q --> Z
  N --> H
  H --> R
  R --> S
  S -- não --> E5
  E5 --> H
  S -- sim --> Z

  classDef ini fill:#e8f0fe,stroke:#1a73e8
  classDef ok fill:#e6f4ea,stroke:#188038
  classDef erro fill:#fce8e6,stroke:#c5221f
  classDef dec fill:#fff8e1,stroke:#f9a825
```

### 2.2 Onde o saldo disponível pesa (contexto, para quem olha o saldo)

**Legenda (texto):** mostra por que o número do topo e o disponível podem diferir, e o que acontece numa saída vinda de outro caso de uso (transferência, Pix, boleto). Os limites, alçadas e aprovações dessas saídas são tratados nos casos de uso de transferência e aprovação; aqui entra só a regra do saldo. **Origem:** SDD-03, C-01, C-06, C-08, C-26 a C-29.

```mermaid
flowchart TD
  A([Saída pedida: transferência, Pix, boleto ou tarifa]):::ini --> B{Conta ativa ou bloqueada?}:::dec
  B -- encerrada --> E1[/Conta indisponível para movimentação/]:::erro
  B -- bloqueada e saída do cliente --> E1
  B -- ativa --> C[Calcula disponível = saldo - bloqueado, com a conta travada]
  C --> D{Valor menor ou igual ao disponível?}:::dec
  D -- não --> E2[/Saldo insuficiente, sem citar o bloqueio/]:::erro
  D -- sim --> F{Passa pelo limite do cliente, alçada e aprovação?}:::dec
  F -- "não passa" --> G[/Recusa ou pede aprovação: casos de uso de transferência e aprovação/]:::erro
  F -- sim --> H[Grava o lançamento; saldo muda]
  H --> I([Aparece no extrato, uma só vez]):::ok

  classDef ini fill:#e8f0fe,stroke:#1a73e8
  classDef ok fill:#e6f4ea,stroke:#188038
  classDef erro fill:#fce8e6,stroke:#c5221f
  classDef dec fill:#fff8e1,stroke:#f9a825
```

---

## 3. Dúvidas de fontes que divergem (marcadas, com recomendação)

| #        | Onde divergem                                                                                                                                                                                                                                     | Recomendação do PO                                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **DV-1** | **Tamanho da página.** E05 (RN-5.10) fala em **50 por vez** com "Carregar mais"; o SDD-03 (C-14) tem padrão **20** e máximo **100**.                                                                                                              | Valem os dois sem conflito: a tela pede 50 (cabe no máximo de 100) e o core mantém 20 como padrão para quem não informa. Registrar no cartão do front.                        |
| **DV-2** | **Intervalo máximo.** E05 (RN-5.17): "até **um ano**"; SDD-03 (C-11, D3-07): **366 dias**.                                                                                                                                                        | Usar 366 dias (cobre ano bissexto). Ajustar o texto do E05 quando o Tide responder D3-07.                                                                                     |
| **DV-3** | **Saldo do dia.** E05 (RN-5.7) calcula o saldo de cada dia **voltando do saldo atual**; o SDD-03 (C-07) usa o **saldo gravado no último lançamento** do dia. Devem dar o mesmo número, mas a conta feita na tela pode errar se faltar lançamento. | Mostrar o saldo vindo do core (C-07) e deixar a tela só exibir.                                                                                                               |
| **DV-4** | **Qual é o "saldo" do topo.** SDD-03 D3-01 e E14 Q14.14 estão **abertas**: contábil ou disponível, e quem pode ver o saldo.                                                                                                                       | Número grande = **contábil**, com **Bloqueado** e **Disponível** abaixo quando houver bloqueio. Quem só tem Extrato › Visualizar vê o saldo (E14 RN-33) até o Tide responder. |
| **DV-5** | **Conta encerrada.** SDD-03 D3-03: some do IB ou aparece com selo "Encerrada" só com extrato.                                                                                                                                                     | Some do IB; a retaguarda exporta extrato antigo sob pedido. Porém ver oportunidade O-5: o cliente PJ precisa do extrato antigo para a contabilidade e para o Fisco.           |
| **DV-6** | **Comprovante.** E05 (RN-5.23): comprovante de demonstração com autenticação fictícia; norma do Pix exige conteúdo mínimo (ver N-4).                                                                                                              | Já mostrar o identificador completo do Pix; autenticação real vem do core (E17). Está como Pergunta 1 do E05.                                                                 |
| **DV-7** | **Prazo de consulta e exportação.** E05 Pergunta 2 aberta; SDD-03 guarda para sempre, mas não define quanto o cliente enxerga.                                                                                                                    | Ver P-1 na seção 4.5.                                                                                                                                                         |

---

## 4. Potencial de negócio

### 4.1 Normas oficiais e regras de negócio (com fonte e data)

Consulta feita em **19/12/2026** nas fontes oficiais do Banco Central. Onde a busca não trouxe o texto vigente, está marcado **verificar**; nada abaixo foi inventado.

| #   | Norma                                                                                                                | O que diz e como o fluxo trata                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Fonte (consulta 19/12/2026)                                                                                                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N-1 | **Resolução CMN 3.919/2010**, arts. 17 e 19                                                                          | Tarifas debitadas em conta de **pessoa natural** devem aparecer **de forma clara no extrato**, e há extrato anual consolidado das tarifas (até 28/2). O texto trata de pessoa natural; **para PJ não achei obrigação equivalente: verificar**. O fluxo já mostra a tarifa como lançamento com nome do serviço e competência (SDD-03 C-18), o que atende ao espírito mesmo para PJ.                                                                                                                                                                                                              | [bcb.gov.br · Res. 3.919](https://www.bcb.gov.br/pre/normativos/res/2010/pdf/res_3919_v4_p.pdf)                                                                                         |
| N-2 | **Circular BCB 3.978/2020**, art. 67                                                                                 | Registros de PLD/FT (inclusive operações analisadas e dossiês) ficam à disposição do BC por **no mínimo dez anos**; os demais documentos do art. 66, § 2º, por cinco. O extrato e a trilha de acesso não podem ser apagados antes disso: já é regra do core (lançamento imutável, nada apagado, P4). Versão vigente mais recente: **verificar**.                                                                                                                                                                                                                                                | [bcb.gov.br · Circ. 3.978](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50905/Circ_3978_v3_P.pdf)                                                                         |
| N-3 | **Resolução BCB 96/2021**                                                                                            | Regula abertura, manutenção e encerramento de **contas de pagamento** (substituiu a Circular 3.680 em 1/3/2022). Se o parceiro operar como instituição de pagamento, valem as regras de **disponibilização de saldo e extrato** dela; o artigo exato **não foi confirmado: verificar**. Alterações propostas em 2023 (transparência: formas e canais de envio de demonstrativos) e 2025 (encerramento compulsório): **verificar se estão em vigor**.                                                                                                                                            | [Voto 183/2023-BCB](https://normativos.bcb.gov.br/Votos/BCB/2023183/Voto_do_BC_183_2023.pdf); [Voto 64/2025-BCB](https://normativos.bcb.gov.br/Votos/BCB/202564/Voto_do_BC_64_2025.pdf) |
| N-4 | **Regulamento Pix · Requisitos Mínimos para a Experiência do Usuário** (v7.3 na consulta; v7.4 em "versões futuras") | O comprovante do Pix deve trazer, para pagador e recebedor: nome, CPF/CNPJ (mascarado ou não) e instituição, o campo de descrição quando preenchido, o **identificador da transação (EndToEndId)**, o valor e a **data e hora da liquidação, até o segundo, no horário de Brasília**. Em QR dinâmico, mostra o TxId e **não mostra a chave Pix nem agência e conta do recebedor**. Devolução leva o EndToEndId da operação original. **Versão em vigor: verificar** na página do Regulamento Pix. O comprovante do portal (E05 H5.5) deve ser comparado a esta lista antes de ir para produção. | [bcb.gov.br · Requisitos mínimos v7.3](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/IV_RequisitosMinimosparaExperienciadoUsuario.pdf)                      |
| N-5 | **Manual de Padrões para Iniciação do Pix** (v2.11.0)                                                                | O EndToEndId é campo obrigatório em toda iniciação e identifica a transação: é a chave para o cliente achar e conciliar o Pix no extrato.                                                                                                                                                                                                                                                                                                                                                                                                                                                       | [bcb.gov.br · Manual de Padrões](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf)                                    |
| N-6 | **LGPD (Lei 13.709/2018), art. 6º, III (necessidade)**                                                               | Mostrar só o necessário: documento do favorecido mascarado, busca sem registrar o nome no log técnico, e leitura da retaguarda com motivo. Citada no E05 RN-5.24; **texto da lei não reconsultado hoje: verificar se for decisão jurídica**.                                                                                                                                                                                                                                                                                                                                                    | E05 RN-5.24 (consulta 19/12/2026)                                                                                                                                                       |
| N-7 | **Boleto e DDA (Núclea)**                                                                                            | Pagamento de boleto e DDA liquidam como lançamento no extrato com canal "Boleto". As regras de baixa e liquidação são do caso de uso de boleto; **não consultei os manuais da Núclea neste cartão**, pois o extrato só **exibe** o resultado. Se o extrato for mostrar "baixa efetiva" ou "baixa operacional", **verificar** o manual da Nova Plataforma de Cobrança.                                                                                                                                                                                                                           | nuclea.com.br (não consultado)                                                                                                                                                          |

**Regras internas que o negócio decidiu (e não são norma):** disponível = saldo − bloqueado (C-06); lançamento só é lido, nunca editado nem apagado (SDD-00 P4); saldo nunca fica abaixo do bloqueado (C-08); conta bloqueada recebe, mas não paga (C-01); mensagem de saldo insuficiente não revela bloqueio judicial (C-08).

### 4.2 Riscos e como o fluxo os trata

| Tipo             | Risco                                                                                                               | Tratamento no fluxo                                                                                                 | Falta decidir                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Fraude**       | Alguém com acesso indevido usa o extrato para descobrir saldo e fornecedores (preparo de golpe de falso fornecedor) | Permissão Visualizar por pessoa; documento mascarado; trilha de exportação; conta só aparece com vínculo ativo      | Aviso ao Master quando houver **exportação grande** ou fora do horário comum (O-4) |
| **Fraude**       | Comprovante falso, "editado" e enviado ao fornecedor como prova de pagamento                                        | Comprovante com **identificador da transação** e, no banco real, autenticação (hoje fictícia, DV-6)                 | **Página pública de verificação do comprovante** (O-3)                             |
| **Operacional**  | Saldo diferente entre portal, app e retaguarda                                                                      | Um só cálculo no core; página e totais saem da **mesma fotografia** (SDD-03 seção 6, TC-31)                         | —                                                                                  |
| **Operacional**  | Lançamento duplicado ou sumido no extrato                                                                           | Idempotência e regra RN-15; conferência diária do core (C-29)                                                       | —                                                                                  |
| **Operacional**  | Extrato lento em conta com muitas movimentações                                                                     | Filtro e paginação feitos no banco; período máximo; meta de 500 ms em 100 mil lançamentos (TC-36, meta e não regra) | Teto de linhas por exportação (E05 Pergunta 2)                                     |
| **Regulatório**  | Cliente não ver tarifa cobrada ou ver tarifa sem origem                                                             | Tarifa é lançamento com nome do serviço e competência (C-18)                                                        | Confirmar regra para PJ (N-1)                                                      |
| **Regulatório**  | Comprovante do Pix incompleto (N-4)                                                                                 | Lista mínima na seção 4.1; verificar antes de produção                                                              | Versão em vigor                                                                    |
| **Regulatório**  | Ordem judicial: cliente vê origem do bloqueio ou não                                                                | Hoje não vê o número do processo (D3-04)                                                                            | Jurídico confirmar                                                                 |
| **Privacidade**  | Retaguarda lê extrato sem motivo                                                                                    | Motivo obrigatório e trilha (TC-35)                                                                                 | —                                                                                  |
| **Privacidade**  | Nome do cliente digitado na busca vai parar em log                                                                  | Proibido no log técnico (TC-37)                                                                                     | —                                                                                  |
| **Continuidade** | Extrato fora do ar na hora de conferir caixa                                                                        | Mensagem clara e "Tentar de novo"; **nunca saldo "chutado"** (H5.1-h)                                               | Meta de disponibilidade (SDD-00)                                                   |

### 4.3 Exceções e casos de borda do dia a dia do cliente PJ

| #    | Caso                                                                                              | Como o fluxo trata hoje                                                                     | Lacuna ou dúvida                                                                       |
| ---- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| B-1  | **Virada do dia e fuso.** Pix às 23h50 de sexta aparece em qual dia?                              | Data contábil no fuso do parceiro (Brasília), horário do comprovante em Brasília            | Caso de borda para teste: lançamento às 23h59 e às 00:00                               |
| B-2  | **Fim de semana e feriado.** TED e boleto só liquidam em dia útil; Pix, todo dia                  | O extrato só mostra o que já liquidou; o que está para liquidar vai para Futuros            | Mostrar "em processamento" para TED pedida após o horário? **Dúvida D-A**              |
| B-3  | **Bloqueio judicial parcial.** Saldo R$ 5.000,00, ordem de R$ 4.000,00, disponível só R$ 2.000,00 | Bloqueia o que couber (R$ 2.000,00); o resto não é bloqueado depois (C-26, D3-05)           | Cliente vê "Bloqueado" sem entender a origem; texto de ajuda e canal de atendimento    |
| B-4  | **Tarifa pendente** que não coube no disponível                                                   | Fica na fila, cobrada inteira quando houver saldo, em ordem (C-18)                          | Mostrar "tarifa a cobrar" ao cliente? **Dúvida D-B**                                   |
| B-5  | **Estorno ou devolução** de Pix                                                                   | Entra como lançamento próprio, sem apagar o original; devolução de recebido = Saída (RN-09) | Ligar visualmente a devolução ao lançamento original                                   |
| B-6  | **Lançamento de um dia que o cliente já exportou** (a tarifa nasce até 1 minuto depois, C-18)     | O extrato do dia pode ganhar linha depois                                                   | Dizer na exportação "gerado em dd/mm às hh:mm" para a contabilidade saber a fotografia |
| B-7  | **Contabilidade externa** pede o extrato do ano fechado                                           | Período máximo 366 dias; exportar em partes (D3-07)                                         | Exportação anual direta e envio ao contador (O-2)                                      |
| B-8  | **Duas pessoas** da empresa olham o mesmo extrato ao mesmo tempo que entra um Pix                 | Cada tela é uma fotografia; "atualizar" traz o novo                                         | Aviso "há lançamentos novos"                                                           |
| B-9  | **Empresa com várias contas** (Atlas Matriz e Atlas Filial)                                       | Cada extrato é da conta da sessão; consolidado é do Multicontas, só Master (RN-40)          | Q14.15                                                                                 |
| B-10 | **Valor oculto** ativado e cliente quer prova do valor                                            | Comprovante também oculta (H5.5-g)                                                          | Permitir "mostrar só neste comprovante" com confirmação                                |
| B-11 | **Busca por contraparte homônima** ("Ateliê Verde" e "Atelie Verde Design")                       | Busca "contém", sem acento                                                                  | Busca por documento do favorecido (hoje mascarado)                                     |
| B-12 | **Conta recém-aberta** sem lançamento                                                             | Estado vazio, saldo R$ 0,00                                                                 | Mensagem de boas-vindas com próximos passos (primeiro Pix recebido)                    |

**Dados de exemplo (inventados):** Atlas Comércio Ltda., conta 12345-6, saldo contábil R$ 18.250,00, bloqueado R$ 3.000,00, disponível R$ 15.250,00. Entrada de R$ 4.200,00 por Pix de Nova Rota Ltda.; saída de R$ 380,00 por TED para Ateliê Verde Ltda.; tarifa "TED" de R$ 8,90. Usuária: Marina Duarte (Master) e um operador só com Visualizar.

### 4.4 Oportunidades de diferenciação

Fontes são as pesquisas de 19/12/2026; as comparações com bancos vêm de conteúdo de fornecedores (ERP e contabilidade) e **precisam ser conferidas nos sites dos bancos antes de virar argumento comercial**.

| #       | Oportunidade                                                                                                                                   | Por que vale                                                                                                                                                                                                                | Fonte                                                                                                                                                                                                                 | Recomendação                                                                                                         |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **O-1** | **Exportar OFX**, além de PDF e CSV (hoje E05 H5.6 deixa OFX de fora)                                                                          | O OFX é o formato padrão para o cliente importar o extrato no ERP e conciliar; sem ele, o contador digita ou usa CSV                                                                                                        | [Conta Azul · extrato OFX](https://contaazul.com/blog/o-que-e-extrato-ofx-e-como-utilizar/); [Omie · extrato integrado ao ERP](https://www.omie.com.br/blog/extrato-bancario-integrado-ao-erp-automacao-financeira/)  | Entrar na primeira versão do banco real: esforço baixo, valor alto para o PJ. **Decisão do Tide (P-2).**             |
| **O-2** | **Conciliação automática com ERP e contabilidade** (API ou Open Finance, com autorização do cliente), em vez de arquivo manual                 | A Omie descreve a evolução em três fases: planilha, OFX e integração direta; só alguns bancos grandes têm integração automática, nos demais o cliente exporta OFX à mão. Banco pequeno que entrega integração sai na frente | [Omie · extrato integrado](https://www.omie.com.br/blog/extrato-bancario-integrado-ao-erp-automacao-financeira/); [Itaú Empresas · conciliação](https://blog.itau.com.br/empresas/conciliacao-bancaria-para-empresas) | Fase 2: API de extrato para parceiros de software. Começar por Conta Azul, Omie e escritórios contábeis do parceiro. |
| **O-3** | **Comprovante verificável** (código ou QR que confirma, numa página pública, valor, data e partes)                                             | Combate comprovante falso, que é fraude comum contra fornecedor PJ; usa o identificador da transação do Pix (EndToEndId, N-4 e N-5)                                                                                         | [bcb.gov.br · Requisitos mínimos](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/IV_RequisitosMinimosparaExperienciadoUsuario.pdf)                                                         | Diferencial de segurança barato; o que a página pública mostra precisa passar pelo jurídico (LGPD).                  |
| **O-4** | **Alertas e filtros salvos** (ex.: "aviso se saldo disponível ficar abaixo de R$ 5.000,00", "entrada acima de R$ 10.000,00", "tarifa cobrada") | Ajuda o financeiro de PME a não ser pego sem caixa e detecta movimentação estranha (fraude)                                                                                                                                 | Prática de mercado; **fonte específica a levantar** nos sites de bancos PJ: verificar                                                                                                                                 | Piloto com 3 alertas.                                                                                                |
| **O-5** | **Extrato por empresa, com histórico de contas encerradas e envio ao contador**                                                                | O PJ precisa do histórico para a contabilidade; esconder a conta encerrada (D3-03) tira o histórico do cliente                                                                                                              | [Omie · conciliação multiempresa](https://www.omie.com.br/blog/conciliacao-bancaria-multiempresa-como-consolidar-no-erp/)                                                                                             | Manter a conta encerrada visível só para extrato, selo "Encerrada" (alternativa da D3-03).                           |
| **O-6** | **Categorizar lançamentos** (etiquetas como "Fornecedor", "Imposto") e exportar com a etiqueta                                                 | Reduz o trabalho da conciliação e prepara o fluxo de caixa                                                                                                                                                                  | Prática dos ERPs citados; **verificar** oferta dos bancos PJ                                                                                                                                                          | Etiqueta livre por lançamento, sem regra automática no início.                                                       |

### 4.5 Dúvidas para o Tide (com recomendação)

| #       | Dúvida                                                                                                 | Recomendação do PO                                                                                                                          | Efeito se não responder                                |
| ------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **P-1** | Por quanto tempo o cliente vê e exporta o extrato, e há teto de linhas? (E05 Pergunta 2; SDD-03 D3-07) | Cliente vê **5 anos** (**verificar** norma de guarda) em consultas de até 366 dias; arquivo gerado em segundo plano acima de 10 mil linhas. | Vale a recomendação do SDD-03 (366 dias por consulta). |
| **P-2** | Entra OFX na exportação? (O-1)                                                                         | **Sim**, junto com CSV e PDF.                                                                                                               | Fica só PDF e CSV, como no E05.                        |
| **P-3** | Qual é o "saldo" do topo e quem o vê? (D3-01, Q14.14)                                                  | Contábil em destaque, com Bloqueado e Disponível quando houver.                                                                             | Segue DV-4.                                            |
| **P-4** | Conta encerrada aparece no IB? (D3-03, DV-5)                                                           | Aparece com selo "Encerrada", só leitura de extrato.                                                                                        | Some do IB, conforme SDD-03.                           |
| **P-5** | O cliente vê a origem do bloqueio (processo, ofício)? (D3-04)                                          | Não vê o número; vê só o valor e um texto "Bloqueio por ordem legal ou administrativa. Fale com o atendimento". **Jurídico confirma.**      | Só o total bloqueado.                                  |
| **P-6** | Mostrar "tarifa a cobrar" e TED "em processamento" (B-2, B-4)?                                         | **Sim**, em Futuros, com texto claro.                                                                                                       | Cliente só vê quando liquidar.                         |
| **P-7** | Comprovante com verificação pública (O-3) entra na primeira versão real?                               | Sim, depois da autenticação real do core.                                                                                                   | Fica o comprovante de demonstração (E05 RN-5.23).      |
| **P-8** | Alertas (O-4) e API para ERP (O-2): prioridade?                                                        | Alertas na fase 2; API na fase 2 ou 3, conforme demanda do parceiro.                                                                        | Fora do escopo atual.                                  |

---

## 5. Rastreabilidade

| Item                               | Onde                                                                                                                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Histórias                          | H5.1 a H5.6 ([E05](../epicos/E05-extrato.md)); H17.1 e H17.12 ([E17](../epicos/E17-core-banking.md)); H14.12 e RN-31 a RN-33 ([E14](../epicos/E14-acessos-e-multitenant.md)); H16.3 (app) |
| SDD                                | [SDD-03](../../arquitetura/sdd/SDD-03-contas-extrato.md): seções 2, 4, 5 (C-01 a C-14, C-22), 7 (erros) e 9 (casos de teste TC-19 a TC-37); SDD-00 (fundação)                             |
| Dúvidas abertas herdadas           | D3-01, D3-03, D3-04, D3-07 (SDD-03); Q14.14 e Q14.15 (E14); Perguntas 1 e 2 (E05)                                                                                                         |
| Casos de uso vizinhos (a escrever) | Transferir e pagar; Pix; Aprovações; Bloqueio e encerramento de conta (retaguarda)                                                                                                        |
