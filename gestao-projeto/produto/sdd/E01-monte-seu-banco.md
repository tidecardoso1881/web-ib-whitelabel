# SDD · E1 Monte seu banco

Épico: [E1](../epicos/E01-monte-seu-banco.md) · Status: pronta para construir

## Base existente

`src/theme/brand/` já tem `schema.ts` (BrandConfig com zod, 3 layouts de login, fundos, fontes), `derive.ts` (cores OKLCH com contraste), `share.ts` (`encodeBrand`/`decodeBrand` no hash `#marca=`) e `storage.ts` (`saveBrand`/`loadBrand`). A página `/tema` (`src/features/theme-lab/`) é o ponto de partida do editor. Nada disso é reescrito; o épico monta a experiência por cima.

## Ajustes do Tide (11/12/2026)

- O editor começa na marca `neutralBrand` (`src/brands/index.ts`): preto, cinza e branco, sem logo, nome "Seu banco". Uma marca que o visitante já montou (`id: 'personalizada'`) é mantida; marcas prontas são trocadas pela neutra ao abrir o editor.
- `BrandPanel` com `showIdentity={false}` (sem marca pronta, nome e slogan) e `resetTo={neutralBrand}` no editor. A página `/tema` continua completa.
- Nome e slogan: backlog (H1.7).
- Painel na ordem Tema, Cores, Fundo, Importar logo (normal, negativo e símbolo), Importar imagem; o layout do login e a transparência do cartão ficam acima da prévia do Login; botão "Resetar" no topo volta ao neutro.
- Fundo: Cor sólida (1 cor) ou Degradê (Linear, Radial, Cônico, Diamante, Malha; Repetido saiu a pedido do Tide), sem Imagem; tipos em miniaturas; no Linear, alças arrastáveis definem os limites da transição (`background.stops`). Régua com cor inicial e final, direção em graus (linear, cônico, repetido) e 4 pontos na malha. `background.gradient`, `background.angle` e `background.colors` no schema; CSS em `src/theme/brand/background.ts`. Botão "Ver só o fundo" nas prévias. Cores do fundo saíram do grupo Cores.
- Tema claro: fundo sempre branco e cor secundária no texto (`deriveTokens`, modo light); o grupo Fundo mostra só um aviso. Login sempre branco (`.ib-brand-light`) com `login.cardOpacity` (40 a 100) para o cartão.
- Página do editor com a classe `.ib-neutral` (cores fixas em `theme.css`); as prévias usam `.ib-brand`, que o `brandCss` preenche com as cores da marca. Tema só Escuro e Claro.

## H1.1 · Entender a vitrine

- **Arquivos:** `src/features/vitrine/LandingPage.tsx` na rota `/` (o `HomePlaceholder` sai).
- **Comportamento:** título de uma frase, apoio curto, botão "Monte seu banco" → `/montar`; segue `prefers-color-scheme`.
- **Testes:** `vitrine.test.tsx` · `H1.1-a frase e botão`, `H1.1-b botão abre o editor com a marca de exemplo`, axe.

## H1.2 · Nome e logo

- **Arquivos:** `src/features/vitrine/editor/BrandEditor.tsx` (rota `/montar`, painel + pré-visualização), `IdentitySection.tsx` usando `TextField` e `FileDrop`.
- **Comportamento:** nome com limite do schema (40); logo PNG/JPG/SVG até 1 MB, lido como data URL; SVG com código embutido (`script`, `foreignObject`, eventos `on*`, `javascript:` ou `href` externo) é recusado com aviso (`svgSafety.ts`); erro mantém o logo anterior; sem logo → `BrandLogo` mostra o nome.
- **Testes:** `H1.2-a nome aparece na pré-visualização`, `H1.2-b logo válido substitui`, `H1.2-c tipo ou tamanho inválido avisa e mantém`, `H1.2-d sem logo mostra o nome`, `H1.2-e svg com código é recusado`.

## H1.3 · Cores e fonte

