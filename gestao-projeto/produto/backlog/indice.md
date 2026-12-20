# Índice do backlog: épico > feature > história

**Atualizado em 18/12/2026 pelo PM.** 20 épicos, 142 features e 198 histórias. Padrão, códigos e situações: [README do backlog](README.md). Cada épico tem o seu arquivo em [`../epicos/`](../epicos/README.md); quando o arquivo e este índice divergirem, **vale o arquivo do épico**.

**Como ler.** Linha em **negrito** é épico; linha em _itálico_ é feature; linha comum é história. Situação do épico e da feature é a menos adiantada das histórias abaixo dela. "PO" é quem escreve e mantém o épico: **PO Pagamentos** (cartão P64), **PO Conta** (cartão P65) ou **PM**.

**Situações:** planejado · em refinamento · pronto para dev · em dev · validado pelo Tide. Nenhuma história está "validada pelo Tide" ainda: o aceite do Tide é o próximo passo da onda 1.

**Avisos:**

- Onda 1 (E1 a E4, E13): código entregue, aguardando o aceite do Tide, por isso **em dev**.
- E5, E7, E8, E9 e E11 estão **planejado** porque os arquivos dos épicos ainda não têm critérios Dado/Quando/Então. Há código de várias dessas áreas nas branches (extrato, cobrança, aprovações, crédito, transferências): os POs conferem ao escrever os critérios (P64 e P65) e atualizam a situação.
- Códigos novos criados nesta rodada: F6.7 e F6.8 (Extrato Pix e Devolver Pix, que eram histórias sem feature) e F12.0 (Menu do usuário). E14 e E15 são do Tide em revisão e **não foram alterados**; aparecem aqui só no índice.
- Histórias do E19 que já existem em outros épicos (cadastro do parceiro e importação do pacote) aparecem na feature F19.8 como **ver** e não contam de novo.

## Resumo por épico

| Épico | Título                                   | Canal               | PO            | Situação       | Features | Histórias       |
| ----- | ---------------------------------------- | ------------------- | ------------- | -------------- | -------- | --------------- |
| E1    | Monte seu banco                          | vitrine             | PM            | em dev         | 5        | 6               |
| E2    | Acesso                                   | IB web              | PO Conta      | em dev         | 5        | 5               |
| E3    | Estrutura do portal                      | IB web              | PM            | em dev         | 7        | 6               |
| E4    | Home e painel de widgets                 | IB web              | PM            | em dev         | 8        | 9               |
| E5    | Extrato e comprovantes                   | IB web              | PO Pagamentos | planejado      | 6        | 6               |
| E6    | Pix                                      | IB web              | PO Pagamentos | em dev         | 8        | 8               |
| E7    | Transferir e pagar                       | IB web              | PO Pagamentos | planejado      | 7        | 7               |
| E8    | Cobrança                                 | IB web              | PO Pagamentos | planejado      | 11       | 11              |
| E9    | Aprovações                               | IB web              | PO Pagamentos | planejado      | 5        | 5               |
| E10   | Cartões                                  | IB web              | PO Conta      | em dev         | 5        | 5               |
| E11   | Crédito                                  | IB web              | PO Conta      | planejado      | 5        | 5               |
| E12   | Conta e configurações                    | IB web              | PO Conta      | planejado      | 11       | 11              |
| E13   | Contato                                  | vitrine             | PO Conta      | em dev         | 3        | 3               |
| E14   | Acessos e multi-tenant                   | IB, app, retaguarda | PM            | em refinamento | 6        | 16              |
| E15   | Administração do CMS                     | CMS, retaguarda     | PM            | em refinamento | 13       | 36              |
| E16   | App da conta PJ                          | app                 | PO Conta      | em refinamento | 8        | 13              |
| E17   | Core banking                             | core                | PM            | em refinamento | 8        | 14              |
| E18   | BFF do IB (web e app)                    | BFF                 | PM            | em refinamento | 5        | 11              |
| E19   | Retaguarda                               | retaguarda          | PM            | em refinamento | 13       | 15 (+11 vistas) |
| E20   | Vitrine Comercial e página institucional | vitrine             | PM            | em refinamento | 3        | 6               |

## Onda 1

### [E1 · Monte seu banco](../epicos/E01-monte-seu-banco.md) · PM · em dev

| Código | Título                                 | Situação | PO  |
| ------ | -------------------------------------- | -------- | --- |
| _F1.1_ | _Landing da vitrine_                   | em dev   | PM  |
| H1.1   | Entender a vitrine                     | em dev   | PM  |
| _F1.2_ | _Editor de identidade (nome, logo)_    | em dev   | PM  |
| H1.2   | Logo da minha empresa                  | em dev   | PM  |
| _F1.3_ | _Cores e fonte_                        | em dev   | PM  |
| H1.3   | Cores e fonte                          | em dev   | PM  |
| _F1.4_ | _Login e fundo_                        | em dev   | PM  |
| H1.4   | Login e fundo                          | em dev   | PM  |
| _F1.5_ | _Compartilhar e continuar_             | em dev   | PM  |
| H1.5   | Compartilhar o meu banco               | em dev   | PM  |
| H1.6   | Seguir para o banco e voltar ao editor | em dev   | PM  |

