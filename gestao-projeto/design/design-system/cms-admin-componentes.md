# Design System · componentes e token novos do console do CMS (E15)

Especificação para o front-web implementar num cartão próprio. Referência visual: `../prototipos/cms-admin/` (abra `index.html`). Nenhum item aqui tem código de produto. Medidas e cores só por token (`packages/tema`, `packages/ui`); o protótipo usa os mesmos nomes `--ib-*`.

**Regra do console (RN-05):** a identidade é sempre Sinergia Soft. A cor e o logo do parceiro só aparecem dentro das prévias e nas amostras de dado (cor, logo) do editor de marca.

## 1. Token novo · `line-control`

| Tema   | Valor                                              | Contraste exigido                                 |
| ------ | -------------------------------------------------- | ------------------------------------------------- |
| Escuro | `rgb(255 255 255 / 45%)`                           | 3:1 contra fundo, superfície e superfície elevada |
| Claro  | `#6f8483` (Sinergia); nas marcas, derivar do matiz | 3:1 contra branco e contra a superfície           |

- **Por quê:** o `line-subtle` (25% branco no Escuro) dá cerca de 2,2:1 sobre o fundo, abaixo dos 3:1 que a WCAG 1.4.11 pede para a borda de um campo.
- **Onde usa:** borda de `TextField`, `Select`, área de texto, `SegmentedControl`, caixa de marcar e de escolha.
- **Onde não usa:** divisórias e bordas de cartão continuam no `line-subtle` (decorativas).
- **Para o pacote de tema:** `deriveTokens` gera `line-control` para os dois temas; no Claro, ajustar a luminosidade até 3:1.

## 2. `SegmentedControl`

Escolha única entre 2 a 4 opções curtas, numa só borda. Usos no console: canal da prévia (Web desktop, Web tablet, App), tema da prévia (Claro, Escuro), estado do recurso (Liberado, Cadeado, Oculto), layout do login (Centralizado, Dividido, Lateral).

| Propriedade         | Valores                                                 |
| ------------------- | ------------------------------------------------------- |
| `options`           | `{ value, label, disabled? }[]`, de 2 a 4               |
| `value`, `onChange` | controlado                                              |
| `label`             | obrigatório: rótulo do grupo para leitor de tela        |
| `size`              | `sm` 32 px (padrão nas tabelas e na prévia), `md` 40 px |
| `disabled`          | no grupo todo ou por opção                              |

- **Estados:** repouso (texto `content-primary`, fundo transparente) · hover (`bg-surface-raised`) · selecionado (`bg-brand-fill`, texto `on-brand`, peso 700) · foco visível (anel 2 px `line-focus`, deslocado para dentro) · desabilitado (45% de opacidade, cursor "não pode").
- **Tokens:** borda `line-control`, raio `radius-md`, texto `text-detail` (14/16), altura `spacing-control-sm`.
- **Acessibilidade:** a seleção nunca depende só da cor (o selecionado também fica em negrito). Alvo de toque e clique de 32 px de altura no mínimo, sem folga entre opções. Padrão ARIA recomendado: `role="radiogroup"` com `role="radio"` e `aria-checked`; setas movem e escolhem, Tab entra e sai do grupo. (O protótipo usa botões com `aria-pressed`, que é só uma simplificação.)
- **Não usar** para navegar entre telas (use `Tabs`) nem com mais de 4 opções (use `Select`).
- **Exemplo:** `<SegmentedControl label="Tema da prévia" options={[{value:'claro',label:'Claro'},{value:'escuro',label:'Escuro'}]} value={tema} onChange={setTema} />`

## 3. `Steps`

Duas variantes do mesmo componente.

| Variante | Para quê                                             | Interação                            | Conteúdo de cada passo                                                    |
| -------- | ---------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------- |
| `fluxo`  | Etapas do fluxo editorial (Rascunho → … → Publicada) | Só leitura                           | Pílula com o nome; ✓ nas etapas já feitas                                 |
| `trilha` | Assistente de primeira configuração (opção C)        | Cada passo é um botão: leva ao passo | Número, nome e legenda: "Você está aqui", "Feito", "Conferir", "Pendente" |

