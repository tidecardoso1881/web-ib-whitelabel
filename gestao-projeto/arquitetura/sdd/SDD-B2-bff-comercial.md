# SDD-B2 · Servidor do Comercial (pedido do Monte seu banco)

**Situação:** proposta do arquiteto, para os devs de backend e de front-web · **Data:** 18/12/2026, **revisto em 19/12/2026** (cartões P124-ARQ-COMERCIAL-INDEPENDENTE e P127-ARQ-COMERCIAL-ISOLADO) · **Cartão de origem:** P59-SDD-B2 · **Depende de:** nada do core nem de outro BFF · **Usa:** só os componentes compartilhados (`@ib/ui`, `@ib/tema`).

O nome do arquivo ficou o mesmo para não quebrar links; o conteúdo **não descreve mais um BFF**. Este documento diz como o pedido do **Monte seu banco** sai do site Comercial e chega à Sinergia **por e-mail**, sem passar por core, BFF, CMS, IB ou retaguarda.

## O que mudou em 19/12

Decisões do Tide de 19/12:

- "Comercial NÃO está ligado ao Core, é independente."
- "Comercial é uma solução que usa como base os componentes, mas em nível de projeto. Não tem conexão com nenhuma outra solução: é independente."
- Nenhum BFF guarda dado próprio.

Consequências para a versão de 18/12 deste SDD:

| Saiu (versão de 18/12)                                                                    | Ficou no lugar                                                                                                                              |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Módulo `apps/bff/src/comercial/` e rota `POST /api/comercial/pedidos` no BFF dos clientes | servidor próprio do Comercial, dentro de `apps/comercial`, rota `POST /api/pedidos` na origem do próprio site                               |
| Rotas `/core/v1/comercial/*` e `/core/v1/admin/comercial/*`, token `CORE_TOKEN_BFF`       | nenhuma chamada ao core                                                                                                                     |
| Tabelas `core.pedido_comercial*`, migração `0012_comercial`, escopo `plataforma`          | nenhuma tabela; o Comercial não guarda o pedido (seção 3)                                                                                   |
| Ator `visitante:anonimo` e ações `comercial.*` na trilha do core                          | log técnico do próprio servidor, sem dado pessoal                                                                                           |
| Leitura da marca da vitrine no CMS (`GET /api/cms/marcas/:id`)                            | a marca fica no navegador e vai junto com o pedido                                                                                          |
| Pré-cadastro servido pelo core à retaguarda                                               | a Sinergia importa o pacote na retaguarda, **fora do Comercial** (SDD-B3 e SDD-01); o pacote é o único elo, e é um arquivo, não uma ligação |
| `packages/contratos/src/comercial.ts` (proposta)                                          | contrato do pedido e do pacote dentro de `apps/comercial` (4.2)                                                                             |
| Site Comercial como porta de entrada do ambiente de dev (proxy para as outras soluções)   | o Comercial sobe sozinho, na porta dele, e só repassa `/api/pedidos` ao próprio servidor (10.1, B2-18)                                      |

## Fontes e precedência

Ordem do `LEIA-ME.md` dos anexos: decisões do Tide valem sobre as ADRs e sobre as versões anteriores dos SDDs.

| Fonte                                              | O que vale dela aqui                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 19/12                                        | Comercial independente; só componentes compartilhados; nenhum BFF guarda dado                                                                     |
| Tide, 18/12, **D5** (E15 e handoff)                | **Monte seu banco sem mudança.** Subdomínio, canais e produtos são preenchidos no cadastro do parceiro novo; o pedido **pré-preenche** o cadastro |
| Tide, 18/12 (E15, "Onboarding do parceiro")        | O parceiro **nasce na retaguarda**; o pedido do Comercial **chega por e-mail como pacote**; no teste, numa caixa simulada                         |
| E15, RN-35 a RN-55 (H15.7 a H15.9, H15.35, H15.36) | Pacote, limites, consentimentos, LGPD, retenção, caixa simulada                                                                                   |
| E13, H13.3                                         | Formulário de contato, falha simulada com `falha@teste.com`, "já enviou" na sessão                                                                |
| ADR-002 (ainda aguardando o Tide)                  | Formato do pacote, resumo SHA-256 sobre JSON canônico, `EnviadorDeEmail`, caixa simulada. **Não vale** onde pressupõe o core guardando o pedido   |

---

## 1. Objetivo e escopo

### Objetivo

Receber o pedido do visitante (formulário de contato + marca montada no Monte seu banco), **validar**, **montar o pacote v1** e **mandá-lo por e-mail** à Sinergia, com nova tentativa se o envio falhar. O Comercial não guarda o pedido e não conhece o core: quem importa o pacote na retaguarda é uma pessoa da Sinergia, fora do Comercial.

### Caminho

```mermaid
sequenceDiagram
  participant V as Visitante (navegador, site Comercial)
  participant S as Servidor do Comercial (apps/comercial)
  participant M as EnviadorDeEmail (caixa simulada no teste)
  participant X as Caixa do time da Sinergia
  V->>V: monta a marca (fica no navegador)
  V->>S: POST /api/pedidos + Idempotency-Key { lead, marca? }
  S->>S: origem, limites, validação, monta pacote e resumo
  loop até 3 tentativas
    S->>M: e-mail "Pedido nº … · empresa" + pacote
  end
  M-->>X: entrega
  S-->>V: 201 { pedidoId } ou 502 envio_falhou (repetir com a mesma chave não duplica)
  Note over X: Fora do Comercial: a Sinergia importa o pacote na retaguarda (SDD-B3, SDD-01)
```