### [E2 · Acesso](../epicos/E02-acesso.md) · PO Conta · em dev

| Código | Título                   | Situação | PO       |
| ------ | ------------------------ | -------- | -------- |
| _F2.1_ | _Login nos 3 layouts_    | em dev   | PO Conta |
| H2.1   | Entrar no banco          | em dev   | PO Conta |
| _F2.2_ | _Confirmação por token_  | em dev   | PO Conta |
| H2.2   | Confirmar com token      | em dev   | PO Conta |
| _F2.3_ | _Escolha da conta_       | em dev   | PO Conta |
| H2.3   | Escolher a conta         | em dev   | PO Conta |
| _F2.4_ | _Esqueci a senha (demo)_ | em dev   | PO Conta |
| H2.4   | Esqueci a senha          | em dev   | PO Conta |
| _F2.5_ | _Sair_                   | em dev   | PO Conta |
| H2.5   | Sair                     | em dev   | PO Conta |

### [E3 · Estrutura do portal](../epicos/E03-estrutura-do-portal.md) · PM · em dev

| Código | Título                                  | Situação | PO  |
| ------ | --------------------------------------- | -------- | --- |
| _F3.1_ | _Topo com saldo e dados da conta_       | em dev   | PM  |
| H3.1   | Saber onde estou                        | em dev   | PM  |
| _F3.2_ | _Menu lateral e áreas "em breve"_       | em dev   | PM  |
| H3.2   | Navegar pelo menu                       | em dev   | PM  |
| _F3.3_ | _Ocultar valores_                       | em dev   | PM  |
| H3.3   | Esconder todos os valores               | em dev   | PM  |
| _F3.4_ | _Tema claro e escuro_                   | em dev   | PM  |
| H3.4   | Tema claro e escuro                     | em dev   | PM  |
| _F3.5_ | _Rodapé_                                | em dev   | PM  |
| H3.5   | Rodapé                                  | em dev   | PM  |
| _F3.6_ | _Quero o meu banco (atalho da vitrine)_ | em dev   | PM  |
| (E13)  | ver H13.1                               | em dev   | PM  |
| _F3.7_ | _Aviso de tela pequena_                 | em dev   | PM  |
| H3.6   | Aviso de tela pequena                   | em dev   | PM  |

### [E4 · Home e painel de widgets](../epicos/E04-home-painel-de-widgets.md) · PM · em dev

| Código | Título                      | Situação | PO  |
| ------ | --------------------------- | -------- | --- |
| _F4.1_ | _Widgets da Home_           | em dev   | PM  |
| H4.1   | Resumo da conta             | em dev   | PM  |
| H4.2   | Cartão da marca             | em dev   | PM  |
| _F4.2_ | _Modo "Organizar tela"_     | em dev   | PM  |
| H4.3   | Organizar a tela            | em dev   | PM  |
| _F4.3_ | _Mover cards_               | em dev   | PM  |
| H4.4   | Mover os cards              | em dev   | PM  |
| _F4.4_ | _Mudar o tamanho dos cards_ | em dev   | PM  |
| H4.5   | Mudar o tamanho dos cards   | em dev   | PM  |
| _F4.5_ | _Tirar e colocar widgets_   | em dev   | PM  |
| H4.6   | Tirar e colocar widgets     | em dev   | PM  |
| _F4.6_ | _Guardar o layout_          | em dev   | PM  |
| H4.7   | Guardar a minha Home        | em dev   | PM  |
| _F4.7_ | _Home em telas menores_     | em dev   | PM  |
| H4.8   | Home em telas menores       | em dev   | PM  |
| _F4.8_ | _Carregando e vazio_        | em dev   | PM  |
| H4.9   | Carregando e vazio          | em dev   | PM  |

### [E13 · Contato](../epicos/E13-contato.md) · PO Conta · em dev

| Código  | Título                               | Situação | PO       |
| ------- | ------------------------------------ | -------- | -------- |
| _F13.1_ | _Botão "Quero o meu banco"_          | em dev   | PO Conta |
| H13.1   | Pedir o meu banco a qualquer momento | em dev   | PO Conta |
| _F13.2_ | _Formulário de contato_              | em dev   | PO Conta |
| H13.2   | Deixar o meu contato                 | em dev   | PO Conta |
| _F13.3_ | _Confirmação e envio_                | em dev   | PO Conta |
| H13.3   | Saber que deu certo                  | em dev   | PO Conta |

## Onda 2

### [E5 · Extrato e comprovantes](../epicos/E05-extrato.md) · PO Pagamentos · planejado