- **Estados:** pendente (borda `line-control`) · atual (`aria-current="step"`, fundo `brand-primary-subtle`, borda `brand-primary`, número em `brand-fill`) · feito (✓ no lugar do número, fundo `surface-raised`) · conferir (legenda para o que veio do pacote importado).
- **Layout:** lista ordenada (`<ol>`); passos de largura igual, mínimo de 132 px, com rolagem horizontal em tablet. Altura mínima 48 px na trilha (`spacing-row`).
- **Acessibilidade:** `<nav aria-label>` na trilha; o estado vai em texto, não só em cor; foco visível; no fluxo, `aria-label` descreve as etapas.
- **Tokens:** `radius-md` (trilha) e `radius-pill` (fluxo), `text-detail`, `line-subtle`, `line-control`.

## 4. `PartnerBar`

Barra fixa sob o cabeçalho, em toda tela de um parceiro (RN-06). Só no console.

- **Conteúdo:** monograma neutro (32 px, `surface-raised`), nome (16/700), `Badge` de status (Ativo, Em implantação, Suspenso, Encerrado), "Versão ativa vN" ou "Sem versão publicada", rascunho aberto ("quem · quando") ou "Sem rascunho", subdomínio, e "Trocar parceiro" (só operador da Sinergia).
- **Comportamento:** `position: sticky` abaixo do cabeçalho; vira estática abaixo de 900 px de largura. Mostra `role="region"` com `aria-label="Parceiro em edição"`.
- **Estados:** com rascunho · sem rascunho · sem versão publicada · suspenso e encerrado (o `Badge` muda e a tela mostra `Alert` "Console só leitura").
- **Tokens:** fundo `bg-surface` sobre `bg-app`, borda inferior `line-subtle`, textos `content-primary` e `content-secondary`.
- **Na confirmação de publicar,** o nome do parceiro se repete no título e no botão ("Publicar em Banco Aurora").

## 5. `PreviewFrame`

Moldura da pré-visualização do parceiro, com a mesma lógica de desenho do portal (RN-17).

| Propriedade | Valores                                                                              |
| ----------- | ------------------------------------------------------------------------------------ |
| `canal`     | `desktop` (1200 × 640), `tablet` (900 × 620), `app` (celular 390 × 780, com entalhe) |
| `tema`      | `claro`, `escuro` (aplica os tokens do parceiro, não os do console)                  |
| `tela`      | `login`, `inicio`, `pix`, `institucional`, `aviso`                                   |
| `legenda`   | texto do `figcaption` ("Rascunho · Web desktop · Claro")                             |
| `comparar`  | mostra duas molduras lado a lado: "Publicado · vN" e "Rascunho"                      |

- **Escala:** a moldura mantém o tamanho lógico e é reduzida (nunca ampliada) para caber na coluna. Em comparação com `desktop`, a prévia ocupa a largura toda sob o editor.
- **Estados:** carregando (`Skeleton`) · pronta · erro ("Não foi possível montar a prévia", com "Tentar de novo") · sem versão publicada (a comparação fica desligada, com explicação).
- **Regras do tema:** no Claro o fundo é branco e o login é sempre branco (RN-18); no Escuro o fundo do login segue o escolhido (sólido, degradê ou imagem). O contraste AA vale dentro da prévia.
- **Acessibilidade:** `figure` + `figcaption`; o conteúdo da prévia é `inert` (não recebe foco nem cliques); o controle de canal, tema e tela fica fora dela, com `SegmentedControl` e `Select` rotulados.
- **Tokens:** os da marca do parceiro, escritos num escopo (`.ib-brand`); moldura em `line-subtle` e `radius-lg`.

## 6. `DiffBlock`

Mostra uma mudança do rascunho: título "Área · campo", selo `Badge sensivel` quando exige segunda pessoa, e duas caixas lado a lado "Antes (no ar)" e "Depois (rascunho)".

