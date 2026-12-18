# ADR-002 · Onboarding de parceiro, pacote de configuração e e-mail simulado

**Situação: proposta do arquiteto, aguardando o Tide (18/12/2026).** Épico: [E15](../produto/epicos/E15-cms-administracao.md), regras RN-35 a RN-55. Nada aqui é código: é o desenho que os cartões de implementação vão seguir.

## Em um minuto

- O **Comercial não gera o pacote no navegador.** O visitante clica em Enviar e o **BFF** monta o pacote, calcula o resumo (SHA-256), **registra o pedido no core** e manda o e-mail. O que roda no navegador pode ser adulterado; o que roda no servidor, não.
- O pacote é um **JSON versionado (1.0.0)**, de até **8 MB**, com as **imagens embutidas** e o esquema em `packages/contratos/src/pacote-parceiro.ts`.
- A **Retaguarda nunca confia no arquivo.** O BFF da retaguarda valida tudo de novo e confere o resumo com o registro do pedido no core. Arquivo alterado é recusado e nada é criado.
- **Quem é dono de quê:** o core é dono do parceiro, do ID, do CNPJ, do subdomínio e do pedido. O CMS é dono da marca e do conteúdo por ID. A Retaguarda faz entrada, manutenção e exclusão (pelo BFF dela). O Comercial só coleta e envia.
- **E-mail no teste: recomendo uma caixa simulada própria, em Node, dentro do monorepo** (opção A), sem binário externo. Em produção, um provedor transacional atrás da mesma interface.

## Contexto

O Tide decidiu em 18/12 que o parceiro nasce na Retaguarda, que gera o ID no core, e que o pedido do Comercial chega por e-mail como um pacote que o operador importa. O E15 fixou as regras de negócio (RN-35 a RN-55). Faltava o desenho técnico: formato do arquivo, quem chama quem, como o e-mail funciona no teste e o que acontece com arquivo alterado ou parceiro repetido.

O que existe hoje e pesa na decisão:

| Peça               | Hoje                                                                                       | Consequência para esta ADR                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| CMS (`apps/cms`)   | API aberta, sem login: criar, ler e atualizar marca. Valida imagens (2 MB) e corpo (8 MB). | O validador de marca já existe, mas mora dentro do CMS. Precisa ir para um pacote comum.      |
| Contrato da marca  | `marcas.ts` tem `marca: z.unknown()`.                                                      | Não há esquema compartilhado da marca. O pacote precisa de um.                                |
| Formulário (E13)   | `lead.ts` valida no navegador; o envio de demonstração não sai da aba.                     | Falta CNPJ, segundo consentimento e um destino no servidor.                                   |
| Core (`apps/core`) | Contas, saldos, boletos. API `/core/admin/*` sem credencial.                               | Não há parceiro. A API de administração precisa de credencial antes de criar parceiro.        |
| Retaguarda         | Chama `/core/admin/*` **direto**, sem o BFF da retaguarda.                                 | Fere a fronteira de 14/12. A importação não pode nascer assim: o BFF da retaguarda vem antes. |
| BFF (`apps/bff`)   | Sessão do cliente e repasse ao core.                                                       | Pode receber o pedido do Comercial (o Comercial já pode usar o BFF).                          |
| E-mail             | Não existe.                                                                                | Precisa de uma interface e de um destino de teste.                                            |

## O caminho do pacote, de ponta a ponta

```mermaid
sequenceDiagram
  participant V as Visitante (Comercial)
  participant B as BFF
  participant K as Core
  participant S as CMS
  participant M as Caixa simulada
  participant O as Operador (Retaguarda)
  participant R as BFF da retaguarda
  V->>B: POST /api/comercial/pedidos (formulário + id da marca da vitrine + chave de idempotência)
  B->>S: lê a marca da vitrine pelo id
  B->>B: valida tudo, monta o pacote, calcula o resumo
  B->>K: registra o pedido (id, resumo, vencimento em 12 meses)
  B->>M: e-mail "Pedido nº … · empresa", pacote anexo
  B-->>V: 201 número do pedido
  O->>M: abre o e-mail e baixa o pacote
  O->>R: POST importações (o arquivo), só validar
  R->>R: tamanho, JSON, esquema, versão, resumo
  R->>K: o pedido existe e o resumo bate? CNPJ, subdomínio e pedido já usados?
  R->>S: valida a marca com o validador comum
  R-->>O: resumo + avisos, ou a lista de todos os problemas
  O->>R: confirmar (chave de idempotência)
  R->>K: cria o parceiro "Em implantação" → ID
  R->>S: cria o rascunho da marca ligado ao ID
  R-->>O: parceiro criado, abre o CMS no assistente
```