| Código | Título                                     | Situação  | PO            |
| ------ | ------------------------------------------ | --------- | ------------- |
| _F5.1_ | _Últimas transações_                       | planejado | PO Pagamentos |
| H5.1   | Ver as movimentações do período            | planejado | PO Pagamentos |
| _F5.2_ | _Consolidado diário e mensal_              | planejado | PO Pagamentos |
| H5.2   | Ver totais por dia e por mês               | planejado | PO Pagamentos |
| _F5.3_ | _Recebidos, enviados e agendados_          | planejado | PO Pagamentos |
| H5.3   | Filtrar por tipo de movimentação           | planejado | PO Pagamentos |
| _F5.4_ | _Filtros e busca_                          | planejado | PO Pagamentos |
| H5.4   | Filtrar por período, tipo e valor e buscar | planejado | PO Pagamentos |
| _F5.5_ | _Comprovante_                              | planejado | PO Pagamentos |
| H5.5   | Abrir, baixar e compartilhar o comprovante | planejado | PO Pagamentos |
| _F5.6_ | _Exportar_                                 | planejado | PO Pagamentos |
| H5.6   | Exportar o extrato em PDF ou planilha      | planejado | PO Pagamentos |

### [E6 · Pix](../epicos/E06-pix.md) · PO Pagamentos · em dev

| Código | Título                                               | Situação | PO            |
| ------ | ---------------------------------------------------- | -------- | ------------- |
| _F6.1_ | _Tela inicial Pix_                                   | em dev   | PO Pagamentos |
| H6.1   | Tela inicial do Pix                                  | em dev   | PO Pagamentos |
| _F6.2_ | _Pagar com Pix_                                      | em dev   | PO Pagamentos |
| H6.2   | Pagar com Pix (chave, agência e conta, copia e cola) | em dev   | PO Pagamentos |
| _F6.3_ | _Ler QR Code_                                        | em dev   | PO Pagamentos |
| H6.10  | Ler QR Code                                          | em dev   | PO Pagamentos |
| _F6.4_ | _Cobrar com QR Code_                                 | em dev   | PO Pagamentos |
| H6.5   | Cobrar com QR Code                                   | em dev   | PO Pagamentos |
| _F6.5_ | _Minhas chaves_                                      | em dev   | PO Pagamentos |
| H6.6   | Minhas chaves                                        | em dev   | PO Pagamentos |
| _F6.6_ | _Pix agendado_                                       | em dev   | PO Pagamentos |
| H6.9   | Pix agendado                                         | em dev   | PO Pagamentos |
| _F6.7_ | _Extrato Pix_ (código novo)                          | em dev   | PO Pagamentos |
| H6.7   | Extrato Pix                                          | em dev   | PO Pagamentos |
| _F6.8_ | _Devolver Pix_ (código novo)                         | em dev   | PO Pagamentos |
| H6.8   | Devolver Pix                                         | em dev   | PO Pagamentos |

Os códigos H6.3 e H6.4 foram incorporados à H6.2 (decisão de 12/12/2026) e **não são reaproveitados**.

### [E7 · Transferir e pagar](../epicos/E07-transferir-e-pagar.md) · PO Pagamentos · planejado

| Código | Título                                               | Situação  | PO            |
| ------ | ---------------------------------------------------- | --------- | ------------- |
| _F7.1_ | _Painel de transferências e pagamentos_              | planejado | PO Pagamentos |
| H7.1   | Ver o que foi pago e o que está agendado             | planejado | PO Pagamentos |
| _F7.2_ | _TED_                                                | planejado | PO Pagamentos |
| H7.2   | Transferir para outro banco por TED                  | planejado | PO Pagamentos |
| _F7.3_ | _TEF_                                                | planejado | PO Pagamentos |
| H7.3   | Transferir entre contas do mesmo banco               | planejado | PO Pagamentos |
| _F7.4_ | _Pagar boleto_                                       | planejado | PO Pagamentos |
| H7.4   | Pagar pela linha digitável ou código de barras       | planejado | PO Pagamentos |
| _F7.5_ | _Convênios_                                          | planejado | PO Pagamentos |
| H7.5   | Pagar contas de consumo e tributos                   | planejado | PO Pagamentos |
| _F7.6_ | _Favorecidos_                                        | planejado | PO Pagamentos |
| H7.6   | Cadastrar e editar favorecidos                       | planejado | PO Pagamentos |
| _F7.7_ | _Transferir por planilha_                            | planejado | PO Pagamentos |
| H7.7   | Importar planilha de pagamentos e aprovar de uma vez | planejado | PO Pagamentos |

## Onda 3

### [E8 · Cobrança](../epicos/E08-cobranca.md) · PO Pagamentos · planejado

