# SDD · E4 Home e painel de widgets

Épico: [E4](../epicos/E04-home-painel-de-widgets.md) · Status: pronta para construir (depende de E3; D5 aprovada)

## Decisões técnicas do épico

- **Arrastar:** `@dnd-kit/core` + `@dnd-kit/sortable`. Tem sensor de teclado e de toque e avisos para leitor de tela prontos, o que cumpre H4.4 sem código próprio de acessibilidade. Alternativa avaliada: `react-grid-layout`, descartada por não ter teclado acessível.
- **Grade:** CSS grid de 3 colunas (`grid-template-columns: repeat(3, 1fr)`), linhas de altura fixa (token de altura de linha) e `grid-auto-flow: dense`, que encaixa os cards sem buracos. Cada card ocupa `w` colunas (1 a 3, D5 aprovada) e `h` linhas (1 a 3).
- **Modelo do layout:** lista ordenada; a posição vem da ordem + `dense`, não de coordenadas. Isso simplifica mover pelo teclado e o modo celular.

```ts
type WidgetId =
  | 'extrato'
  | 'pagar'
  | 'cobranca'
  | 'multicontas'
  | 'limites'
  | 'transferir'
  | 'pix'
  | 'aprovacoes'
  | 'banner-cartao'
interface WidgetPlacement {
  id: WidgetId
  w: 1 | 2 | 3
  h: 1 | 2 | 3
}
interface HomeLayout {
  version: 1
  items: WidgetPlacement[]
}
```

- **Registro de widgets:** `src/features/home/widgets/registry.ts` declara, por widget: nome, ícone, componente, tamanhos permitidos (`minH`, `maxH`, `maxW`) e tamanho padrão. O widget recebe `size: {w,h}` e decide o que mostrar em cada altura (pequena: resumo; média: lista do dia; grande: dois dias), como no Figma.
- **Guardar:** `localStorage` em `ib:home-layout:<brandId>:<userId>`, versão 1. Inválido ou de versão antiga → layout padrão.

## H4.1 · Resumo da conta

- **Arquivos:** `src/features/home/HomePage.tsx`, `widgets/*Widget.tsx` (8 widgets), `src/demo/conta.ts` (saldo, lançamentos, cobrança, limites, PIX, aprovações; o saldo do topo vem da mesma fonte).
- **Comportamento:** cada widget lê de `src/demo` com atraso simulado de 400 a 800 ms; filtros locais ("Últimos 7 dias") recalculam os números; a seta leva à rota da área ou a "Em breve" (E3).
- **Testes:** `home.test.tsx` · `H4.1-a widgets com dados coerentes`, `H4.1-b seta abre a área ou em breve`, `H4.1-c filtro muda os números`.

## H4.2 · Cartão da marca

- **Arquivos:** `widgets/BannerCartaoWidget.tsx` reaproveita `components/brand/BrandCard`.
- **Testes:** `H4.2-a banner usa logo e cor da marca` (troca a marca no teste e confere).

## H4.3 · Organizar a tela

- **Estado:** `useHomeLayout()` guarda `saved` (o que está gravado) e `draft` (o que está sendo mexido) e `editing: boolean`. Entrar copia `saved` para `draft`; Cancelar descarta `draft`.
- **UI:** botão lateral "Organizar tela" (Figma) alterna `editing`; em edição, cada card mostra a barra de controles (tamanho, mover, remover) e a página mostra Salvar, Cancelar, Adicionar widget e Resetar.
- **Sair sem salvar:** `useBlocker` do React Router abre o `ConfirmDialog` ("Salvar as mudanças da Home?").
- **Testes:** `H4.3-a controles só em edição`, `H4.3-b fora da edição nada se move`, `H4.3-c sair pergunta se salva`.

## H4.4 · Mover os cards

- **Implementação:** `DndContext` + `SortableContext` (estratégia `rectSortingStrategy`), alça de arrasto só no ícone de mover (`useSortable` com `setActivatorNodeRef`). Sensores: ponteiro (com distância mínima de 6 px), toque (atraso de 200 ms) e teclado (`sortableKeyboardCoordinates`).
- **Avisos:** `announcements` em português ("Card Extrato pego. Posição 2 de 8." / "Card Extrato solto na posição 4.").
- **Testes:** `H4.4-a arrastar muda a ordem` (simula com teclado, mais estável no jsdom), `H4.4-b encaixa sem sobrepor` (confere a ordem resultante), `H4.4-c teclado move e anuncia`.

