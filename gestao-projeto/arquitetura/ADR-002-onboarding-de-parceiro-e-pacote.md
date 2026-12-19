# ADR-002 · Onboarding de parceiro, pacote de configuração e e-mail simulado

**Situação: proposta do arquiteto, aguardando o Tide (18/12/2026; revista em 19/12 para seguir as decisões D1, D2, D4, D5 e X11 do E15).** Épico: [E15](../produto/epicos/E15-cms-administracao.md), regras RN-35 a RN-55. Nada aqui é código: é o desenho que os cartões de implementação vão seguir. Onde esta ADR e o E15 divergirem, vale o E15.

## Em um minuto

- O **Comercial não muda (D5)** e **não gera o pacote no navegador.** O visitante clica em Enviar, como hoje, e o **BFF** monta o pacote, calcula o resumo (SHA-256), **registra o pedido no core** e manda o e-mail. O que roda no navegador pode ser adulterado; o que roda no servidor, não.
- O pacote é um **JSON versionado (1.0.0)**, de até **8 MB**, com as **imagens embutidas** e o esquema em `packages/contratos/src/pacote-parceiro.ts`. Leva só o que o formulário e o Monte seu banco já coletam.
- A **Retaguarda nunca confia no arquivo.** O BFF da retaguarda valida tudo de novo e confere o resumo com o registro do pedido no core. Arquivo alterado é recusado e nada é criado.
- **A importação só pré-preenche o cadastro (D5, X11).** Ela abre o "Novo parceiro" em **Retaguarda > Parametrizações**, onde o gerente comercial completa domínio, canais e produtos e **envia para aprovação** (D2: diretor comercial, diretor operacional e CEO/COO, em paralelo). **Só depois de aprovado** o parceiro aparece no CMS.
- **Quem é dono de quê:** o core guarda o **cadastro único** do parceiro (ID, CNPJ, domínio, canais, produtos, estado, workflow de aprovação e pedido). O CMS é um **sistema à parte, com login próprio e SSO a partir da Retaguarda (D4)**, e edita **só a marca e o conteúdo** desse mesmo parceiro: não tem registro próprio de parceiro (X11). O Comercial só coleta e envia.
- **E-mail no teste: recomendo uma caixa simulada própria, em Node, dentro do monorepo** (opção A), sem binário externo. Em produção, um provedor transacional atrás da mesma interface.

## Contexto

O Tide decidiu em 18/12 que o parceiro nasce na Retaguarda, que gera o ID no core, e que o pedido do Comercial chega por e-mail como um pacote que o operador importa. O E15 fixou as regras de negócio (RN-35 a RN-55). Faltava o desenho técnico: formato do arquivo, quem chama quem, como o e-mail funciona no teste e o que acontece com arquivo alterado ou parceiro repetido.

Decisões do Tide de 18/12 que esta ADR segue (E15, "Decisões do Tide"):

| #   | Decisão                                                                                                                                                          | Efeito no desenho                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | No CMS, "Novo parceiro" (passos travados) e "Base de parceiros" (abas editáveis).                                                                                | As duas listas do CMS vêm do core: "Novo parceiro" mostra os **aprovados sem marca publicada**; "Base de parceiros", os que já têm. O CMS não cria parceiro em nenhuma delas. |
| D2  | Workflow de aprovação no core. Parceiro novo: diretor comercial, diretor operacional e CEO/COO, em paralelo. Reprovação reabre a mesma solicitação.              | A importação cria o cadastro **Em cadastro**; o parceiro só fica ativo, e só chega ao CMS, quando os três aprovam.                                                            |
| D4  | O CMS é um sistema à parte, da Sinergia, com acesso próprio; na Retaguarda há só um atalho com SSO. O parceiro nunca entra.                                      | A Retaguarda não abre o CMS "no assistente" por dentro: mostra o atalho com SSO, para quem tem os dois acessos.                                                               |
| D5  | Monte seu banco e formulário **sem mudança**. Subdomínio, canais e produtos são preenchidos no cadastro em Parametrizações; o pedido pré-preenche esse cadastro. | `lead.ts` não muda; o pacote não leva subdomínio, canais nem produtos.                                                                                                        |
| X11 | Cadastro único do parceiro na Retaguarda > Parametrizações (dado do core). O CMS lê e edita só os campos de marca e conteúdo.                                    | A marca guardada no CMS, por `parceiroId`, é a parte "marca e conteúdo" desse cadastro, com versões; não é um segundo registro do parceiro (sem CNPJ, estado nem contatos).   |

O que existe hoje e pesa na decisão:

