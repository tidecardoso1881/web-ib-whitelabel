# SDD · E10 Cartões (P09)

Épico: [E10](../epicos/E10-cartoes.md) · Status: entregue (H10.1 a H10.5).

## Decisões técnicas

- **Serviço:** domínio novo `servicos.cartoes` (contrato zod em `src/servicos/contratos/cartoes.ts`, implementação simulada em `src/servicos/simulado/cartoes.ts`, registro com uma linha em `src/servicos/index.ts`). As telas só usam `servicos.cartoes` com `useConsulta`, `useMutacao` e `ConsultaEstado`; nenhuma importa `@/demo`.
- **Dados:** `localStorage` `ib:cartoes:<conta>` (v1) guarda os cartões; o gasto do mês não é guardado, sai da soma das compras do mês atual. As compras são geradas a partir da data de hoje (nunca no futuro), 6 no mês atual e 4 no anterior por cartão; o cartão "A caminho" não compra.
- **Recurso bloqueável:** o id `cartoes` (já no registro) cobre `/banco/cartoes` e `/banco/cartoes/:id`; o `RecursoPorRota` do router faz o resto.
- **Segurança:** o número do cartão nunca sai do serviço, só o final de 4 dígitos; as telas mostram `•••• 1234`.
- **Confirmação:** bloquear, desbloquear, cancelar e ajustar limite passam por senha e token (`useAutorizar`, da área do usuário).

## Serviço

| Método            | Rota REST                                        | Regra                                                                                            |
| ----------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `listar`          | `GET /contas/{conta}/cartoes`                    | busca pelo portador (sem acento) e filtro por situação; devolve o resumo da empresa e os cartões |
| `obter`           | `GET /contas/{conta}/cartoes/{id}`               | `nao-encontrado` se não existe                                                                   |
| `compras`         | `GET /contas/{conta}/cartoes/{id}/compras`       | período atual ou anterior e categoria; mais recentes primeiro                                    |
| `bloquear`        | `POST /contas/{conta}/cartoes/{id}/bloqueio`     | só ativo bloqueia; só bloqueado desbloqueia                                                      |
| `cancelar`        | `POST /contas/{conta}/cartoes/{id}/cancelamento` | motivo perda, roubo ou outro; cancelar duas vezes é erro                                         |
| `pedirSegundaVia` | `POST /contas/{conta}/cartoes/{id}/segunda-via`  | só de cartão cancelado; volta "A caminho" na etapa Pedido, com final novo                        |
| `ajustarLimite`   | `PATCH /contas/{conta}/cartoes/{id}/limite`      | não abaixo do gasto do mês; a soma dos limites não passa do total da empresa (R$ 250.000,00)     |

Resumo: limite total R$ 250.000,00; usado = soma do gasto do mês dos cartões; disponível = total menos usado; fatura = o usado, vencendo no dia 10 do mês seguinte.

## Telas

- **Visão master** (`src/features/cartoes/empresa/`): resumo, lista com busca e filtro, bloco do cartão a caminho com as etapas, ajuste de limite em painel lateral.
- **Cartão** (`src/features/cartoes/cartao/`): desenho do cartão, limite e gasto, compras agrupadas por dia com filtros, bloquear e desbloquear, cancelar com confirmação dupla e segunda via.
- **Comuns** (`src/features/cartoes/comum/`): `CartaoVisual`, `SituacaoBadge`, `EtapasCartao` e os hooks de leitura.

## Riscos

- O limite total da empresa (R$ 250.000,00) é fixo na demonstração; o limite real virá do BFF.
- Sem marca real de bandeira: o desenho diz só "Crédito empresarial".