### Componentes do servidor

```mermaid
flowchart TB
  classDef alvo fill:#dff3e4,stroke:#2e7d32,color:#1b3d20
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222

  NAV["Site Comercial · navegador<br/>marca no armazenamento da aba<br/>Idempotency-Key por clique"]:::ext
  UI["@ib/ui e @ib/tema<br/>ContactForm, leadSchema, tema<br/>versão fixa no projeto"]:::ext
  MAIL["Caixa simulada (teste)<br/>provedor de e-mail (fase 3)"]:::ext

  subgraph SRV["apps/comercial/servidor · sem banco"]
    BOR["Borda<br/>Origin, Content-Type, 9 MB, chave"]:::alvo
    LIM["Limites em memória<br/>5/h por IP e por e-mail"]:::alvo
    VAL["Validação<br/>pedido, lead, marca, imagens"]:::alvo
    IDE["Idempotência em memória<br/>chave → resumo, número, enviado"]:::alvo
    PAC["Montagem do pacote v1<br/>número, JSON canônico, SHA-256"]:::alvo
    ENV["EnviadorDeEmail<br/>3 tentativas, 5 s cada"]:::alvo
    ERR["Erros<br/>tabela 7"]:::alvo
    LOG["Log técnico<br/>sem dado pessoal"]:::alvo
  end

  NAV -. "usa no build" .-> UI
  NAV --> BOR --> LIM --> VAL --> IDE --> PAC --> ENV --> MAIL
  ENV --> ERR --> LOG
```

**Legenda.** Caixa verde: componente novo do servidor do Comercial. Caixa cinza: fora do servidor. Seta tracejada: dependência de build (o Comercial usa os componentes compartilhados com versão fixa, não chama nada). **Não há seta para core, BFF, CMS, IB ou retaguarda.**

### Entra

1. Servidor próprio do Comercial (`apps/comercial/servidor/`), Node com TypeScript, publicado junto com o site e na **mesma origem** (`/api/pedidos`), sem CORS.
2. Rota pública `POST /api/pedidos` (anônima), com origem conferida, limites e chave de idempotência.
3. A marca do Monte seu banco guardada **no navegador** e enviada junto com o pedido.
4. Montagem do **pacote v1** e do resumo, no servidor do Comercial.
5. Envio pelo `EnviadorDeEmail`, com até três tentativas; adaptadores "memória" (testes), "caixa simulada" (teste e demonstração) e "provedor" (fase 3).
6. Contrato do pedido e do pacote dentro de `apps/comercial`.
7. Migração do envio de hoje (`demoSender`, `caixaSender`, `marcaCms.ts`) para o envio real.

### Não entra (e onde fica)

| Assunto                                                                    | Onde                                                                   |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Importar o pacote, validar, pré-preencher o cadastro e criar o parceiro    | retaguarda: SDD-B3 (importação) e SDD-01 (parceiro), fora do Comercial |
| Guardar o pedido, prazo de 12 meses, direitos do titular depois da entrega | quem recebe o pacote (caixa da Sinergia e retaguarda); B2-04           |
| Workflow de aprovação do parceiro novo (X9, D2)                            | SDD-08                                                                 |
| Caixa simulada (`apps/caixa-simulada`)                                     | cartão BACK-3 da ADR-002 (ferramenta de teste, não é solução)          |
| Provedor de e-mail de produção                                             | fase 3; aqui só a interface                                            |
| Telas do Comercial (formulário, mensagens)                                 | front-web; o formulário não muda (D5)                                  |
| Código e mudanças em `packages/*`                                          | fora deste cartão                                                      |

---

## 2. Atores

Não há sessão, login, matriz de permissões nem token de serviço.

| Ator                             | Por onde                           | O que pode                                                                 |
| -------------------------------- | ---------------------------------- | -------------------------------------------------------------------------- |
| Visitante do Comercial (anônimo) | `POST /api/pedidos`                | mandar um pedido; nada mais (não lê pedido nenhum, nem o próprio)          |
| Servidor do Comercial            | `EnviadorDeEmail`                  | mandar o e-mail do pedido ao time e, se ligado, a confirmação ao visitante |
| Time da Sinergia                 | caixa de e-mail, fora do Comercial | ler o e-mail e levar o pacote à retaguarda                                 |

---

## 3. Dados e guarda do pedido

### 3.1 O que fica onde

| Onde                             | O quê                                                                                     | Por quanto tempo                  |
| -------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------- |
| Navegador, armazenamento da aba  | marca em montagem (`comercial:marca`); chave do envio em andamento; "já enviou" (H13.3 c) | até fechar a aba                  |
| Memória do servidor do Comercial | idempotência (chave → resumo, número, se o e-mail saiu); contadores dos limites           | 24 h ou até reiniciar o processo  |
| E-mail ao time da Sinergia       | o pacote (anexo)                                                                          | política da caixa da Sinergia     |
| Retaguarda (fora do Comercial)   | o que a Sinergia importar                                                                 | regras do SDD-B3, SDD-01 e SDD-10 |

O servidor do Comercial **não tem banco, arquivo nem fila persistente**. O log técnico não guarda dado pessoal (8).

### 3.2 Guarda do pedido: recomendação e alternativa (dúvida B2-04, para o Tide)

