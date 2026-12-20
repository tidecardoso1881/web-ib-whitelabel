# Design

Documentos do Design, escritos antes do desenvolvimento. Aqui não há código de produto.

## O que há nesta pasta

- [pix-app.md](pix-app.md): confirmação do protótipo do Pix no app. Por tela, o que vale, o que muda e o mapa de componentes.
- [checklist-visual-pix-app.md](checklist-visual-pix-app.md): checklist do QA para o Pix no app. Cobre estados, contraste AA nos dois temas, área de toque e foco.
- [design-system/](design-system/README.md): especificação dos componentes e tokens que faltam no Design System do app, com a ordem sugerida.
- [prototipos/pix-app/etapa-1-envio.html](prototipos/pix-app/etapa-1-envio.html): protótipo estático da etapa de envio, nos temas Claro e Escuro. Abra no navegador.

## Como ler

1. Comece por `pix-app.md`. Ele diz o que cada tela do Figma confirma e o que muda para a marca neutra.
2. Para um componente novo, abra a especificação em `design-system/`. Quem implementa é o front-mobile, num cartão próprio.
3. O QA usa `checklist-visual-pix-app.md` no teste da feature construída.

## Regras desta pasta

- Marca neutra e empresas inventadas. Nada da marca, do logo, das cores ou dos nomes do protótipo original.
- Nenhuma cor ou medida fora dos tokens. Quando falta token, ele é especificado em `design-system/app-tokens-pix.md`.
- Contraste AA nos dois temas.
