# Painel da esteira: decisões de design

Cartão P41-DESIGN-PAINEL-ESTEIRA. O painel substitui o Kanban atual e é a tela de acompanhamento do Tide (aprovado em 18/12, decisão A+B).

- **Protótipo:** [`prototipos/painel-esteira/index.html`](prototipos/painel-esteira/index.html). Um arquivo só, sem rede, sem fonte externa. Abre direto no navegador (duplo clique).
- **Não há tela no Figma:** é uma tela nova de ferramenta interna. Nenhum PNG de referência; o visual segue os tokens de `packages/tema` e `packages/ui/src/theme/theme.css`, em marca neutra (cinza).
- **Dados:** cópia de `status-exemplo.json` dentro de `<script type="application/json" id="status-json">`. Nada de dado de cliente: só cartões e agentes da própria esteira.

## Como o Tide confere os estados

O JSON de exemplo só tem agente `livre` e `ocupado`, nenhum cartão aguardando e `epicos` vazio. Para ver os outros estados, o rodapé tem a seção **Estados para conferência (só no protótipo)**, com links `?cenario=`:

| Cenário      | O que mostra                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| (nenhum)     | Dados de exemplo com o relógio real. Como o `geradoEm` é de 18/12, aparece o aviso de despachante parado (critério d) |
| `recente`    | Dados de 3 min atrás: rodapé normal                                                                                   |
| `parado`     | Dados de 47 min atrás                                                                                                 |
| `bloqueado`  | Agente `mobile-1` bloqueado, com motivo, em vermelho (critério c)                                                     |
| `aguardando` | Dois cartões "Aguardando dependência"                                                                                 |
| `vazio`      | "Nada esperando você"                                                                                                 |
| `epicos`     | Três barras de épico, uma concluída                                                                                   |
| `uso-alto`   | Uso do dia em 87%, com aviso                                                                                          |
| `tudo`       | Todos os de cima, menos `vazio` e `parado`                                                                            |

Dá para juntar (`?cenario=bloqueado,aguardando`) e forçar o tema com `?tema=claro` ou `?tema=escuro`. Quando há cenário, aparece uma faixa "Cenário de demonstração" no topo, para ninguém confundir com dado real.

## Decisões

1. **Ordem fixa, de cima para baixo:** Precisa de você, Agentes agora, Fluxo, Épicos, Uso do dia, rodapé. No celular e no tablet há uma fileira de atalhos (âncoras) logo abaixo do título; no computador (>= 1280 px) ela some.
2. **Precisa de você é o bloco mais visível:** borda de 2 px, título em 30 px negrito e contador cheio. Cada item mostra tipo (ícone e texto), título, onde está e há quanto tempo, com o mais antigo primeiro. Vazio: "Nada esperando você", com borda neutra.
3. **Agentes:** ordenados por estado (bloqueado, ocupado, livre), e dentro de cada estado na ordem fixa pedida (pm, POs, design, arquiteto, web, mobile, backend, qa, doc). Os livres viram cartões compactos (nome, selo, modelo) para não ocupar a tela. **Bloqueado = vermelho:** borda sólida de 2 px, fundo vermelho translúcido, selo "Bloqueado" e o motivo logo abaixo do nome, em texto de leitura.
4. **Fluxo em 7 colunas:** com 1280 px ou mais, as 7 colunas ficam lado a lado sem rolagem lateral (cada uma tem de 160 a 210 px). Entre 640 e 1279 px as colunas quebram em linhas; abaixo de 640 px viram seções empilhadas, cada uma com contador. Em nenhuma largura há rolagem horizontal. O id quebra depois de cada hífen. O **título nunca é cortado**: se o título vier longo, o cartão cresce em altura.
5. **Marcas nos cartões não dependem só da cor:** bloqueado = borda sólida vermelha + selo "Bloqueado"; aguardando dependência = borda **tracejada** amarela + selo "Aguardando dependência". Cartão sem agente diz "Sem agente". Dentro da coluna, bloqueados primeiro, depois aguardando.
6. **Épicos:** uma barra por épico, com "3 de 8 · 38%". Usa `epicos` do JSON; se vier vazio, a página soma pelos cartões que têm o campo `epico` (feito = coluna Develop). Sem nenhum épico: "Os cartões ainda não têm épico."
7. **Uso do dia:** "71,5 min de 360 min" e o percentual grande. A barra tem uma marca em 80%. A partir de 80% (ou `aviso: true`) a caixa ganha borda amarela, selo "Acima de 80% da meta" e a barra fica amarela; a partir de 100% fica vermelha, com selo "Meta do dia ultrapassada".
8. **Atualização (decisão A+B):** o "Atualizado há X min" aparece **duas vezes**: um selo ao lado do título (para o Tide ver sem rolar) e o rodapé, com "Gerado em dd/mm hh:mm". Passou de 15 min: o selo vira amarelo forte com triângulo e o rodapé ganha o aviso "Despachante parado?", que lembra que na versão publicada esse atraso é normal.
9. **Tema:** `prefers-color-scheme` via `light-dark()`; um único bloco de tokens, sem duplicar valores. Sem animação, então `prefers-reduced-motion` já é respeitado.
10. **Estados da tela:** carregando ("Carregando…" até o primeiro status), vazio (por bloco) e erro (faixa com `role="alert"`; mantém o último status bom e tenta de novo em 1 min). A página relê `carregarStatus()` a cada 60 s e refaz os "há X min".

