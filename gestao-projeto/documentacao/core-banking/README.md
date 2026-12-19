# Core banking

O core bancário simulado: o único dono de contas, saldos, lançamentos e do banco de dados. Só os dois BFFs falam com ele, e um dia ele pode ser trocado por um core real sem mudar nenhuma tela ([arquitetura](../../arquitetura.md)).

Aqui a documentação é **técnica e completa**. Não há página funcional separada: as regras de negócio de cada produto ficam na pasta do produto, e o core documenta como as cumpre.

## O que entra aqui

- **Componentes** (`apps/core`): módulos, responsabilidades e como se ligam. C4 nível 3.
- **Contratos**: a API do core (contrato em OpenAPI, decisão de 14/12/2026) e a API de administração, apontando para `packages/contratos/src/core-*.ts`.
- **Banco de dados**: modelo ER, tabelas, índices e **migrações** (Supabase, PostgreSQL). Dinheiro em centavos inteiros, lançamentos imutáveis e nenhuma regra de negócio dentro do banco.
- **Regras de dinheiro**: idempotência, transações com trava na conta, validação de entrada.
- **Fluxos** de sequência das operações do core, como a transferência entre contas.

## Fontes

- [`arquitetura.md`](../../arquitetura.md) e [`02-decisoes.md`](../../02-decisoes.md) (14/12/2026)
- Contratos: [`core-contas.ts`](../../../packages/contratos/src/core-contas.ts) e [`core-boletos.ts`](../../../packages/contratos/src/core-boletos.ts)
- Código: `apps/core`

## Estado

A fazer. Ainda não há páginas nesta pasta. Duas coisas valem desde já:

- Hoje o core guarda os dados num arquivo local, ainda não no banco.
- As tabelas do Pix, descritas só como modelo lógico em [Pix · Internet Banking (técnica)](../internet-banking/tecnica/pix.md), serão desenhadas aqui.
