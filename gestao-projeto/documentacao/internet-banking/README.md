# Internet Banking

O banco que o cliente da empresa usa, na **web** (computador e tablet) e no **app** (celular). Esta pasta explica cada área do IB em duas páginas: o que ela faz para o negócio e como ela é construída.

## Como a pasta é organizada

```
internet-banking/
  funcional/    uma página por área: jornadas, regras de negócio (RN-xx), telas, permissões
  tecnica/      uma página por área: contratos, diagramas de sequência, modelo de dados
```

Cada área tem o **mesmo nome de arquivo** nas duas pastas (por exemplo `pix.md`). Se uma área crescer a ponto de pedir várias páginas, ela ganha uma subpasta com o nome da área, dentro de `funcional/` e de `tecnica/`.

## Áreas

As áreas seguem os épicos de [`gestao-projeto/produto/epicos/`](../../produto/epicos/README.md).

**Pronta (rascunho):**

- **Pix** (E06): [funcional](funcional/pix.md) e [técnica](tecnica/pix.md).

**A fazer:**

- Acesso (E02)
- Estrutura do portal (E03)
- Home e painel de widgets (E04)
- Extrato e comprovantes (E05)
- Transferir e pagar (E07)
- Cobrança (E08)
- Aprovações (E09)
- Cartões (E10)
- Crédito (E11)
- Conta e configurações (E12)

O Monte seu banco (E01) e o Contato (E13) são da vitrine e entram em [`comercial/`](../comercial/README.md).

## Canais

Cada página funcional tem uma seção "Diferenças entre canais" (web × app). Hoje só a web existe: o app é o passo 7 da migração e ainda não foi iniciado ([arquitetura](../../arquitetura.md)).

## Quem escreve

- **Página funcional:** o PO funcional escreve a fonte (épicos e histórias); o doc consolida.
- **Página técnica:** o arquiteto escreve a fonte (arquitetura, decisões, contratos e SDD); o doc consolida.