| Peça               | Hoje                                                                                             | Consequência para esta ADR                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| CMS (`apps/cms`)   | API aberta, sem login: criar, ler e atualizar marca. Valida imagens (2 MB) e corpo (8 MB).       | O validador de marca já existe, mas mora dentro do CMS. Precisa ir para um pacote comum.                         |
| Contrato da marca  | `marcas.ts` tem `marca: z.unknown()`.                                                            | Não há esquema compartilhado da marca. O pacote precisa de um.                                                   |
| Formulário (E13)   | `lead.ts` valida no navegador; o envio de demonstração não sai da aba. **Não tem CNPJ nem CPF.** | Os campos ficam como estão (D5); falta só o destino no servidor. A falta de CNPJ e CPF vai ao Tide (pergunta 5). |
| Core (`apps/core`) | Contas, saldos, boletos. API `/core/admin/*` sem credencial.                                     | Não há parceiro. A API de administração precisa de credencial antes de criar parceiro.                           |
| Retaguarda         | Chama `/core/admin/*` **direto**, sem o BFF da retaguarda.                                       | Fere a fronteira de 14/12. A importação não pode nascer assim: o BFF da retaguarda vem antes.                    |
| BFF (`apps/bff`)   | Sessão do cliente e repasse ao core.                                                             | Pode receber o pedido do Comercial (o Comercial já pode usar o BFF).                                             |
| E-mail             | Não existe.                                                                                      | Precisa de uma interface e de um destino de teste.                                                               |

## O caminho do pacote, de ponta a ponta

```mermaid
sequenceDiagram
  participant V as Visitante (Comercial)
  participant B as BFF
  participant K as Core
  participant S as CMS
  participant M as Caixa simulada
  participant O as Gerente comercial (Retaguarda > Parametrizações)
  participant R as BFF da retaguarda
  participant A as Aprovadores (diretor comercial, diretor operacional, CEO/COO)
  V->>B: POST /api/comercial/pedidos (formulário atual + id da marca da vitrine + chave de idempotência)
  B->>S: lê a marca da vitrine pelo id
  B->>B: valida tudo, monta o pacote, calcula o resumo
  B->>K: registra o pedido (id, resumo, vencimento em 12 meses)
  B->>M: e-mail "Pedido nº … · empresa", pacote anexo
  B-->>V: 201 número do pedido
  O->>M: abre o e-mail e baixa o pacote
  O->>R: Novo parceiro > Importar (o arquivo), só validar
  R->>R: tamanho, JSON, esquema, versão, resumo
  R->>K: o pedido existe e o resumo bate? Pedido já importado? CNPJ já cadastrado (se o pacote tiver)?
  R->>R: valida a marca com o validador comum
  R-->>O: resumo + avisos, ou a lista de todos os problemas
  O->>R: confirmar (chave de idempotência)
  R->>K: cria o cadastro do parceiro "Em cadastro", pré-preenchido pelo pedido → ID
  O->>R: completa domínio, canais, produtos, perfis padrão (D5)
  R->>K: confere CNPJ e domínio únicos, salva
  O->>R: enviar para aprovação
  R->>K: abre a solicitação "parceiro novo" → "Em aprovação"
  A->>R: cada um aprova ou reprova na tela dele (em paralelo)
  R->>K: registra o voto; reprovação reabre a mesma solicitação
  K-->>R: último voto aprovado → parceiro "Ativo"
  R->>S: cria o rascunho da marca do pedido ligado ao ID
  S->>K: lista os parceiros aprovados (Novo parceiro / Base de parceiros)
```

Quatro pontos que o Tide deve guardar:

1. **O pedido fica registrado no core no momento do envio.** O e-mail é só o transporte. Isso dá três coisas: a Retaguarda confere que o arquivo é o mesmo que saiu (critério c); o operador consegue localizar e eliminar o pedido de uma pessoa (LGPD); e, em produção, o "link seguro de 7 dias" aponta para esse registro.
2. **Validar e confirmar são duas chamadas.** A primeira não cria nada (RN-42). A segunda cria **só o cadastro "Em cadastro"**, e repetir a segunda não duplica.
3. **Importar não é aprovar (D2).** O cadastro pré-preenchido segue o mesmo caminho do cadastro manual: o gerente comercial completa, envia para aprovação e só os três votos "aprovado" deixam o parceiro "Ativo". Antes disso o parceiro **não existe para o CMS** nem para o Onboarding.
4. **Quem leva a marca ao CMS é o BFF da retaguarda, depois da aprovação.** Se o CMS falhar, o parceiro continua "Ativo" com a marca pendente e "Tentar de novo" refaz só essa parte (RN-44). O CMS é aberto pelo atalho com SSO, para quem tem os dois acessos (D4).

## 1. Formato do pacote

### Estrutura

```json
{
  "formato": "pacote-parceiro",
  "versao": "1.0.0",
  "integridade": {
    "algoritmo": "sha256",
    "resumo": "9f2c…(64 caracteres hex)",
    "assinatura": { "algoritmo": "ed25519", "chave": "comercial-2027-01", "valor": "…base64…" }
  },
  "conteudo": {
    "pedido": { "id": "ped_01JFZ…", "geradoEm": "2026-12-18T15:04:05-03:00", "origem": "comercial", "idioma": "pt-BR" },
    "solicitante": { "nome": "Ana Lima", "cargo": "Diretora", "email": "ana@aurora.exemplo", "telefone": "(11) 90000-0000" },
    "empresa": { "nome": "Banco Aurora", "cnpj": "98765432000198" },
    "mensagem": "…",
    "marca": { "idVitrine": "…", "dados": { "…mesmo formato do CMS, imagens em data URL…" } },
    "consentimentos": [{ "finalidade": "contato-comercial", "versaoTexto": "2026-12-01", "aceitoEm": "…" }]
  }
}
```