- **Arquivos:** `ColorSection.tsx` (seletor + campo hex), `FontSection.tsx` (`RadioGroup` com `brandFonts`).
- **Comportamento:** a cor passa por `derive.ts`; se o contraste original não chega a AA, o tom ajustado é usado e um `Alert` informa; "Resetar" aplica a marca Sinergia Soft.
- **Testes:** `H1.3-a cor muda as variáveis`, `H1.3-b cor de baixo contraste é ajustada e avisa`, `H1.3-c fonte muda o --font-brand`, `H1.3-d voltar ao padrão`.

## H1.4 · Login e fundo

- **Arquivos:** `LoginSection.tsx` (3 opções com miniatura) e `BackgroundSection.tsx`; a pré-visualização renderiza o `LoginScreen` do E2 em modo `preview` (sem enviar nada).
- **Testes:** `H1.4-a layout troca a pré-visualização`, `H1.4-b fundo degradê, sólido e imagem`.

## H1.5 · Compartilhar

- **Comportamento:** `encodeBrand` gera o hash; botão copia com `navigator.clipboard` e mostra toast "Link copiado"; ao abrir uma URL com `#marca=`, `decodeBrand` aplica a marca (já existe no `BrandProvider`). Logo ou imagem enviados que deixem o link acima de 8 KB são removidos pelo `shareableBrand` e o visitante é avisado (D4).
- **Testes:** `H1.5-a copia e confirma`, `H1.5-b link reabre a mesma marca`, `H1.5-c aviso quando o logo não vai junto`.

## H1.6 · Seguir e voltar

- **Comportamento:** "Ver meu banco" → `/entrar`; "Editar marca" no menu do avatar (E3) → `/montar`; a marca persiste via `saveBrand`.
- **Testes:** `H1.6-a ver meu banco abre o login com a marca`, `H1.6-b editar marca volta com o estado`, `H1.6-c marca persiste após recarregar`.

## Riscos

- Logo em data URL pesa no `localStorage` (limite ~5 MB): limite de 1 MB por imagem e aviso ao exceder.
- Cores: botão "Sugerir cores" lê, no navegador, as cores dominantes do logo (ou da imagem do login, se o logo for preto, branco ou cinza) e propõe 4 combinações (monocromática, análoga, complementar, tríade) já ajustadas ao contraste (principal 3:1 sobre o fundo escuro, secundária 4,5:1 sobre o branco); aplicar uma combinação também troca as cores do Fundo (início, fim e pontos da malha) por tons escuros dela. Sem logo, um aviso desce do alto da tela.
- Radial, Diamante e Cônico: mais sutis, com centro pequeno e passagem suave para a cor final (radial sempre círculo; cônico vira um feixe estreito que se apaga antes das bordas); a régua ajusta o "Tamanho do centro".
- Degradês suaves: todas as passagens usam paradas intermediárias misturadas em Oklab e espaçadas por uma curva suave (smoothstep), e as alças da régua ficam a pelo menos 20% uma da outra.
- Cor sólida e degradê: sugestões de fundo tiradas da paleta da marca (tons escuros da principal e da secundária em três profundidades, uma mistura das duas e um neutro), sempre longe das cores da marca. Antes entravam a complementar e a tríade, que fugiam da paleta (Tide, 12/12).
- Alerta quando o fundo fica igual ou muito parecido com a principal ou a secundária (distância em Oklab abaixo de 0,12), com o botão "Corrigir com uma cor que combine".
- Cor do texto (só no tema escuro): paleta de cores claras começando pelo branco (off-white e tons claros da principal e da secundária), só com as que têm contraste 4,5:1 no fundo atual. No tema claro o texto usa a secundária. O aviso de contraste da cor principal foi reescrito em linguagem clara.
- Degradê e malha: paleta de sugestões que combinam com as cores da marca, aplicada na cor inicial, na final ou no ponto escolhido.
- O espaço "Logo do seu banco" se ajusta ao texto em qualquer lugar.