## H4.5 · Mudar o tamanho

- **Altura:** os 3 tracinhos do Figma são um `RadioGroup` compacto ("Tamanho do card: pequeno, médio, grande"); respeita `minH`/`maxH` do registro.
- **Largura (D5):** alça na borda direita com `role="slider"` (`aria-valuemin=1`, `aria-valuemax=maxW`), setas do teclado mudam 1 coluna; arrastar encaixa em colunas inteiras.
- **Fluxo:** `dense` reacomoda os vizinhos; nenhuma lógica de colisão própria.
- **Testes:** `H4.5-a altura muda o conteúdo do widget`, `H4.5-b vizinhos se reacomodam`, `H4.5-c largura por teclado`, `H4.5-d limite mínimo respeitado`.

## H4.6 · Tirar e colocar

- **Remover:** X tira o item de `draft.items`; o widget volta à galeria.
- **Galeria:** `Sheet` lateral com a lista dos widgets fora da Home (miniatura estática + nome); escolher adiciona ao fim no tamanho padrão. Vazia → `EmptyState` "Todos os widgets já estão na sua Home".
- **Testes:** `H4.6-a remover leva à galeria`, `H4.6-b adicionar entra no fim`, `H4.6-c galeria vazia`.

## H4.7 · Guardar a Home

- **Salvar:** grava `draft` em `localStorage`, `saved = draft`, sai da edição, toast "Home salva".
- **Resetar:** `ConfirmDialog`; `draft = DEFAULT_LAYOUT` (ordem e tamanhos da tela "Home" do Figma).
- **Por usuário e marca:** a chave inclui `brandId` (hash do nome da marca) e `userId` (da sessão de demonstração do E2).
- **Testes:** `H4.7-a salvar persiste após recarregar`, `H4.7-b cancelar desfaz`, `H4.7-c voltar ao padrão`, `H4.7-d chaves separadas por marca e usuário`, `H4.7-e dado inválido cai no padrão`.

## H4.8 · Telas menores

- **Responsivo:** 3 colunas a partir de `lg`, 2 em `md`, 1 abaixo; `w` é limitado ao número de colunas disponíveis, sem alterar o que foi salvo.
- **Celular:** a estratégia vira `verticalListSortingStrategy`; mover = subir/descer.
- **Testes:** `H4.8-a largura limitada às colunas` (unidade da função de layout), `H4.8-b ordem mantida em 1 coluna`.

## H4.9 · Carregando e vazio

- **Carregando:** cada widget mostra `Skeleton` no próprio tamanho enquanto o dado chega; a página usa um único `SkeletonGroup`.
- **Vazio:** cada widget tem a versão vazia (Figma "Widget vazio") com `EmptyState size="compact"`.
- **Testes:** `H4.9-a esqueleto antes dos dados`, `H4.9-b widget vazio`, axe sem violações na página.

## Riscos

- `@dnd-kit` é dependência nova: passa pelo `npm audit` e pela checagem de tamanho do bundle.
- O jsdom não mede layout: testes de posição conferem a **ordem** e os `w/h`; a aparência é conferida no navegador e na validação do Tide.

## Notas da implementação (12/12/2026)

- Feito em `src/features/home/`: `layout.ts` (modelo, chave, validação), `useHomeLayout.ts`, `WidgetCard.tsx` (controles do modo organizar), `HomePage.tsx`, `widgets/` (9 cards e `registry.ts`).
- Grade: 3 colunas a partir de `xl` (1280px), não `lg`, porque o menu aberto ocupa espaço; 2 em `md`; 1 abaixo. Linhas de altura fixa (`auto-rows-32`) e `grid-flow-row-dense`.
- Mover em 1 coluna usa a mesma estratégia de grade (`rectSortingStrategy`): funciona para subir e descer, sem estratégia separada.
- Largura pelo mouse arrasta a borda direita e encaixa em colunas inteiras; pelo teclado, setas no controle (`role="slider"`).
- Testes em `home.test.tsx`: 12, um ou mais por história.
