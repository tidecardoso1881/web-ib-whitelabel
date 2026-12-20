# Épicos da fase 4

20 épicos: 13 do IB em 4 ondas (E1 a E13), mais E14 e E15 (acessos e CMS, em revisão) e os de plataforma e canais (E16 a E20). Cada épico tem um arquivo com objetivo, telas do Figma, features e histórias.

**A visão completa, com todos os épicos, features e histórias, o código, a situação e o PO de cada um, está no [índice do backlog](../backlog/indice.md).** O padrão de escrita (códigos, formato 3C, situações) está no [README do backlog](../backlog/README.md). Todo cartão de desenvolvimento aponta para uma história.

- **Onda 1** está detalhada: cada história tem critérios de aceite **Dado / Quando / Então**, que o Tide confere na tela, e uma spec técnica (SDD) em [`../sdd/`](../sdd/README.md).
- **Ondas 2 a 4** têm as features e as histórias; os critérios Dado/Quando/Então e as SDDs são escritos quando o épico começar, porque é aí que o Tide decide o detalhe.
- **E14** já tem as histórias no formato 3C (Cartão, Conversa e Confirmação, com critérios Dado/Quando/Então) e as regras de negócio RN-xx. As perguntas que dependem do Tide estão em [`../../02-decisoes.md`](../../02-decisoes.md); a SDD vem depois do cartão do arquiteto.

Tamanho: **P** até 3 features, **M** de 4 a 6, **G** 7 ou mais.

| Onda | Épico                                                        | Tam. | Telas do Figma                                                                                    | Situação            |
| ---- | ------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------- | ------------------- |
| 1    | [E1 Monte seu banco](E01-monte-seu-banco.md)                 | M    | Sem tela no Figma; base na página `/tema`                                                         | Pronto para validar |
| 1    | [E2 Acesso](E02-acesso.md)                                   | M    | Login, Multicontas                                                                                | Pronto para validar |
| 1    | [E3 Estrutura do portal](E03-estrutura-do-portal.md)         | M    | Topo, menu e rodapé de todas as telas                                                             | Pronto para validar |
| 1    | [E4 Home e painel de widgets](E04-home-painel-de-widgets.md) | G    | Home, Home - Edição, Home - Widgets                                                               | Pronto para validar |
| 1    | [E13 Contato](E13-contato.md)                                | P    | Sem tela no Figma                                                                                 | Pronto para validar |
| 2    | [E5 Extrato e comprovantes](E05-extrato.md)                  | M    | Extrato e comprovantes                                                                            | Planejado           |
| 2    | [E6 Pix](E06-pix.md)                                         | G    | PIX - Painel, Transferir, Receber PIX, Chaves PIX, Extrato PIX                                    | Em andamento        |
| 2    | [E7 Transferir e pagar](E07-transferir-e-pagar.md)           | G    | Transferências - Painel, Transferir, Pagar, Favorecidos, Planilhas                                | Planejado           |
| 3    | [E8 Cobrança](E08-cobranca.md)                               | G    | As 13 seções de cobrança                                                                          | Planejado           |
| 3    | [E9 Aprovações](E09-aprovacoes.md)                           | M    | Aprovações                                                                                        | Planejado           |
| 4    | [E10 Cartões](E10-cartoes.md)                                | M    | Cartão                                                                                            | Planejado           |
| 4    | [E11 Crédito](E11-credito.md)                                | G    | Crédito                                                                                           | Planejado           |
| 4    | [E12 Conta e configurações](E12-conta-e-configuracoes.md)    | G    | Limites, Acessos, Perfil, Dados, Segurança, Documentos, Notificações, Tarifas, Ajuda, Multicontas | Planejado           |
| —    | [E14 Acessos e multi-tenant](E14-acessos-e-multitenant.md)   | M    | Gestão de acessos (captura em andamento); telas novas serão do design                             | Em definição        |

### Acessos, plataforma e canais (E14 a E20)

Fora das ondas do IB: são transversais (valem para web, app e retaguarda). A coluna "PO" segue a divisão do [índice](../backlog/indice.md).