| Código  | Título                                                    | Situação  | PO            |
| ------- | --------------------------------------------------------- | --------- | ------------- |
| _F8.1_  | _Painel de cobrança_                                      | planejado | PO Pagamentos |
| H8.1    | Ver a carteira por cedente, pagadores e grupos            | planejado | PO Pagamentos |
| _F8.2_  | _Emissão de boleto_                                       | planejado | PO Pagamentos |
| H8.2    | Emitir boleto simples, parcelado ou recorrente            | planejado | PO Pagamentos |
| _F8.3_  | _Gestão de boletos_                                       | planejado | PO Pagamentos |
| H8.3    | Gerir boletos com ações em lote                           | planejado | PO Pagamentos |
| _F8.4_  | _Instruções e troca de cedente_                           | planejado | PO Pagamentos |
| H8.4    | Incluir instruções, protestar, negativar e trocar cedente | planejado | PO Pagamentos |
| _F8.5_  | _Emissão por planilha_                                    | planejado | PO Pagamentos |
| H8.5    | Emitir vários boletos de uma planilha                     | planejado | PO Pagamentos |
| _F8.6_  | _Pagadores e beneficiários_                               | planejado | PO Pagamentos |
| H8.6    | Cadastrar pagadores, grupos e beneficiários finais        | planejado | PO Pagamentos |
| _F8.7_  | _Link de pagamento_                                       | planejado | PO Pagamentos |
| H8.7    | Criar link de pagamento (boleto, Pix ou cartão)           | planejado | PO Pagamentos |
| _F8.8_  | _CNAB 240 e 400_                                          | planejado | PO Pagamentos |
| H8.8    | Importar remessas e baixar retornos e liquidações         | planejado | PO Pagamentos |
| _F8.9_  | _Perfis de cobrança_                                      | planejado | PO Pagamentos |
| H8.9    | Definir juros, multa, desconto e negativação padrão       | planejado | PO Pagamentos |
| _F8.10_ | _Réguas de comunicação_                                   | planejado | PO Pagamentos |
| H8.10   | Programar lembretes antes e depois do vencimento          | planejado | PO Pagamentos |
| _F8.11_ | _DDA_                                                     | planejado | PO Pagamentos |
| H8.11   | Ver e pagar os boletos emitidos contra a minha empresa    | planejado | PO Pagamentos |

### [E9 · Aprovações](../epicos/E09-aprovacoes.md) · PO Pagamentos · planejado

| Código | Título                                            | Situação  | PO            |
| ------ | ------------------------------------------------- | --------- | ------------- |
| _F9.1_ | _Pendências de transferências e pagamentos_       | planejado | PO Pagamentos |
| H9.1   | Aprovar ou reprovar o que espera a minha alçada   | planejado | PO Pagamentos |
| _F9.2_ | _Instruções de cobrança_                          | planejado | PO Pagamentos |
| H9.2   | Aprovar instruções incluídas pela equipe          | planejado | PO Pagamentos |
| _F9.3_ | _Troca de cedente_                                | planejado | PO Pagamentos |
| H9.3   | Aprovar envios e recebimentos de troca de cedente | planejado | PO Pagamentos |
| _F9.4_ | _Aprovar em lote com senha ou token_              | planejado | PO Pagamentos |
| H9.4   | Aprovar vários itens de uma vez                   | planejado | PO Pagamentos |
| _F9.5_ | _Histórico_                                       | planejado | PO Pagamentos |
| H9.5   | Ver quem aprovou o quê e quando                   | planejado | PO Pagamentos |

## Onda 4

### [E10 · Cartões](../epicos/E10-cartoes.md) · PO Conta · em dev

| Código  | Título                       | Situação | PO       |
| ------- | ---------------------------- | -------- | -------- |
| _F10.1_ | _Cartões da empresa_         | em dev   | PO Conta |
| H10.1   | Visão master dos cartões     | em dev   | PO Conta |
| _F10.2_ | _Cartão do operador_         | em dev   | PO Conta |
| H10.2   | Cartão e compras             | em dev   | PO Conta |
| _F10.3_ | _Bloquear e desbloquear_     | em dev   | PO Conta |
| H10.3   | Bloquear e desbloquear       | em dev   | PO Conta |
| _F10.4_ | _Cancelar_                   | em dev   | PO Conta |
| H10.4   | Cancelar (desejável)         | em dev   | PO Conta |
| _F10.5_ | _Limite do cartão_           | em dev   | PO Conta |
| H10.5   | Limite do cartão (desejável) | em dev   | PO Conta |

### [E11 · Crédito](../epicos/E11-credito.md) · PO Conta · planejado

| Código  | Título                                                               | Situação  | PO       |
| ------- | -------------------------------------------------------------------- | --------- | -------- |
| _F11.1_ | _Ofertas disponíveis_                                                | planejado | PO Conta |
| H11.1   | Ver as ofertas de crédito                                            | planejado | PO Conta |
| _F11.2_ | _Simulação_                                                          | planejado | PO Conta |
| H11.2   | Simular valor, prazo e parcelas                                      | planejado | PO Conta |
| _F11.3_ | _Contratação_                                                        | planejado | PO Conta |
| H11.3   | Contratar capital de giro, antecipação, hot money ou limite especial | planejado | PO Conta |
| _F11.4_ | _Assinaturas_                                                        | planejado | PO Conta |
| H11.4   | Definir a ordem dos assinantes e assinar                             | planejado | PO Conta |
| _F11.5_ | _Contratos ativos e liquidados_                                      | planejado | PO Conta |
| H11.5   | Acompanhar parcelas e contratos encerrados                           | planejado | PO Conta |

### [E12 · Conta e configurações](../epicos/E12-conta-e-configuracoes.md) · PO Conta · planejado

