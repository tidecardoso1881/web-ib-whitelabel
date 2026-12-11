# Épicos da fase 4

13 épicos em 4 ondas. Cada épico tem um arquivo com objetivo, telas do Figma, features e histórias.

- **Onda 1** está detalhada: cada história tem critérios de aceite **Dado / Quando / Então**, que o Tide confere na tela, e uma spec técnica (SDD) em [`../sdd/`](../sdd/README.md).
- **Ondas 2 a 4** têm as features e as histórias; os critérios Dado/Quando/Então e as SDDs são escritos quando o épico começar, porque é aí que o Tide decide o detalhe.

Tamanho: **P** até 3 features, **M** de 4 a 6, **G** 7 ou mais.

| Onda | Épico                                                        | Tam. | Telas do Figma                                                                                    | Situação            |
| ---- | ------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------- | ------------------- |
| 1    | [E1 Monte seu banco](E01-monte-seu-banco.md)                 | M    | Sem tela no Figma; base na página `/tema`                                                         | Pronto para validar |
| 1    | [E2 Acesso](E02-acesso.md)                                   | M    | Login, Multicontas                                                                                | Pronto para validar |
| 1    | [E3 Estrutura do portal](E03-estrutura-do-portal.md)         | M    | Topo, menu e rodapé de todas as telas                                                             | Pronto para validar |
| 1    | [E4 Home e painel de widgets](E04-home-painel-de-widgets.md) | G    | Home, Home - Edição, Home - Widgets                                                               | Pronto para validar |
| 1    | [E13 Contato](E13-contato.md)                                | P    | Sem tela no Figma                                                                                 | Pronto para validar |
| 2    | [E5 Extrato e comprovantes](E05-extrato.md)                  | M    | Extrato e comprovantes                                                                            | Planejado           |
| 2    | [E6 PIX](E06-pix.md)                                         | G    | PIX - Painel, Transferir, Receber PIX, Chaves PIX, Extrato PIX                                    | Planejado           |
| 2    | [E7 Transferir e pagar](E07-transferir-e-pagar.md)           | G    | Transferências - Painel, Transferir, Pagar, Favorecidos, Planilhas                                | Planejado           |
| 3    | [E8 Cobrança](E08-cobranca.md)                               | G    | As 13 seções de cobrança                                                                          | Planejado           |
| 3    | [E9 Aprovações](E09-aprovacoes.md)                           | M    | Aprovações                                                                                        | Planejado           |
| 4    | [E10 Cartões](E10-cartoes.md)                                | M    | Cartão                                                                                            | Planejado           |
| 4    | [E11 Crédito](E11-credito.md)                                | G    | Crédito                                                                                           | Planejado           |
| 4    | [E12 Conta e configurações](E12-conta-e-configuracoes.md)    | G    | Limites, Acessos, Perfil, Dados, Segurança, Documentos, Notificações, Tarifas, Ajuda, Multicontas | Planejado           |

Ficam de fora por enquanto: o Chat (só esboço no Figma) e as seções marcadas como antigas ("OLD").

## Telas suportadas

Regra do Tide: cada tela funciona em **desktop** (1920, 1440, 1366 px) e **tablet** (a partir de 768 px), sem rolagem lateral. Abaixo de 768 px (celular, ou janela estreita ou com zoom alto) aparece o aviso de tela pequena (história H3.6) no lugar do portal. Cada checklist de validação confere desktop, tablet e o aviso.

## Personagens das histórias

- **Visitante:** quem está conhecendo a vitrine e pode contratar.
- **Usuário:** quem opera a conta da empresa no banco simulado.
- **Aprovador:** usuário com alçada para aprovar operações.
- **Comercial:** quem do time do Tide apresenta a vitrine ao vivo.