Os exemplos são fictícios (o CNPJ 98.765.432/0001-98 só tem o dígito verificador válido). O pacote leva **só o que o formulário e o Monte seu banco já coletam** (D5): **não leva** subdomínio, canais nem produtos, que o gerente comercial preenche no cadastro em Parametrizações. `empresa.cnpj` é **opcional** no esquema 1.0.0 porque o `lead.ts` atual não tem CNPJ nem CPF (pergunta 5): se o pacote não trouxer, o CNPJ é digitado no cadastro e a duplicidade é conferida lá. Os consentimentos seguem o formulário atual (um só); o segundo consentimento da RN-50 depende da mesma pergunta.

### Decisões do formato

| Tema             | Decisão                                                                                                                                                                                                                                                               | Por quê                                                                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Codificação      | JSON em UTF-8, sem BOM. Nome do anexo fixo: `pedido-<id>.json` (nunca vem de texto do visitante).                                                                                                                                                                     | Abre em qualquer editor; nome fixo evita injeção no cabeçalho do e-mail.                                                                            |
| Versão           | `versao` X.Y.Z. A Retaguarda aceita a mesma versão maior; menor mais nova vira aviso do que foi ignorado; mais antiga é completada com padrões (RN-36). Um esquema zod por versão maior.                                                                              | Padrão SemVer; permite o Comercial evoluir sem travar a Retaguarda.                                                                                 |
| Resumo (hash)    | SHA-256 em hex sobre o JSON **canônico** de `{ formato, versao, conteudo }`: chaves em ordem alfabética, sem espaços, UTF-8 (subconjunto da RFC 8785, suficiente porque o pacote só tem textos, inteiros e listas).                                                   | Mesmo conteúdo, mesmo resumo, em qualquer máquina. Cobrir a versão impede trocar 2.0 por 1.0 sem mudar o resumo.                                    |
| Assinatura       | **Ed25519** (`node:crypto`, sem dependência nova). O BFF assina com a chave privada; o BFF da retaguarda confere com a pública. `chave` identifica qual par foi usado, para trocar de chave sem quebrar pacotes antigos. Obrigatória em produção; no teste, opcional. | O resumo sozinho só pega erro acidental: quem altera o arquivo de propósito recalcula o resumo. Assinatura assimétrica: quem confere não falsifica. |
| Tamanho máximo   | **8 MB** o arquivo inteiro (RN-35). Imagens até 2 MB cada, já decodificadas. O BFF confere o total **antes** de enviar e, se passar, pede ao visitante para reduzir as imagens.                                                                                       | Mesmo limite do CMS. Atenção: base64 aumenta 33%; 5 imagens de 2 MB passariam de 8 MB, por isso a conferência na geração.                           |
| Imagens          | **Embutidas** em data URL (PNG, JPEG, WebP ou SVG seguro), como o CMS recebe hoje. **Nunca referenciadas por URL.**                                                                                                                                                   | O pacote precisa ficar completo sozinho; a marca da vitrine pode ser apagada em 90 dias (RN-46); seguir URL vinda de fora abre SSRF.                |
| Objetos estritos | Todos os objetos do esquema são `strict` (campo desconhecido = erro na mesma versão maior). O texto é lido com `JSON.parse` e passa pelo zod antes de qualquer uso; chaves `__proto__` e `constructor` são recusadas.                                                 | Não confiar no arquivo; evita poluição de protótipo.                                                                                                |
| Identificador    | `pedido.id` gerado pelo servidor (`ped_` + ULID). A chave de idempotência do envio vem do navegador, mas o número do pedido não.                                                                                                                                      | Único, ordenável por data, sem expor contagem de pedidos.                                                                                           |

### Contratos propostos em `packages/contratos`

Só o arquiteto muda contratos; ficam para o cartão ARQ-0 (abaixo), cada um com teste.

| Arquivo                         | Conteúdo                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `marca.ts` (novo)               | O esquema da marca que hoje vive em `apps/cms/src/validacao.ts`, mais as regras de imagem. `marcas.ts` passa a usar esse esquema em vez de `z.unknown()`. Uma regra para vitrine, pacote e console (RN-40).                                                                                                                                 |
| `pacote-parceiro.ts` (novo)     | `pacoteParceiroV1Schema`, os blocos (`pedido`, `solicitante`, `empresa`, `marca`, `consentimentos`), montados a partir do `Lead` atual, `versaoSuportada`, a função de JSON canônico e os códigos de problema e de aviso, em português.                                                                                                     |
| `parceiros.ts` (novo)           | `parceiroIdSchema` (`par_` + ULID); o **cadastro único** (dados, domínio, canais, produtos, perfis padrão); estados (`em_cadastro`, `em_aprovacao`, `ativo`, `suspenso`, `encerrado`) e a marca pendente no CMS; `subdominioSchema` (RN-32); `cnpjSchema` com dígito verificador. "Em implantação" do E15 = `em_cadastro` + `em_aprovacao`. |
| `aprovacoes.ts` (novo)          | Solicitação de aprovação do tipo "parceiro novo": aprovadores por papel, voto de cada um (caixinhas), situação `pendente`, `aprovada` ou `reprovada`, comentário obrigatório na reprovação. É o mesmo formato que o workflow do dia a dia (X9) vai reaproveitar.                                                                            |
| `importacao-parceiro.ts` (novo) | Requisições e respostas da importação (abaixo) e o formato do erro com **a lista de todos os problemas** (campo, código, mensagem).                                                                                                                                                                                                         |
| `email.ts` (novo)               | `mensagemEmailSchema`: de, para, assunto, texto, html, anexos (nome, tipo, base64). É o objeto que a caixa simulada guarda e que o provedor de produção recebe.                                                                                                                                                                             |
| `lead.ts`                       | **Não muda (D5).** O BFF recebe o `Lead` de hoje e o converte no pacote. Se o Tide confirmar que o formulário deve enviar CNPJ e CPF (pergunta 5), a mudança vira um cartão próprio, com a quebra descrita.                                                                                                                                 |