| Código   | Título                                | Situação  | PO       |
| -------- | ------------------------------------- | --------- | -------- |
| _F12.0_  | _Menu do usuário_ (código novo)       | em dev    | PO Conta |
| H12.0    | Menu do usuário                       | em dev    | PO Conta |
| _F12.1_  | _Limites transacionais_               | em dev    | PO Conta |
| H12.1    | Limites                               | em dev    | PO Conta |
| _F12.2_  | _Gestão de acessos_                   | em dev    | PO Conta |
| H12.2    | Gestão de acessos (evolui no E14)     | em dev    | PO Conta |
| _F12.3_  | _Perfil do usuário_                   | em dev    | PO Conta |
| H12.3    | Meu perfil                            | em dev    | PO Conta |
| _F12.4_  | _Dados cadastrais_                    | em dev    | PO Conta |
| H12.4    | Dados cadastrais                      | em dev    | PO Conta |
| _F12.5_  | _Segurança_                           | em dev    | PO Conta |
| H12.5    | Segurança                             | em dev    | PO Conta |
| _F12.6_  | _Gestão de documentos_                | planejado | PO Conta |
| H12.6    | Enviar e baixar documentos da empresa | planejado | PO Conta |
| _F12.7_  | _Notificações_                        | em dev    | PO Conta |
| H12.7    | Notificações                          | em dev    | PO Conta |
| _F12.8_  | _Tarifas_                             | em dev    | PO Conta |
| H12.8    | Tarifas                               | em dev    | PO Conta |
| _F12.9_  | _Ajuda e FAQ_                         | em dev    | PO Conta |
| H12.9    | Ajuda                                 | em dev    | PO Conta |
| _F12.10_ | _Visão multicontas_                   | em dev    | PO Conta |
| H12.10   | Multicontas                           | em dev    | PO Conta |

## Plataforma e acessos (escritos pelo PM)

### [E14 · Acessos e multi-tenant](../epicos/E14-acessos-e-multitenant.md) · PM · em refinamento

Arquivo em revisão na branch `docs/pm-e14-e15-decisoes`; **não editado neste cartão**.

| Código  | Título                                                     | Situação       | PO  |
| ------- | ---------------------------------------------------------- | -------------- | --- |
| _F14.1_ | _Hierarquia e cadastro de parceiros na retaguarda_         | em refinamento | PM  |
| H14.1   | Cadastrar e manter parceiros                               | em refinamento | PM  |
| H14.2   | Cadastrar empresas e contas dentro de um parceiro          | em refinamento | PM  |
| H14.3   | Isolar os dados de cada parceiro                           | em refinamento | PM  |
| _F14.2_ | _Subdomínio e marca por parceiro_                          | em refinamento | PM  |
| H14.4   | Entrar pelo subdomínio do parceiro                         | em refinamento | PM  |
| H14.5   | Endereço desconhecido ou parceiro suspenso                 | em refinamento | PM  |
| _F14.3_ | _Escolha de conta no login_                                | em refinamento | PM  |
| H14.6   | Escolher a conta ao entrar com um CPF de várias contas     | em refinamento | PM  |
| _F14.4_ | _Tipo de acesso e matriz de permissões por usuário_        | em refinamento | PM  |
| H14.7   | Definir a matriz de permissões do Operador                 | em refinamento | PM  |
| H14.8   | Dar o tipo de acesso ao usuário em cada conta              | em refinamento | PM  |
| H14.9   | Definir a alçada de valor                                  | em refinamento | PM  |
| _F14.5_ | _Menu, rotas e servidor obedecem à permissão_              | em refinamento | PM  |
| H14.10  | Esconder do menu o que a pessoa não pode ver               | em refinamento | PM  |
| H14.11  | Bloquear a rota e a operação sem permissão                 | em refinamento | PM  |
| H14.12  | A mesma regra no app                                       | em refinamento | PM  |
| H14.15  | Só Visualizar vê e não executa                             | em refinamento | PM  |
| H14.16  | Aprovar só com a permissão Aprovar                         | em refinamento | PM  |
| _F14.6_ | _Auditoria_                                                | em refinamento | PM  |
| H14.13  | Registrar mudanças de tipos de acesso, matrizes e usuários | em refinamento | PM  |
| H14.14  | Registrar o acesso da Sinergia aos dados do parceiro       | em refinamento | PM  |

### [E15 · Administração do CMS](../epicos/E15-cms-administracao.md) · PM · em refinamento

Arquivo em revisão na branch `docs/pm-e15-decisoes`; **não editado neste cartão**. Os "POs" que o próprio E15 cita (Plataforma, Retaguarda, Whitelabel) estão em espera ou são o PM; neste índice, tudo do E15 é do PM até a ativação deles.