**Recomendação do arquiteto: não guardar o pedido em lugar nenhum fora do Comercial, e nem dentro dele.** O servidor do Comercial monta o pacote e o manda por e-mail à Sinergia, com nova tentativa se falhar, sem base própria agora. A Sinergia importa o pacote na retaguarda, fora do Comercial; o Comercial não conhece o core.

- **Por quê:** cumpre a regra do Tide sem exceção; não há banco, segredo de banco, migração nem retenção para cuidar no Comercial; o e-mail já é o canal decidido (E15).
- **Como não se perde pedido:** até o e-mail sair, a única cópia está no navegador do visitante. Se as três tentativas falharem, o visitante recebe `502 envio_falhou`, o formulário continua preenchido e "Tentar de novo" manda o mesmo pedido com a mesma chave (H13.3 b, H15.8 b). O pedido só é dado como recebido depois que o e-mail sai.
- **Custo aceito:** se o visitante fechar a aba depois de um `502`, o pedido se perde (ele vê a mensagem de falha, então sabe que não foi). Reinício do servidor apaga a idempotência; a repetição depois disso pode mandar um segundo e-mail **com o mesmo número**, porque o número vem da chave (R-08), e a importação deduplica pelo número (RN-38).
- **Limite conhecido:** a RN-53 pede **link seguro de 7 dias** no e-mail de produção, em vez de anexo. Link exige guardar o pacote em algum lugar. Sem base, a v1 de produção manda **anexo**; o link só volta com a alternativa abaixo (B2-16).

**Alternativa: base própria do Comercial, isolada.** Um banco só do Comercial (por exemplo, um Postgres ou SQLite próprio, sem ligação com o Supabase do core), com a tabela do pedido e a fila de envio.

| Prós                                                                  | Contras                                                                                                                       |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| o pedido não se perde se o visitante fechar a aba depois de uma falha | o Comercial passa a guardar dado pessoal: prazo de 12 meses (RN-51), anonimização e direitos do titular (RN-52) ficam com ele |
| fila de reenvio que sobrevive a reinício, sem e-mail duplicado        | mais um banco, segredo, cópia de segurança e migração para operar                                                             |
| permite o link seguro de 7 dias da RN-53 e a busca do titular         | duas cópias do pedido (Comercial e retaguarda), com risco de divergir                                                         |
| a Sinergia pode conferir o resumo do pacote contra um registro        | mais trabalho antes do primeiro pedido real                                                                                   |

Se o Tide escolher a alternativa, ela continua **isolada**: o banco é só do Comercial, e o Comercial continua sem falar com core, BFF, CMS, IB ou retaguarda.

---

## 4. API e contratos

### 4.1 Rota do servidor do Comercial

**`POST /api/pedidos`**, na origem do próprio site Comercial.

| Item           | Regra                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Autenticação   | nenhuma (visitante anônimo); sem cookie                                                                                                      |
| Origem         | `Origin` precisa estar em `COMERCIAL_ORIGENS`; senão `403 origem_recusada` (R-03)                                                            |
| Tipo e tamanho | `Content-Type: application/json`; corpo até **9 MB** (a marca vem com as imagens; o pacote tem teto de 8 MB, RN-35, e a folga é do envelope) |
| Cabeçalho      | `Idempotency-Key` obrigatório, UUID v4; o navegador gera um por clique em "Enviar" e repete na nova tentativa                                |
| Pedido         | proposta `pedidoEnvioSchema` (4.2): `{ lead, marca? }`, com o `leadSchema` do formulário **sem mudança** (D5)                                |
| Resposta 201   | `{ pedidoId }`                                                                                                                               |
| Erros          | tabela 7                                                                                                                                     |

Passos, nesta ordem:

1. Conferir `Origin`, `Content-Type`, tamanho e `Idempotency-Key`.
2. Limite por IP (R-05). Repetição com uma chave já vista não conta.
3. Validar o corpo com `pedidoEnvioSchema`. Erro → `400 validacao` com `campos` no formato de `errosDoLead()`.
4. Validar a marca e as imagens (R-11). Imagem recusada → `400 marca_invalida`.
5. Conferir `linkMarca` (R-12). Se não passar, descarta o campo e anota o aviso `link_marca_descartado`.
6. Idempotência (6.1): chave já vista com o mesmo resumo e e-mail já enviado → `201` com o mesmo `pedidoId`, sem reenviar; com resumo diferente → `409`.
7. Limite por e-mail (R-06).
8. Calcular o número (R-08), montar o pacote e o resumo (4.3); acima de 8 MB → `422 pacote_grande_demais`.
9. Mandar o e-mail (R-14), com até três tentativas (R-15). Saiu → marcar como enviado na memória e responder `201 { pedidoId }`. Não saiu → `502 envio_falhou`.

### 4.2 Contrato (mora em `apps/comercial`, não em `packages/contratos`)

Arquivo proposto: `apps/comercial/src/pedido/contrato.ts`, usado pelo navegador e pelo servidor do Comercial. O `leadSchema` vem do mesmo pacote que o `ContactForm` do `@ib/ui` usa hoje (`@ib/contratos/lead`, na versão fixa do projeto); ver B2-17.