### Rotas propostas

| Quem chama → quem     | Rota                                                                                                    | Resposta                                                                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Comercial → BFF       | `POST /api/comercial/pedidos` + `Idempotency-Key`                                                       | 201 `{ pedidoId }` · 422 problemas · 429 limite de envios · 502 falha no e-mail (o pedido não é perdido; reenviar com a mesma chave não duplica)                                                         |
| BFF → core            | `POST /core/admin/pedidos-onboarding`                                                                   | 201 · 409 se o `pedido.id` já existe                                                                                                                                                                     |
| Retaguarda → BFF ret. | `POST /api/retaguarda/parceiros/importacoes` (o arquivo)                                                | 200 `{ importacaoId, situacao, resumo, avisos }` com `situacao`: `novo`, `ja_importado`, `cnpj_existente`, `cnpj_encerrado` · 413 · 422 com todos os problemas                                           |
| Retaguarda → BFF ret. | `POST /api/retaguarda/parceiros/importacoes/:id/confirmar`                                              | 201 `{ parceiroId, estado: 'em_cadastro' }` (cadastro pré-preenchido; **não** ativa) · 409 se mudou algo entre validar e confirmar (validar de novo)                                                     |
| Retaguarda → BFF ret. | `PUT /api/retaguarda/parceiros/:id` (Parametrizações)                                                   | 200 · 409 `cnpj_existente` ou `subdominio_ocupado` · 422 problemas. Só em `em_cadastro` ou com a solicitação reaberta.                                                                                   |
| Retaguarda → BFF ret. | `POST /api/retaguarda/parceiros/:id/enviar-para-aprovacao`                                              | 201 `{ solicitacaoId }` · 422 se faltar campo obrigatório (CNPJ, domínio, canais, produtos)                                                                                                              |
| Retaguarda → BFF ret. | `POST /api/retaguarda/aprovacoes/:id/votos` `{ voto, comentario? }`                                     | 200 `{ situacao, faltam: [papéis] }` · 403 se o operador não tem o papel ou já votou · 409 se a solicitação mudou                                                                                        |
| Retaguarda → BFF ret. | `POST /api/retaguarda/parceiros/:id/tentar-de-novo`                                                     | 200 `{ estado }` (refaz só a marca no CMS)                                                                                                                                                               |
| BFF ret. → core       | `POST /core/admin/parceiros` + `Idempotency-Key` = pedido.id                                            | 201 `{ parceiroId }` em `em_cadastro` · 409 `{ codigo: 'pedido_ja_importado' \| 'cnpj_existente' \| 'parceiro_encerrado', parceiroId? }`                                                                 |
| BFF ret. → core       | `PUT /core/admin/parceiros/:id`, `POST /core/admin/aprovacoes`, `POST /core/admin/aprovacoes/:id/votos` | O core é quem decide: confere unicidade, o papel de quem vota e só passa a `ativo` com o último voto aprovado. A tela não decide nada.                                                                   |
| BFF ret. → CMS        | `PUT /api/cms/admin/parceiros/:parceiroId/rascunho` + `Idempotency-Key`                                 | Só para parceiro `ativo` (o CMS confere no core). 200; repetir com a mesma chave devolve o mesmo rascunho.                                                                                               |
| CMS → core            | `GET /core/admin/parceiros/aprovados` (só id, nome da marca, domínio e estado)                          | Alimenta "Novo parceiro" e "Base de parceiros" (D1); suspenso e encerrado vêm como só leitura. Nunca lista `em_cadastro` nem `em_aprovacao`. O CMS não recebe CNPJ, contatos nem dados cadastrais (X11). |

## 2. Quem é dono de quê

