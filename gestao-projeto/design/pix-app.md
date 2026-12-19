# Pix no app: confirmação do protótipo e do Design System

**Design · 18/12/2026 · Cartão P30-DESIGN-PIX-APP · Épico [E06 · Pix no app](../produto/epicos/E06-pix.md#pix-no-app) · Para o PO de Transferências e Pagamentos e para o PM**

Este documento confirma as quatro telas do Pix no app contra o Design System do app e o `@ib/tema`, antes das histórias e do código. Para cada tela: o PNG de referência, o que vale, o que muda para a marca neutra e o mapa de componentes (existentes e faltantes). Os componentes e tokens que faltam estão especificados em [design-system/](design-system/README.md). O QA usa o [checklist visual](checklist-visual-pix-app.md). As telas que não têm PNG e eram do Design desenhar na etapa 1 estão no [protótipo HTML](prototipos/pix-app/etapa-1-envio.html).

## Resumo

- **As quatro telas valem como referência de layout, hierarquia e textos.** O que muda é a marca (logo, cor, empresa, nomes, CNPJ, dados), o texto do valor oculto e alguns detalhes de acessibilidade (área de toque de 32 dp, contraste de linhas e do estado desabilitado).
- **Faltam 18 componentes ou variantes no Design System do app** (3 estendem o que já existe) **e os tokens que eles pedem** (3 cores de estado em `@ib/tema` e 9 medidas). Tudo está especificado em 16 arquivos.
- **Três achados mudam o plano** (próxima seção): o app já existe em outras cópias do repositório; o Figma tem 43 frames do Pix e só 4 PNG exportados; os comprovantes já existem em PNG.
- **Dez perguntas** ao PO e ao PM, no fim.

## O que li e três achados

**Fontes:** os 4 PNG de `.figma-cache/app/pix/png/`; a árvore do Figma em `.figma-cache/app/pix/arquivo.json` (nomes de páginas e frames, sem textos); os PNG da Home, do Extrato e dos comprovantes; `packages/tema/src` (`deriveTokens`); `apps/app/src/ui` (só leitura); o E06, o roadmap e as decisões do PM.

### 1. O `apps/app` existe, só não está nesta base

O E06, o roadmap e a pergunta Q1 dizem que o `apps/app` não existe. Na base deste cartão isso é verdade, mas outras branches de trabalho já têm `apps/app`. Uma delas, que o Design leu, é um app Expo e já tem as telas do Pix (painel, transferir, por chave, por código, valor, comprovante) e a pasta `src/ui` com `BotaoPrimario`, `BotaoSecundario`, `BotaoAtalhos`, `BottomSheet`, `Cabecalho`, `Campo`, `CartaoAtalho`, `CartaoResumo`, `ChipsPeriodo` e `LinhaLista`. As demais não foram abertas.

**O que o Design fez com isso:** leu o `src/ui` dessa branch só para saber o que existe e o que falta no Design System. Não revisou as telas construídas (fora do escopo). **Quem decide:** o PM, para acertar a premissa do E06 e da Q1 (pergunta 1).

### 2. O Figma tem 43 frames do Pix e só 4 PNG

A árvore do Figma tem cinco páginas de Pix:

| Página                            | Frames |
| --------------------------------- | ------ |
| 1. Transferir                     | 7      |
| 2. Transferir via chave Pix       | 12     |
| 3. Transferir via dados bancários | 11     |
| 4. QR Code                        | 5      |
| 5. Copia e cola                   | 8      |

Foram exportados 4 PNG. **Eles não registram de qual frame saíram.** Pelos nomes, "Transferir" vem da página 1, "por chave" da 2 e "copia e cola" da 4 (o frame "Pix #transferencia #copia e cola"); "Painel Pix" não tem página com esse nome. Sobram pelo menos 39 frames sem PNG. O PM listou as páginas 3 e 4 como sem PNG; a 5 ("Copia e cola") não estava na lista. As páginas 2 e 5, com 12 e 8 frames, provavelmente têm valor, revisão e confirmação, que o PM disse não existir. O Design não pode chamar a API do Figma; o pedido de exportação é a pergunta 2, e os códigos dos frames estão no [apêndice](#apêndice-frames-do-figma-do-pix).

### 3. Os comprovantes já existem em PNG

O E06 diz que nenhuma tela mostra o comprovante. Existem dois: `comprovantes/png/Comprovante Pix.png` (tela cheia, com "Pix realizado com sucesso") e `extrato/png/Comprovante de transferencia (sheet).png` (folha de baixo do Extrato). Eles são a referência de F6.A4 e estão especificados em [app-cartao-detalhes.md](design-system/app-cartao-detalhes.md).

## Base visual comum às quatro telas

Todas começam pelo cabeçalho da conta e, logo abaixo, a barra de título; o botão **Início** flutua no rodapé.

| Elemento           | O que vale                                                                                                                      | O que muda                                                                                                                                                                                                  | Componente                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Cabeçalho da conta | Faixa de cor cheia com cantos de baixo arredondados (20 dp); empresa, agência e conta, saldo com olho; sino e avatar à direita. | Logo da marca do protótipo sai: entra o logo do CMS ou o `marca.name` em texto. Cor vem de `brand-fill`, texto de `content-on-brand`. Empresa, agência, conta, saldo e as iniciais do avatar são fictícios. | `Cabecalho` existe, **sem sino com contagem e sem avatar** (base do app; pergunta 10).        |
| Barra de título    | Voltar à esquerda, título e ícone centralizados, 20 dp.                                                                         | Cor do título: `content-primary` (no claro já vem da cor secundária da marca).                                                                                                                              | **Falta:** [BarraTitulo](design-system/app-barra-titulo.md).                                  |
| Botão Início       | Pílula fixa no rodapé com casa, "Início" e seta.                                                                                | Cor `brand-fill`; borda de `brand-primary` no tema escuro.                                                                                                                                                  | `BotaoAtalhos` existe como "Atalhos": [variante `inicio`](design-system/app-botao-inicio.md). |
| Margens e grade    | 20 dp nas laterais, blocos separados por 24 dp, tudo múltiplo de 4 dp.                                                          | Nada.                                                                                                                                                                                                       | `margem` e `u` existem.                                                                       |
| Ícones             | Traço fino, 24 dp.                                                                                                              | O app usa caracteres de texto no lugar de ícones; trocar por [Icone](design-system/app-icone.md).                                                                                                           | **Falta:** `Icone`.                                                                           |

## Mapa das telas

| Tela                                                      | PNG                                                                                          | Feature                 | Situação do protótipo                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------- |
| Painel Pix                                                | `1 Painel Pix.png`                                                                           | F6.A1, F6.A8, F6.A10    | Confirmado                                                                    |
| Transferir (escolha e contatos)                           | `2 Transferir escolha e contatos.png`                                                        | F6.A2                   | Confirmado                                                                    |
| Transferência Pix por chave                               | `3 Transferencia Pix por chave.png`                                                          | F6.A3                   | Confirmado                                                                    |
| Pix copia e cola                                          | `4 Pix QR code e copia e cola.png`                                                           | F6.A5                   | Confirmado, com dados de exemplo a trocar                                     |
| Valor, revisão, comprovante, estados                      | Não há (ver [protótipo HTML](prototipos/pix-app/etapa-1-envio.html) e os PNG de comprovante) | F6.A4                   | Desenhado pelo Design                                                         |
| Receber, Ler QR, Agendado, Minhas chaves, Agência e conta | Não há                                                                                       | F6.A6, A7, A9, A10, A11 | Não desenhado: etapas 2 a 4 (ver [Telas sem protótipo](#telas-sem-protótipo)) |

As telas foram exportadas em 390 e 402 dp de largura (2x). O Design usa **390 dp como largura de referência** e o checklist testa também 360 dp e 412 dp.

## 1. Painel Pix (`1 Painel Pix.png`)

**Features:** F6.A1 (painel), F6.A8 (gráfico), F6.A10 (cartões de chave). **Referência:** `.figma-cache/app/pix/png/1 Painel Pix.png`.

**Vale.** A ordem dos blocos: cabeçalho, barra de título "Pix", faixa de atalhos, "Enviar Pix" com busca, "Fluxo de caixa Pix", "Minhas chaves" com "Ir para Minhas chaves", "Resumo de transações", cartão "Aprovações", botão Início. Os textos ("Enviar Pix", "Buscar favorecido", "Últimos 7 dias", "Ir para Minhas chaves", "Pix recebidos, enviados e agendados"). Os dois blocos com chips de período independentes. O gráfico com duas linhas, eixo de dias, dia selecionado e totais.

**Muda.**

| O quê                            | No protótipo                                          | No app                                                                                                                             |
| -------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Marca, empresa, conta, saldo     | Marca do protótipo, empresa e valores reais-parecidos | Marca neutra do CMS; empresa fictícia da conta de demonstração (como "Atlas"); valores de dados fictícios do BFF.                  |
| Chaves                           | CNPJ, e-mail e celular do protótipo                   | Chaves fictícias do BFF, formatadas (`00.000.000/0001-00`, `(11) 90000-0000`). O CNPJ do protótipo não entra.                      |
| Valor oculto                     | `R$ *****` (cinco asteriscos)                         | `R$ ••••••` (seis pontos médios), lido como "valor oculto". Ver [tokens](design-system/app-tokens-pix.md#7-valor-oculto).          |
| Faixa de atalhos                 | Cinco atalhos visíveis, o último cortado              | Cartão só com ícone (60 dp), rótulo fora. Lista abaixo.                                                                            |
| Cores das duas linhas do gráfico | Azul-escuro e roxo                                    | `content-primary` (sólida) e `brand-strong` (tracejada), com pontos de formas diferentes.                                          |
| Aviso de aprovações              | Sem estado de zero                                    | "Nenhuma aprovação pendente na categoria Pix" (texto proposto, pergunta 6).                                                        |
| Resumo de transações             | Cartão cinza sem borda                                | `CartaoResumo` com borda, como na Home. Diferença aceita; se o PO preferir o protótipo, vira variante `preenchido` (`bg-surface`). |
| Botões de copiar e compartilhar  | Círculos de cerca de 40 dp                            | Mesmo desenho, com área de toque de 44 dp.                                                                                         |
| Botão "Ir para Minhas chaves"    | Altura de cerca de 40 dp                              | 44 dp (`alvo`).                                                                                                                    |

**Faixa de atalhos (F6.A1, item 4 do PM).** O PNG mostra, em ordem: **Enviar, Receber, Pix automático, Chaves e Limites** (o quinto, "Limit…", está cortado). Pode haver mais, pois a faixa rola; o PNG não mostra. Proposta de comportamento, igual à sugestão do PM para a Q6:

| Atalho         | Abre                                                    |
| -------------- | ------------------------------------------------------- |
| Enviar         | Transferir (F6.A2)                                      |
| Receber        | Receber Pix (F6.A6); "Em breve" até existir             |
| Pix automático | "Em breve" (é o Pix Automático do Bacen, outro produto) |
| Chaves         | Minhas chaves (F6.A10); "Em breve" até existir          |
| Limites        | "Em breve" até a área de Limites existir (E12)          |

**Mapa de componentes.**

| Bloco                       | Componente                                                                                       | Situação                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| Faixa de atalhos            | `FaixaAtalhos` + [`CartaoAtalho` variante `icone`](design-system/app-cartao-atalho-variantes.md) | Existe; variante nova                       |
| Título "Enviar Pix" + busca | `titulo` + [`CampoBusca`](design-system/app-campo-busca.md)                                      | Texto existe; busca falta                   |
| Chips de período            | `ChipsPeriodo`                                                                                   | Existe                                      |
| Fluxo de caixa              | [`GraficoFluxo`](design-system/app-grafico-fluxo.md)                                             | Falta (F6.A8, etapa 3)                      |
| Cartão de chave             | [`CartaoChave`](design-system/app-cartao-chave.md)                                               | Falta                                       |
| "Ir para Minhas chaves"     | `BotaoPrimario`                                                                                  | Existe                                      |
| Resumo de transações        | `CartaoResumo` + `LinhaLista` (opções `separador` e `compacta`)                                  | Existe; `LinhaLista` precisa de duas opções |
| Aprovações                  | [`CartaoNavegacao`](design-system/app-cartao-navegacao.md)                                       | Falta                                       |

**Estados a desenhar e conferir:** carregando (esqueleto dos blocos), erro de carregamento do painel (aviso com "Tentar de novo"), sem chave ("Você ainda não tem chave Pix"), período sem movimentos, valores ocultos, zero aprovações. Estão nas especificações de cada componente e no checklist.

## 2. Transferir (`2 Transferir escolha e contatos.png`)

**Feature:** F6.A2. **Referência:** `.figma-cache/app/pix/png/2 Transferir escolha e contatos.png`. A história é uma só para Pix, TEF e TED (E06 e E07).

**Vale.** Barra de título "Transferir" com ícone; busca "Favorecido (Nome, CPF/CNPJ, Chave Pix)"; a frase "Busque um favorecido cadastrado ou escolha o tipo de transferência para iniciar." (o protótipo esquece o "de"); três opções Pix, TEF e TED; "Contatos recorrentes" com aviso explicativo e dez contatos, cada um com nome, etiqueta do tipo e seta.

**Muda.**

| O quê                     | No protótipo                        | No app                                                                     |
| ------------------------- | ----------------------------------- | -------------------------------------------------------------------------- |
| Nomes dos contatos        | Dez pessoas e empresas do protótipo | Dez contatos fictícios do BFF (nenhum nome do protótipo entra).            |
| Texto de apoio            | "escolha o tipo transferência"      | "escolha o tipo de transferência." (falta o "de").                         |
| Aviso informativo         | Fundo azul claro                    | `bg-surface` com ícone `informacao` (marca neutra não puxa cor de estado). |
| Etiquetas Pix, TEF, TED   | Mesma cor nas três                  | Igual: texto diferencia, nunca a cor.                                      |
| Seta redonda              | Círculo de cerca de 36 dp           | 40 dp visuais; a linha inteira é o botão.                                  |
| Chave ou conta do contato | Não aparece                         | Não aparece até o PO decidir (o web mostra; pergunta 3).                   |

**Mapa de componentes.**

| Bloco                 | Componente                                                                                                  | Situação      |
| --------------------- | ----------------------------------------------------------------------------------------------------------- | ------------- |
| Busca                 | [`CampoBusca` variante `completa`](design-system/app-campo-busca.md)                                        | Falta         |
| Escolha Pix, TEF, TED | [`CartaoAtalho` variante `opcao`](design-system/app-cartao-atalho-variantes.md)                             | Variante nova |
| Aviso de contatos     | [`AvisoInformativo` variante `info`](design-system/app-aviso-informativo.md)                                | Falta         |
| Lista de contatos     | [`LinhaContato`](design-system/app-linhas-contato-e-opcao.md) + [`Etiqueta`](design-system/app-etiqueta.md) | Faltam        |

**Estados a desenhar e conferir:** lista carregando, sem contatos ("Você ainda não fez transferências."), busca sem resultado ("Nenhum favorecido encontrado."), erro de busca, teclado aberto sobre a busca, nome muito longo em 2 linhas.

## 3. Transferência Pix por chave (`3 Transferencia Pix por chave.png`)

**Feature:** F6.A3. **Referência:** `.figma-cache/app/pix/png/3 Transferencia Pix por chave.png`.

**Vale.** Título "Transferência Pix"; campo "Chave Pix" (placeholder "CPF/CNPJ, celular, e-mail ou aleatória"); "Nome/razão social (Opcional)"; interruptor "Salvar como favorecido"; botão "Continuar", desabilitado com o formulário vazio; bloco "Você também pode usar" com Pix copia e cola, Ler QR Code e Agência e conta, separados por linha pontilhada. Saldo oculto no cabeçalho.

**Muda.**

| O quê                      | No protótipo                   | No app                                                                                                                                                     |
| -------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Campos                     | Só linha inferior, cinza claro | Linha de 1 dp em `detalhe` (4,5:1); foco 2 dp em `line-focus`; erro 2 dp em `content-danger` com ícone e texto.                                            |
| "(Opcional)"               | Com maiúscula                  | "(opcional)", em minúscula, texto fixo.                                                                                                                    |
| Botão desabilitado         | Cinza claro com texto cinza    | Mesmo desenho (`bg-app-end` e `detalhe`). Estado desabilitado não exige AA, mas o motivo aparece: o campo da chave mostra a ajuda "Informe uma chave Pix". |
| Interruptor                | Cinza, com contorno            | [`Interruptor`](design-system/app-interruptor.md): ligado em `brand-primary`. Fora da primeira entrega enquanto a Q5 estiver sem resposta.                 |
| Ícones redondos das opções | Azul-escuro                    | `brand-fill` com ícone `content-on-brand`; no escuro, borda `brand-primary`.                                                                               |
| Linhas pontilhadas         | Cinza claro                    | `line-subtle` (decorativas).                                                                                                                               |

**Mapa de componentes.**

| Bloco                  | Componente                                                                 | Situação                     |
| ---------------------- | -------------------------------------------------------------------------- | ---------------------------- |
| Campos Chave e Nome    | [`Campo` variante `linha`](design-system/app-campo-linha.md)               | Falta a variante             |
| Salvar como favorecido | [`Interruptor`](design-system/app-interruptor.md)                          | Falta (hoje `Switch` nativo) |
| Continuar              | `BotaoPrimario` (desabilitado)                                             | Existe                       |
| Você também pode usar  | `tituloTela` + [`LinhaOpcao`](design-system/app-linhas-contato-e-opcao.md) | Falta                        |

**Estados a desenhar e conferir:** formulário vazio (Continuar desabilitado), chave em validação, chave inválida ("Chave Pix inválida"), chave válida (Continuar ativo), erro de consulta da chave, interruptor ligado.

## 4. Pix copia e cola (`4 Pix QR code e copia e cola.png`)

**Feature:** F6.A5 (e F6.A7 por reaproveitar a tela). **Referência:** `.figma-cache/app/pix/png/4 Pix QR code e copia e cola.png`. **Trava:** Q3 (Pix com vencimento) e Q2 (confirmação).

**Vale.** Título "Transferência Pix"; "Código QR code" com o código em várias linhas; dados somente de leitura (Beneficiário, Data de vencimento, Valor do título, Multa, Juros de mora, Abatimento, Valor a pagar); "Pagar quando" com as opções "Escolher data" e "No vencimento"; campo de data com calendário; campo "Valor"; "Continuar".

**Muda.**

| O quê                 | No protótipo                                                               | No app                                                                                                                                              |
| --------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código de exemplo     | Código com nome de empresa e cidade reais                                  | Código fictício de demonstração, com beneficiário e cidade inventados.                                                                              |
| Beneficiário          | Empresa do protótipo                                                       | Empresa fictícia (como "Ateliê Verde").                                                                                                             |
| Números do exemplo    | Título R$ 1.235,00, multa, juros e abatimento zerados, a pagar R$ 1.000,00 | Números que fecham. Sugestão: título R$ 1.250,00, multa R$ 0,00, juros R$ 0,00, abatimento R$ 50,00, a pagar R$ 1.200,00 (conta: 1.250,00 − 50,00). |
| Opções "Pagar quando" | Dois botões de 32 dp                                                       | [`Segmentado`](design-system/app-segmentado.md) de 44 dp.                                                                                           |
| Valor                 | Campo com linha, logo abaixo de "Valor a pagar" (que é só leitura)         | `CampoMoeda`. Editável só se o Tide decidir (Q3, item d); senão somente leitura.                                                                    |
| Data                  | Campo com calendário                                                       | `CampoData`: abre o seletor do sistema; de hoje até o vencimento.                                                                                   |

**Item 3 do PM (exemplo do copia e cola).** O exemplo do protótipo não fecha: 1.235,00 menos nada é diferente de 1.000,00. O Design trata como **dado de exemplo mal fechado**, não como regra. O campo "Valor" tem o desenho de campo editável (linha inferior), diferente dos dados de leitura acima dele; por isso a leitura provável do protótipo é "editável". Isso é regra do Tide (Q3) e nenhum PNG responde. O Design especificou os dois estados e a escolha é do PO.

**Mapa de componentes.**

| Bloco                             | Componente                                                       | Situação                             |
| --------------------------------- | ---------------------------------------------------------------- | ------------------------------------ |
| Código QR code (várias linhas)    | [`Campo` `linha`](design-system/app-campo-linha.md), `multiline` | Falta a variante                     |
| Dados do título (somente leitura) | `LinhaLista` sem seta e sem separador                            | Existe; precisa da opção `separador` |
| Pagar quando                      | [`Segmentado`](design-system/app-segmentado.md)                  | Falta                                |
| Data                              | [`CampoData`](design-system/app-campo-linha.md#campodata)        | Falta                                |
| Valor                             | [`CampoMoeda`](design-system/app-campo-linha.md#campomoeda)      | Falta                                |
| Continuar                         | `BotaoPrimario`                                                  | Existe                               |

**Estados a desenhar e conferir:** código vazio, código inválido ("Código Pix inválido"), código válido com valor fixo, vencimento já passado, data fora do intervalo, valor acima do saldo ou do limite, "No vencimento" selecionado (o campo de data some).

## Telas sem protótipo

**Valor e mensagem, revisão, comprovante e estados de erro e vazio (F6.A4, item 2 do PM):** desenhados no [protótipo HTML da etapa 1](prototipos/pix-app/etapa-1-envio.html), nos temas Claro e Escuro, em celular e computador. O comprovante parte do PNG que já existe. **A revisão é provisória:** a Q2 (como o app confirma o envio: senha e token, biometria ou senha do aparelho) não tem resposta; o protótipo mostra a revisão e um espaço marcado "Confirmação: aguardando a Q2".

**Não desenhadas agora** (o PM chama quando a etapa 1 estiver validada): Receber Pix (F6.A6), Ler QR Code com a câmera (F6.A7), Pix agendado (F6.A9), Minhas chaves e seus cadastros (F6.A10), Agência e conta (F6.A11). Para cada uma o Design já tem os componentes (por exemplo, `CartaoChave` e `Etiqueta` servem a Minhas chaves) e precisa dos PNG das páginas 3 e 5 do Figma para não redesenhar o que já existe.

## Os sete pontos que o PM pediu ao Design

| #   | Pedido do PM                    | Resposta                                                                                                                                                                   |
| --- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Telas que faltam no cache       | Faltam as páginas 3 e 5 inteiras e a maior parte das 1, 2 e 4; pelo menos 39 dos 43 frames não têm PNG. Lista no [apêndice](#apêndice-frames-do-figma-do-pix). Pergunta 2. |
| 2   | Telas a desenhar para a etapa 1 | Feito no [protótipo HTML](prototipos/pix-app/etapa-1-envio.html). Confirmação aguarda a Q2.                                                                                |
| 3   | Exemplo do copia e cola         | Dado de exemplo que não fecha; sugestão de números que fecham acima. Se "Valor" é editável é a Q3.                                                                         |
| 4   | Faixa de atalhos                | Cinco atalhos visíveis (Enviar, Receber, Pix automático, Chaves, Limites); os demais, se existirem, estão fora do PNG. Tabela acima.                                       |
| 5   | Componentes do app              | Seção abaixo (existentes, faltantes e estados), com as 16 especificações em [design-system/](design-system/README.md).                                                     |
| 6   | Temas e marca                   | Próxima seção.                                                                                                                                                             |
| 7   | Texto do valor oculto           | `R$ ••••••`, não `R$ *****` nem `R$ •••`. Motivos em [tokens](design-system/app-tokens-pix.md#7-valor-oculto).                                                             |

## Componentes: o que existe, o que falta e em que estado

**Existentes usados:** `BotaoPrimario`, `BotaoSecundario`, `ChipsPeriodo`, `CartaoResumo`, `LinhaLista`, `Campo`, `FaixaAtalhos`, `CartaoAtalho` (variante `cartao`), `BotaoAtalhos` (variante `atalhos`), `BottomSheet`, `Cabecalho`, `useTema`, `valorMonetario`.

**Especificados agora** (arquivos em [design-system/](design-system/README.md)): `Icone`, `BarraTitulo`, `CartaoAtalho` variantes `icone` e `opcao`, `CampoBusca`, `Campo` variante `linha`, `CampoMoeda`, `CampoData`, `CartaoChave`, `Etiqueta`, `AvisoInformativo`, `Interruptor`, `Segmentado`, `LinhaContato`, `LinhaOpcao`, `CartaoNavegacao`, `BotaoAtalhos` variante `inicio`, `GraficoFluxo`, `CartaoDetalhes` (com `GrupoDetalhe` e `LinhaDetalhe`) e os tokens de [app-tokens-pix.md](design-system/app-tokens-pix.md).

**Ajustes pequenos em componentes que existem** (não pedem arquivo próprio):

| Componente      | Ajuste                                                                                                                              |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `LinhaLista`    | Opção `separador` (padrão ligado) e `compacta` (48 dp) para o Resumo de transações e os dados do copia e cola.                      |
| `BotaoPrimario` | Estado `ocupado` com indicador de 20 dp no lugar do texto (hoje só desabilita). Desabilitado: `bg-app-end` com hairline, como já é. |
| `ChipsPeriodo`  | Nenhum. Rótulo acessível "Últimos N dias" já existe e a área de toque é de 44 dp.                                                   |
| `Cabecalho`     | Sino com contagem e avatar (base do app; pergunta 10).                                                                              |

**Estados por componente** (✓ especificado, n/a não se aplica):

| Componente                                 | Normal | Foco       | Erro             | Desabilitado     | Carregando    | Vazio              |
| ------------------------------------------ | ------ | ---------- | ---------------- | ---------------- | ------------- | ------------------ |
| `CartaoAtalho` (todas as variantes)        | ✓      | ✓          | n/a              | n/a ("Em breve") | n/a           | n/a                |
| `CampoBusca`                               | ✓      | ✓          | ✓                | n/a              | ✓             | ✓ (sem resultado)  |
| `Campo` `linha`, `CampoMoeda`, `CampoData` | ✓      | ✓          | ✓                | ✓                | ✓ (validando) | n/a                |
| `BotaoPrimario`                            | ✓      | ✓          | n/a              | ✓                | ✓ (ocupado)   | n/a                |
| `Segmentado`                               | ✓      | ✓          | n/a              | ✓                | n/a           | n/a                |
| `Interruptor`                              | ✓      | ✓          | n/a              | ✓                | n/a           | n/a                |
| `Etiqueta`                                 | ✓      | n/a        | n/a              | n/a              | n/a           | n/a                |
| `AvisoInformativo`                         | ✓      | ✓ (ação)   | ✓ (variante)     | n/a              | n/a           | n/a                |
| `CartaoChave`                              | ✓      | ✓          | ✓                | n/a              | ✓             | ✓ (sem chave)      |
| `LinhaContato`                             | ✓      | ✓          | ✓                | n/a              | ✓             | ✓                  |
| `LinhaOpcao`                               | ✓      | ✓          | n/a              | ✓                | n/a           | n/a                |
| `CartaoNavegacao`                          | ✓      | ✓          | ✓                | n/a              | ✓             | ✓ (zero)           |
| `GraficoFluxo`                             | ✓      | ✓          | ✓                | n/a              | ✓             | ✓                  |
| `BotaoInicio`                              | ✓      | ✓          | n/a              | n/a              | n/a           | n/a                |
| `BarraTitulo`                              | ✓      | ✓          | n/a              | n/a              | n/a           | n/a                |
| `CartaoDetalhes`                           | ✓      | ✓ (copiar) | ✓ (compartilhar) | n/a              | ✓             | ✓ (sem comentário) |

## Temas Escuro e Claro e marca (item 6 do PM)

Os PNG mostram só o tema claro com a marca do protótipo. Para os dois temas e a marca do CMS:

1. **Nenhuma cor é do protótipo.** Toda cor é um token de `@ib/tema` (`deriveTokens`), de modo que o mesmo desenho vale para qualquer banco. A marca neutra do app (`#181818`) é o caso de teste principal; o QA repete com uma marca colorida.
2. **Tema escuro nunca foi desenhado no Figma.** O Design o deriva dos tokens e o mostra no [protótipo HTML](prototipos/pix-app/etapa-1-envio.html). As regras que mudam do claro para o escuro (sombra vira borda, `brand-fill` ganha borda de `brand-primary`, `content-danger` só sobre `bg-app`) estão em [tokens](design-system/app-tokens-pix.md#5-regras-de-tema-que-os-componentes-seguem).
3. **Contraste AA:** a tabela da marca neutra está em [tokens](design-system/app-tokens-pix.md#8-contrastes-da-marca-neutra-do-app). Um par não cumpre: `content-danger` sobre `bg-app-end` no tema escuro (cerca de 3,9:1). A regra é não usá-lo ali.
4. **Cabeçalho e botão Início no escuro:** com a marca neutra a faixa e a pílula ficam `#181818` sobre `#121212` e somem; a borda de `brand-primary` resolve.
5. **Sem logo cadastrado:** o cabeçalho e o rodapé do comprovante mostram o nome da marca em texto.

## Perguntas ao PO e ao PM

1. **PM:** o `apps/app` existe em sete cópias de trabalho (ao menos o `package.json`), uma delas com as telas do Pix já construídas. A premissa do E06 e da Q1 ("o app não existe") precisa ser acertada: qual é a base oficial e o que fazer com o que já foi construído?
2. **PM:** pode pedir a exportação dos 39 frames do Figma que faltam (códigos no apêndice)? Sem eles, valor, confirmação, agência e conta e copia e cola completo ficam como desenho próprio do Design, e podem divergir do Figma.
3. **PO:** na lista de contatos recorrentes, o app mostra só o nome e a etiqueta (protótipo) ou também a chave, ou agência e conta (como no web)?
4. **PO:** no gráfico, qual é o dia selecionado ao abrir? O protótipo mostra o primeiro dia; o Design recomenda o último (hoje).
5. **PO:** com "Ocultar valores" ligado, o comprovante mostra o valor na tela? E o texto compartilhado leva o valor real ou os pontos?
6. **PO:** com zero aprovações pendentes, o cartão de Aprovações aparece? O Design propôs "Nenhuma aprovação pendente na categoria Pix".
7. **PO (Q3):** o campo "Valor" do copia e cola é editável? Os dois estados estão especificados.
8. **PO:** a mensagem opcional do Pix tem limite de caracteres? O protótipo não mostra o campo; o HTML mostra o campo sem contador, à espera da regra.
9. **PO (Q5):** "Salvar como favorecido" fica fora da primeira entrega? O desenho do `Interruptor` já existe.
10. **PM:** o cabeçalho do app do protótipo tem sino com contagem e avatar, que o `Cabecalho` do app não tem. É da base do app (Home) ou do Pix?

## Apêndice: frames do Figma do Pix

Códigos dos frames da árvore `.figma-cache/app/pix/arquivo.json`, por página. Todos se chamam "Pix", salvo onde indicado. Para exportar: PNG em 2x.

| Página                                          | Frames                                                                                                                                         |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Transferir (`1:208`)                         | 2063:12498, 2063:12534, 2063:12595, 2063:12617, 2063:12647, 2063:12685, 2063:12723                                                             |
| 2. Transferir via chave Pix (`2039:691`)        | 2068:21271, 2068:21567, 2068:21672, 2068:21969, 2068:22074, 2068:22110, 2068:22146, 2068:22220, 2068:22294, 2068:22379, 2068:22485, 2068:22586 |
| 3. Transferir via dados bancários (`2055:3595`) | 2068:24532, 2068:24568, 2068:24604, 2068:24639, 2068:24674, 2068:24748, 2068:24822, 2068:24919, 2068:25037, 2068:25138, 2068:25434             |
| 4. QR Code (`2057:6681`)                        | 2068:27303, 2068:27324, 2068:27368, 2068:27397, 2072:2494 ("Pix #transferencia #copia e cola")                                                 |
| 5. Copia e cola (`2065:14688`)                  | 2068:27918, 2068:27948, 2068:27978, 2068:28017, 2068:28313, 2068:28418, 2068:28439, 2068:28481                                                 |

## Apêndice: medidas lidas nos PNG

Aproximadas (PNG em 2x, divididos por 2). Servem de conferência; o valor que vale é o das especificações.

| O quê                                    | Medida lida                      | No app                                      |
| ---------------------------------------- | -------------------------------- | ------------------------------------------- |
| Largura do quadro                        | 390 a 402 dp                     | Referência 390 dp                           |
| Margem lateral                           | 20 dp                            | `margem` (20 dp)                            |
| Cabeçalho, cantos de baixo               | 20 dp                            | `margem`                                    |
| Cartão de atalho do painel               | 60 × 60 dp, passo de 87 dp       | 60 dp, passo 88 dp                          |
| Cartão de opção (Pix, TEF, TED)          | 105 × 90 dp, espaço de 24 dp     | 88 dp de altura, espaço 24 dp               |
| Chip de período                          | 32 dp de altura                  | Área de toque de 44 dp (já é)               |
| Cartão de chave                          | 64 dp de altura, espaço de 16 dp | 64 dp, 16 dp                                |
| Círculos de copiar e compartilhar        | 40 dp                            | 40 dp visuais, 44 dp de toque               |
| Linha de contato                         | 75 dp                            | 76 dp                                       |
| Etiqueta de tipo                         | 22 dp de altura, raio 4 dp       | 24 dp, raio 4 dp                            |
| Botão de ação                            | 40 dp                            | 44 dp                                       |
| Opções "Pagar quando"                    | 32 dp                            | 44 dp                                       |
| Linha das opções "Você também pode usar" | 80 dp, círculo de 40 dp          | 80 dp, 40 dp                                |
| Botão Início                             | 113 × 63 dp                      | 104 × 64 dp (mínimo, cresce com o conteúdo) |