| Épico                                                                    | Tam. | PO       | Situação       | Onde está                                                                        |
| ------------------------------------------------------------------------ | ---- | -------- | -------------- | -------------------------------------------------------------------------------- |
| E14 Acessos e multi-tenant                                               | M    | PM       | em refinamento | [`E14-acessos-e-multitenant.md`](E14-acessos-e-multitenant.md)                   |
| E15 Administração do CMS                                                 | G    | PM       | em refinamento | [`E15-cms-administracao.md`](E15-cms-administracao.md)                           |
| [E16 App da conta PJ](E16-app-conta-pj.md)                               | G    | PO Conta | em refinamento | Um app por parceiro, código único; mesmo BFF do web                              |
| [E17 Core banking](E17-core-banking.md)                                  | G    | PM       | em refinamento | Histórias do ponto de vista de cliente, operador e parceiro; cada uma cita o SDD |
| [E18 BFF do IB (web e app)](E18-bff-do-ib.md)                            | M    | PM       | em refinamento | Um BFF só, um atributo de canal (SDD-B1)                                         |
| [E19 Retaguarda](E19-retaguarda.md)                                      | G    | PM       | em refinamento | As 10 áreas da retaguarda da Sinergia                                            |
| [E20 Vitrine Comercial e página institucional](E20-vitrine-comercial.md) | M    | PM       | em refinamento | BFF do Comercial (SDD-B2), institucional e apresentação ao vivo                  |

E14 e E15 **não são editados neste cartão** (estão em revisão do Tide); entram no [índice](../backlog/indice.md) com os títulos que têm hoje.

Ficam de fora por enquanto: o Chat (só esboço no Figma) e as seções marcadas como antigas ("OLD").

## Backlog de padrões do benchmark

Padrões da seção "Componentes e padrões que valem aprender" do estudo de IB PJ (`entregas/benchmark-ib-btg.html`). Viram componentes do catálogo `/componentes` quando o épico for feito. Já entraram: cabeçalho com trilha, faixa de atalhos, molde de lista PJ, comprovante em página e ocultar valores em tudo ([relatório](../../entregas/padroes-benchmark.html)).

| Padrão                                                                                          | Épico         |
| ----------------------------------------------------------------------------------------------- | ------------- |
| Organizar colunas (contador, arrastar, remover)                                                 | E5            |
| Extrato por dia (faixa do dia com o saldo do dia)                                               | E5            |
| Estado vazio com ação e link secundário                                                         | E5 em diante  |
| Formulário em seções, cartões-rádio, contador de caracteres                                     | E7            |
| Ajuda que explica a consequência                                                                | E7            |
| Revelação progressiva ("Selecionar um favorecido cadastrado ›")                                 | E7            |
| Cartões-resumo que filtram                                                                      | E9            |
| Etapas de status (rastreio)                                                                     | E10           |
| Busca como paleta de comandos (Ctrl+K)                                                          | E12           |
| Notificações por data, com origem e preferências                                                | E12           |
| Central de ajustes e tabela comparativa de planos                                               | E12           |
| Ativação por passos nas áreas "Em breve"; dica Ctrl+0 no aviso de zoom; fixar ou ocultar o menu | E3 (melhoria) |

## Telas suportadas

Regra do Tide: cada tela funciona em **desktop** (1920, 1440, 1366 px) e **tablet** (a partir de 768 px), sem rolagem lateral. Abaixo de 768 px (celular, ou janela estreita ou com zoom alto) aparece o aviso de tela pequena (história H3.6) no lugar do portal. Cada checklist de validação confere desktop, tablet e o aviso.

## Personagens das histórias

- **Visitante:** quem está conhecendo a vitrine e pode contratar.
- **Usuário:** quem opera a conta da empresa no banco simulado.
- **Aprovador:** usuário com alçada para aprovar operações.
- **Comercial:** quem do time do Tide apresenta a vitrine ao vivo.
- **Operador da Sinergia:** quem trabalha na retaguarda (E14).
- **Administrador da conta:** usuário que gerencia perfis e usuários da conta (E14).
- **Parceiro:** a empresa que contratou a Sinergia para virar banco (E14).