| Projeto               | É dono de                                                                                                                                                                                                                                                                                                          | Não faz                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Core**              | O **cadastro único** do parceiro (X11): ID, CNPJ (único), razão social, contatos, domínio (único e lista de reservados), canais, produtos, perfis padrão, estado; o **workflow de aprovação** (D2); pedidos de onboarding (dados pessoais, vencimento); registro das importações.                                  | Marca, textos, publicação.                                                                                                                         |
| **BFF da retaguarda** | Conferir o operador, o perfil e o papel no workflow; validar o pacote; repassar cadastro e votos ao core; levar a marca ao CMS depois da aprovação; idempotência; auditoria das ações.                                                                                                                             | Guardar parceiro ou pedido (só repassa); decidir aprovação.                                                                                        |
| **Retaguarda (tela)** | Em **Parametrizações**: "Novo parceiro" (manual ou importado, que pré-preenche), envio para aprovação, caixinhas por aprovador, manutenção, suspensão, encerramento e exclusão. Atalho com SSO para o CMS (D4).                                                                                                    | Falar com core ou CMS direto; abrir o CMS por dentro.                                                                                              |
| **CMS**               | Sistema à parte, com **login próprio e SSO** a partir da Retaguarda (D4). Marca, rascunho, versões e conteúdo **por parceiroId** (os campos de marca e conteúdo do cadastro único). "Novo parceiro" e "Base de parceiros" (D1) **leem a lista do core**. Também as marcas anônimas da vitrine, em rotas separadas. | Criar parceiro ou ID; guardar dado cadastral (CNPJ, contatos, estado); mostrar parceiro não aprovado; aceitar `parceiroId` que o core não conhece. |
| **BFF**               | Receber o pedido do Comercial, montar e assinar o pacote, registrar no core, enviar o e-mail.                                                                                                                                                                                                                      | Guardar o pedido (o registro é do core).                                                                                                           |
| **Comercial**         | Coletar formulário e marca e chamar o BFF.                                                                                                                                                                                                                                                                         | Gerar resumo ou assinatura; conhecer a Retaguarda.                                                                                                 |
| **Caixa simulada**    | Guardar e mostrar e-mails, **só no teste**.                                                                                                                                                                                                                                                                        | Existir no build de produção.                                                                                                                      |

**Três mudanças de fronteira** (o `arquitetura.md` precisa ser atualizado depois do ok do Tide; não está nos arquivos deste cartão):

1. O **BFF da retaguarda passa a falar com o CMS**, numa API de administração separada da pública e com credencial de serviço. Hoje a tabela só permite core.
2. O **subdomínio (domínio, D3) é do core**, não do CMS: é preenchido no cadastro em Parametrizações (D5), precisa ser único entre todos os parceiros e reservado ao encerrar (RN-33), e quem garante unicidade é quem tem o banco. O CMS só mostra.
3. O **CMS passa a ler a lista de parceiros aprovados do core**, com credencial de serviço e só os campos da linha "CMS → core". É o que garante que "Novo parceiro" e "Base de parceiros" mostram o mesmo cadastro da Retaguarda (X11), sem cópia.

**Exclusão e encerramento:** o core decide se pode excluir (Em implantação, sem empresa, sem conta, nunca publicado). O BFF da retaguarda pede ao core e depois manda o CMS apagar o rascunho daquele ID (idempotente). Encerrado: o core muda o estado e o CMS passa o parceiro para só leitura. Nenhum dos dois apaga a auditoria.

## 3. E-mail no ambiente de teste

Nos dois casos o código chama uma interface única no BFF, `EnviadorDeEmail.enviar(mensagem)`, com a `mensagem` no formato de `email.ts`. Só o adaptador muda por ambiente. O e-mail `falha@teste.com` faz o adaptador de teste devolver erro (RN-55, E13).

### Opção A · Caixa simulada própria em Node, dentro do monorepo

Um serviço pequeno (`apps/caixa-simulada`), só HTTP local e sem SMTP: o BFF faz `POST` da mensagem; o serviço guarda cada uma como JSON numa pasta local ignorada pelo git; uma tela lista, abre e baixa o anexo, com a faixa "Caixa simulada · nada é enviado de verdade".

- **Prós:** nada para baixar nem instalar; roda igual no Windows, no CI e nos testes de navegador (o Playwright lê a caixa pela mesma API); faixa, textos em português, tema Sinergia e `falha@teste.com` ficam sob nosso controle; a mensagem guardada é **o mesmo objeto** que o provedor de produção vai receber, então o anexo baixado tem o mesmo resumo (H15.9 c); some do build de produção por configuração.
- **Contras:** é código nosso para manter (estimo um cartão de backend e um de tela); não testa o e-mail "de verdade" (MIME, codificação de anexo, como o Gmail mostra o HTML); mais um serviço no `servir-apps`.

### Opção B · Servidor SMTP falso pronto (ex.: Mailpit, binário externo)

O BFF envia por SMTP para a porta local; o Mailpit captura e mostra numa tela web própria, com API para testes.

- **Prós:** testa SMTP e MIME reais; tela pronta, com busca e visualização de HTML; projeto maduro e ativo.
- **Contras:** **baixar e rodar binário externo exige o ok do Tide** e vira risco de cadeia de suprimento a acompanhar (versões, origem do download); o CI e cada máquina precisam instalá-lo; o BFF precisaria de um cliente SMTP, que é **dependência nova** (também exige ok) ou código nosso; a tela é em inglês e não mostra a faixa exigida pela RN-55; produção provavelmente usará a API HTTP do provedor e não SMTP, então o caminho testado não seria o de produção.

### Comparação

| Critério                               | A · Caixa própria | B · Mailpit |
| -------------------------------------- | :---------------: | :---------: |
| Sem instalar nada / sem pedir ok       |        ●●●        |     ●○○     |
| Atende a RN-55 (faixa, português)      |        ●●●        |     ●○○     |
| Funciona no CI e no Playwright         |        ●●●        |     ●●○     |
| Fidelidade ao e-mail real (MIME, HTML) |        ●○○        |     ●●●     |
| Mesmo caminho de código que a produção |        ●●●        |     ●○○     |
| Custo de construção                    |        ●●○        |     ●●●     |

