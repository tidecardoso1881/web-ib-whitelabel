# Retaguarda

O sistema dos operadores do banco: cadastra clientes e contas, ajusta saldos e simula eventos, como a compensação de um boleto. Tem o seu próprio BFF, separado do BFF dos clientes ([arquitetura](../../arquitetura.md)).

## O que entra aqui

- **Funcional** (`funcional/`): quem é o operador, o que cada tela faz (clientes e contas, ajuste de saldo, boletos e compensação, restaurar a semente), regras de negócio numeradas (`RN-xx`) e permissões do operador.
- **Técnica** (`tecnica/`): como a retaguarda é construída (`apps/retaguarda`), o BFF da retaguarda (que confere o crachá do operador), a API de administração do core (`/core/admin/*`), contratos e diagramas de sequência dos fluxos principais.

## Fontes

- [`arquitetura.md`](../../arquitetura.md) e [`02-decisoes.md`](../../02-decisoes.md) (14/12/2026)
- Contratos: `packages/contratos/src/core-contas.ts` e `core-boletos.ts`
- Código: `apps/retaguarda`

## Estado

A fazer. Ainda não há páginas nesta pasta. Quando a página técnica for escrita, ela precisa registrar que hoje a retaguarda chama o core direto, porque o BFF da retaguarda ainda não existe (passo 6).