| Código   | Título                                                      | Situação       | PO  |
| -------- | ----------------------------------------------------------- | -------------- | --- |
| _F15.1_  | _Acesso e navegação do console_                             | em refinamento | PM  |
| H15.1    | Entrar com segurança                                        | em refinamento | PM  |
| H15.2    | Achar o parceiro e saber onde estou                         | em refinamento | PM  |
| H15.3    | Visão geral e primeira configuração                         | em refinamento | PM  |
| _F15.2_  | _Onboarding do parceiro na Retaguarda_                      | em refinamento | PM  |
| H15.4    | Cadastrar o parceiro                                        | em refinamento | PM  |
| H15.5    | Manter dados e status                                       | em refinamento | PM  |
| H15.6    | Encerrar ou excluir o parceiro                              | em refinamento | PM  |
| _F15.3_  | _Pacote de configuração: gerar e enviar (Comercial)_        | em refinamento | PM  |
| H15.7    | Enviar o meu pedido com a minha marca                       | em refinamento | PM  |
| H15.8    | Gerar o pacote e mandar por e-mail                          | em refinamento | PM  |
| H15.9    | Caixa de e-mail simulada                                    | em refinamento | PM  |
| _F15.4_  | _Importar o pacote (Retaguarda)_                            | em refinamento | PM  |
| H15.10   | Importar e conferir                                         | em refinamento | PM  |
| H15.11   | Criar o parceiro e ligar a marca                            | em refinamento | PM  |
| H15.12   | Se o parceiro já existe                                     | em refinamento | PM  |
| _F15.5_  | _Marca_                                                     | em refinamento | PM  |
| H15.13   | Editar a marca                                              | em refinamento | PM  |
| H15.14   | Favicon, ícone e imagem de abertura do app                  | em refinamento | PM  |
| _F15.6_  | _Textos e conteúdos_                                        | em refinamento | PM  |
| H15.15   | Página institucional                                        | em refinamento | PM  |
| H15.16   | Avisos aos clientes                                         | em refinamento | PM  |
| H15.17   | Ajuda                                                       | em refinamento | PM  |
| H15.18   | Textos legais e contatos oficiais                           | em refinamento | PM  |
| _F15.7_  | _Produtos, funcionalidades e canais_                        | em refinamento | PM  |
| H15.19   | Liberar produtos e funcionalidades por parceiro             | em refinamento | PM  |
| H15.20   | O parceiro oculta o que não quer mostrar (suspensa pela D4) | em refinamento | PM  |
| H15.21   | Canais web e app                                            | em refinamento | PM  |
| _F15.8_  | _Domínio e subdomínio_                                      | em refinamento | PM  |
| H15.22   | Subdomínio do parceiro                                      | em refinamento | PM  |
| H15.23   | Domínio próprio                                             | em refinamento | PM  |
| _F15.9_  | _Rascunho e pré-visualização_                               | em refinamento | PM  |
| H15.24   | Trabalhar num rascunho                                      | em refinamento | PM  |
| H15.25   | Pré-visualizar web e app, Claro e Escuro                    | em refinamento | PM  |
| H15.26   | Verificação antes de enviar                                 | em refinamento | PM  |
| _F15.10_ | _Revisão, aprovação e publicação_                           | em refinamento | PM  |
| H15.27   | Pedir revisão                                               | em refinamento | PM  |
| H15.28   | Aprovar ou rejeitar                                         | em refinamento | PM  |
| H15.29   | Publicar                                                    | em refinamento | PM  |
| H15.30   | Agendar a publicação (fase 2)                               | em refinamento | PM  |
| _F15.11_ | _Versões, histórico e desfazer_                             | em refinamento | PM  |
| H15.31   | Histórico e comparação                                      | em refinamento | PM  |
| H15.32   | Desfazer                                                    | em refinamento | PM  |
| _F15.12_ | _Equipe, permissões e auditoria_                            | em refinamento | PM  |
| H15.33   | Convidar e gerir usuários (suspensa pela D4)                | em refinamento | PM  |
| H15.34   | Consultar a auditoria                                       | em refinamento | PM  |
| _F15.13_ | _Privacidade (LGPD) do pedido e do pacote_                  | em refinamento | PM  |
| H15.35   | Proteger o pedido                                           | em refinamento | PM  |
| H15.36   | Prazo e direitos do titular                                 | em refinamento | PM  |

## Canais e plataforma novos (E16 a E20)

### [E16 · App da conta PJ](../epicos/E16-app-conta-pj.md) · PO Conta · em refinamento

| Código  | Título                                                            | Situação       | PO       |
| ------- | ----------------------------------------------------------------- | -------------- | -------- |
| _F16.1_ | _Entrar e escolher a conta_                                       | em refinamento | PO Conta |
| H16.1   | Entrar no app com CPF, senha e token                              | em dev         | PO Conta |
| H16.2   | Escolher e trocar a conta no app                                  | em refinamento | PO Conta |
| _F16.2_ | _Início, saldo e extrato_                                         | em dev         | PO Conta |
| H16.3   | Ver saldo e extrato no celular                                    | em dev         | PO Conta |
| _F16.3_ | _Pix no celular_                                                  | em refinamento | PO Conta |
| H16.4   | Pagar Pix pelo celular (chave, copia e cola, QR Code pela câmera) | em dev         | PO Conta |
| H16.5   | Receber Pix: cobrar com QR Code e minhas chaves                   | em refinamento | PO Conta |
| _F16.4_ | _Transferir entre contas_                                         | em refinamento | PO Conta |
| H16.6   | Transferir entre contas do mesmo banco (TEF)                      | em refinamento | PO Conta |
| _F16.5_ | _Aprovar pelo celular_                                            | em refinamento | PO Conta |
| H16.7   | Aprovar ou reprovar uma operação pelo celular                     | em refinamento | PO Conta |
| _F16.6_ | _Segurança no aparelho_                                           | em refinamento | PO Conta |
| H16.8   | Entrar e confirmar com biometria                                  | em dev         | PO Conta |
| H16.9   | Sessão que expira e que a empresa pode encerrar                   | em refinamento | PO Conta |
| _F16.7_ | _Aparência e marca_                                               | em dev         | PO Conta |
| H16.10  | Tema claro e escuro e marca do parceiro                           | em dev         | PO Conta |
| _F16.8_ | _Distribuição e atualização_                                      | em refinamento | PO Conta |
| H16.11  | Abrir o app em modo demonstração                                  | em dev         | PO Conta |
| H16.12  | Instalar a versão de teste no celular                             | em dev         | PO Conta |
| H16.13  | Receber mudança pequena sem passar pela loja                      | em refinamento | PO Conta |

