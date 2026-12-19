# Design System do app: especificações do Pix

Esta pasta guarda a especificação de cada componente e token que o Pix do app precisa e que ainda não existe em `apps/app/src/ui`. Quem escreve é o Design; quem implementa é o front-mobile (app) ou o dev do pacote `tema`, **cada um num cartão próprio**. O Design não escreve código de produto.

Cada arquivo tem o mesmo roteiro: para que serve, anatomia e medidas, variantes, estados (normal, foco, erro, desabilitado, carregando, vazio), tokens, acessibilidade e um exemplo de uso. As medidas são em dp, múltiplos de `u` = 4 dp. Cores só por token de `@ib/tema`.

## Índice

| Arquivo                                                          | Componente ou token                                 | Situação no app                         |
| ---------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------- |
| [app-tokens-pix.md](app-tokens-pix.md)                           | Medidas, cores novas, regras de tema, texto         | Parte existe; 3 cores e 9 medidas novas |
| [app-icone.md](app-icone.md)                                     | `Icone`                                             | Falta (hoje caracteres de texto)        |
| [app-barra-titulo.md](app-barra-titulo.md)                       | `BarraTitulo`                                       | Falta                                   |
| [app-cartao-atalho-variantes.md](app-cartao-atalho-variantes.md) | `CartaoAtalho` variantes `icone` e `opcao`          | Estende o que existe                    |
| [app-campo-busca.md](app-campo-busca.md)                         | `CampoBusca`                                        | Falta                                   |
| [app-campo-linha.md](app-campo-linha.md)                         | `Campo` variante `linha`, `CampoMoeda`, `CampoData` | Estende o que existe; 2 novos           |
| [app-cartao-chave.md](app-cartao-chave.md)                       | `CartaoChave`                                       | Falta                                   |
| [app-etiqueta.md](app-etiqueta.md)                               | `Etiqueta`                                          | Falta                                   |
| [app-aviso-informativo.md](app-aviso-informativo.md)             | `AvisoInformativo`                                  | Falta                                   |
| [app-interruptor.md](app-interruptor.md)                         | `Interruptor`                                       | Falta (hoje `Switch` nativo)            |
| [app-segmentado.md](app-segmentado.md)                           | `Segmentado`                                        | Falta                                   |
| [app-linhas-contato-e-opcao.md](app-linhas-contato-e-opcao.md)   | `LinhaContato` e `LinhaOpcao`                       | Faltam                                  |
| [app-cartao-navegacao.md](app-cartao-navegacao.md)               | `CartaoNavegacao`                                   | Falta (serve também à Home)             |
| [app-botao-inicio.md](app-botao-inicio.md)                       | `BotaoAtalhos` variante `inicio`                    | Estende o que existe                    |
| [app-grafico-fluxo.md](app-grafico-fluxo.md)                     | `GraficoFluxo`                                      | Falta (F6.A8)                           |
| [app-cartao-detalhes.md](app-cartao-detalhes.md)                 | `CartaoDetalhes`, `GrupoDetalhe`, `LinhaDetalhe`    | Falta (comprovante)                     |

O que já existe e serve ao Pix sem mudança: `BotaoPrimario`, `BotaoSecundario`, `ChipsPeriodo`, `CartaoResumo`, `BottomSheet`. A confirmação tela a tela está em [pix-app.md](../pix-app.md).

## Ordem sugerida para o dev

1. Tokens ([app-tokens-pix.md](app-tokens-pix.md)) e `Icone`: tudo depende deles.
2. Etapa 1 do Pix: `BarraTitulo`, `CartaoAtalho` variantes, `CampoBusca`, `Campo` `linha` (com `CampoMoeda`), `Etiqueta`, `LinhaContato`, `LinhaOpcao`, `AvisoInformativo`, `BotaoInicio`, `CartaoDetalhes`, `CartaoNavegacao`, `CartaoChave`.
3. Etapa 2: `CampoData` e `Segmentado` (copia e cola), `Interruptor` (quando a Q5 tiver resposta).
4. Etapa 3: `GraficoFluxo`.

As etapas são as do [roadmap](../../01-roadmap.md#pix-no-app-e6-canal-app).
