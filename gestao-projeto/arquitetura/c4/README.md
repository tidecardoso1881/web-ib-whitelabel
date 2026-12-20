# C4 · Portal IB Whitelabel

**Situação:** proposta do arquiteto · **Data:** 19/12/2026 · **Cartão:** P74-ARQ-C4-CONTEXTO · **Épico:** CORE-TEC

## O que é o C4

O C4 descreve um sistema em quatro níveis de zoom: **contexto** (o sistema como uma caixa, com quem o usa e com quem ele conversa), **contêineres** (as peças que rodam separadas: telas, BFFs, core, banco), **componentes** (os módulos dentro de cada peça) e **código**.
Cada nível responde a uma pergunta só e tem um diagrama próprio; quem lê começa pelo contexto e desce até onde precisar.
Aqui usamos os três primeiros níveis; o nível de código é o próprio repositório.

## Índice

| Nível          | Arquivo                                    | Pergunta que responde                                     | Situação        |
| -------------- | ------------------------------------------ | --------------------------------------------------------- | --------------- |
| 1. Contexto    | este arquivo                               | Quem usa o portal e com que sistemas de fora ele fala?    | entregue        |
| 2. Contêineres | [conteineres.md](conteineres.md)           | Quais peças rodam separadas e quem pode chamar quem?      | em outro cartão |
| 3. Componentes | [componentes-core.md](componentes-core.md) | Como o core é dividido por dentro (razão, Pix, boleto...) | em outro cartão |
| 3. Componentes | [componentes-bff.md](componentes-bff.md)   | Como cada BFF é dividido por dentro (sessão, rotas...)    | em outro cartão |

Os links ficam quebrados até os outros cartões entrarem na `develop`.

## Nível 1 · Contexto do sistema

```mermaid
flowchart TB
  CLI(["Cliente PJ<br/>usuário de uma empresa,<br/>no IB web ou no app"])
  PAR(["Parceiro<br/>marca que contrata o banco;<br/>monta o pedido no Comercial"])
  SIN(["Sinergia<br/>operadores da plataforma:<br/>retaguarda e CMS"])

  subgraph PORTAL["Portal IB Whitelabel"]
    SIS["Telas (IB, app, Comercial,<br/>Retaguarda, CMS), BFFs e core<br/>contas, extrato, transferências, Pix,<br/>boleto, cobrança, aprovações, trilha"]
  end

  SUP[("Supabase · PostgreSQL<br/>dados do core<br/>(alvo do SDD-00; hoje arquivo local)")]
  SPI["SPI e DICT · Banco Central<br/>liquidação e chaves Pix<br/>(simulados hoje)"]
  SPB["SPB · câmara da TED<br/>via liquidante<br/>(simulado hoje)"]
  NUC["Núclea<br/>registro, baixa e DDA de boletos<br/>(simulada hoje)"]
  MAIL["E-mail<br/>pacote do pedido do Comercial<br/>(caixa simulada hoje)"]

  CLI -- "consulta saldo e extrato,<br/>transfere, paga, aprova (HTTPS)" --> SIS
  PAR -- "monta o pedido<br/>Monte seu banco (HTTPS)" --> SIS
  SIN -- "cadastra parceiro, opera contas,<br/>publica marca, lê logs com motivo" --> SIS

  SIS -- "grava e lê (só o core,<br/>SQL direto, papel core_app)" --> SUP
  SIS -. "envia Pix, consulta chave;<br/>recebe liquidação e Pix de fora" .-> SPI
  SIS -. "envia TED;<br/>recebe retorno" .-> SPB
  SIS -. "registra boleto, consulta,<br/>recebe baixas e DDA" .-> NUC
  SIS -. "envia o pacote<br/>do pedido" .-> MAIL
  MAIL -. "chega à Sinergia" .-> SIN

  classDef ator fill:#08427b,stroke:#052e56,color:#fff
  classDef sistema fill:#1168bd,stroke:#0b4884,color:#fff
  classDef externo fill:#999,stroke:#6b6b6b,color:#fff
  class CLI,PAR,SIN ator
  class SIS sistema
  class SUP,SPI,SPB,NUC,MAIL externo
```

**Legenda.** Azul-escuro, cantos redondos: pessoas. Azul: o nosso sistema, visto como uma caixa só. Cinza: sistemas de fora. Linha cheia: integração que existe no alvo do SDD-00. Linha tracejada: integração que hoje é **simulada** dentro do core, atrás de uma porta (interface), e que só vira chamada real no SDD de integração de cada uma.

**Origem.**