### Recomendação: **A, a caixa simulada própria**

Ela cumpre a RN-55 inteira sem pedir nada de fora, roda nos testes automáticos e exercita o mesmo objeto de mensagem que a produção. A fidelidade de MIME não importa para o objetivo do teste (baixar o pacote e importar). Se um dia quisermos conferir o visual do e-mail, um adaptador SMTP + Mailpit entra ao lado, com o ok do Tide, sem mudar o resto.

### Produção (fase 3, só a interface)

- Adaptador de **provedor de e-mail transacional** por API HTTP, com chave guardada no cofre de segredos do ambiente (nunca no repositório).
- Em produção o e-mail **não leva anexo**: leva o número do pedido e um **link para a Retaguarda**, que exige login de operador e expira em 7 dias (RN-53). O pacote é servido a partir do registro no core.
- Remetente com SPF, DKIM e DMARC no domínio da Sinergia. Se o provedor estiver fora do Brasil, o jurídico avalia a transferência internacional (LGPD art. 33, **verificar**).

## 4. Segurança e LGPD

### O que a importação confere (nunca confiar no arquivo)

Em ordem; todas as falhas de conteúdo são juntadas numa lista única, em português, com o nome do campo (RN-39):

1. Tamanho até 8 MB **antes** de ler; é JSON em UTF-8; sem chaves perigosas.
2. `formato` e `versao` suportados.
3. Esquema zod estrito da versão; CNPJ com dígito válido, quando vier; e-mail; limites de tamanho de cada texto.
4. **Resumo:** recalculado e comparado com o do arquivo.
5. **Origem:** o `pedido.id` existe no core **e** o resumo registrado é igual. Em produção, também a assinatura Ed25519.
6. Marca pelo validador comum: tipo real da imagem pelos bytes (não pela extensão), 2 MB, SVG sem script nem referência externa.
7. Regras de negócio: pacote com mais de 30 dias (aviso). Domínio, canais e produtos não vêm no pacote (D5): são conferidos quando o cadastro é salvo e de novo ao enviar para aprovação.
8. Duplicidade (próxima tabela).

Confirmar a importação só cria o cadastro `em_cadastro`. Nenhuma regra acima substitui a aprovação: o core só passa o parceiro a `ativo` com os votos de todos os aprovadores (D2).

Textos do pacote são sempre tratados como texto: escapados na tela e no e-mail, nunca interpretados como HTML. CR e LF são removidos do nome da empresa antes de ir para o assunto do e-mail.

### Critério c: pacote adulterado ou de parceiro existente

| Situação                                                          | Onde é pego                                                                           | O que acontece                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arquivo editado à mão (resumo antigo)                             | Passo 4                                                                               | Recusado: "O pacote foi alterado ou está corrompido." Nada é criado. A tentativa vai para a auditoria.                                                                                                                                                                           |
| Editado e com resumo recalculado                                  | Passo 5 (resumo ≠ do core)                                                            | Recusado com a mesma mensagem. É por isso que o pedido é registrado no core no envio.                                                                                                                                                                                            |
| Pacote inventado do zero (pedido que o core não conhece)          | Passo 5                                                                               | Recusado: "Pedido desconhecido." Em produção a assinatura também falha.                                                                                                                                                                                                          |
| Imagem disfarçada (ex.: script com nome `.png`) ou SVG com script | Passo 6                                                                               | Recusado com o campo da imagem.                                                                                                                                                                                                                                                  |
| Mesmo pacote importado de novo                                    | Core (pedido já importado)                                                            | `ja_importado`: mostra quando e por quem. Nada muda (RN-38).                                                                                                                                                                                                                     |
| Dois operadores confirmando o mesmo pacote ao mesmo tempo         | Core (índice único do pedido)                                                         | Um cria; o outro recebe "já importado". A checagem vale no banco, não só no BFF.                                                                                                                                                                                                 |
| CNPJ de parceiro em cadastro, em aprovação ou Ativo               | Core (CNPJ único), na importação se o pacote trouxer CNPJ, senão ao salvar o cadastro | `cnpj_existente`: não cria outro. Oferece abrir o cadastro existente: os dados mudam campo a campo (RN-43) e, se o parceiro já é Ativo, a mudança é do **dia a dia** e vai ao diretor comercial (D2). A marca do pacote só vira **novo rascunho** no CMS depois dessa aprovação. |
| CNPJ de parceiro Encerrado                                        | Core                                                                                  | `cnpj_encerrado`: bloqueado. Só um Administrador Sinergia reativa pelo cadastro.                                                                                                                                                                                                 |
| Domínio ocupado ou reservado                                      | Core (domínio único), ao salvar o cadastro                                            | O gerente comercial escolhe outro antes de enviar para aprovação.                                                                                                                                                                                                                |
| Importado, mas um aprovador reprova                               | Core (workflow)                                                                       | A **mesma solicitação** é reaberta e volta ao diretor comercial (D2). O parceiro segue `em_cadastro`, não aparece no CMS e nada vai ao CMS.                                                                                                                                      |
| Alguém tenta levar ao CMS um parceiro ainda não aprovado          | CMS (confere no core)                                                                 | Recusado: o CMS só aceita rascunho de parceiro `ativo` e só lista aprovados (D1, X11).                                                                                                                                                                                           |
| Aprovado e o CMS falhou ao receber a marca                        | BFF da retaguarda                                                                     | O parceiro fica `ativo` com a marca pendente; "Tentar de novo" chama só o CMS com a mesma chave; não duplica (RN-44).                                                                                                                                                            |