Três pontos que o Tide deve guardar:

1. **O pedido fica registrado no core no momento do envio.** O e-mail é só o transporte. Isso dá três coisas: a Retaguarda confere que o arquivo é o mesmo que saiu (critério c); o operador consegue localizar e eliminar o pedido de uma pessoa (LGPD); e, em produção, o "link seguro de 7 dias" aponta para esse registro.
2. **Validar e confirmar são duas chamadas.** A primeira não cria nada (RN-42). A segunda cria, e repetir a segunda não duplica.
3. **Quem orquestra a criação é o BFF da retaguarda**: core primeiro, CMS depois. Se o CMS falhar, o parceiro fica "Implantação incompleta" e "Tentar de novo" refaz só o que faltou (RN-44).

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
    "empresa": { "nome": "Banco Aurora", "cnpj": "00000000000191", "razaoSocial": "…", "subdominioSugerido": "aurora" },
    "escolhas": { "canais": ["web"], "produtos": ["pix", "cobranca"], "mensagem": "…" },
    "marca": { "idVitrine": "…", "dados": { "…mesmo formato do CMS, imagens em data URL…" } },
    "consentimentos": [
      { "finalidade": "contato-comercial", "versaoTexto": "2026-12-01", "aceitoEm": "…" },
      { "finalidade": "compartilhar-com-implantacao", "versaoTexto": "2026-12-01", "aceitoEm": "…" }
    ]
  }
}
```

Os exemplos são fictícios. Os campos e a obrigatoriedade seguem a tabela "O que o pacote leva" do E15.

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

| Arquivo                         | Conteúdo                                                                                                                                                                                                    |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `marca.ts` (novo)               | O esquema da marca que hoje vive em `apps/cms/src/validacao.ts`, mais as regras de imagem. `marcas.ts` passa a usar esse esquema em vez de `z.unknown()`. Uma regra para vitrine, pacote e console (RN-40). |
| `pacote-parceiro.ts` (novo)     | `pacoteParceiroV1Schema`, os blocos (`pedido`, `solicitante`, `empresa`, `escolhas`, `consentimentos`), `versaoSuportada`, a função de JSON canônico e os códigos de problema e de aviso, em português.     |
| `parceiros.ts` (novo)           | `parceiroIdSchema` (`par_` + ULID), estados (`em_implantacao`, `implantacao_incompleta`, `ativo`, `suspenso`, `encerrado`), `subdominioSchema` (RN-32), `cnpjSchema` com dígito verificador.                |
| `importacao-parceiro.ts` (novo) | Requisições e respostas da importação (abaixo) e o formato do erro com **a lista de todos os problemas** (campo, código, mensagem).                                                                         |
| `email.ts` (novo)               | `mensagemEmailSchema`: de, para, assunto, texto, html, anexos (nome, tipo, base64). É o objeto que a caixa simulada guarda e que o provedor de produção recebe.                                             |
| `lead.ts` (muda)                | CNPJ obrigatório; subdomínio, canais e produtos opcionais; os dois consentimentos separados (RN-50). **Quebra** quem usa `consentimento: true`: o formulário do E13 migra no mesmo cartão (WEB1-A).         |

### Rotas propostas

| Quem chama → quem     | Rota                                                              | Resposta                                                                                                                                                       |
| --------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Comercial → BFF       | `POST /api/comercial/pedidos` + `Idempotency-Key`                 | 201 `{ pedidoId }` · 422 problemas · 429 limite de envios · 502 falha no e-mail (o pedido não é perdido; reenviar com a mesma chave não duplica)               |
| BFF → core            | `POST /core/admin/pedidos-onboarding`                             | 201 · 409 se o `pedido.id` já existe                                                                                                                           |
| Retaguarda → BFF ret. | `POST /api/retaguarda/parceiros/importacoes` (o arquivo)          | 200 `{ importacaoId, situacao, resumo, avisos }` com `situacao`: `novo`, `ja_importado`, `cnpj_existente`, `cnpj_encerrado` · 413 · 422 com todos os problemas |
| Retaguarda → BFF ret. | `POST /api/retaguarda/parceiros/importacoes/:id/confirmar`        | 201 `{ parceiroId }` · 409 se mudou algo entre validar e confirmar (validar de novo)                                                                           |
| Retaguarda → BFF ret. | `POST /api/retaguarda/parceiros/:id/tentar-de-novo`               | 200 `{ estado }`                                                                                                                                               |
| BFF ret. → core       | `POST /core/admin/parceiros` + `Idempotency-Key` = pedido.id      | 201 `{ parceiroId }` · 409 `{ codigo: 'cnpj_existente' \| 'subdominio_ocupado' \| 'parceiro_encerrado', parceiroId? }`                                         |
| BFF ret. → CMS        | `PUT /api/cms/parceiros/:parceiroId/rascunho` + `Idempotency-Key` | 200; repetir com a mesma chave devolve o mesmo rascunho                                                                                                        |

## 2. Quem é dono de quê

| Projeto               | É dono de                                                                                                                                                   | Não faz                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Core**              | Parceiro, ID, CNPJ (único), subdomínio (único e lista de reservados), estado, pedidos de onboarding (dados pessoais, vencimento), registro das importações. | Marca, textos, publicação.                                         |
| **BFF da retaguarda** | Conferir o operador e o perfil; validar o pacote; orquestrar core → CMS; idempotência; auditoria das ações.                                                 | Guardar parceiro ou pedido (só repassa).                           |
| **Retaguarda (tela)** | Entrada (cadastro e importação), manutenção, suspensão, encerramento e exclusão do parceiro.                                                                | Falar com core ou CMS direto.                                      |
| **CMS**               | Marca, rascunho, versões e conteúdo **por parceiroId**. Também as marcas anônimas da vitrine, em rotas separadas.                                           | Criar parceiro ou ID; aceitar `parceiroId` que o core não conhece. |
| **BFF**               | Receber o pedido do Comercial, montar e assinar o pacote, registrar no core, enviar o e-mail.                                                               | Guardar o pedido (o registro é do core).                           |
| **Comercial**         | Coletar formulário e marca e chamar o BFF.                                                                                                                  | Gerar resumo ou assinatura; conhecer a Retaguarda.                 |
| **Caixa simulada**    | Guardar e mostrar e-mails, **só no teste**.                                                                                                                 | Existir no build de produção.                                      |

**Duas mudanças de fronteira** (o `arquitetura.md` precisa ser atualizado depois do ok do Tide; não está nos arquivos deste cartão):

1. O **BFF da retaguarda passa a falar com o CMS**, numa API de administração separada da pública e com credencial de serviço. Hoje a tabela só permite core.
2. O **subdomínio é do core**, não do CMS: ele precisa ser único entre todos os parceiros e reservado ao encerrar (RN-33), e quem garante unicidade é quem tem o banco. O CMS mostra e pede a troca, que continua item sensível.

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
3. Esquema zod estrito da versão; CNPJ com dígito válido; e-mail; limites de tamanho de cada texto.
4. **Resumo:** recalculado e comparado com o do arquivo.
5. **Origem:** o `pedido.id` existe no core **e** o resumo registrado é igual. Em produção, também a assinatura Ed25519.
6. Marca pelo validador comum: tipo real da imagem pelos bytes (não pela extensão), 2 MB, SVG sem script nem referência externa.
7. Regras de negócio: produtos conhecidos (desconhecido = aviso), pacote com mais de 30 dias (aviso), subdomínio válido e livre.
8. Duplicidade (próxima tabela).

Textos do pacote são sempre tratados como texto: escapados na tela e no e-mail, nunca interpretados como HTML. CR e LF são removidos do nome da empresa antes de ir para o assunto do e-mail.

### Critério c: pacote adulterado ou de parceiro existente

| Situação                                                          | Onde é pego                   | O que acontece                                                                                                   |
| ----------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Arquivo editado à mão (resumo antigo)                             | Passo 4                       | Recusado: "O pacote foi alterado ou está corrompido." Nada é criado. A tentativa vai para a auditoria.           |
| Editado e com resumo recalculado                                  | Passo 5 (resumo ≠ do core)    | Recusado com a mesma mensagem. É por isso que o pedido é registrado no core no envio.                            |
| Pacote inventado do zero (pedido que o core não conhece)          | Passo 5                       | Recusado: "Pedido desconhecido." Em produção a assinatura também falha.                                          |
| Imagem disfarçada (ex.: script com nome `.png`) ou SVG com script | Passo 6                       | Recusado com o campo da imagem.                                                                                  |
| Mesmo pacote importado de novo                                    | Core (pedido já importado)    | `ja_importado`: mostra quando e por quem. Nada muda (RN-38).                                                     |
| Dois operadores confirmando o mesmo pacote ao mesmo tempo         | Core (índice único do pedido) | Um cria; o outro recebe "já importado". A checagem vale no banco, não só no BFF.                                 |
| CNPJ de parceiro Em implantação ou Ativo                          | Core (CNPJ único)             | `cnpj_existente`: não cria. Oferece atualizar: marca vira **novo rascunho** e dados mudam campo a campo (RN-43). |
| CNPJ de parceiro Encerrado                                        | Core                          | `cnpj_encerrado`: bloqueado. Só um Administrador Sinergia reativa pelo cadastro.                                 |
| Subdomínio pedido ocupado ou reservado                            | Core (subdomínio único)       | Operador escolhe outro antes de confirmar.                                                                       |
| Core criou e o CMS falhou                                         | BFF da retaguarda             | Estado `implantacao_incompleta`; "Tentar de novo" chama só o CMS com a mesma chave; não duplica (RN-44).         |

### Autenticação e autorização

- **Pedido do Comercial (anônimo):** limite de envios por IP e por e-mail (proposta: 5 por hora), corpo de até 8 MB, chave de idempotência. Captcha fica como opção se houver abuso.
- **Retaguarda:** sessão de operador conferida pelo BFF da retaguarda em toda chamada; importar e cadastrar só para Operador e Administrador Sinergia; excluir e encerrar só Administrador, com segunda pessoa (RN-45).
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

| #      | Cartão                                                                                                                                                               | Papel     | Depende de     |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------- |
| ARQ-0  | Contratos: `marca.ts`, `pacote-parceiro.ts`, `parceiros.ts`, `importacao-parceiro.ts`, `email.ts`, mudança em `lead.ts`, com testes (inclui JSON canônico e resumo). | arquiteto | ok do Tide     |
| BACK-1 | Core: credencial de serviço em `/core/admin/*`; entidade parceiro (estados, CNPJ e subdomínio únicos, reservados); pedidos de onboarding; registro de importações.   | backend   | ARQ-0          |
| BACK-2 | BFF da retaguarda (passo 6 da migração, antecipado só no que o E15 precisa) e Retaguarda passando por ele.                                                           | backend   | BACK-1         |
| BACK-3 | Caixa simulada (`apps/caixa-simulada`), adaptador `EnviadorDeEmail` de teste, `falha@teste.com`, entrada no `servir-apps` só fora de produção.                       | backend   | ARQ-0          |
| WEB1-A | Caixa simulada: tela de lista, leitura e download, com a faixa.                                                                                                      | web-1     | BACK-3         |
| BACK-4 | BFF: `POST /api/comercial/pedidos` (lê a marca, valida, monta, resumo, registra no core, envia), idempotência e limite de envios.                                    | backend   | BACK-1, BACK-3 |
| WEB1-B | Comercial: campos novos do formulário e dois consentimentos; envio ao BFF; erro e "tentar de novo" sem duplicar (H15.7, H15.8).                                      | web-1     | BACK-4         |
| BACK-5 | CMS: API de administração com credencial; rascunho por `parceiroId`, idempotente; apagar rascunho na exclusão.                                                       | backend   | ARQ-0          |
| BACK-6 | BFF da retaguarda: validar e confirmar importação, orquestração core → CMS, "tentar de novo", auditoria.                                                             | backend   | BACK-2, BACK-5 |
| WEB2-A | Retaguarda: Novo parceiro > Importar (upload, resumo, avisos, lista de problemas, já existe, confirmar, tentar de novo) (H15.10 a H15.12).                           | web-2     | BACK-6         |
| WEB2-B | Retaguarda: cadastro manual, manutenção, suspensão, encerramento e exclusão (H15.4 a H15.6).                                                                         | web-2     | BACK-2         |
| BACK-7 | Core e Retaguarda: retenção de 12 meses e direitos do titular (H15.36).                                                                                              | backend   | BACK-1, BACK-2 |
| QA-1   | Ponta a ponta no navegador: enviar → caixa → baixar → importar → parceiro e rascunho; adulterado; duplicado; falha do CMS.                                           | qa        | WEB1-B, WEB2-A |

**Para os devs, em resumo:** o backend implementa as rotas da tabela "Rotas propostas" e a validação em 8 passos; o front só consome os contratos de `packages/contratos` e mostra a lista de problemas que o servidor devolve, sem repetir regra de negócio no navegador (exceto as mensagens de campo do formulário, que vêm do mesmo esquema).

## Consequências

- **Bom:** pacote adulterado nunca cria nada; importar duas vezes não duplica, nem em corrida; a regra da marca é uma só; o teste não depende de nada externo; a troca para e-mail real é só um adaptador.
- **Custo:** o core ganha dados que não são de conta (parceiro e pedido), o BFF da retaguarda precisa existir antes do previsto e o validador de marca sai do CMS para `packages/contratos`.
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