```ts
import { z } from 'zod'
import { leadSchema } from '@ib/contratos/lead' // o mesmo do ContactForm; B2-17

export const pedidoIdSchema = z.string().regex(/^ped_[0-9A-HJKMNP-TV-Z]{26}$/)

// A marca é o BrandConfig que o editor do Monte seu banco já monta, com imagens em data URL.
// Até o schema da marca existir (cartão ARQ-0 da ADR-002, B2-11), o servidor aceita um objeto
// e confere as imagens pela R-11; depois, troca por esse schema, com versão fixa.
export const marcaPedidoSchema = z.record(z.string(), z.unknown())

export const pedidoEnvioSchema = z.strictObject({
  lead: leadSchema.strict(),
  marca: marcaPedidoSchema.optional(),
})
export const pedidoCriadoSchema = z.object({ pedidoId: pedidoIdSchema })

export const erroPedidoSchema = z.object({
  erro: z.enum([
    'validacao',
    'marca_invalida',
    'origem_recusada',
    'idempotencia_ausente',
    'chave_em_uso',
    'pacote_grande_demais',
    'muitos_pedidos',
    'envio_falhou',
    'indisponivel',
  ]),
  mensagem: z.string(),
  campos: z.record(z.string(), z.string()).optional(), // como errosDoLead()
})
```

Mudanças em schemas que **já existem**: nenhuma. Quem usa `lead.ts` e `marcas.ts` não quebra.

### 4.3 O pacote v1 (montado pelo servidor do Comercial)

O pacote é o **único elo** entre o Comercial e a retaguarda, e é um arquivo levado por uma pessoa, não uma chamada. O formato abaixo é a referência; o Comercial e o importador da retaguarda têm, cada um, o seu schema, testados contra o mesmo arquivo de exemplo (cópia em cada projeto), para nenhum dos dois depender do código do outro.

```json
{
  "formato": "pacote-parceiro",
  "versao": "1.0.0",
  "integridade": { "algoritmo": "sha256", "resumo": "<64 hex>" },
  "conteudo": {
    "pedido": { "id": "ped_01JFZ…", "geradoEm": "2026-12-19T18:04:05.000Z", "origem": "comercial", "idioma": "pt-BR" },
    "solicitante": { "nome": "…", "cargo": "…", "email": "…", "telefone": "…" },
    "empresa": { "nome": "…" },
    "escolhas": { "canais": ["web"], "produtos": [], "mensagem": "…", "linkMarca": "…" },
    "marca": { "dados": { "…como o editor montou, imagens em data URL…" } },
    "consentimentos": [{ "finalidade": "contato-comercial", "versaoTexto": "2026-12-01", "aceitoEm": "…" }],
    "avisos": ["link_marca_descartado"]
  }
}
```

- `empresa` leva só `nome`: CNPJ, razão social e subdomínio **não existem no formulário** e são preenchidos no cadastro (D5; B2-02).
- `escolhas.canais` é sempre `["web"]` (RN-39) e `produtos` é sempre vazio (D5).
- Campos opcionais ausentes **não aparecem** (nada de `null`), para o resumo não depender de como cada lado escreve "vazio".
- `marca` só aparece quando houve marca. Não há mais `idVitrine`: a marca não passa pelo CMS.
- O resumo é SHA-256 em hex do JSON canônico de `{ formato, versao, conteudo }` (chaves em ordem alfabética, sem espaços, UTF-8; a mesma regra da ADR-002), calculado por função própria do Comercial.
- `geradoEm` é o momento da **primeira** montagem para aquela chave; na repetição dentro da janela de idempotência, o pacote é o mesmo.

---

## 5. Regras

**Entrada**

- **R-01.** O formulário e o `leadSchema` não mudam (D5). O servidor valida com o mesmo `leadSchema` do navegador; as mensagens de erro de campo são as mesmas.
- **R-02.** Nenhum dado além do contrato é aceito: objetos estritos, campo desconhecido = `400`. Nunca senha, documento, CPF ou dado de cliente final (RN-49).
- **R-03.** Só aceita `Origin` da lista `COMERCIAL_ORIGENS`; sem `Origin`, recusa. Mesma origem do site: a resposta nunca manda `Access-Control-Allow-Origin`.
- **R-04.** Corpo até 9 MB, lido em fluxo e cortado no limite (`413` vira `422 pacote_grande_demais` para o visitante).
- **R-05.** Limite por IP: **5 pedidos novos por hora**, em memória. Repetição com chave já vista não conta. Passou: `429 muitos_pedidos` com `Retry-After`.
- **R-06.** Limite por e-mail: **5 pedidos novos por hora** com o mesmo e-mail em minúsculas, em memória. Passou: `429 muitos_pedidos`.
- **R-07.** `falha@teste.com` deixa de ser tratado no navegador quando o servidor existe: quem simula a falha é o adaptador de teste do `EnviadorDeEmail` (ADR-002, seção 3), e a resposta é `502 envio_falhou` (H13.3 b).

**Pedido**

- **R-08.** O número do pedido é `ped_` + 26 caracteres Crockford tirados de `HMAC-SHA256(COMERCIAL_SEGREDO_PEDIDO, Idempotency-Key)`. A mesma chave dá sempre o mesmo número, mesmo depois de reiniciar o servidor; sem o segredo, o visitante não consegue escolher o número de outro pedido. O segredo fica só no servidor do Comercial.
- **R-09.** A mesma chave com o mesmo conteúdo dá o mesmo pedido; com conteúdo diferente, `409 chave_em_uso` (enquanto a chave estiver na memória).
- **R-10.** O pacote é montado só no servidor e nunca vem pronto do navegador.
- **R-11.** Marca: até 2 MB por imagem, tipo conferido pela **assinatura** do arquivo (PNG, JPEG, WebP); SVG só se passar pela limpeza (sem script, sem `on*`, sem referência externa), senão `400 marca_invalida`. A regra é uma **cópia** da validação de imagem que o `apps/cms` usa hoje, mantida no Comercial (B2-11).
- **R-12.** `linkMarca` só é aceito se for URL `https:` (ou `http:` com `COMERCIAL_AMBIENTE=demo`) cuja origem está em `COMERCIAL_ORIGENS`, com caminho `/entrar` e só o fragmento `#marca=`. Senão é descartado com o aviso `link_marca_descartado`.
- **R-13.** Pacote canônico acima de **8 MB** (RN-35): `422 pacote_grande_demais`; nada é enviado.

