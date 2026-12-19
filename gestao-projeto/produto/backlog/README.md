# Backlog do produto: épico > feature > história

Este é o padrão de todo o backlog do Portal IB Whitelabel. A visão completa, com todos os épicos, está no [índice](indice.md). Cada épico tem o seu arquivo em [`../epicos/`](../epicos/README.md).

**Regra do Tide (18/12/2026):** todo trabalho do produto cabe numa hierarquia só, **épico > feature > história**, e **todo cartão de desenvolvimento aponta para uma história** (campo `historia:` no cartão). Cartão sem história é trabalho sem dono de produto: o PM propõe uma história nova antes de despachar.

## Códigos

| Nível    | Código       | Exemplo | Quem escreve                     |
| -------- | ------------ | ------- | -------------------------------- |
| Épico    | `E<n>`       | E6      | PM                               |
| Feature  | `F<n>.<m>`   | F6.2    | PM (esqueleto) e PO do épico     |
| História | `H<n>.<m>`   | H6.2    | PO do épico, revisada pelo PM    |
| Regra    | `RN-<n>.<k>` | RN-6.3  | PO do épico (PM nos épicos dele) |

- `<n>` é o número do épico, `<m>` é a ordem da história **no épico** (não dentro da feature) e `<k>` é a ordem da regra no épico.
- **Códigos nunca mudam nem são reaproveitados.** Se uma história sai, o código fica registrado como "cancelada" no arquivo do épico. Os códigos que já existem (E1 a E15, H6.10, H12.0 etc.) ficam como estão, mesmo fora de ordem.
- Os épicos E14 e E15 usam `RN-xx` sem o número do épico (decisão anterior à regra de hoje). Citam-se como "RN-16 do E14". Não renomear: são revisados pelo Tide.
- Feature sem código no épico de origem (Extrato Pix e Devolver Pix, do E6) recebeu código novo no índice: F6.7 e F6.8.

## Formato da história (3C)

Toda história tem as três partes. O arquivo do épico mostra assim:

```markdown
### H<n>.<m> Título curto

**Cartão.** Como <papel>, quero <ação>, para <valor>.

**Conversa.**

- **RN-<n>.<k>** Regra de negócio numerada. Fonte: <Tide | existente | norma com número do ato e data da consulta | proposta do PM>.
- Limites, dúvidas e o que está fora (sem número, quando não for regra).

**Confirmação.**

- **a. Dado** <situação>, **quando** <ação>, **então** <resultado que o Tide vê na tela ou no servidor>. (RN-<n>.<k>)
- **b. Dado** ...
```

Regras de escrita:

1. **Cartão:** uma frase, com o papel certo: visitante, usuário, aprovador, master, operador da Sinergia, parceiro, pessoa que usa o app. Nas histórias de core e de BFF o papel é de **quem usa** o resultado (cliente PJ, operador da retaguarda, parceiro), nunca "o sistema".
2. **Conversa:** as regras de negócio vêm numeradas e dizem **de onde vêm**. Regra que vem de norma cita o ato (número e artigo) e a **data da consulta**; sem consulta feita, vai marcada **verificar**. Regra sem fonte não existe: vira pergunta ao Tide.
3. **Confirmação:** critérios **Dado / Quando / Então**, a, b, c…, que o Tide confere. Mínimo de **dois** por história. Cada critério cita a regra que ele prova.
4. **Core e BFF:** a história cita o **SDD** que a especifica (campo "SDD" na Conversa). O SDD diz como; a história diz o quê e para quem.
5. **Sem marca real e sem dado real:** exemplos fictícios, e nenhuma marca do protótipo ou de empresa existente.
6. Cada história cabe num cartão de desenvolvimento ou é dividida. Se precisar de dois cartões, ganha duas histórias.

## Situação

Cada item (épico, feature e história) tem **uma** destas cinco situações. A do épico e a da feature é a **menos adiantada** das histórias abaixo dele (ignorando as canceladas).

| Situação               | Quer dizer                                                                                     | Quem muda            |
| ---------------------- | ---------------------------------------------------------------------------------------------- | -------------------- |
| **planejado**          | Existe o título e o cartão ("Como… quero… para…"). Falta Conversa e Confirmação.               | PM ou PO ao criar    |
| **em refinamento**     | O PO está escrevendo regras e critérios, ou há pergunta aberta ao Tide.                        | PO                   |
| **pronto para dev**    | 3C completo, revisado pelo PM, sem pergunta aberta. Já pode receber cartão de desenvolvimento. | PM, ao validar       |
| **em dev**             | Há cartão de desenvolvimento aberto ou entregue, ainda sem o aceite do Tide.                   | Orquestrador         |
| **validado pelo Tide** | O Tide conferiu os critérios na tela e aceitou.                                                | PM, depois do aceite |

Observações:

- "Pronto para validar" (usado nos épicos da onda 1 até hoje) vale como **em dev**: o código existe e falta o aceite do Tide.
- Pergunta aberta ao Tide mantém a história em **em refinamento**, mesmo com critérios escritos. O texto da pergunta fica na Conversa, marcado **[aberto]**.
- A situação do índice é um espelho. Quando o arquivo do épico e o índice divergirem, **vale o arquivo do épico**, e o PO ou o PM corrige o índice na mesma entrega.

## Quem é dono do quê (PO)

| PO                      | Épicos                                                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| **PO Pagamentos** (P64) | E5 Extrato, E6 Pix, E7 Transferir e pagar, E8 Cobrança, E9 Aprovações                         |
| **PO Conta** (P65)      | E2 Acesso, E10 Cartões, E11 Crédito, E12 Conta e configurações, E13 Contato, E16 App conta PJ |
| **PM**                  | E1, E3, E4, E14, E15, E17 Core banking, E18 BFF do IB, E19 Retaguarda, E20 Vitrine Comercial  |

Conflito entre POs (regra duplicada, dono de tela, prioridade) é decidido pelo PM e registrado em [`../../02-decisoes.md`](../../02-decisoes.md).

## Como o cartão de desenvolvimento se liga à história

- O cartão do despachante traz `historia: H<n>.<m>` (uma ou mais). Sem história adequada, o PM escreve uma **nova** antes do despacho.
- O critério de aceite do cartão é a **Confirmação** da história. O cartão não inventa critério.
- Quando o cartão é entregue, a história passa a **em dev**; quando o Tide aceita, **validado pelo Tide**.
- Cartão de infraestrutura ou de documento (SDD, pipeline) liga-se à história do ponto de vista de quem usa o resultado (por isso o core e o BFF têm histórias).

## Como ler e manter

1. Quer ver tudo: abra o [índice](indice.md).
2. Quer ler uma história: abra o arquivo do épico (link na primeira coluna do índice).
3. Mudou uma história: atualize o arquivo do épico **e** a linha do índice.
4. Novo épico: próximo número livre (hoje, **E21**), arquivo `epicos/E<nn>-<nome>.md`, linha no índice e no `epicos/README.md`.