### [E17 · Core banking](../epicos/E17-core-banking.md) · PM · em refinamento

| Código  | Título                                                         | SDD    | Situação        | PO  |
| ------- | -------------------------------------------------------------- | ------ | --------------- | --- |
| _F17.1_ | _Saldo e movimentação confiáveis_                              | SDD-00 | pronto para dev | PM  |
| H17.1   | Ver o saldo certo depois de cada movimentação                  | SDD-00 | pronto para dev | PM  |
| H17.2   | Repetir o mesmo pedido não duplica a operação                  | SDD-00 | pronto para dev | PM  |
| H17.3   | Dois pedidos ao mesmo tempo não estouram o saldo               | SDD-00 | pronto para dev | PM  |
| _F17.2_ | _Rastro de tudo o que muda_                                    | SDD-00 | em refinamento  | PM  |
| H17.4   | Provar quem fez o quê                                          | SDD-00 | em refinamento  | PM  |
| _F17.3_ | _Regras do parceiro valem no core_                             | SDD-00 | pronto para dev | PM  |
| H17.5   | O limite que o parceiro definiu vale para todas as contas dele | SDD-00 | pronto para dev | PM  |
| _F17.4_ | _Parceiros, empresas e identidade_                             | SDD-01 | em refinamento  | PM  |
| H17.6   | Os clientes de um parceiro nunca aparecem para outro           | SDD-01 | em refinamento  | PM  |
| H17.7   | Uma identidade por pessoa, com vínculos por parceiro e conta   | SDD-01 | em refinamento  | PM  |
| H17.8   | Parceiro ou empresa suspensos não operam                       | SDD-01 | em refinamento  | PM  |
| _F17.5_ | _Permissão e alçada_                                           | SDD-02 | em refinamento  | PM  |
| H17.9   | Sem permissão, o core recusa                                   | SDD-02 | em refinamento  | PM  |
| H17.10  | Operação acima da alçada espera por quem pode aprovar          | SDD-02 | em refinamento  | PM  |
| _F17.6_ | _Situação da conta e extrato_                                  | SDD-03 | em refinamento  | PM  |
| H17.11  | A situação da conta diz o que ela pode fazer                   | SDD-03 | em refinamento  | PM  |
| H17.12  | Extrato certo, filtrável e sem lançamento repetido             | SDD-03 | em refinamento  | PM  |
| _F17.7_ | _Transferências e aprovações_                                  | SDD-04 | em refinamento  | PM  |
| H17.13  | Transferir agora, agendar e aprovar                            | SDD-04 | em refinamento  | PM  |
| _F17.8_ | _Pix_                                                          | SDD-05 | em refinamento  | PM  |
| H17.14  | Pix enviado, recebido e devolvido no core                      | SDD-05 | em refinamento  | PM  |

SDD-06 a SDD-10 (inclusive SDD-09 e SDD-10, cartões P56 e P57) ainda não têm história: o PM a escreve quando o tema de cada um estiver fechado com o arquiteto.

### [E18 · BFF do IB (web e app)](../epicos/E18-bff-do-ib.md) · PM · em refinamento

| Código  | Título                                                       | SDD    | Situação       | PO  |
| ------- | ------------------------------------------------------------ | ------ | -------------- | --- |
| _F18.1_ | _Entrar pelo parceiro certo_                                 | SDD-B1 | em refinamento | PM  |
| H18.1   | Abrir o endereço do meu banco e ver a marca certa            | SDD-B1 | em refinamento | PM  |
| H18.2   | Entrar com CPF, senha e token e manter a sessão segura       | SDD-B1 | em refinamento | PM  |
| H18.3   | Escolher e trocar a conta                                    | SDD-B1 | em refinamento | PM  |
| _F18.2_ | _Permissão em toda rota_                                     | SDD-B1 | em refinamento | PM  |
| H18.4   | Quem não tem permissão não executa, nem digitando o endereço | SDD-B1 | em refinamento | PM  |
| H18.5   | O menu é o mesmo no web e no app                             | SDD-B1 | em refinamento | PM  |
| _F18.3_ | _Mesma resposta no web e no app_                             | SDD-B1 | em refinamento | PM  |
| H18.6   | Uma resposta só para os dois canais                          | SDD-B1 | em refinamento | PM  |
| H18.7   | Valores certos na tela                                       | SDD-B1 | em refinamento | PM  |
| H18.8   | Erro que a pessoa entende                                    | SDD-B1 | em refinamento | PM  |
| H18.9   | Tela rápida, sem dado velho                                  | SDD-B1 | em refinamento | PM  |
| _F18.4_ | _Segurança e rastro do BFF_                                  | SDD-B1 | em refinamento | PM  |
| H18.10  | Rastro do que o BFF recusou ou bloqueou                      | SDD-B1 | em refinamento | PM  |
| _F18.5_ | _Troca do BFF simulado pelo novo_                            | SDD-B1 | em dev         | PM  |
| H18.11  | O banco continua funcionando enquanto o BFF muda             | SDD-B1 | em dev         | PM  |