**E-mail**

- **R-14.** Vai para `COMERCIAL_EMAIL_TIME`. Assunto: `Pedido nº <id> · <empresa>`, com CR e LF removidos da empresa e no máximo 80 caracteres. Corpo: **só** empresa e número (RN-53). Anexo `pedido-<id>.json` (nome fixo, nunca vindo do visitante). Texto escapado; nunca HTML vindo do visitante. A confirmação ao visitante (a demo já manda hoje) é opcional, sem anexo, e a falha dela não falha o pedido.
- **R-15.** Até **3 tentativas** no mesmo pedido HTTP (imediata, depois de 1 s e depois de 4 s), cada uma com tempo limite de 5 s. Erro definitivo do adaptador (endereço recusado) não repete. Se nenhuma sair: `502 envio_falhou`, e o navegador oferece "Tentar de novo" com a mesma chave.
- **R-16.** O pedido só é dado como recebido depois que o e-mail sai. Se o e-mail já saiu para aquela chave, a repetição não reenvia.

**Privacidade**

- **R-17.** O servidor do Comercial não grava dado pessoal em disco, nem no log (8.1). A idempotência em memória guarda só resumo, número e se o e-mail saiu.
- **R-18.** Prazo de guarda, anonimização e direitos do titular (RN-51, RN-52) valem onde o pacote fica: a caixa da Sinergia e a retaguarda depois da importação. O Comercial não tem o que apagar.

---

## 6. Concorrência e idempotência

### 6.1 Na memória do servidor

- Mapa `chave → { resumo, pedidoId, pacote, enviado, criadoEm }`, com validade de 24 h e teto de 10 000 entradas (as mais antigas saem primeiro). O pacote fica no mapa só enquanto o e-mail não saiu; depois, só resumo e número.
- Duas chamadas com a mesma chave ao mesmo tempo: a segunda espera a promessa da primeira e devolve a mesma resposta (um processo só).
- **Uma instância na v1.** Com mais de uma, cada uma tem a sua memória: os limites ficam frouxos e a repetição pode cair em outra instância e reenviar o e-mail (com o mesmo número, R-08). Se a hospedagem exigir mais de uma instância, a alternativa de base própria (3.2) passa a valer.

### 6.2 E-mail repetido

Casos em que pode sair um segundo e-mail do mesmo pedido: reinício do servidor entre a falha e a repetição; mais de uma instância; o provedor aceitou mas a resposta se perdeu. Aceito: o número é o mesmo (R-08) e a importação deduplica pelo número (RN-38).

---

## 7. Erros

Formato: `{ erro, mensagem, campos? }` (`erroPedidoSchema`), em `snake_case`. A mensagem nunca repete o valor recebido.

| HTTP | `erro`                 | Mensagem ao visitante                                                            | Quando                         |
| ---- | ---------------------- | -------------------------------------------------------------------------------- | ------------------------------ |
| 400  | `validacao`            | os textos de `errosDoLead()` em `campos`                                         | schema recusou                 |
| 400  | `marca_invalida`       | "Não conseguimos usar uma das imagens da marca. Troque e envie de novo."         | R-11                           |
| 400  | `idempotencia_ausente` | "Tente enviar de novo."                                                          | sem chave (é defeito do front) |
| 403  | `origem_recusada`      | "Envio não permitido."                                                           | R-03                           |
| 409  | `chave_em_uso`         | "Este envio já foi feito com outros dados. Recarregue a página e envie de novo." | R-09                           |
| 422  | `pacote_grande_demais` | "Sua marca ficou grande demais. Use imagens menores e envie de novo."            | R-04, R-13                     |
| 429  | `muitos_pedidos`       | "Recebemos muitos pedidos seus. Tente de novo mais tarde." + `Retry-After`       | R-05, R-06                     |
| 502  | `envio_falhou`         | "Não conseguimos enviar o seu pedido. Tente de novo."                            | R-15                           |
| 500  | `indisponivel`         | "Serviço indisponível. Tente de novo em instantes."                              | inesperado                     |

---

## 8. Log e segurança

### 8.1 Log técnico

- Uma linha JSON por pedido, com `rota`, resultado, código de erro, duração, tentativas de e-mail e o número do pedido.
- **Nunca** grava: corpo, nome, e-mail, telefone, mensagem, link da marca, marca, pacote, `Idempotency-Key`, IP completo (só truncado: `/24` no IPv4, `/48` no IPv6).
- `aviso` para `429` e `502`; métricas mínimas em contadores: pedidos, repetições, recusas por motivo, e-mails falhos.

### 8.2 Revisão de segurança (resumo)