### Autenticação e autorização

- **Pedido do Comercial (anônimo):** limite de envios por IP e por e-mail (proposta: 5 por hora), corpo de até 8 MB, chave de idempotência. Captcha fica como opção se houver abuso.
- **Retaguarda:** sessão de operador conferida pelo BFF da retaguarda em toda chamada; importar e cadastrar só para o gerente comercial (e o Administrador Sinergia); votar só quem tem o papel daquele aprovador no workflow, conferido pelo core, um voto por papel, e quem cadastrou não vota (D2); excluir e encerrar só Administrador, com segunda pessoa (RN-45).
- **CMS:** login próprio; da Retaguarda só se chega pelo atalho com SSO, para quem tem os dois acessos (D4). Ter acesso ao CMS não dá acesso ao cadastro do parceiro, e o contrário também vale.
- **Serviço a serviço:** a API `/core/admin/*` e a nova API de administração do CMS exigem credencial de serviço (token por serviço no teste; mTLS ou token curto em produção). Hoje `/core/admin/*` está aberta e a Retaguarda a chama direto: isso precisa ser fechado **antes** de existir "criar parceiro".
- **Auditoria** (só acrescenta, RN-47): pedido recebido, e-mail enviado ou falho, pacote aberto e baixado, validação recusada (com o motivo), importação, criação, atualização, tentar de novo, exclusão. Nunca grava o pacote inteiro nem as imagens no registro de auditoria: grava `pedido.id`, resumo e quem.

### LGPD

| Tema                     | Decisão técnica                                                                                                                                                                                             |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dados pessoais no pacote | Só nome, cargo, e-mail e telefone de quem preencheu (RN-49). O esquema estrito impede campo extra.                                                                                                          |
| No e-mail                | Corpo e assunto: só empresa e número do pedido (RN-53). No teste, o anexo; em produção, o link.                                                                                                             |
| Onde fica guardado       | **Um lugar só: o core** (pedidos de onboarding). A caixa simulada é teste e só tem dados fictícios. Arquivos baixados pelo operador ficam fora do nosso controle: a tela de importação lembra de apagá-los. |
| Retenção                 | Pedido não importado: o core elimina ou anonimiza em 12 meses (rotina diária; RN-51). Importado: o parceiro guarda só o contato do contrato; o pedido bruto é anonimizado depois da importação.             |
| Direitos do titular      | Busca por e-mail no core, pela Retaguarda: exportar, corrigir, eliminar, com auditoria (RN-52). Eliminar apaga o pedido, mas o registro de auditoria fica só com o `pedido.id` e o resumo.                  |
| Caixa simulada           | Pasta local ignorada pelo git, apagável por um botão "Esvaziar caixa"; nunca roda em produção.                                                                                                              |

## 5. Etapas de implementação

Cartões pequenos, na ordem. "web-1" é o Comercial e a caixa; "web-2" é a Retaguarda.