- **Valores de cor** aparecem com uma amostra de 14 px e o código (`#7b48d8`). Texto longo quebra a linha (`overflow-wrap: anywhere`).
- **Em telas estreitas** (< 900 px) as caixas empilham.
- **Estados:** com mudanças · sem mudanças (`EmptyState`: "O rascunho é igual ao que está no ar") · primeira publicação ("Antes: —").
- **Tokens:** caixas em `bg-surface`; a do "Depois" com borda `brand-primary`; `text-detail`.
- **Acessibilidade:** o par é uma lista; cada caixa tem rótulo visível ("Antes", "Depois"), nunca só a posição.

## 7. `Timeline`

Lista vertical de eventos: "publicada", "revertida", "aprovada", "rejeitada". Cada item tem data e hora, pessoa, e texto com o motivo.

- **Visual:** linha vertical `line-control` e um ponto `brand-fill` por item.
- **Acessibilidade:** `<ul>`; a data vem em `<time>`; o tipo do evento é texto, não só ícone.

## 8. `Badge` · variante `tone="sensivel"`

Selo "Sensível" com cadeado (12 px), contorno `line-control` e fundo transparente; texto `content-primary`. Dica ao passar o mouse: "Exige a aprovação de outra pessoa". Usado em itens da lista de mudanças, na tela de produtos, em domínio e em textos legais. Não pode ser só um ponto colorido.

## 9. `DataTable` · linha ativa

Propriedade nova `rowTone="active"` por linha: fundo `brand-primary-subtle`. No histórico de versões, a ativa também leva o `Badge` "Ativa". Nenhuma versão tem botão de apagar.

## 10. Tema Claro do console

O Monte seu banco (`.ib-tool`) é só Escuro. O console oferece Claro e Escuro, derivados da mesma cor da Sinergia Soft (`#3cc8c1`):

| Token                           | Escuro                   | Claro     |
| ------------------------------- | ------------------------ | --------- |
| `bg-app`                        | `#0b1220` (sólido)       | `#ffffff` |
| `bg-surface`                    | `rgb(255 255 255 / 5%)`  | `#f6f9f9` |
| `bg-surface-raised`             | `rgb(255 255 255 / 10%)` | `#ecf3f3` |
| `content-primary`               | `#ffffff`                | `#13201f` |
| `content-secondary`             | `rgb(255 255 255 / 75%)` | `#3d4f4e` |
| `content-muted`                 | `#9e9e9e`                | `#536564` |
| `brand-primary` (texto e linha) | `#3cc8c1`                | `#006f6a` |
| `brand-fill` (botão)            | `#3cc8c1`                | `#3cc8c1` |
| `content-on-brand`              | `#071f1e`                | `#071f1e` |
| `content-danger`                | `#f84b4b`                | `#c62828` |

O fundo do Escuro é sólido (`#0b1220`) e não o degradê da vitrine: o `content-muted` perde o AA sobre o fim do degradê. Confira todos os pares em `../prototipos/cms-admin/contraste.html`.

## 11. Feedback no tema Claro (variante dos tokens `feedback-*`)

Hoje as cores de feedback são iguais nos dois temas (`theme.css`). No Claro, `success` (2,6:1), `warning` (1,7:1) e `attention` (2,6:1) ficam abaixo dos 3:1 que um ponto, ícone ou borda precisa sobre o branco; `danger` (3,4:1) e `info` (3,5:1) passam. O texto que acompanha o ponto continua em `content-primary`, então o impacto é só visual. Proposta, usada no protótipo (o protótipo escurece também `danger` e `info`, só para os cinco terem o mesmo peso; manter o valor atual deles é aceitável):

| Token                | Escuro (atual) | Claro (proposto) |
| -------------------- | -------------- | ---------------- |
| `feedback-danger`    | `#f84b4b`      | `#c62828`        |
| `feedback-success`   | `#2eba2f`      | `#1f8a2e`        |
| `feedback-warning`   | `#e4c324`      | `#8a6d00`        |
| `feedback-attention` | `#e78a1b`      | `#b45309`        |
| `feedback-info`      | `#338de1`      | `#1f6fbf`        |

Regra que continua valendo: a cor nunca é a única pista; o selo sempre traz texto ("Ativo", "Aguardando revisão") e o aviso, um ícone e um título.