| Ponto              | Como fica                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Autenticação       | não há (público e anônimo); defesa por origem, limites, tamanho e validação estrita                                                                                            |
| Autorização        | não há dado a ler: a rota só escreve, e ninguém lê pedido pelo Comercial                                                                                                       |
| Validação          | objetos estritos; imagens por assinatura; SVG limpo ou recusado; link da marca conferido                                                                                       |
| Idempotência       | chave do navegador; número derivado da chave por HMAC                                                                                                                          |
| Injeção no e-mail  | CR e LF fora do assunto; corpo em texto escapado; nome do anexo fixo                                                                                                           |
| Segredos           | `COMERCIAL_SEGREDO_PEDIDO` e a credencial do provedor de e-mail, só no servidor do Comercial; nenhum token de core ou de BFF                                                   |
| Exposição de dados | nada guardado; log sem dado pessoal; o e-mail ao time leva o pacote (anexo) e o corpo só empresa e número                                                                      |
| Isolamento         | nenhuma chamada a core, BFF, CMS, IB ou retaguarda; uma regra na checagem de fronteiras pode proibir `/core/`, `/api/cms/` e `@ib/contratos/sessao` dentro de `apps/comercial` |

---

## 9. Casos de teste

**Dado / Quando / Então**. "[SRV]" = teste do servidor do Comercial com o adaptador "memória". "[NAV]" = teste de navegador.

- **T-01.** [SRV] **Dado** um lead válido sem marca e chave K, **quando** envio, **então** `201 { pedidoId }` com `pedidoId` casando `pedidoIdSchema`, e o adaptador recebeu um e-mail com anexo `pedido-<id>.json`.
- **T-02.** [SRV] **Dado** `nome` vazio e e-mail inválido, **quando** envio, **então** `400 validacao` com `campos.nome = 'Informe seu nome'` e `campos.email = 'Informe um e-mail válido'`, e nenhum e-mail sai.
- **T-03.** [SRV] **Dado** `consentimento: false` ou ausente, **quando** envio, **então** `400` com `campos.consentimento = 'Marque para podermos falar com você'`.
- **T-04.** [SRV] **Dado** campo extra (`cpf`, `cnpj`, `senha`), **quando** envio, **então** `400 validacao`.
- **T-05.** [SRV] **Dado** `Origin` fora da lista, ou sem `Origin`, **quando** envio, **então** `403 origem_recusada` e nenhum `Access-Control-Allow-Origin`.
- **T-06.** [SRV] **Dado** corpo de 9 MB + 1 byte, **quando** envio, **então** `422 pacote_grande_demais` sem ler o resto.
- **T-07.** [SRV] **Dado** envio sem `Idempotency-Key`, **quando** chega, **então** `400 idempotencia_ausente`.
- **T-08.** [SRV] **Dado** uma marca com logo PNG de 1 MB, **quando** envio, **então** `201` e `conteudo.marca.dados` no pacote é igual à marca enviada.
- **T-09.** [SRV] **Dado** um "PNG" que na verdade é HTML, ou um SVG com `<script>`, **quando** envio, **então** `400 marca_invalida`.
- **T-10.** [SRV] **Dado** `linkMarca = 'javascript:alert(1)'` ou de outra origem, **quando** envio, **então** `201`, o pacote sem `linkMarca` e com aviso `link_marca_descartado`; **dado** `https://<origem permitida>/entrar#marca=abc`, **então** o link segue.
- **T-11.** [SRV] **Dado** 5 pedidos novos do mesmo IP na última hora, **quando** chega o sexto com chave nova, **então** `429` com `Retry-After`; uma repetição com chave já vista não é barrada.
- **T-12.** [SRV] **Dado** 5 pedidos com `Ana@Exemplo.com` e `ana@exemplo.com`, **quando** chega o sexto com `ANA@exemplo.com`, **então** `429`.
- **T-13.** [SRV] **Dado** o adaptador de teste e `falha@teste.com`, **quando** envio, **então** três tentativas, `502 envio_falhou`, e nada fica marcado como enviado.
- **T-14.** [SRV] **Dado** T-13, **quando** repito com a mesma chave e o adaptador agora aceita, **então** `201` com o **mesmo** `pedidoId` e um só e-mail entregue.
- **T-15.** [SRV] **Dado** um envio que deu `201`, **quando** repito com a mesma chave, **então** `201` com o mesmo `pedidoId` e nenhum e-mail novo.
- **T-16.** [SRV] **Dado** a mesma chave com outro `nome`, **quando** envio, **então** `409 chave_em_uso`.
- **T-17.** [SRV] **Dado** a mesma chave K em dois servidores novos (simulando reinício), **quando** cada um monta o pacote, **então** o `pedidoId` é o mesmo (R-08).
- **T-18.** [SRV] **Dado** duas chamadas iguais com a mesma chave ao mesmo tempo, **quando** rodam, **então** um só e-mail sai e as duas respostas têm o mesmo `pedidoId`.
- **T-19.** [SRV] **Dado** o pacote do e-mail, **quando** recalculo SHA-256 do JSON canônico de `{ formato, versao, conteudo }`, **então** é igual a `integridade.resumo`.
- **T-20.** [SRV] **Dado** um lead sem `cargo`, **quando** o pacote é montado, **então** `solicitante` não tem a chave `cargo` (nem `null`).
- **T-21.** [SRV] **Dado** uma marca que deixa o pacote com 8 MB + 1 byte, **quando** chega, **então** `422`; **dado** exatamente 8 MB, **então** `201`.
- **T-22.** [SRV] **Dado** empresa com `\r\nBcc: x@y`, **quando** o e-mail é montado, **então** o assunto não tem quebra de linha e o corpo tem só empresa e número.
- **T-23.** [SRV] **Dado** a suíte inteira, **quando** se procura no log por nome, e-mail, telefone, mensagem, link de marca ou chave usados nos testes, **então** não aparecem.
- **T-24.** [SRV] **Dado** o código de `apps/comercial`, **quando** a checagem de fronteiras roda, **então** não há chamada a `/core/`, `/api/cms/`, `/__ib/` nem import de `@ib/contratos/sessao`, e o `vite.config.ts` do Comercial só repassa `/api/pedidos` (vale depois das etapas C2 e C4).
- **T-25.** [NAV] **Dado** o formulário com marca montada, **quando** o envio falha com `falha@teste.com` e o visitante clica "Tentar de novo" com o adaptador aceitando, **então** um só pedido chega à caixa simulada (H15.8 b) e um envio novo depois do `201` usa outra chave (H15.8 c).
- **T-26.** [SRV] **Dado** o pacote de exemplo guardado no projeto, **quando** valido com o schema do Comercial, **então** passa (o mesmo arquivo é usado no teste do importador da retaguarda, cópia própria).