| Elemento                           | Fonte                                                                                                    |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Cliente PJ, vínculo, canal web/app | SDD-00 2.1 (`X-Canal`), SDD-B1 (um BFF só para IB web e app), SDD-03 (contas e extrato)                  |
| Parceiro e Monte seu banco         | SDD-B2 (pedido pré-preenche o cadastro; D5 do Tide), SDD-09 (cadastro único em Parametrizações)          |
| Sinergia                           | SDD-B3 (retaguarda, motivo obrigatório, Q14.6), SDD-B4 (CMS da Sinergia, D4), SDD-10 (logs e compliance) |
| Aprovações                         | SDD-04 (alçada) e SDD-08 (workflow de aprovação)                                                         |
| Supabase                           | `arquitetura.md` (decisão de 14/12), SDD-00 3 e 6.4                                                      |
| SPI e DICT                         | SDD-05 (portas `Spi` e `Dict`, simuladas nesta versão)                                                   |
| SPB                                | SDD-04 (porta `Liquidante`, D4-01)                                                                       |
| Núclea                             | SDD-06 (portas e simulador, D6-01) e SDD-07 (`registradoraSimulada`, D7-01)                              |
| E-mail do pedido                   | SDD-B2 (pacote por e-mail; caixa simulada no teste)                                                      |

### Como ler, num exemplo (fictício)

Uma usuária da empresa Atlas manda um Pix de R$ 100 pelo app. Ela fala só com o portal. Por dentro, o core debita a conta, grava os lançamentos no Supabase e entrega o Pix ao SPI (hoje, ao SPI simulado). Quem está do lado de fora não vê BFF nem core: isso é assunto do nível 2.

## Hoje × alvo

| Peça                   | Hoje (código em `apps/`)                                   | Alvo                                             | Fonte       |
| ---------------------- | ---------------------------------------------------------- | ------------------------------------------------ | ----------- |
| Dados do core          | `apps/core`, arquivo `.dados/core.json`, fila `serializar` | Supabase (Postgres), esquema `core`              | SDD-00 10   |
| Marca do CMS           | `apps/cms`, arquivo `.dados/marcas.json`, sem login        | gravada pelo core, com login e SSO da retaguarda | SDD-B4      |
| SPI, DICT, SPB, Núclea | simulados dentro do core                                   | integrações reais, cada uma com SDD próprio      | SDD-04 a 07 |
| E-mail                 | caixa simulada                                             | envio real                                       | SDD-B2      |

## Dúvidas (onde as fontes divergem)

Nenhuma muda o nível 1: o sistema continua uma caixa só. Todas afetam o nível 2 ([conteineres.md](conteineres.md)). Não editei os SDDs nem o `arquitetura.md`; cada dúvida traz a recomendação.

- **C4-01 [dúvida] Quantos BFFs.** O `arquitetura.md` fala em dois (dos clientes e da retaguarda). Os SDDs descrevem quatro portas: B1 (IB e app), B2 (Comercial, como módulo dentro de `apps/bff`), B3 (`apps/bff-retaguarda`) e B4 (BFF próprio do CMS, por causa da D4). **Recomendação:** três processos (BFF dos clientes com o módulo do Comercial, BFF da retaguarda, BFF do CMS), como os SDDs dizem, e atualizar a tabela "Quem pode usar o quê" do `arquitetura.md` num cartão do arquiteto.
- **C4-02 [dúvida] Comercial fala com o CMS direto?** O `arquitetura.md` desenha "Comercial → CMS: salva a marca". O SDD-B2 manda o Comercial passar pelo BFF, que tem o cliente do CMS. **Recomendação:** seguir o SDD-B2 (nenhuma tela fala com serviço sem passar por um BFF) e corrigir o diagrama "Caminho dos dados" do `arquitetura.md`.
- **C4-03 [dúvida] Quem grava a marca.** O `arquitetura.md` diz que só o core grava no Supabase; o CMS de hoje grava em arquivo próprio. O SDD-B4 manda o core validar de novo e gravar. **Recomendação:** seguir o SDD-B4 (o CMS deixa de ter armazenamento próprio); se as imagens forem para um armazenamento de arquivos, ele aparece no nível 2 como dado do core.
- **C4-04 [dúvida] Retaguarda chamando o core direto.** Hoje `apps/retaguarda/src/admin.ts` chama `/core/admin/*` pelo proxy do Vite, contra a regra do `arquitetura.md`. O SDD-00 (10.1) aceita isso até o BFF da retaguarda existir. **Recomendação:** manter como exceção provisória, marcada em vermelho no nível 2, e fechar quando o SDD-B3 for implementado.
- **C4-05 [dúvida] Liquidante da TED e participante Pix.** O SDD-04 (D4-01) e o SDD-05 não dizem se o banco fala com SPB e SPI direto ou por um liquidante, PSTI ou provedor. No diagrama aparecem como "via liquidante" para o SPB e direto para o SPI. **Recomendação:** manter as portas simuladas até o Tide definir o parceiro de liquidação; a resposta muda só a caixa externa, não o portal.
- **C4-06 [dúvida] Parceiro como usuário.** O Q14.7 e o X10 dizem que, na 1ª entrega, só a Sinergia opera a retaguarda, e a D4 diz que o parceiro nunca entra no CMS. Por isso o parceiro aparece só no Comercial. **Recomendação:** quando a retaguarda do parceiro (recorte) entrar, acrescentar a seta "Parceiro → portal: opera a própria retaguarda" neste diagrama.