## Contrato dos dados

**Para ligar o arquivo real, troque só `carregarStatus()`** (seção 1 do script; hoje devolve o JSON embutido). Ela é `async` e pode devolver o objeto ou rejeitar com erro. Depois apague o bloco "6. SÓ NO PROTÓTIPO", a linha `renderDemo();`, o `<details id="rodape-demo">` e o `<script id="status-json">`. Atenção: o navegador não deixa `fetch` ler arquivo aberto por duplo clique (`file://`); no ZBook a página precisa ser servida por HTTP, na mesma pasta do `status.json`.

Campos que a página lê:

| Bloco             | Campos                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| raiz              | `geradoEm` (ISO, UTC)                                                                                                        |
| `precisaDeVoce[]` | `tipo` (`tela`, `decisao`, `merge`, `acao`; outro valor aparece como texto), `titulo`, `onde`, `desde` (data ou data e hora) |
| `agentes[]`       | `nome`, `papel`, `estado` (`livre`, `ocupado`, `bloqueado`), `modelo`, `cartao`, `titulo`, `desde`, **`motivo`**             |
| `cartoes[]`       | `id`, `titulo`, `coluna`, `agente`, `aguardando`, `bloqueado`, `epico`, **`motivo`** (opcional)                              |
| `epicos[]`        | `id`, `titulo`, `feitos`, `total`                                                                                            |
| `uso`             | `minutos`, `metaMinutos`, `percentual`, `aviso`                                                                              |

**O que o despachante ainda não grava e a página espera** (em negrito acima):

1. `agentes[].estado = "bloqueado"` com `motivo` (texto). No exemplo real nenhum agente aparece bloqueado, só um cartão (`P32-APP-PIX-BIOMETRIA`). Sem `motivo`, o cartão mostra "Motivo: não informado pelo despachante."
2. Os valores de `cartoes[].coluna` para QA e Validação do Tide. O exemplo só tem `produto`, `pronto-para-dev`, `desenvolvimento`, `revisao` e `develop`. A página aceita `qa` e `validacao` (apelidos `validacao-tide` e `validacao-do-tide`). Cartão com coluna desconhecida não some: aparece num aviso abaixo do fluxo.
3. `tipo: "merge"` em `precisaDeVoce` (o card cita merges).
4. `epicos[]` preenchido (formato acima) ou o campo `epico` nos cartões.

## Tokens

Todo valor sai de uma variável do bloco `:root` do HTML, que espelha o tema neutro. Cores do tema claro derivadas à mão das regras de `deriveTokens` (cinza puro); o front confere com a função quando o painel virar produto.

- **Usados, já existentes:** `bg-app`, `bg-surface`, `bg-surface-raised`, `content-primary/secondary/muted/danger`, `content-on-light`, `content-on-brand`, `brand-primary`, `brand-fill`, `line-subtle`, `line-focus`, `feedback-danger/warning/info`, estilos `page-title`, `section-title`, `subtitle`, `body`, `label`, `detail`, `caption`, raios `sm/md/lg/pill`, `spacing-row` (48 px, área de toque) e `container-dialog-xl`.
- **Fundo translúcido de estado:** `color-mix(in oklab, <feedback> 14–16%, transparent)`, o mesmo recurso do `--shadow-glow`; não cria token.
- **Token novo proposto 1: `feedback-warning-strong`.** Claro `#8a7000`, escuro igual ao `warning` (`#e4c324`). Serve de linha, borda e barra de aviso: o `warning` puro dá 1,7:1 sobre branco, abaixo dos 3:1 de elementos gráficos. O `Alert` e o `Badge` atuais usam o `warning` puro no tema claro (texto diz "Atenção", então não reprova), mas vale migrar.
- **Token novo proposto 2: `text-detail-multiline`.** 14 px / 20 px / 400, para título que quebra em várias linhas. O `detail` atual (14/16) fica apertado em 3 ou 4 linhas.
- **Variante nova proposta: selo forte** (`Badge` com `strong`, tons `erro` e `atencao`): fundo na cor de feedback, texto escuro `content-on-light`, ícone e texto. Usado só onde o estado exige atenção (Bloqueado, Aguardando dependência, avisos). O `Badge` neutro e o `Alert` seguem como estão.

Nada disso precisa entrar no `@ib/ui` agora: o painel é ferramenta interna em HTML estático. Se o Tide quiser o painel dentro do produto, o front-web implementa a partir daqui, em cartão próprio.

## Contraste AA (calculado à mão; o QA confere com ferramenta)