---

## 10. Migração do que existe hoje

### 10.1 O que existe e para onde vai (diferenças com o código)

O código de hoje **ainda liga o Comercial a outras soluções**. Este cartão não muda código; as diferenças ficam registradas aqui e em `c4/conteineres.md` (DV-3, DV-7) e `inventario.md` (DI-07, DI-08).

| Hoje (código)                                                                                                                                                                                                           | Vai para                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/src/contato/leadSender.ts`: `demoSender` (fica no navegador; falha com `falha@teste.com`)                                                                                                                  | continua como padrão sem servidor (demonstração); ganha um irmão `comercialSender`                                   |
| `caixaSender` (só na demo): o navegador manda dois e-mails à caixa local por `/api/mensagens`                                                                                                                           | sai; quem manda é o servidor do Comercial (o navegador não monta e-mail)                                             |
| Marca da vitrine gravada no CMS: `apps/comercial/src/features/vitrine/editor/marcaCms.ts` (`POST/PUT /api/cms/marcas`), id em `comercial:marca-cms`                                                                     | marca no armazenamento do navegador, enviada com o pedido; `marcaCms.ts` sai                                         |
| Rotas da vitrine em `apps/cms` (`POST /api/cms/marcas`, `GET` e `PUT /api/cms/marcas/:id`) e arquivo `.dados/marcas.json`                                                                                               | saem do CMS (cartão de backend; o SDD-B4 D-12 precisa ser revisto)                                                   |
| Prévia pelo IB: proxy de `/entrar`, `/banco`, `/tema`, `/componentes`, `/brands` em `apps/comercial/vite.config.ts` e `scripts/demo/iniciar.mjs`                                                                        | prévia só com telas do próprio Comercial (`features/vitrine/previa/`); o proxy sai                                   |
| `BrandEditor.tsx` lê a sessão do IB (`@ib/contratos/sessao`, `CHAVE_SESSAO`)                                                                                                                                            | sai                                                                                                                  |
| Prévia usa `@ib/contratos/bancos` (`previa/transferencias/Ted.tsx`)                                                                                                                                                     | cópia dos dados no próprio Comercial                                                                                 |
| Servidor do Comercial: não existe                                                                                                                                                                                       | `apps/comercial/servidor/` (este SDD)                                                                                |
| O Vite do Comercial é a **porta de entrada** do dev e da demo (`scripts/servir-apps.mjs`, `subir(comercial, entrada)`): repassa `/api/` ao BFF, `/api/cms/` ao CMS, `/core/admin/` ao core e `/retaguarda` à retaguarda | o Comercial deixa de ser a porta das outras soluções (B2-18); sem isso, `/api/pedidos` cairia no proxy `/api/` → BFF |

Não há dado a migrar: hoje nenhum pedido sai do navegador (fora a caixa da demo).

### 10.2 Etapas

Cada etapa entra sozinha na `develop` com `npm run check` verde.

| Etapa  | O quê                                                                                                                                                                                                                                        | Quem                | Depende de         | Pronto quando                               |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------ | ------------------------------------------- |
| **C0** | Contrato do pedido e do pacote em `apps/comercial/src/pedido/` (4.2, 4.3), com o pacote de exemplo e teste de cada schema                                                                                                                    | backend             | —                  | T-19 a T-21, T-26 verdes                    |
| **C1** | Servidor do Comercial com adaptador "memória": borda, limites, validação, idempotência, pacote, e-mail com três tentativas, log                                                                                                              | backend             | C0                 | T-01 a T-18, T-22, T-23 verdes              |
| **C2** | Front: marca no navegador (sai `marcaCms.ts`), `comercialSender` ligado por variável de ambiente, chave por clique, mensagens de `429`, `502`, `422`; sai a leitura da sessão do IB                                                          | front-web           | C1                 | T-25 verde                                  |
| **C3** | Adaptador da caixa simulada; a demo passa a mandar `/api/pedidos` ao servidor do Comercial; portas do Comercial e do servidor dele separadas da porta de entrada (B2-18; decide o devops)                                                    | backend             | C1, ADR-002 BACK-3 | H15.9 a e c no navegador                    |
| **C4** | Desligar o Comercial das outras soluções: rotas da vitrine saem do `apps/cms`; proxy da prévia ao IB sai; o Comercial deixa de ser a porta de entrada do dev (B2-18); cópia de `bancos` no Comercial; regra na checagem de fronteiras (T-24) | backend + front-web | C2                 | T-24 verde                                  |
| **C5** | Adaptador do provedor de e-mail de produção                                                                                                                                                                                                  | backend             | fase 3             | e-mail real numa caixa de teste da Sinergia |

**Como voltar atrás:** até C2, sem a variável de ambiente do envio, o Comercial volta ao `demoSender` de hoje. C4 só depois de C2 e C3 estáveis.

### 10.3 O que cada lado faz

- **Backend:** C0, C1, C3, C4 (lado do CMS), C5. Nada em `apps/bff`, `apps/core`, `apps/bff-retaguarda` ou `packages/contratos`.
- **Front-web (Comercial):** C2 e C4 (prévia). Gera a chave com `crypto.randomUUID()` no clique em "Enviar" e a guarda na memória do formulário até o `201`.
- **Front-mobile:** nada.
- **Retaguarda:** nada deste SDD. A importação do pacote é do SDD-B3; ela lê o arquivo que a Sinergia leva, e não chama o Comercial.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia C0 e C1. Até o Tide responder, os devs seguem a recomendação.

- **B2-04 [aberto, para o Tide] Onde o pedido fica guardado.** Ver 3.2. **Recomendação:** em lugar nenhum fora da caixa da Sinergia; o servidor do Comercial monta o pacote e o manda por e-mail, com nova tentativa, sem base própria agora. **Alternativa:** base própria do Comercial, isolada, com os prós e contras da 3.2.
- **B2-02 [aberto] CNPJ e CPF no formulário.** **Recomendação:** manter o formulário como está (D5); se o Tide quiser o CNPJ no pedido, entra como campo **opcional** e o pacote sobe para `1.1.0`. **CPF nunca** (RN-49).
- **B2-03 [aberto] Segundo consentimento (RN-50).** **Recomendação:** na v1, só `contato-comercial`, com a versão do texto; o jurídico confirma.
- **B2-05 [aberto] Prova de origem do pacote.** Sem o registro no core, o resumo só prova que o arquivo não mudou, não quem o fez. **Recomendação:** na v1, confiar na autenticação do domínio de envio (SPF e DKIM do provedor) e na conferência humana na importação. Opção: assinatura Ed25519 pelo servidor do Comercial, com a chave pública publicada para o importador; não cria ligação (nenhuma chamada), mas cria um segredo a mais.
- **B2-09 [aberto] Limites e captcha.** **Recomendação:** 5 por hora por IP e por e-mail, em memória, sem captcha; captcha só se aparecer abuso, com ok do Tide (serviço externo).
- **B2-10 [aberto] Caixa do time e texto do consentimento.** **Recomendação:** `COMERCIAL_EMAIL_TIME` por ambiente e `COMERCIAL_VERSAO_TERMO` com a data do texto atual; o Tide diz o endereço real de produção.
- **B2-11 [aberto] Esquema da marca e validação de imagem.** O esquema da marca (cartão ARQ-0 da ADR-002) e a validação de imagem hoje moram no `apps/cms`. **Recomendação:** o Comercial tem a sua cópia (projeto independente); se o esquema da marca virar parte do `@ib/tema`, o Comercial passa a usá-lo como componente compartilhado, com versão fixa.
- **B2-12 [aberto] E-mail duplicado** (6.2). **Recomendação:** aceitar; o número é o mesmo e a importação deduplica.
- **B2-16 [aberto] Anexo × link seguro de 7 dias em produção (RN-53).** Link exige guardar o pacote. **Recomendação:** anexo também em produção na v1 (sem base); o link volta se o Tide escolher a base própria (B2-04).
- **B2-17 [aberto] `lead.ts` em `@ib/contratos`.** O `ContactForm` do `@ib/ui` usa o `leadSchema` de `@ib/contratos/lead`. **Recomendação:** tratar `lead.ts` como parte do componente de contato (o servidor do Comercial valida com o mesmo schema que o componente usa, na versão fixa do projeto); se o Tide quiser o Comercial sem nenhum `@ib/contratos`, o `leadSchema` passa para dentro do `@ib/ui/contato`.
- **B2-18 [aberto, para o Tide e o devops] Porta, hospedagem e porta de entrada do dev.** Hoje o Vite do Comercial é a porta de entrada do dev e da demo e repassa as rotas de IB, BFF, CMS, core e retaguarda (10.1; `c4/conteineres.md` DV-8; `inventario.md` DI-07). **Recomendação:** (1) a porta de entrada passa a ser um proxy neutro em `scripts/`, que não pertence a nenhuma solução e serve IB, retaguarda, BFF e CMS; (2) o Comercial sobe sozinho, na porta dele (sugestão: base + 14), e o Vite dele só repassa `/api/pedidos` ao próprio servidor (base + 15); (3) em produção, domínio próprio do Comercial, rota `/api/pedidos` na mesma origem, uma instância na v1. A base + 13 segue reservada às telas do CMS (DV-4). Custo: muda a URL de entrada do dev e o `PW_PORT` dos testes do Comercial (`e2e/vitrine`, `e2e/contato`). Decide o devops, com ok do Tide.

**Fechadas em 19/12 pela decisão do Tide** (não valem mais): B2-01 (módulo no BFF), B2-06 (escopo `plataforma`), B2-07 (anonimizar no core), B2-08 (papéis da retaguarda para ler pedidos), B2-13 (motivo para ler pedido), B2-14 (pedido convertido), B2-15 (pré-cadastro direto do core).