| #      | Cartão                                                                                                                                                                                                                                                                   | Papel     | Depende de                     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------------ |
| ARQ-0  | Contratos: `marca.ts`, `pacote-parceiro.ts`, `parceiros.ts`, `aprovacoes.ts`, `importacao-parceiro.ts`, `email.ts`, com testes (inclui JSON canônico e resumo). `lead.ts` não muda.                                                                                      | arquiteto | ok do Tide                     |
| BACK-1 | Core: credencial de serviço em `/core/admin/*`; cadastro único do parceiro (estados, CNPJ e domínio únicos, reservados, canais, produtos); pedidos de onboarding; registro de importações. **Migração versionada em `apps/core/migracoes/`, com RLS por parceiro.**      | backend   | ARQ-0                          |
| BACK-W | Core: workflow de aprovação, só o tipo "parceiro novo" (três papéis em paralelo, um voto por papel, reprovação reabre a mesma solicitação, `ativo` só no último voto), papéis configuráveis, auditoria. Migração versionada. O tipo "dia a dia" (X9) reaproveita depois. | backend   | BACK-1                         |
| BACK-2 | BFF da retaguarda (passo 6 da migração, antecipado só no que o E15 precisa) e Retaguarda passando por ele.                                                                                                                                                               | backend   | BACK-1                         |
| BACK-3 | Caixa simulada (`apps/caixa-simulada`), adaptador `EnviadorDeEmail` de teste, `falha@teste.com`, entrada no `servir-apps` só fora de produção.                                                                                                                           | backend   | ARQ-0                          |
| WEB1-A | Caixa simulada: tela de lista, leitura e download, com a faixa.                                                                                                                                                                                                          | web-1     | BACK-3                         |
| BACK-4 | BFF: `POST /api/comercial/pedidos` (lê a marca, valida, monta, resumo, registra no core, envia), idempotência e limite de envios.                                                                                                                                        | backend   | BACK-1, BACK-3                 |
| WEB1-B | Comercial: **mesmos campos e mesma tela (D5)**; só o Enviar passa a chamar o BFF; erro e "tentar de novo" sem duplicar (H15.7, H15.8).                                                                                                                                   | web-1     | BACK-4                         |
| BACK-5 | CMS: login próprio e entrada por SSO a partir da Retaguarda (D4); API de administração com credencial; lista de aprovados lida do core (D1); rascunho por `parceiroId` só para `ativo`, idempotente; apagar rascunho na exclusão.                                        | backend   | ARQ-0, BACK-1                  |
| BACK-6 | BFF da retaguarda: validar e confirmar importação (cria `em_cadastro`), salvar cadastro, enviar para aprovação, votos, marca ao CMS depois da aprovação, "tentar de novo", auditoria.                                                                                    | backend   | BACK-2, BACK-W, BACK-5         |
| WEB2-A | Retaguarda > Parametrizações > Novo parceiro > Importar (upload, resumo, avisos, lista de problemas, já existe, confirmar) → abre o cadastro pré-preenchido (H15.10 a H15.12).                                                                                           | web-2     | BACK-6                         |
| WEB2-B | Retaguarda > Parametrizações: cadastro manual ou importado (domínio, canais, produtos, perfis padrão), enviar para aprovação, manutenção, suspensão, encerramento e exclusão, atalho com SSO para o CMS (H15.4 a H15.6).                                                 | web-2     | BACK-6                         |
| WEB2-C | Retaguarda: tela do aprovador (antes e depois, aprovar, reprovar com comentário) e caixinhas por aprovador no cadastro (D2).                                                                                                                                             | web-2     | BACK-6                         |
| BACK-7 | Core e Retaguarda: retenção de 12 meses e direitos do titular (H15.36). Migração versionada em `apps/core/migracoes/`, com RLS por parceiro.                                                                                                                             | backend   | BACK-1, BACK-2                 |
| QA-1   | Ponta a ponta no navegador: enviar → caixa → baixar → importar → completar cadastro → três aprovações → parceiro ativo no CMS; reprovação; adulterado; duplicado; falha do CMS.                                                                                          | qa        | WEB1-B, WEB2-A, WEB2-B, WEB2-C |

**Para os devs, em resumo:** o backend implementa as rotas da tabela "Rotas propostas" e a validação em 8 passos; o front só consome os contratos de `packages/contratos` e mostra a lista de problemas que o servidor devolve, sem repetir regra de negócio no navegador (exceto as mensagens de campo do formulário, que vêm do mesmo esquema).

## Consequências

- **Bom:** pacote adulterado nunca cria nada; importar duas vezes não duplica, nem em corrida; importado ou manual, todo parceiro passa pela mesma aprovação (D2); o parceiro tem um registro só (X11) e o CMS nunca vê parceiro não aprovado; o formulário não muda (D5); a regra da marca é uma só; o teste não depende de nada externo; a troca para e-mail real é só um adaptador.
- **Custo:** o core ganha dados que não são de conta (parceiro, pedido e workflow de aprovação), o BFF da retaguarda precisa existir antes do previsto, o CMS passa a depender do core para listar parceiros e o validador de marca sai do CMS para `packages/contratos`.
- **Risco aceito:** no teste o pacote viaja como anexo com dados pessoais fictícios; em produção vira link (fase 3). Enquanto a assinatura não estiver ligada, a garantia de origem depende do registro no core.

## Como reverter

- Trocar a caixa própria pelo Mailpit: novo adaptador SMTP, desligar `apps/caixa-simulada`; nada mais muda.
- Se o Tide não quiser o pedido no core: o BFF deixa de registrar e a confirmação de origem passa a ser **só a assinatura** Ed25519 (obrigatória já no teste). Perde-se a busca do titular pelo core; a LGPD do pedido passa a depender de outro armazenamento.
- Se o subdomínio voltar para o CMS: a unicidade passa a ser garantida no CMS e o core deixa de conferir; o resto fica igual.

## Perguntas ao Tide

1. **Caixa simulada própria (A)** em vez de baixar o Mailpit (B)?
2. O **pedido com dados pessoais fica guardado no core** (um lugar só, com prazo de 12 meses), e não só no e-mail?
3. O **subdomínio é do core** (unicidade e reserva), com o CMS só exibindo e pedindo troca?
4. Antecipar o **BFF da retaguarda** e fechar a API `/core/admin/*` com credencial antes de criar parceiro?
5. **CNPJ e CPF no formulário:** na D5 o senhor disse que o Monte seu banco já envia CNPJ, telefone e CPF, mas o contrato atual do formulário (`packages/contratos/src/lead.ts`) só tem nome, empresa, cargo, e-mail, telefone, mensagem e link da marca, **sem CNPJ e sem CPF**. Esta ADR não muda o formulário. Por isso o CNPJ é opcional no pacote e, se não vier, o gerente comercial digita no cadastro. Quer que o formulário passe a pedir CNPJ e CPF (e o segundo consentimento da RN-50)? Se sim, isso vira um cartão próprio.
