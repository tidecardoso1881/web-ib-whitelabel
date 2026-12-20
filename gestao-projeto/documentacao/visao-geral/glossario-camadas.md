# Glossário de camadas da plataforma · Visão geral (técnica)

- **Produto:** Visão geral
- **Área:** Arquitetura da plataforma
- **Tipo:** técnica
- **Fontes:** [`arquitetura-c4.md`](arquitetura-c4.md), [`arquitetura.md`](../../arquitetura.md), [`componentes-core.md`](../../arquitetura/c4/componentes-core.md)
- **Estado:** rascunho
- **Atualizada em:** 19/12/2026

Glossário curto das cinco camadas que aparecem nos diagramas do C4. As definições descrevem os conceitos; não dizem o que já está implantado. O estado de cada peça está em [Estado atual de cada contêiner](arquitetura-c4.md#4-estado-atual-de-cada-contêiner).

## Termos

- **Front:** a tela que a pessoa usa no navegador ou no app. No produto, são as aplicações de `apps/` que mostram dados e enviam ações, como o Internet Banking web, a Retaguarda e a vitrine do Comercial. O front não guarda saldo nem regra de negócio; pede os dados às camadas de trás.

- **BFF (Backend for Frontend):** a camada de servidor feita para uma tela ou um tipo de cliente. Os BFFs dos clientes e da retaguarda reúnem o que cada tela precisa, cuidam de sessão e de cache, e falam com o core. Não guardam dados de negócio.

- **API do Core:** a interface que o core expõe para as operações bancárias (contas, saldos, lançamentos, transferências e administração). É o contrato em OpenAPI que os BFFs e a retaguarda usam. Hoje o core é simulado; o contrato foi feito para que um core real, em outra tecnologia, responda pela mesma API.

- **Adaptador externo:** a peça que liga a plataforma a um sistema de fora dela, como um core bancário real ou a rede Pix, traduzindo o contrato da plataforma para o formato desse sistema. A plataforma usa só o contrato; o adaptador fica do lado de fora da troca. Ver a pendência sobre a rede Pix abaixo.

- **Razão financeiro:** o registro de lançamentos do core. Cada movimentação vira lançamentos em partidas dobradas, gravados de forma imutável e conferidos antes de gravar; só essa parte do core altera saldo. O banco de dados guarda esse registro, sem regra de negócio nele.

## Pendências

- **Termo "adaptador externo" sem fonte própria.** Os documentos de arquitetura falam de um core real "no lugar do core simulado" e da ligação com a rede Pix, mas não definem o termo. A definição acima descreve o conceito; a fonte precisa ser confirmada. _Quem decide: arquiteto._
- **Rede Pix.** Como o core real se liga à rede Pix do Banco Central ainda não está desenhado (ver [`arquitetura-c4.md`](arquitetura-c4.md#6-pendências)). _Quem decide: arquiteto._