### [E19 · Retaguarda](../epicos/E19-retaguarda.md) · PM · em refinamento

| Código   | Título                                                          | Situação       | PO  |
| -------- | --------------------------------------------------------------- | -------------- | --- |
| _F19.1_  | _Entrar e navegar_                                              | em refinamento | PM  |
| H19.1    | Entrar na retaguarda e trabalhar em abas                        | em refinamento | PM  |
| _F19.2_  | _Dashboard_                                                     | em refinamento | PM  |
| H19.2    | Ver o tamanho da operação e o que está parado                   | em refinamento | PM  |
| _F19.3_  | _Onboarding de empresa e conta_                                 | em refinamento | PM  |
| H19.3    | Abrir a empresa, a conta e os usuários iniciais de um parceiro  | em refinamento | PM  |
| _F19.4_  | _Ficha cadastral_                                               | em refinamento | PM  |
| H19.4    | Consultar e manter a ficha da empresa                           | em refinamento | PM  |
| _F19.5_  | _Gestão de contas_                                              | em refinamento | PM  |
| H19.5    | Achar contas, selecionar várias e gerir por tema                | em refinamento | PM  |
| _F19.6_  | _Operações de conta (existentes)_                               | em dev         | PM  |
| H19.6    | Ajustar o saldo de uma conta                                    | em dev         | PM  |
| H19.7    | Compensar boletos em aberto                                     | em dev         | PM  |
| _F19.7_  | _Usuários e acessos_                                            | em refinamento | PM  |
| H19.8    | Achar uma pessoa, ver os vínculos e resolver o acesso           | em refinamento | PM  |
| H19.9    | Trocar o Master de uma conta                                    | em refinamento | PM  |
| _F19.8_  | _Parametrizações e cadastro do parceiro_                        | em refinamento | PM  |
| H19.10   | Configurar quem aprova cada tipo de mudança                     | em refinamento | PM  |
| (E14)    | ver H14.1, H14.2, H14.3                                         | em refinamento | PM  |
| (E15)    | ver H15.4, H15.5, H15.6, H15.10, H15.11, H15.12, H15.35, H15.36 | em refinamento | PM  |
| _F19.9_  | _Painel de publicação dos apps_                                 | em refinamento | PM  |
| H19.11   | Acompanhar a publicação do app de cada parceiro nas lojas       | em refinamento | PM  |
| _F19.10_ | _Download_                                                      | em refinamento | PM  |
| H19.12   | Baixar o que a retaguarda gerou                                 | em refinamento | PM  |
| _F19.11_ | _Logs e auditoria_                                              | em refinamento | PM  |
| H19.13   | Auditar quem fez o quê, quando e de onde                        | em refinamento | PM  |
| _F19.12_ | _Solicitações gerais_                                           | em refinamento | PM  |
| H19.14   | Atender o que o cliente pediu no IB e depende da retaguarda     | em refinamento | PM  |
| _F19.13_ | _Ajuda_                                                         | em refinamento | PM  |
| H19.15   | Achar ajuda para operar a retaguarda                            | em refinamento | PM  |

### [E20 · Vitrine Comercial e página institucional](../epicos/E20-vitrine-comercial.md) · PM · em refinamento

| Código  | Título                                                      | SDD / Épico | Situação       | PO  |
| ------- | ----------------------------------------------------------- | ----------- | -------------- | --- |
| _F20.1_ | _Servidor da vitrine (BFF do Comercial)_                    | SDD-B2      | em refinamento | PM  |
| H20.1   | Guardar a minha marca e abrir o banco com ela               | SDD-B2      | em dev         | PM  |
| H20.2   | O pedido do visitante chega ao servidor com proteção        | SDD-B2      | em refinamento | PM  |
| _F20.2_ | _Página institucional_                                      | SDD-B2      | em refinamento | PM  |
| H20.3   | Ver a página institucional do banco de um parceiro e entrar | SDD-B2      | em refinamento | PM  |
| H20.4   | Ver a página da Sinergia e chegar ao "Monte seu banco"      | —           | em refinamento | PM  |
| _F20.3_ | _Apresentar ao vivo_                                        | —           | em dev         | PM  |
| H20.5   | Apresentar a vitrine numa reunião sem passar vergonha       | —           | em dev         | PM  |
| H20.6   | Mostrar o que é da versão completa com o cadeado            | —           | em dev         | PM  |