| Par                                                                | Claro             | Escuro                  |
| ------------------------------------------------------------------ | ----------------- | ----------------------- |
| `content-primary` sobre fundo, superfície e destaque               | 14 a 17:1         | 14 a 19:1               |
| `content-secondary` sobre superfície                               | 6,5:1             | 9,9:1                   |
| `content-muted` sobre fundo, superfície e destaque (texto pequeno) | 4,9 a 5,9:1       | 4,7 a 6,1:1             |
| Texto escuro sobre selo vermelho / amarelo / azul                  | 5,0 / 9,9 / 5,0:1 | igual (feedback é fixo) |
| `brand-primary` (texto, foco, barra) sobre fundo e destaque        | 5,8 a 7,0:1       | 7,1 a 9,2:1             |
| Borda vermelha 2 px (não texto, mínimo 3:1)                        | 3,2 a 3,4:1       | 4,9 a 5,5:1             |
| `feedback-warning-strong` (borda e barra, mínimo 3:1)              | 3,9 a 4,8:1       | 8,4 a 10,9:1            |

Pontos de atenção: `content-muted` no tema claro sobre fundo vermelho translúcido fica em 4,6:1, no limite; por isso o texto de leitura dentro de cartão bloqueado usa `content-primary` ou `content-secondary`. `content-danger` no tema escuro sobre o cinza de destaque dá 4,2:1; por isso é usado só como preenchimento de barra, nunca como texto.

## Mapa de componentes

| Peça do painel                                                    | Componente do Design System                                                                       |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Selo de tipo, "Livre", "Ocupado", contadores                      | `Badge` (existe)                                                                                  |
| Selo Bloqueado, Aguardando dependência, avisos de uso e de atraso | **selo forte** (variante nova, acima)                                                             |
| Despachante parado, erro de leitura, cenário de demonstração      | `Alert` (existe: tons `atencao`, `erro`, `info`)                                                  |
| "Nada esperando você"                                             | `EmptyState` (existe; aqui em versão compacta, na mesma linha do ícone)                           |
| Barras de épico e de uso                                          | **`ProgressBar`** (novo: variantes padrão, aviso e estouro; marca opcional; `role="progressbar"`) |
| Cartão de agente e cartão do fluxo                                | **`StatusCard`** (novo: borda e fundo por estado)                                                 |
| Carregando                                                        | `Skeleton` e `Spinner` (existem); o protótipo usa só o texto "Carregando…"                        |

## Checklist visual para o QA

Largura: conferir em 375 px (celular), 768, 1280, 1366 e 1920.

- [ ] 1366 e 1920: 7 colunas, nenhuma rolagem para o lado; "Precisa de você" no topo, antes dos agentes (critério a).
- [ ] 375 px: tudo empilhado, nenhum texto cortado nem rolagem horizontal; ids longos quebram no hífen; cada coluna do fluxo tem título e contador (critério b).
- [ ] Os 3 estados do agente aparecem com texto e ícone, sem depender da cor; `?cenario=bloqueado` mostra o agente em vermelho, com o motivo legível (critério c).
- [ ] Padrão (relógio real): selo do topo amarelo e aviso "Despachante parado?" no rodapé. `?cenario=recente`: sem aviso, selo neutro (critério d).
- [ ] Claro e Escuro (`prefers-color-scheme` e `?tema=`): texto, selos, bordas, barras e ícones atendem a tabela de contraste acima (critério e). Conferir principalmente o texto pequeno (12 px) dos ids.
- [ ] Estados: vazio (`?cenario=vazio`), épicos sem dado (padrão) e com dado (`epicos`), uso normal, `uso-alto`, carregando e erro (trocar `carregarStatus()` por um `throw`).
- [ ] Hierarquia: "Precisa de você" > "Agentes" > "Fluxo"; só o primeiro bloco tem borda de 2 px na cor da marca.
- [ ] Foco: Tab percorre atalhos e links do rodapé com contorno de 2 px visível; o link "Ir para o conteúdo" aparece no primeiro Tab.
- [ ] Área de toque: atalhos, links dos cenários e o resumo do rodapé com pelo menos 48 px de altura.
- [ ] Zoom 200% e texto grande do sistema: nada sobrepõe nada.
- [ ] Leitor de tela: um `h1`, seções com `h2`, colunas com `h3`; barras com `role="progressbar"` e valor.

## Perguntas ao PM e ao orquestrador

- Orquestrador: o despachante passa a gravar `estado: "bloqueado"` e `motivo` no agente (e `motivo` no cartão)? Sem isso o vermelho do agente nunca acende.
- Orquestrador: quais são os valores reais de `coluna` para QA e Validação do Tide?
- PM: o épico entra no campo `epico` dos cartões ou o despachante grava `epicos[]` pronto?
- Tide, ao aprovar: títulos longos hoje deixam o cartão alto. Prefere que o PM escreva títulos curtos (até uns 50 caracteres) ou cortar na tela?
