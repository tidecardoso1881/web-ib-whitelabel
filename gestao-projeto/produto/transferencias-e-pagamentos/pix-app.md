# Pix no app · histórias do PO de Transferências e Pagamentos

**Área:** transferencias-e-pagamentos · **Épico:** [E06 · Pix no app](../epicos/E06-pix.md#pix-no-app) · **Canal:** app (React Native, `apps/app`) · **Escrito em:** 18/12/2026 · **Situação:** entregue ao PM para validar (o dev só recebe depois)

Referências: [roadmap do Pix no app](../../01-roadmap.md#pix-no-app-e6-canal-app) · [decisões e perguntas](../../02-decisoes.md) · [contrato do Pix](../pix-contrato.md) · protótipos em `.figma-cache/app/pix/png/`.

## Escopo desta entrega

O PM pediu as etapas 1 e 2 (F6.A1 a F6.A7). Com a resposta do Tide à Q7 (o gráfico do fluxo de caixa já está sendo feito), **F6.A8 entra agora**. F6.A9 a F6.A11 ficam de fora: o PM as chama depois de validar a etapa 1.

Formato: código da feature, nome, história, tela de referência (PNG em `.figma-cache/app/pix/png/`) e situação do protótipo.

- **F6.A1 · Painel Pix.** História H6.A1. Tela `1 Painel Pix`. Protótipo recebido.
- **F6.A2 · Transferir (escolha e contatos).** História H6.A2. Tela `2 Transferir escolha e contatos`. Protótipo recebido.
- **F6.A3 · Enviar Pix por chave.** História H6.A3. Tela `3 Transferencia Pix por chave`. Protótipo recebido.
- **F6.A4 · Valor, confirmação e comprovante.** História H6.A4. Nenhuma tela. Sem protótipo.
- **F6.A5 · Pix copia e cola.** História H6.A5. Tela `4 Pix QR code e copia e cola`. Protótipo parcial.
- **F6.A6 · Receber Pix (cobrar com QR Code).** História H6.A6. Nenhuma tela (atalho Receber do painel). Sem protótipo.
- **F6.A7 · Ler QR Code com a câmera.** História H6.A7. Figma "4. QR Code", sem PNG no cache.
- **F6.A8 · Fluxo de caixa Pix.** História H6.A8. Tela `1 Painel Pix` (bloco Fluxo de caixa). Protótipo recebido.

**Fora desta entrega:** F6.A9 Pix agendado, F6.A10 Minhas chaves (gestão), F6.A11 Enviar Pix por agência e conta (o PM chama). Pix por aproximação e MED (fora do pedido). Extrato Pix, Devolver Pix, Enviar por planilha, Favorecidos cadastrados e Organizar atalhos (sem protótipo, Q6).

## Decisões do Tide (18/12) que valem para tudo

- **Q1.** O app já existe e usa o BFF, com dados simulados onde o BFF ainda não tem. O dev não espera. _Pesa em:_ RN-14 e nos cartões.
- **Q2.** Confirmação do envio por biometria do aparelho; senha de 6 dígitos mais token quando não há biometria cadastrada ou ela falha. _Pesa em:_ RN-09 a RN-13 e H6.A4.
- **Q3.** Sem vencimento por enquanto: só código com valor fixo, igual ao web. _Pesa em:_ H6.A5 e RN-36 a RN-39.
- **Q4.** Períodos de 7, 15, 30 e 60 dias, como o protótipo. _Pesa em:_ RN-19, RN-49, H6.A1 e H6.A8.
- **Q5.** "Salvar como favorecido" fica fora da primeira versão. _Pesa em:_ H6.A3 e RN-29.
- **Q6.** Pix automático e Limites "Em breve"; Aprovações abre a área quando o app tiver uma; o resto fica fora até haver protótipo. _Pesa em:_ RN-17, RN-21 e RN-23.
- **Q7.** O gráfico de linhas do fluxo de caixa já está sendo feito agora (pedido do Tide). _Pesa em:_ H6.A8.

## Como ler

- **Tela de referência e canal** vêm no bloco "Feature" de cada história. Todas são do canal **app**.
- Cada regra de negócio termina com a origem: **igual ao web** (H6.x do [E06](../epicos/E06-pix.md) ou comportamento do IB), **muda no app**, **novo no app** ou **hipótese**.
- **Hipótese** é o que eu propus e não está no web, no protótipo nem numa resposta do Tide. Cada uma tem pergunta em "Perguntas em aberto" (Q8 em diante) e nenhuma deve virar código sem validação do PM.
- Os critérios usam os códigos `H6.A1-a`, `H6.A1-b`, … para os testes. Cada critério diz entre parênteses se é caminho feliz, erro, vazio, sem permissão ou acessibilidade.
- Nomes de pessoas e empresas são inventados (veja "Dados de exemplo"). Nada da marca nem dos nomes do protótipo.

## Features e histórias

### H6.A1 · Painel Pix (F6.A1)

**Feature.** Entrada do Pix no app: atalhos, busca de favorecido, fluxo de caixa (H6.A8), chaves, resumo das transações e aprovações pendentes da categoria Pix. **Valor:** quem opera a conta chega em um toque ao que mais faz (enviar e receber) e vê como o Pix anda. **Épico:** E06 (web: H6.1). **Canal:** app. **Tela:** `1 Painel Pix`.

**Cartão.** Como **usuário da empresa**, quero **ver o resumo do Pix e chegar rápido a enviar, receber e às minhas chaves**, para **acompanhar e movimentar o Pix pelo celular sem procurar**.

**Conversa.**

- **Contexto.** O web já tem a tela inicial do Pix (H6.1). O painel do app é mais enxuto: não tem o bloco "Limites disponíveis" nem "Organizar atalhos", e traz períodos de 7, 15, 30 e 60 dias (Q4). O cabeçalho (empresa, agência, conta, saldo com o olho, sino) e o botão Início fixo são da base do app (RN-01), não desta história.
- **Decisões.** Faixa de atalhos na ordem do protótipo: Enviar, Receber, Pix automático, Chaves, Limites (o protótipo corta a faixa; o Design lista o resto). Pix automático e Limites abrem "Em breve" (Q6). Aprovações abre a área quando o app tiver uma. O gráfico é a história H6.A8: até ela ser entregue o painel não mostra o bloco, sem deixar espaço vazio.
- **Em aberto.** Para onde vai o atalho Enviar (proponho Transferir, H6.A2, que é a "porta de entrada do envio" do roadmap). O que "Pix agendados" conta quando o período muda (Q10). Quem só tem Visualizar vê o painel sem os botões de ação (RN-04, pela matriz de permissões).
- **Fora.** Limites disponíveis, Extrato Pix, Devolver, planilha, favorecidos, Organizar atalhos, Pix automático (produto do Bacen, diferente do Pix agendado). "Ir para Minhas chaves" e o atalho Chaves abrem "Em breve" até F6.A10.

**Confirmação.** Regras: RN-01 a RN-04, RN-14 a RN-23.

- **a.** _Caminho feliz._ **Dado** que estou no app com perfil Operador, **quando** abro o Pix, **então** vejo o título "Pix" com o botão voltar, a faixa de atalhos, "Enviar Pix" com a busca, "Minhas chaves", "Resumo de transações" e o cartão "Aprovações", nessa ordem, e o botão Início fixo no rodapé.
- **b.** _Caminho feliz._ **Dado** a faixa de atalhos, **quando** rolo para a direita, **então** alcanço todos (Enviar, Receber, Pix automático, Chaves, Limites); **quando** toco em Enviar, abre Transferir; em Receber, abre Receber Pix; em Pix automático, Chaves ou Limites, vejo "Em breve nesta demonstração." sem erro e posso voltar.
- **c.** _Caminho feliz._ **Dado** que digito 2 ou mais caracteres na busca, **quando** existe contato com esse nome, CPF/CNPJ ou chave Pix (sem diferenciar acento nem maiúscula), **então** vejo até 5 contatos abaixo do campo e, ao tocar num deles, abre Enviar Pix por chave já com o contato.
- **d.** _Vazio._ **Dado** que digito 2 ou mais caracteres sem nenhum contato correspondente, **quando** a busca termina, **então** vejo "Nenhum favorecido encontrado. Envie pela chave Pix."; com menos de 2 caracteres não vejo lista nem erro.
- **e.** _Caminho feliz._ **Dado** o "Resumo de transações", **quando** escolho Últimos 7, 15, 30 ou 60 dias, **então** as três linhas ("N Pix recebidos", "N Pix enviados", "N Pix agendados") mostram quantidade e valor do período; o padrão é 7 dias.
- **f.** _Caminho feliz._ **Dado** que tenho chaves ativas, **quando** olho "Minhas chaves", **então** vejo cada uma com o tipo e o valor; **quando** toco em copiar, vejo "Chave copiada" e a chave vai para a área de transferência; **quando** toco em compartilhar, abre a folha de compartilhamento do sistema com "Chave Pix de Atlas Logística Ltda. (CNPJ): 11.222.333/0001-81".
- **g.** _Vazio._ **Dado** que não tenho chave ativa (ou só tenho chave em portabilidade), **quando** olho "Minhas chaves", **então** vejo "Você ainda não tem chave Pix" e "Cadastre uma chave para receber Pix.", sem botão de copiar.
- **h.** _Caminho feliz._ **Dado** que há 4 aprovações pendentes na categoria Pix, **quando** olho o cartão, **então** leio "Você tem 4 aprovações pendentes na categoria Pix."; **quando** toco nele, abre a área Aprovações (ou "Em breve nesta demonstração." se o app ainda não a tiver).
- **i.** _Caminho feliz._ **Dado** que o olho do cabeçalho está fechado (Ocultar valores), **quando** abro o painel, **então** saldo, resumo e fluxo mostram `R$ *****`; ao abrir o olho, os valores voltam.
- **j.** _Caminho feliz._ **Dado** que enviei um Pix, **quando** volto ao painel (ou puxo a tela para atualizar), **então** o resumo, o fluxo e as chaves já refletem a mudança.
- **k.** _Erro._ **Dado** que o painel não carrega, **quando** o serviço falha, **então** vejo "Não foi possível carregar agora." e o botão "Tentar de novo"; sem internet vejo "Sem conexão. Conecte-se à internet e tente de novo."; se só um bloco falha, os outros continuam e o bloco com problema mostra o botão.
- **l.** _Sem permissão._ **Dado** um Operador com só Visualizar (V) na linha Transacional, **quando** abro o painel, **então** vejo o fluxo, o resumo, as chaves, a busca e o cartão de Aprovações (só a contagem), mas os atalhos Enviar e Receber ficam **ocultos** e, na busca, o contato aparece sem abrir o envio; **dado** um Operador sem V em Transacional, **quando** procuro o Pix, **então** ele não aparece no app (atalho, cartão, busca nem aviso) e, por link direto, vejo "Você não tem acesso a esta tela. Fale com o Master da conta."
- **m.** _Acessibilidade._ **Dado** um leitor de tela (VoiceOver ou TalkBack), **quando** percorro o painel, **então** cada bloco tem título, os botões têm nome ("Copiar chave CNPJ", "Compartilhar chave CNPJ", "Enviar") e os períodos formam um grupo de escolha única que diz qual está selecionado; a lista da busca anuncia "2 favorecidos encontrados"; os atalhos fora da tela são alcançados deslizando, sem depender de gesto de rolagem.
- **n.** _Acessibilidade._ **Dado** os temas Escuro e Claro e a fonte do sistema ampliada até 200%, **quando** uso o painel, **então** o contraste é AA, nada fica cortado, o foco é visível e cada alvo de toque tem pelo menos 44 × 44 pt; com Ocultar valores ligado o leitor diz "valor oculto".

### H6.A2 · Transferir: escolha e contatos (F6.A2)

**Feature.** Tela única de "Transferir" do app: busca de favorecido, escolha do tipo (Pix, TEF ou TED) e "Contatos recorrentes". **Valor:** porta de entrada do envio; quem manda para o mesmo contato toda semana chega nele em um toque. **Épico:** E06 (web: H6.1-c e H6.1-d) e E07 (TEF e TED). **Canal:** app. **Tela:** `2 Transferir escolha e contatos`.

**Cartão.** Como **usuário da empresa**, quero **buscar um favorecido ou escolher o tipo de transferência e ver os contatos para quem mais transfiro**, para **começar um envio sem digitar tudo de novo**.

**Conversa.**

- **Contexto.** Esta é a **história única** da tela Transferir: serve ao Pix (E06) e a TEF e TED (E07). O E06 detalha só o caminho Pix; **o E07 deve apontar para esta história** quando chegar ao app (pedido ao PM, "Perguntas em aberto").
- **Decisões.** Contatos recorrentes: até 10, os mais frequentes primeiro, como no web. A busca também procura pela chave Pix (o web só procura por nome e documento; **muda no app**, vem do protótipo). Tocar em Pix leva a H6.A3.
- **Em aberto.** TEF e TED ainda não têm história no app: proponho "Em breve nesta demonstração." até o E07 (Q13). O contrato de contatos só tem Pix, então a etiqueta TEF e TED do protótipo não tem dado hoje. Contato só com agência e conta, sem chave: proponho "Em breve" até F6.A11 (Q13).
- **Fora.** Cadastro e edição de favorecidos (E07, F7.6), TEF e TED de ponta a ponta.

**Confirmação.** Regras: RN-01 a RN-04, RN-14 a RN-16, RN-18, RN-24, RN-25.

- **a.** _Caminho feliz._ **Dado** que toquei em Enviar no painel, **quando** Transferir abre, **então** vejo o título "Transferir" com voltar, a busca "Nome, CPF/CNPJ ou chave Pix", o texto "Busque um favorecido cadastrado ou escolha o tipo de transferência para iniciar.", as opções Pix, TEF e TED e a lista "Contatos recorrentes" com o aviso "Estes são os contatos para quem você mais transfere. Toque para transferir de novo."
- **b.** _Caminho feliz._ **Dado** a escolha do tipo, **quando** toco em Pix, **então** abre Enviar Pix por chave (H6.A3) com o formulário vazio.
- **c.** _Caminho feliz._ **Dado** os contatos recorrentes, **quando** a tela carrega, **então** vejo até 10, do que recebeu mais envios ao que recebeu menos, cada um com o nome, a etiqueta do tipo e a seta; **quando** toco num contato Pix com chave, abre H6.A3 com a chave preenchida e quem recebe já mostrado.
- **d.** _Caminho feliz._ **Dado** que digito "nova" na busca, **quando** existe "Nova Rota Transportes Ltda.", **então** ela aparece na lista (até 5 resultados) e, ao tocar, segue como no item c; a busca por CPF/CNPJ ou por chave Pix de um contato dá o mesmo resultado.
- **e.** _Vazio._ **Dado** que não tenho contatos, **quando** a tela carrega, **então** vejo "Nenhum contato ainda" e "Quem receber seus Pix aparece aqui."; as opções Pix, TEF e TED continuam disponíveis.
- **f.** _Vazio._ **Dado** que digito 2 ou mais caracteres sem resultado, **quando** a busca termina, **então** vejo "Nenhum favorecido encontrado. Envie pela chave Pix." com "Enviar pela chave Pix" que abre H6.A3; com menos de 2 caracteres não aparece lista nem erro.
- **g.** _Em breve._ **Dado** que toco em TEF, em TED ou num contato com etiqueta TEF ou TED, **quando** a tela responde, **então** vejo "Em breve nesta demonstração." sem erro; **quando** toco num contato Pix só com agência e conta, vejo "Em breve: envio por agência e conta."
- **h.** _Erro._ **Dado** que os contatos não carregam, **quando** o serviço falha, **então** vejo "Não foi possível carregar agora." com "Tentar de novo" no lugar da lista, e a busca e as opções continuam usáveis.
- **i.** _Sem permissão._ **Dado** um Operador com só V em Transacional, **quando** abro Transferir por link direto, **então** vejo "Você não tem acesso a esta tela. Fale com o Master da conta." e nenhuma opção de envio; sem V, o item nem aparece.
- **j.** _Acessibilidade._ **Dado** um leitor de tela, **quando** percorro a tela, **então** a busca tem rótulo, as três opções são botões com nome ("Transferir por Pix"), cada contato é um botão lido como "Nova Rota Transportes Ltda., Pix, transferir de novo", o aviso é lido como informação e o resultado da busca é anunciado; contraste AA nos dois temas e alvos de 44 × 44 pt.

### H6.A3 · Enviar Pix por chave (F6.A3)

**Feature.** Formulário "Transferência Pix" em que se digita a chave de quem vai receber, com atalhos para os outros jeitos de pagar. **Valor:** o caminho mais comum de enviar um Pix. **Épico:** E06 (web: H6.2-a e H6.2-f). **Canal:** app. **Tela:** `3 Transferencia Pix por chave`.

**Cartão.** Como **usuário da empresa**, quero **informar a chave Pix de quem vai receber e ver para quem estou enviando**, para **seguir ao valor com segurança de que a chave está certa**.

**Conversa.**

- **Contexto.** O web reconhece o tipo da chave sozinho e mostra nome e documento mascarado (H6.2-a). O app faz o mesmo. Em "Você também pode usar" o protótipo lista Pix copia e cola, Ler QR Code e Agência e conta.
- **Decisões (Tide, Q5).** O interruptor "Salvar como favorecido" **fica fora** da primeira versão. Proponho tirar também o campo "Nome/razão social (opcional)", porque o nome de quem recebe vem da consulta da chave e o campo só alimentaria o favorecido salvo (hipótese, Q12).
- **Em aberto.** O que fazer quando a chave é válida mas não existe (hipótese de mensagem em RN-27). Chave de e-mail longa e teclado: o Design define o teclado.
- **Fora.** Salvar como favorecido, Agência e conta (F6.A11, abre "Em breve"), data futura (F6.A9).

**Confirmação.** Regras: RN-01 a RN-04, RN-14 a RN-16, RN-26 a RN-29.

- **a.** _Caminho feliz._ **Dado** que escolhi Pix em Transferir, **quando** a tela abre, **então** vejo o título "Transferir", o subtítulo "Transferência Pix", o campo "Chave Pix" ("CPF/CNPJ, celular, e-mail ou aleatória"), o botão Continuar desabilitado e "Você também pode usar" com Pix copia e cola, Ler QR Code e Agência e conta.
- **b.** _Caminho feliz._ **Dado** que digito ou colo a chave `rafael.moura@mail.example`, **quando** o app a reconhece, **então** vejo o tipo "E-mail" e quem recebe ("Rafael Moura", documento mascarado `***.982.247-**`, instituição); com CPF, CNPJ, celular (com ou sem +55) e chave aleatória acontece o mesmo; o Continuar fica habilitado.
- **c.** _Caminho feliz._ **Dado** que cheguei por um contato (painel ou Transferir), **quando** a tela abre, **então** a chave já vem preenchida, quem recebe já aparece e o Continuar está habilitado.
- **d.** _Caminho feliz._ **Dado** uma chave reconhecida, **quando** toco em Continuar, **então** abre o valor (H6.A4) com a chave, o nome e o documento mascarado de quem recebe.
- **e.** _Erro._ **Dado** que digito `11.111.111/1111-11`, **quando** saio do campo ou toco em Continuar, **então** vejo "Chave Pix inválida" ligada ao campo e a tela não avança.
- **f.** _Erro._ **Dado** uma chave válida, **quando** a consulta falha ou a chave não existe, **então** vejo "Não foi possível consultar a chave. Tente de novo." (falha do serviço) ou "Não encontramos esta chave Pix. Confira e tente de novo." (chave inexistente) e o Continuar fica desabilitado.
- **g.** _Vazio._ **Dado** o formulário vazio, **quando** olho a tela, **então** o Continuar está desabilitado e **não** há mensagem de erro (erro só depois de digitar ou sair do campo).
- **h.** _Caminho feliz._ **Dado** "Você também pode usar", **quando** toco em Pix copia e cola, abre H6.A5; em Ler QR Code, abre H6.A7; em Agência e conta, vejo "Em breve nesta demonstração." e posso voltar.
- **i.** _Sem permissão._ **Dado** um Operador com só V (ou sem V) em Transacional que chegou à tela por link direto, **quando** ela abre, **então** vejo "Você não tem acesso a esta tela. Fale com o Master da conta." e o formulário não aparece.
- **j.** _Acessibilidade._ **Dado** um leitor de tela, **quando** uso o formulário, **então** o campo tem rótulo "Chave Pix", o tipo reconhecido e quem recebe são anunciados, o erro é lido junto do campo (ligado a ele) e o Continuar é lido como "desabilitado"; a correção automática do teclado fica desligada nesse campo; contraste AA, foco visível e alvos de 44 × 44 pt nos dois temas.

### H6.A4 · Valor, confirmação e comprovante (F6.A4)

**Feature.** Do valor ao comprovante: digitar o valor e a mensagem, revisar, confirmar por biometria ou senha mais token e ver o comprovante. Serve a todos os jeitos de enviar (chave, copia e cola, QR Code). **Valor:** é o que faz o primeiro Pix sair de ponta a ponta. **Épico:** E06 (web: H6.2-d e H6.2-e). **Canal:** app. **Tela de referência:** nenhuma (o Design desenha valor, revisão, comprovante e erros até 21/12).

**Cartão.** Como **usuário da empresa**, quero **informar o valor, conferir os dados e confirmar o envio com a biometria do aparelho (ou senha e token)**, para **pagar com segurança e ficar com o comprovante**.

**Conversa.**

- **Contexto.** Nenhum protótipo mostra valor, confirmação nem comprovante. A história parte do web (H6.2-d e H6.2-e) e da decisão do Tide (Q2): biometria do aparelho primeiro; senha de 6 dígitos mais token quando não há biometria cadastrada ou ela falha.
- **Decisões.** O envio é sempre "agora": a data futura entra junto com o Pix agendado, F6.A9 (sugestão do roadmap, Q16). Ordem das recusas do valor: zero, saldo, limite, alçada (RN-06). Acima da alçada o Pix **não sai**: vai para aprovação (contrato do IB, regra 2).
- **Em aberto.** De onde vem o token no app (Q8). Teto da biometria e bloqueio por tentativas (Q9). Valor visível na revisão e no comprovante com Ocultar valores ligado (Q15).
- **Fora.** Data futura e recorrência (F6.A9), devolução, salvar favorecido.

**Confirmação.** Regras: RN-01 a RN-16, RN-30 a RN-35.

- **a.** _Caminho feliz._ **Dado** que cheguei com Nova Rota Transportes Ltda. como destino, **quando** a tela de valor abre, **então** vejo quem recebe (nome, documento, chave), o campo "Valor" (`R$ 0,00`), o campo "Mensagem (opcional)" com contador "0/140" e o Continuar desabilitado.
- **b.** _Caminho feliz._ **Dado** que digito 125000 no valor e "Frete de dezembro" na mensagem, **quando** toco em Continuar, **então** vejo a revisão "Confira o Pix" com Para, CPF/CNPJ, Chave Pix, Instituição, Valor `R$ 1.250,00`, Mensagem e Quando "Agora", e o botão "Confirmar Pix".
- **c.** _Erro._ **Dado** o valor, **quando** é zero, maior que o saldo, ou maior que o limite Pix disponível agora, **então** o Continuar não avança e vejo, nessa ordem de verificação, "Digite um valor maior que zero.", "Valor acima do saldo disponível." ou "Valor acima do limite Pix disponível agora.", sem mostrar números nas mensagens.
- **d.** _Erro._ **Dado** a mensagem, **quando** chego a 140 caracteres, **então** não consigo digitar mais e o contador mostra "140/140".
- **e.** _Caminho feliz._ **Dado** que o aparelho tem biometria cadastrada, **quando** toco em "Confirmar Pix" e a biometria é aceita, **então** o Pix é enviado **sem** pedir senha nem token e vejo o comprovante.
- **f.** _Caminho feliz._ **Dado** que o aparelho **não** tem biometria cadastrada, **quando** toco em "Confirmar Pix", **então** o app pede a senha eletrônica de 6 dígitos e depois o token; com os dois aceitos, vejo o comprovante.
- **g.** _Erro._ **Dado** que a biometria falha (não reconhecida, bloqueada pelo aparelho ou toco em "Usar senha e token"), **quando** isso acontece, **então** o app passa para senha e token, sem enviar nada antes.
- **h.** _Erro._ **Dado** a tela do token, **quando** digito `000000` (na demonstração), **então** vejo "Token inválido ou expirado. Gere um novo código." e posso tentar de novo; qualquer outro token de 6 dígitos é aceito.
- **i.** _Caminho feliz._ **Dado** a confirmação aberta (biometria ou senha e token), **quando** a cancelo ou volto, **então** nada é enviado e permaneço na revisão com os dados preenchidos.
- **j.** _Caminho feliz._ **Dado** o envio concluído, **quando** o comprovante abre, **então** vejo "Pix enviado" com Valor, Para, CPF/CNPJ, Chave Pix, Instituição, Data e hora (`18/12/2026 às 14:32`), Mensagem (se houver) e o identificador do Pix; **quando** toco em "Copiar identificador", vejo "Identificador copiado"; **quando** toco em "Voltar ao Pix", o painel já mostra o resumo e o limite novos.
- **k.** _Caminho feliz._ **Dado** um valor de R$ 60.000,00, dentro do saldo e do limite mas acima da alçada de R$ 50.000,00 da Marina, **quando** confirmo, **então** vejo "Enviado para aprovação" (sem identificador de Pix), o Pix não sai e a pendência aparece no cartão de Aprovações do painel.
- **l.** _Erro._ **Dado** que confirmo sem internet ou o serviço falha, **quando** o envio não responde, **então** vejo "Não conseguimos confirmar o envio. Toque em Tentar de novo: o Pix não será enviado duas vezes."; se o serviço recusa, vejo "Não foi possível enviar o Pix agora. Nada foi enviado."; tocar duas vezes em Confirmar nunca envia duas vezes.
- **m.** _Vazio._ **Dado** o valor em branco, **quando** olho a tela, **então** o Continuar está desabilitado e não há mensagem de erro.
- **n.** _Sem permissão._ **Dado** um Operador com só V (ou sem V) em Transacional que abre a tela por link direto, **quando** ela abre, **então** vejo "Você não tem acesso a esta tela. Fale com o Master da conta.", os botões "Continuar" e "Confirmar" não existem e nada é enviado; **dado** um Operador com I que iniciou o Pix acima da alçada, **quando** ele abre a pendência em Aprovações, **então** não há "Aprovar" nem "Reprovar" para ele (RN-08).
- **o.** _Acessibilidade._ **Dado** um leitor de tela, **quando** uso o fluxo, **então** o valor digitado é lido em reais ("mil duzentos e cinquenta reais"), os erros são anunciados e ligados ao campo, a revisão é uma região com nome ("Confira o Pix"), o comprovante é anunciado ao abrir ("Pix enviado") e a confirmação por biometria tem a alternativa "Usar senha e token"; senha e token usam teclado numérico, campos que não repetem o conteúdo em voz alta e contraste AA, nos dois temas.

### H6.A5 · Pix copia e cola (F6.A5)

**Feature.** Pagar um Pix colando o código "copia e cola", com valor fixo. **Valor:** paga cobranças que chegam por mensagem ou e-mail sem digitar chave. **Épico:** E06 (web: H6.2-c). **Canal:** app. **Tela:** `4 Pix QR code e copia e cola` (parcial).

**Cartão.** Como **usuário da empresa**, quero **colar o código Pix copia e cola e ver quem recebe e quanto**, para **pagar uma cobrança sem digitar nada**.

**Conversa.**

- **Contexto.** O protótipo mostra, além do código, Beneficiário, Data de vencimento, Valor do título, Multa, Juros de mora, Abatimento, Valor a pagar, "Pagar quando" (Escolher data ou No vencimento) e Valor.
- **Decisão (Tide, Q3).** **Sem vencimento por enquanto: só código com valor fixo, igual ao web.** Por isso a primeira versão mostra código, beneficiário, cidade e valor; **não** mostra vencimento, multa, juros, abatimento nem "Pagar quando". O exemplo do protótipo (título de R$ 1.235,00 e valor a pagar de R$ 1.000,00) **não vira regra**. A data futura espera o Pix agendado (F6.A9).
- **Em aberto.** Código de cobrança com vencimento: avisar ou pagar o valor lido (Q11).
- **Fora.** Vencimento, multa, juros, abatimento, "Pagar quando", campo Valor editável quando o código traz valor.

**Confirmação.** Regras: RN-01 a RN-16, RN-30 a RN-39.

- **a.** _Caminho feliz._ **Dado** que toquei em "Pix copia e cola" em H6.A3, **quando** a tela abre, **então** vejo "Transferência Pix", o campo "Código Pix" e o Continuar desabilitado.
- **b.** _Caminho feliz._ **Dado** que colo um código válido com valor de R$ 1.000,00 de "Ipê Alimentos Ltda.", **quando** o app o lê, **então** vejo Beneficiário, Cidade e Valor `R$ 1.000,00` **sem** campo para mudar o valor, e o Continuar habilitado.
- **c.** _Caminho feliz._ **Dado** um código **sem** valor, **quando** o app o lê, **então** vejo o campo "Valor" para digitar, com as mesmas regras de H6.A4.
- **d.** _Caminho feliz._ **Dado** o código lido, **quando** toco em Continuar, **então** sigo para a revisão, a confirmação (biometria ou senha e token) e o comprovante de H6.A4, com o identificador e a cidade do código.
- **e.** _Caminho feliz._ **Dado** que cheguei por Ler QR Code (H6.A7), **quando** a tela abre, **então** o código já vem preenchido e lido, e a pessoa só confere e continua.
- **f.** _Erro._ **Dado** um texto que não é código Pix (ou com mais de 512 caracteres), **quando** o colo, **então** vejo "Código Pix inválido" ligado ao campo e o Continuar fica desabilitado.
- **g.** _Erro._ **Dado** um código com valor acima do saldo ou do limite Pix disponível agora, **quando** toco em Continuar, **então** vejo "Valor acima do saldo disponível." ou "Valor acima do limite Pix disponível agora." e não avanço.
- **h.** _Vazio._ **Dado** o campo vazio, **quando** olho a tela, **então** o Continuar está desabilitado e não há mensagem de erro.
- **i.** _Caminho feliz._ **Dado** um código lido, **quando** olho os campos, **então** **não** vejo Data de vencimento, Multa, Juros de mora, Abatimento, Valor a pagar nem "Pagar quando" (fora da primeira versão, Q3).
- **j.** _Sem permissão._ **Dado** um Operador com só V (ou sem V) em Transacional, **quando** abro a tela por link direto, **então** vejo "Você não tem acesso a esta tela. Fale com o Master da conta." e nada é lido nem enviado.
- **k.** _Acessibilidade._ **Dado** um leitor de tela, **quando** uso a tela, **então** o campo do código tem rótulo, o resultado da leitura (beneficiário, cidade, valor) é anunciado como informação, o erro é ligado ao campo e o valor fixo é lido como "valor do código, não editável"; contraste AA e alvos de 44 × 44 pt nos dois temas.

### H6.A6 · Receber Pix: cobrar com QR Code (F6.A6)

**Feature.** Gerar um QR Code Pix para a empresa receber, com o código copia e cola, e acompanhar os últimos gerados. **Valor:** capacidade de cobrar sem tirar dinheiro da conta. **Épico:** E06 (web: H6.5). **Canal:** app. **Tela de referência:** nenhuma (atalho Receber do painel; o Design desenha).

**Cartão.** Como **usuário da empresa**, quero **gerar um QR Code com ou sem valor e compartilhar o código**, para **cobrar um cliente pelo celular**.

**Conversa.**

- **Contexto.** Parte de H6.5 e do Cobrar do web como foi construído, que tem **QR Code estático** (reutilizável, valor opcional) e **dinâmico** (cobrança única, valor obrigatório, validade de 24 horas). O texto de H6.5 só fala de QR com ou sem valor; **proponho igual ao web** e peço ao PM que o texto de H6.5 passe a descrever os dois (Q17).
- **Decisões.** No celular, "baixar a imagem" do web vira **compartilhar** pela folha do sistema (**muda no app**; salvar na galeria pede permissão e fica para o Design decidir). Sem chave ativa, o app avisa e aponta para Minhas chaves, que ainda é "Em breve" (F6.A10).
- **Em aberto.** Se o dinâmico entra na primeira versão (Q17). Quem pode gerar cobrança: só com I em Transacional (RN-04, pela matriz).
- **Fora.** Cadastro de chave (F6.A10), Pix por aproximação, QR com vencimento, multa ou juros.

**Confirmação.** Regras: RN-01 a RN-04, RN-14 a RN-16, RN-40 a RN-44.

- **a.** _Caminho feliz._ **Dado** que toquei em Receber no painel, **quando** a tela abre, **então** vejo o título "Receber Pix", a escolha do tipo (Estático ou Dinâmico), a chave ativa selecionada, os campos "Valor" e "Descrição" (opcionais no estático) e o botão "Gerar QR Code".
- **b.** _Caminho feliz._ **Dado** o tipo Estático sem valor, **quando** gero, **então** vejo a imagem do QR Code, "Sem valor definido" e o código copia e cola.
- **c.** _Caminho feliz._ **Dado** o tipo Dinâmico com valor R$ 350,00 e descrição "Pedido 1042", **quando** gero, **então** vejo o QR Code, `R$ 350,00`, a descrição e a validade ("Válido até 19/12/2026 às 14:32").
- **d.** _Caminho feliz._ **Dado** um QR Code gerado, **quando** toco em "Copiar código", **então** vejo "Código copiado" e o código vai para a área de transferência; **quando** toco em "Compartilhar", abre a folha do sistema com o QR Code e o código.
- **e.** _Caminho feliz._ **Dado** que já gerei cobranças, **quando** olho "Últimos QR Codes", **então** vejo as 10 mais recentes, da mais nova à mais antiga, com valor, descrição, data e situação (Aberta, Paga ou Expirada); **quando** toco numa, o QR Code abre de novo.
- **f.** _Erro._ **Dado** o tipo Dinâmico sem valor, ou um valor igual a zero, **quando** toco em "Gerar QR Code", **então** vejo o erro ligado ao campo ("Informe o valor do QR Code dinâmico." ou "Digite um valor maior que zero.") e nada é gerado; a descrição para de aceitar letras no limite (RN-41), então não gera erro.
- **g.** _Erro._ **Dado** que gerar falha, **quando** o serviço não responde, **então** vejo "Não foi possível gerar o QR Code. Tente de novo." e os dados digitados continuam.
- **h.** _Vazio._ **Dado** que não tenho chave ativa (ou só em portabilidade), **quando** abro Receber, **então** vejo "Você ainda não tem chave Pix. Cadastre uma chave para gerar cobranças." com o botão "Ir para Minhas chaves" (abre "Em breve nesta demonstração." até F6.A10) e o botão de gerar fica desabilitado.
- **i.** _Vazio._ **Dado** que nunca gerei um QR Code, **quando** olho a lista, **então** vejo "Nenhum QR Code gerado agora".
- **j.** _Sem permissão._ **Dado** um Operador com só V em Transacional, **quando** abro Receber Pix por link direto (o atalho Receber fica oculto), **então** a tela abre só em leitura, com "Últimos QR Codes", o QR gerado, "Copiar código" e "Compartilhar", e **sem** o formulário nem "Gerar QR Code"; **dado** um Operador sem V, **então** vejo "Você não tem acesso a esta tela. Fale com o Master da conta."
- **k.** _Acessibilidade._ **Dado** um leitor de tela, **quando** uso a tela, **então** a imagem do QR Code tem descrição ("QR Code Pix de R$ 350,00, válido até 19/12/2026"), o código copia e cola está disponível como texto, os tipos formam um grupo de escolha única, os erros são ligados aos campos e as linhas da lista são lidas como "QR Code Pedido 1042 de 18/12/2026, Aberta"; o QR Code é desenhado com alto contraste nos dois temas.

### H6.A7 · Ler QR Code com a câmera (F6.A7)

**Feature.** Apontar a câmera para um QR Code Pix e seguir para o pagamento. **Valor:** conveniência sobre o copia e cola: pagar sem digitar nem colar. **Épico:** E06 (web: H6.10). **Canal:** app. **Tela de referência:** Figma "4. QR Code" (sem PNG; o Design exporta até 21/12).

**Cartão.** Como **usuário da empresa**, quero **ler o QR Code de uma cobrança com a câmera**, para **pagar sem digitar o código**.

**Conversa.**

- **Contexto.** No web, a leitura aceita imagem ou câmera (H6.10). No app a câmera é o caminho natural, e entra a permissão do aparelho (que o web trata como "sem câmera, a imagem continua").
- **Decisões.** Ler leva à tela de H6.A5 já preenchida; a confirmação e o comprovante são os de H6.A4. Sem permissão ou sem câmera, o caminho alternativo é **colar o código** (H6.A5).
- **Em aberto.** Escolher imagem da galeria (o web tem) e lanterna não estão no pedido: só entram se o Design os desenhar.
- **Fora.** Leitura de imagem da galeria, lanterna, Pix por aproximação.

**Confirmação.** Regras: RN-01 a RN-04, RN-14 a RN-16, RN-45 a RN-48.

- **a.** _Caminho feliz._ **Dado** que toquei em "Ler QR Code" em H6.A3 pela primeira vez, **quando** a tela abre, **então** o aparelho pede permissão da câmera com o texto "Usamos a câmera só para ler o QR Code do Pix."; **quando** permito, vejo a câmera com "Aponte a câmera para o QR Code do Pix."
- **b.** _Caminho feliz._ **Dado** a câmera ativa, **quando** aponto para um QR Code Pix válido, **então** a leitura é imediata e abre H6.A5 já com o código lido (quem recebe, cidade e valor), pronta para continuar e confirmar como em H6.A4.
- **c.** _Caminho feliz._ **Dado** um QR Code gerado em Receber Pix (H6.A6), **quando** o leio, **então** nome, valor e identificador batem com a cobrança.
- **d.** _Erro._ **Dado** um QR Code que não é de Pix, **quando** a câmera o lê, **então** vejo "Este QR Code não é de Pix." e a câmera continua lendo.
- **e.** _Erro._ **Dado** um QR Code de Pix com o código corrompido, **quando** é lido, **então** vejo "Código Pix inválido" e posso tentar outro ou colar o código.
- **f.** _Vazio._ **Dado** que a câmera está ativa e nada foi lido, **quando** olho a tela, **então** vejo só a instrução "Aponte a câmera para o QR Code do Pix." e o botão "Colar código", sem erro.
- **g.** _Erro._ **Dado** que neguei a permissão da câmera, **quando** abro Ler QR Code, **então** vejo "Para ler o QR Code, permita o uso da câmera.", o botão "Abrir ajustes" (leva aos ajustes do aparelho) e o botão "Colar código" (abre H6.A5).
- **h.** _Erro._ **Dado** um aparelho sem câmera ou com a câmera em uso por outro app, **quando** a tela abre, **então** vejo "Não foi possível usar a câmera." e o botão "Colar código", sem pedir permissão de novo.
- **i.** _Sem permissão._ **Dado** um Operador com só V (ou sem V) em Transacional que abre a tela por link direto, **quando** ela abre, **então** vejo "Você não tem acesso a esta tela. Fale com o Master da conta.", a câmera **não** é ligada e os botões "Ler código" e "Pagar" não existem.
- **j.** _Acessibilidade._ **Dado** um leitor de tela, **quando** abro a tela, **então** ouço "Câmera ativa. Aponte para o QR Code do Pix.", "Colar código" está sempre disponível (quem não enxerga a câmera não depende dela) e a leitura bem-sucedida é anunciada ("QR Code lido: Ipê Alimentos Ltda."); contraste AA e alvos de 44 × 44 pt nos dois temas.

### H6.A8 · Fluxo de caixa Pix (F6.A8)

**Feature.** Bloco do painel com as entradas e saídas por Pix em gráfico de duas linhas, por período. **Valor:** a empresa vê se o dinheiro está entrando mais do que saindo. **Épico:** E06 (web: H6.1-f). **Canal:** app. **Tela:** `1 Painel Pix` (bloco "Fluxo de caixa Pix").

**Cartão.** Como **usuário da empresa**, quero **ver as entradas e as saídas do Pix por dia em um gráfico**, para **entender o fluxo de caixa do período**.

**Conversa.**

- **Contexto.** O web tem o fluxo com períodos 1D a 1A e eixo em reais. O protótipo do app usa **7, 15, 30 e 60 dias** (Q4), tem só o eixo de datas e mostra o total do período, o saldo, e as entradas e saídas do dia escolhido. O Tide respondeu à Q7 que o gráfico já está sendo feito: esta história descreve o bloco e o que ele deve fazer; **o PM confirma que cartão cobre o componente do gráfico para não duplicar**.
- **Decisões.** O número no topo à direita é o **saldo do período**: as contas do protótipo fecham (entrada total menos saída total, 325.227,80 − 173.108,79 = 152.119,01). A linha "Entradas / Saídas" é a do **dia escolhido**; "Entrada total" e "Saída total" são do **período**. O dia escolhido por padrão é o primeiro do período, como no protótipo.
- **Em aberto.** Como rotular o eixo com 15, 30 e 60 dias (o Design define; proponho datas espaçadas). Se o dia civil é o de Brasília (hipótese, RN-52).
- **Fora.** Eixo de valores em reais, comparação entre períodos, exportar.

**Confirmação.** Regras: RN-01 a RN-04, RN-14, RN-15, RN-49 a RN-53.

- **a.** _Caminho feliz._ **Dado** que abri o painel, **quando** o bloco "Fluxo de caixa Pix" carrega, **então** vejo o saldo do período, os períodos "Últimos 7 dias", 15, 30 e 60 (7 selecionado), a linha "Entradas ↙ … Saídas ↗ …" do dia escolhido (12/12, o primeiro do período), o gráfico de duas linhas suaves com uma guia tracejada por dia e as datas no eixo, e "Entrada total" e "Saída total" do período.
- **b.** _Caminho feliz._ **Dado** o fluxo de 7 dias, **quando** olho os números de exemplo, **então** entrada total `R$ 48.320,00`, saída total `R$ 31.150,75` e saldo `R$ 17.169,25` (entradas menos saídas).
- **c.** _Caminho feliz._ **Dado** o gráfico, **quando** escolho 30 dias, **então** o gráfico, o saldo e os totais mudam para o período, sem mudar o período do "Resumo de transações" (cada bloco tem o seu seletor).
- **d.** _Caminho feliz._ **Dado** o gráfico, **quando** toco ou arrasto até o dia 15/12, **então** o dia fica em destaque (guia escura e um ponto em cada linha) e a linha "Entradas ↙ … Saídas ↗ …" mostra os valores só daquele dia.
- **e.** _Vazio._ **Dado** um período sem nenhum Pix, **quando** o bloco carrega, **então** vejo "Sem Pix neste período." com saldo, entradas e saídas `R$ 0,00`, sem gráfico quebrado.
- **f.** _Erro._ **Dado** que o fluxo não carrega, **quando** o serviço falha, **então** o bloco mostra "Não foi possível carregar agora." com "Tentar de novo", e o resto do painel continua.
- **g.** _Caminho feliz._ **Dado** Ocultar valores ligado, **quando** olho o bloco, **então** o gráfico esconde as linhas e todos os valores aparecem como `R$ *****`; as datas e os botões de período continuam.
- **h.** _Sem permissão._ **Dado** um Operador com só V em Transacional, **quando** abro o painel, **então** vejo o bloco do fluxo completo e nenhuma ação de envio; **dado** um Operador sem V, **então** o bloco não aparece, porque o Pix some do app (RN-04).
- **i.** _Acessibilidade._ **Dado** um leitor de tela, **quando** chego ao gráfico, **então** ouço uma descrição ("Fluxo de caixa Pix, últimos 7 dias: entradas R$ 48.320,00, saídas R$ 31.150,75") e cada dia é um item que diz "15 de dezembro, entradas R$ 11.300,00, saídas R$ 6.740,00" e o estado selecionado; há também os botões "Dia anterior" e "Próximo dia" como alternativa ao toque no gráfico.
- **j.** _Acessibilidade._ **Dado** os temas Escuro e Claro, **quando** olho as linhas, **então** elas se distinguem **sem depender só da cor** (estilo de linha ou marcador e os ícones ↙ de entradas e ↗ de saídas) e têm contraste AA contra o fundo.

## Regras de negócio

Cada regra termina com a origem. Hipótese é o que eu propus sem fonte; tem pergunta correspondente em "Perguntas em aberto".

### Regras de todo o Pix no app

- **RN-01 · Canal, tema e marca.** O Pix do app roda só em **celular**, em retrato, nos temas **Escuro e Claro**, com contraste **AA**. O banco nasce neutro e a marca vem do CMS, com as cores do pacote `tema`; nada da marca do protótipo. O cabeçalho do app (empresa, agência, conta, tipo, saldo com o olho, sino) e o botão Início fixo são da base do app. _Origem: muda no app (o web é computador e tablet); marca igual ao web (decisão de 14/12)._
- **RN-02 · Dinheiro.** Valores em reais, duas casas, vírgula decimal e ponto de milhar (`R$ 1.235,00`). O valor de um envio é digitado pelos centavos ("1234" vira "12,34"), tem no máximo 11 dígitos (R$ 999.999.999,99) e precisa ser **maior que zero**. _Origem: igual ao web._
- **RN-03 · Ocultar valores.** O olho do cabeçalho vale para todas as telas do Pix: saldo, limites, resumo, fluxo, listas de cobranças e mensagens de erro de valor aparecem como `R$ *****` (nas mensagens, o erro não mostra quantia). O campo em que a pessoa digita o valor mostra o que ela digita. **Hipótese:** o texto oculto é `R$ *****` como o protótipo (o web usa `R$ •••`; o Design confirma, item 7 do PM) e, **na revisão e no comprovante do envio, o valor do Pix aparece sempre**, para ninguém confirmar um pagamento sem ver o valor (o web oculta também aí, Q15). _Origem: igual ao web (ocultar), com hipótese no texto e na revisão._
- **RN-04 · Quem vê e quem envia (segue a matriz de permissões do IB web).** Vale a matriz de permissões do E14 (`anexos/matriz-de-permissoes.md`, em definição). Há dois perfis: **Master** (pode tudo e segue a segregação de funções) e **Operador** (só o que estiver marcado). O Pix está na linha **Transacional** (Pix, TED, TEF e pagamentos), com **V** (visualizar), **I** (incluir, alterar e excluir; inclui V) e **P** (aprovar, dentro da alçada; inclui V). "A" é só de Limites. **Sem V:** o Pix **some** do app (atalho, cartão, busca, avisos) e a tela aberta por link mostra **"Você não tem acesso a esta tela. Fale com o Master da conta."** (hipótese de texto). **Só V:** vê painel, fluxo, resumo, chaves, QR Codes já gerados e a contagem de aprovações; os botões e atalhos de ação (**Enviar, Receber, Continuar, Confirmar, Gerar QR Code**) ficam **ocultos**; as telas de ação (H6.A2 a H6.A5 e H6.A7) mostram o acesso negado acima; Receber Pix (H6.A6) é tela mista e abre só com os últimos QR Codes, copiar e compartilhar. **Com I:** envia Pix e gera cobrança. **Com P:** aprova na área Aprovações. O servidor recusa o que a tela esconde, sem gravar. O app **não** tem regra diferente da do web, porque o Tide não escreveu uma. _Origem: matriz de permissões do IB web (seções 1, 4 e 5.1); o texto do aviso é hipótese._
- **RN-05 · Horário.** O Pix funciona todos os dias, 24 horas, e o web não tem janela de horário para enviar agora; o app também não. O que muda por horário é o **limite**, que tem faixa diurna e noturna, com o início do noturno em 19h, 20h, 21h ou 22h (configurado em Limites, E12). _Origem: igual ao web (H12.1-d)._
- **RN-06 · Ordem das verificações do valor.** Ao tocar em Continuar, o app verifica nesta ordem e para na primeira que falha: (1) maior que zero: **"Digite um valor maior que zero."**; (2) dentro do saldo: **"Valor acima do saldo disponível."**; (3) dentro do limite Pix disponível agora: **"Valor acima do limite Pix disponível agora."**. Só depois vem a alçada (RN-08). _Origem: igual ao web (H6.2-d)._
- **RN-07 · Limite Pix.** O limite Pix **disponível agora** (pessoa jurídica) vem calculado pelo serviço, considera o horário (RN-05) e diminui a cada Pix enviado. O app não calcula o limite. O Pix só de "agora" é conferido contra o limite (o agendado, no dia em que sair, é de F6.A9). Na demonstração o **saldo mostrado não diminui** e o limite disponível diminui. _Origem: igual ao web e ao contrato do IB (regra 4)._
- **RN-08 · Alçada e aprovação.** Cada pessoa tem uma **alçada**: o maior valor que aprova sozinha. Valor **acima** da alçada (estritamente maior) não sai: vai para a fila de Aprovações e o app mostra **"Enviado para aprovação"**. O Pix só é registrado quando um aprovador libera. **Quem inicia o Pix não aprova o que iniciou, nem o Master** (matriz, regra 4; RN-20 e RN-38 do E14): a pendência não mostra "Aprovar" nem "Reprovar" para quem a iniciou. Na demonstração a alçada é **R$ 50.000,00**. Valor igual ou abaixo da alçada segue. _Origem: igual ao contrato do IB (regras 2 e 3) e à devolução do web (H6.8-d); o web não descreve a alçada no Pagar._
- **RN-09 · Confirmação: biometria primeiro.** Ao confirmar o envio, o app tenta a **biometria do aparelho** se o aparelho tem biometria cadastrada. Biometria aceita confirma o envio **sem pedir senha nem token**. O app nunca recebe nem guarda a biometria; só o resultado do aparelho. _Origem: Tide, Q2 (muda no app; o web só tem senha e token)._
- **RN-10 · Confirmação: senha e token.** Sem biometria cadastrada, **ou** com a biometria falhando, o app pede a **senha eletrônica de 6 dígitos** e depois o **token** (de 6 dígitos). "Falhar" é: o aparelho não reconhece a biometria, o aparelho bloqueia a biometria por tentativas, ou a pessoa toca em "Usar senha e token". _Origem: Tide, Q2; senha e token iguais ao web._
- **RN-11 · Confirmação na demonstração.** Qualquer senha de 6 dígitos é aceita. Qualquer token de 6 dígitos é aceito **menos `000000`**, que mostra **"Token inválido ou expirado. Gere um novo código."** e deixa tentar de novo. O texto do web termina em "no aplicativo"; como a pessoa já está no aplicativo, cortei esse trecho (hipótese de texto, Q8). _Origem: igual ao web (comportamento); texto muda no app._
- **RN-12 · Confirmação: uma vez, sem duplicar.** Cada envio pede uma confirmação. Fechar ou cancelar a confirmação volta à revisão e **nada é enviado**. Tocar duas vezes em Confirmar, ou tentar de novo depois de uma falha de rede, **nunca envia o Pix duas vezes** (o app reusa o mesmo identificador da operação). _Origem: novo no app (arquitetura: idempotência nas regras de dinheiro)._
- **RN-13 · Confirmação: o que não está definido.** **Hipótese:** a biometria vale para qualquer valor dentro do limite e da alçada, sem teto próprio; e não há bloqueio por tentativas de senha e token na demonstração (como no web). A regra de bloqueio real e um eventual teto da biometria são perguntas ao Tide (Q9). _Origem: hipótese._
- **RN-14 · Dados e serviço.** O app usa o BFF e, onde o BFF ainda não tem o serviço de Pix (hoje só tem contas, extrato e TEF), usa **dados simulados** próprios. Os contratos de `packages/contratos` valem nos dois casos. O dev não espera o BFF. _Origem: Tide, Q1._
- **RN-15 · Falhas e conexão.** Mensagens: sem internet, **"Sem conexão. Conecte-se à internet e tente de novo."**; falha ao carregar uma tela ou bloco, **"Não foi possível carregar agora."** com o botão "Tentar de novo"; envio sem resposta, **"Não conseguimos confirmar o envio. Toque em Tentar de novo: o Pix não será enviado duas vezes."**; envio recusado pelo serviço, **"Não foi possível enviar o Pix agora. Nada foi enviado."**. Dinheiro não é enfileirado no aparelho: sem internet, o envio não acontece. _Origem: novo no app (textos propostos; o UX copy do Design pode ajustar)._
- **RN-16 · "Em breve".** O que ainda não existe no app abre a tela ou aviso **"Em breve nesta demonstração."**, sem erro, com voltar. _Origem: igual ao web (texto)._

### Painel (H6.A1)

- **RN-17 · Atalhos.** Faixa rolável com **Enviar, Receber, Pix automático, Chaves e Limites**, nessa ordem (o Design lista o que mais couber). Enviar abre Transferir (H6.A2); Receber abre Receber Pix (H6.A6); **Pix automático, Chaves e Limites abrem "Em breve nesta demonstração."** (Chaves até F6.A10). Pix Automático é produto à parte do Pix (Regulamento Pix, Banco Central; ato normativo e data da consulta: **verificar**, a consulta em bcb.gov.br não foi feita) e **não é** o Pix agendado. Não há atalho para Extrato Pix, planilha, favorecidos nem Organizar atalhos. _Origem: Tide, Q6; destino do Enviar é hipótese (protótipo não mostra)._
- **RN-18 · Busca de favorecido.** A busca começa com **2 caracteres**, não diferencia acento nem maiúscula e procura por **nome**, por **CPF/CNPJ** (só os dígitos) e por **chave Pix** (e-mail e chave aleatória sem diferenciar maiúscula; celular, CPF e CNPJ pelos dígitos). Mostra até **5** contatos; cada um abre H6.A3 com o contato. Sem resultado: **"Nenhum favorecido encontrado. Envie pela chave Pix."** (no painel e em Transferir). _Origem: igual ao web (H6.1-d); procurar por chave é novo, vem do protótipo._
- **RN-19 · Resumo das transações.** Três linhas com quantidade e valor: **"N Pix recebidos"**, **"N Pix enviados"** e **"N Pix agendados"** (no singular: "1 Pix recebido", "1 Pix enviado", "1 Pix agendado"). Períodos **Últimos 7 dias, 15, 30 e 60** (Q4), padrão 7. **Hipótese:** "Pix agendados" mostra os agendados ativos independente do período, como o web, até saber o que o período significa para agendados (Q10). _Origem: período muda no app (o web usa 30 dias fixos); linhas iguais ao web (H6.1-f)._
- **RN-20 · Minhas chaves no painel.** Só chaves **ativas** (portabilidade não aparece), cada uma com o tipo (CPF, CNPJ, E-mail, Celular ou Aleatória), o valor e dois botões. **Copiar** mostra **"Chave copiada"** e põe a chave na área de transferência. **Compartilhar** abre a folha do sistema com o texto `Chave Pix de EMPRESA (TIPO): CHAVE` (por exemplo, "Chave Pix de Atlas Logística Ltda. (CNPJ): 11.222.333/0001-81"). Sem chave: **"Você ainda não tem chave Pix"** e **"Cadastre uma chave para receber Pix."**. "Ir para Minhas chaves" abre "Em breve" até F6.A10. _Origem: igual ao web (H6.1-e e H6.6-f); compartilhar pela folha do sistema muda no app._
- **RN-21 · Aprovações.** O cartão mostra o número de pendentes da categoria Pix: **"Você tem N aprovações pendentes na categoria Pix."**; com 1: **"Você tem 1 aprovação pendente na categoria Pix."**; com zero: **"Você não tem aprovações pendentes na categoria Pix."** (hipótese de texto). Tocar abre a área Aprovações **quando o app tiver uma**; senão, "Em breve nesta demonstração.". _Origem: Tide, Q6; texto do protótipo; singular e zero são hipótese._
- **RN-22 · Atualização do painel.** O painel reflete na hora o que foi feito em outra tela do Pix (envio, cobrança) ao voltar, e atualiza ao **puxar a tela para baixo**. _Origem: igual ao web (H6.1-h); puxar para atualizar é novo no app._
- **RN-23 · O que o painel do app não tem.** Não tem o bloco "Limites disponíveis", o link "Ver extrato Pix", "Organizar atalhos" nem a busca de planilha e favorecidos cadastrados do web: não estão no protótipo (Q6). _Origem: muda no app._

### Transferir (H6.A2)

- **RN-24 · Tela e contatos recorrentes.** Título "Transferir", busca (RN-18) com o texto "Nome, CPF/CNPJ ou chave Pix", frase "Busque um favorecido cadastrado ou escolha o tipo de transferência para iniciar.", três opções (**Pix, TEF, TED**) e **"Contatos recorrentes"** com o aviso **"Estes são os contatos para quem você mais transfere. Toque para transferir de novo."**. Mostra os **10** contatos com mais envios, do maior para o menor, cada um com a **etiqueta do tipo** (Pix, TEF ou TED). Sem contatos: **"Nenhum contato ainda"** e **"Quem receber seus Pix aparece aqui."**. _Origem: igual ao web (H6.1-c, 10 contatos); etiqueta de tipo vem do protótipo._
- **RN-25 · O que cada toque faz.** **Pix** abre H6.A3. **TEF e TED**, e contato com essa etiqueta, abrem **"Em breve nesta demonstração."** até o E07 chegar ao app. Contato **Pix só com agência e conta** (sem chave) abre **"Em breve: envio por agência e conta."** até F6.A11. Contato Pix **com chave** abre H6.A3 com a chave preenchida. **Hipótese** nos dois "Em breve" (Q13). O contrato de contatos hoje só tem Pix; a etiqueta TEF e TED só aparece quando o dado existir. _Origem: hipótese (E07 não tem história no app)._

### Enviar por chave (H6.A3)

- **RN-26 · Tipos e validação da chave.** O tipo é reconhecido sozinho: **CPF** (11 dígitos com dígitos verificadores certos), **CNPJ** (14 dígitos com verificadores certos; sequência repetida como `11.111.111/1111-11` é inválida), **e-mail** (até 77 caracteres, com `@` e domínio; limite do cadastro de chaves do Pix, **verificar** no Manual de Padrões para Iniciação do Pix, bcb.gov.br), **celular** (DDD + 9 + 8 dígitos, aceita +55) e **chave aleatória** (formato UUID). A chave é aparada nas pontas. Inválida: **"Chave Pix inválida"**, ao sair do campo ou ao tocar Continuar. _Origem: igual ao web (H6.2-a)._
- **RN-27 · Consulta de quem recebe.** Com chave válida, o app consulta e mostra **nome**, **documento** e **instituição**. CPF aparece **mascarado** (`***.982.247-**`); CNPJ aparece inteiro (dado público). Falha do serviço: **"Não foi possível consultar a chave. Tente de novo."**. **Hipótese:** chave válida que não existe: **"Não encontramos esta chave Pix. Confira e tente de novo."** (o web, que é fictício, sempre devolve um nome). _Origem: consulta igual ao web; chave inexistente é hipótese._
- **RN-28 · Continuar.** Fica **desabilitado** enquanto a chave não for válida e consultada; o formulário vazio não mostra erro (o erro vem depois de digitar ou sair do campo). Chegando por contato, a chave vem preenchida e o botão já habilitado. _Origem: igual ao web e ao protótipo (Continuar desabilitado)._
- **RN-29 · O que a primeira versão não tem.** **Sem** o interruptor "Salvar como favorecido" (Tide, Q5). **Hipótese:** **sem** o campo "Nome/razão social (opcional)", já que o nome vem da consulta (Q12). "Você também pode usar": **Pix copia e cola** abre H6.A5, **Ler QR Code** abre H6.A7 e **Agência e conta** abre "Em breve nesta demonstração." até F6.A11. _Origem: Tide, Q5; o campo de nome é hipótese._

### Valor, confirmação e comprovante (H6.A4)

- **RN-30 · Valor e mensagem.** Valor pelas regras RN-02 e RN-06. **Mensagem opcional de até 140 caracteres**, com contador "N/140"; ao chegar a 140 não aceita mais. _Origem: igual ao web (H6.2-d; contrato do Pix: mensagem até 140)._
- **RN-31 · Envio imediato.** Na primeira versão o Pix é sempre **"Agora"**; o app **não oferece data futura**, "Pagar quando" nem recorrência. A data futura entra junto com o Pix agendado (F6.A9). _Origem: sugestão do PM no roadmap (item 9), a confirmar (Q16); no web, H6.2-g permite data futura._
- **RN-32 · Revisão.** Tela **"Confira o Pix"** com Para, CPF/CNPJ, Chave Pix (ou Cidade, quando veio do código), Instituição, Valor, Mensagem (se houver) e Quando: Agora, com o botão **"Confirmar Pix"**. Voltar edita sem perder os dados. _Origem: igual ao web (H6.2-e)._
- **RN-33 · Comprovante.** Título **"Pix enviado"**, com Valor, Para, CPF/CNPJ, Chave Pix (ou Cidade), Instituição, **Data e hora** no formato `dd/mm/aaaa às hh:mm` (hipótese: horário de Brasília), Mensagem (se houver) e o **identificador do Pix** com **"Copiar identificador"** (aviso **"Identificador copiado"**). Botões **"Compartilhar comprovante"** (hipótese: não está no web nem no protótipo) e **"Voltar ao Pix"**. _Origem: igual ao web (H6.2-e), com compartilhar como hipótese._
- **RN-34 · Efeitos do envio.** O Pix entra no razão como efetivado (aparece no extrato e no resumo), o limite disponível diminui, o contato recebe mais um envio (sobe nos contatos recorrentes) e o painel reflete a mudança. _Origem: igual ao web e ao contrato do IB (regras 1 e 4)._
- **RN-35 · Enviado para aprovação.** Acima da alçada (RN-08), a tela de resultado mostra **"Enviado para aprovação"**, com a frase **"O Pix sairá quando um aprovador liberar."** (hipótese de texto), e quem enviou **não** pode aprovar o próprio Pix (RN-08), **sem** identificador de Pix, e o número do cartão Aprovações do painel sobe. _Origem: igual à devolução do web (H6.8-d); frase é hipótese._

### Copia e cola (H6.A5)

- **RN-36 · Leitura do código.** O código é lido pelo padrão **BR Code** do Banco Central (Manual do BR Code, bcb.gov.br; versão e data da consulta: **verificar**, a consulta oficial não foi feita). Válido: mostra **Beneficiário** (nome), **Cidade** e **Valor**. Inválido, vazio de estrutura ou com mais de **512** caracteres (limite do BR Code, **verificar** no manual): **"Código Pix inválido"**. _Origem: igual ao web (H6.2-c)._
- **RN-37 · Valor fixo.** Código **com valor**: o valor **não pode ser mudado**. Código **sem valor**: a pessoa digita (RN-02 e RN-06). _Origem: igual ao web e Tide, Q3 ("valor fixo")._
- **RN-38 · O que a primeira versão não tem.** **Sem** Data de vencimento, Valor do título, Multa, Juros de mora, Abatimento, Valor a pagar nem "Pagar quando" (Escolher data ou No vencimento). O app mostra só o valor que o código traz e não calcula nada. O exemplo do protótipo (título de R$ 1.235,00 e valor a pagar de R$ 1.000,00, com vencimento em 10/03 e data escolhida de 05/03) **não vira regra**. _Origem: Tide, Q3._
- **RN-39 · Código de cobrança com vencimento.** **Hipótese:** se o serviço indicar que o código é de cobrança com vencimento, o app **não paga** e mostra **"Este código tem vencimento. O app ainda não paga este tipo de código."**; se o serviço não indicar, vale RN-37 (paga o valor lido). Pendente da Q11. _Origem: hipótese._

### Receber Pix (H6.A6)

- **RN-40 · Chave e tipo.** Só chave **ativa** pode cobrar (portabilidade, não). Com uma chave ativa, ela já vem escolhida; com mais de uma, vem a primeira da lista (hipótese). Tipos: **Estático** (reutilizável, valor opcional, sem identificador próprio) e **Dinâmico** (cobrança única, **valor obrigatório**, **validade de 24 horas** a partir de quando foi gerado). _Origem: igual ao web (como construído); texto de H6.5 só descreve o estático (Q17)._
- **RN-41 · Valor e descrição.** Valor opcional no estático, obrigatório no dinâmico, maior que zero, até 10 dígitos (R$ 99.999.999,99). **Descrição** opcional, até **72 caracteres** (menos quanto a chave ocupar no código, como no web), sem acentos no código. Sem valor: **"Sem valor definido"**. _Origem: igual ao web (H6.5-a)._
- **RN-42 · QR e código.** Mostra a imagem do QR Code, o valor (ou "Sem valor definido"), a validade (no dinâmico) e o **código copia e cola**. **Copiar** mostra **"Código copiado"**. **Compartilhar** abre a folha do sistema (no web é "baixar a imagem"). O QR Code é sempre desenhado com alto contraste, nos dois temas. Ocultar valores esconde o texto do valor, não a imagem do QR Code. _Origem: igual ao web (H6.5-b); compartilhar muda no app._
- **RN-43 · Últimos QR Codes.** Os **10** mais recentes, do mais novo ao mais antigo, com valor, descrição, data e **situação**: **Aberta**, **Paga** ou **Expirada** (o dinâmico em aberto passa a Expirada depois das 24 horas). Tocar abre o QR Code de novo. Sem nenhum: **"Nenhum QR Code gerado agora"**. _Origem: igual ao web (H6.5-d)._
- **RN-44 · Sem chave ativa.** **"Você ainda não tem chave Pix. Cadastre uma chave para gerar cobranças."**, o botão "Ir para Minhas chaves" (abre "Em breve" até F6.A10) e o botão de gerar desabilitado. _Origem: igual ao web (H6.5-c), texto adaptado._

### Ler QR Code (H6.A7)

- **RN-45 · Câmera e permissão.** Na primeira vez o aparelho pede a permissão com o texto **"Usamos a câmera só para ler o QR Code do Pix."**. Com a câmera ativa a instrução é **"Aponte a câmera para o QR Code do Pix."**. A imagem da câmera não é gravada nem enviada. _Origem: novo no app (o web lê no navegador)._
- **RN-46 · Leitura.** QR Code Pix válido: leitura imediata e abre H6.A5 já preenchida; a confirmação e o comprovante são os de H6.A4. QR Code que **não é de Pix**: **"Este QR Code não é de Pix."**, e a câmera continua. QR de Pix corrompido: **"Código Pix inválido"**. Um QR Code gerado em Receber Pix lido aqui bate (nome, valor e identificador). _Origem: igual ao web (H6.10-a, b, e); mensagem de "não é Pix" muda para a câmera._
- **RN-47 · Sem câmera ou sem permissão.** Permissão negada: **"Para ler o QR Code, permita o uso da câmera."**, com **"Abrir ajustes"** e **"Colar código"**. Aparelho sem câmera ou câmera em uso: **"Não foi possível usar a câmera."** com **"Colar código"**. "Colar código" abre H6.A5. Nunca é erro de tela. _Origem: igual ao web (H6.10-c: sem câmera, o outro caminho continua)._
- **RN-48 · O que a primeira versão não tem.** Sem leitura de imagem da galeria, sem lanterna e sem Pix por aproximação. _Origem: fora do pedido; só entra se o Design desenhar._

### Fluxo de caixa Pix (H6.A8)

- **RN-49 · Períodos.** **Últimos 7 dias, 15, 30 e 60**, padrão 7 (Q4). O fluxo e o resumo têm **seletores separados**. _Origem: Tide, Q4 (muda no app; o web usa 1D a 1A)._
- **RN-50 · Totais.** **Entrada total** e **Saída total** são as somas do período; o **saldo do período** (número com ⇅ no topo) é **entradas menos saídas**. _Origem: protótipo (as contas fecham: 325.227,80 − 173.108,79 = 152.119,01); no web é igual (entradas, saídas e saldo)._
- **RN-51 · Dia escolhido.** A linha **"Entradas ↙ R$ … Saídas ↗ R$ …"** mostra os valores do dia escolhido, que começa no **primeiro dia do período** (como o protótipo; o web começa no dia de mais entradas). Tocar ou arrastar muda o dia; "Dia anterior" e "Próximo dia" fazem o mesmo sem gesto. _Origem: protótipo; botões são proposta de acessibilidade (WCAG, sem depender de gesto)._
- **RN-52 · Gráfico.** **Duas linhas suaves** (entradas e saídas), uma **guia tracejada por dia**, o dia escolhido com a guia escura e um ponto em cada linha, **datas `dd/mm` no eixo** e **sem eixo de valores** (o web tem). Um ponto por dia. Com 15, 30 e 60 dias os rótulos do eixo ficam espaçados (o Design define). **Hipótese:** o dia é o dia civil de Brasília. As linhas não dependem só da cor (critério H6.A8-j). _Origem: protótipo e web; eixo de valores muda no app; fuso é hipótese._
- **RN-53 · Vazio e oculto.** Período sem Pix: **"Sem Pix neste período."**, com zeros. Ocultar valores esconde as linhas e todos os valores (`R$ *****`), mantendo datas e botões de período. _Origem: igual ao web (H6.1-g); vazio é novo._

## Requisitos não funcionais

- **RNF-01 · Segurança da confirmação.** Todo envio (chave, copia e cola, QR Code) exige confirmação (RN-09 a RN-12). O app não guarda senha nem token; a biometria passa só pela API do aparelho.
- **RNF-02 · Privacidade.** O documento de pessoa física de terceiros aparece mascarado. O app **não** registra em log chave, código Pix, valor nem documento. A imagem da câmera não sai do aparelho (RN-45).
- **RNF-03 · Segurança do canal.** Toda chamada ao BFF é autenticada; sessão expirada volta ao login do app (E02) e o que foi digitado no envio não é guardado (hipótese de comportamento).
- **RNF-04 · Idempotência.** Cada envio tem um identificador único; repetir a chamada nunca duplica o Pix (RN-12).
- **RNF-05 · Auditoria.** Todo envio guarda quem enviou, quando, valor, destino e **como foi confirmado** (biometria ou senha e token), além do identificador do Pix; o envio e a aprovação aparecem no razão e no histórico de Aprovações.
- **RNF-06 · Desempenho (hipótese de metas, o dev confirma).** O painel mostra o esqueleto em até 1 segundo e os dados em até 3 segundos em rede móvel comum; a consulta da chave responde em até 3 segundos, depois disso mostra "carregando" e então o erro de RN-27.
- **RNF-07 · Acessibilidade.** AA nos temas Escuro e Claro; leitor de tela (VoiceOver e TalkBack) em todas as telas; fonte do sistema ampliada até 200% sem cortar conteúdo; alvos de toque de pelo menos 44 × 44 pt (a confirmar com o Design); foco visível; nada depende só de cor nem só de gesto.
- **RNF-08 · Sem internet.** Dinheiro não é enfileirado: sem conexão o app avisa (RN-15) e não envia.
- **RNF-09 · Marca e dados.** Sem cor ou medida fixa nas telas (tokens do pacote `tema`); dados e nomes fictícios; nada da marca do protótipo.

## Dados de exemplo

Tudo inventado. Os CPF e CNPJ abaixo são números de teste, com dígitos verificadores corretos, usados só para validar o formato; neste documento não representam ninguém.

**Conta de demonstração.** Atlas Logística Ltda., CNPJ `11.222.333/0001-81`. Saldo `R$ 186.420,15`. Limite Pix disponível agora `R$ 80.000,00` (diurno). Alçada de quem opera `R$ 50.000,00`. Aprovações pendentes na categoria Pix: **4**.

**Pessoas e perfis.** Marina Duarte (Operador com V e I em Transacional, pode enviar), Caio Teixeira (Operador com só V em Transacional, não envia), Beatriz Lemos (Master, aprova o que a Marina enviar).

**Chaves da Atlas.** CNPJ `11.222.333/0001-81`; e-mail `financeiro@atlas.example`; celular `(11) 90000-1234`. Uma chave em portabilidade (não aparece no painel).

**Contatos (mais frequentes primeiro).**

- Nova Rota Transportes Ltda.: chave CNPJ `11.444.777/0001-61`; Pix; 14 envios.
- Rafael Moura (pessoa física): chave e-mail `rafael.moura@mail.example`; CPF `***.982.247-**`; Pix; 9 envios.
- Ateliê Verde Design: chave celular `(21) 90000-5678`; Pix; 7 envios.
- Horizonte Azul Comércio Ltda.: chave aleatória `3f2b8c1e-7a4d-4e5b-9c6a-1d2e3f4a5b6c`; Pix; 4 envios.
- Helena Prado: só agência `0123` e conta `45678-9` (banco fictício `001`), sem chave; Pix; 2 envios.

**Resumo, últimos 7 dias.** 12 Pix recebidos `R$ 48.320,00`; 9 Pix enviados `R$ 31.150,75`; 3 Pix agendados `R$ 6.400,00`.

**Fluxo de caixa, 12/12 a 18/12** (entradas / saídas por dia; saldo do período `R$ 17.169,25`):

- 12/12: entradas `R$ 6.200,00`; saídas `R$ 3.420,25`.
- 13/12: entradas `R$ 9.870,00`; saídas `R$ 5.100,00`.
- 14/12: entradas `R$ 5.140,00`; saídas `R$ 2.980,50`.
- 15/12: entradas `R$ 11.300,00`; saídas `R$ 6.740,00`.
- 16/12: entradas `R$ 4.410,00`; saídas `R$ 3.015,00`.
- 17/12: entradas `R$ 7.250,00`; saídas `R$ 4.995,00`.
- 18/12: entradas `R$ 4.150,00`; saídas `R$ 4.900,00`.

Totais: entradas `R$ 48.320,00`, saídas `R$ 31.150,75`.

**Cenários de envio** (Marina, conta Atlas):

- **Caminho feliz com biometria.** Nova Rota, `R$ 1.250,00`, mensagem "Frete de dezembro". Resultado: comprovante "Pix enviado".
- **Sem biometria cadastrada.** Igual ao anterior. Resultado: pede a senha (6 dígitos) e o token, e mostra o comprovante.
- **Token recusado.** Token `000000`. Resultado: "Token inválido ou expirado. Gere um novo código."
- **Valor zero.** `R$ 0,00`. Resultado: "Digite um valor maior que zero."
- **Acima do saldo.** `R$ 200.000,00`. Resultado: "Valor acima do saldo disponível."
- **Acima do limite.** `R$ 95.000,00`. Resultado: "Valor acima do limite Pix disponível agora."
- **Acima da alçada.** `R$ 60.000,00`. Resultado: "Enviado para aprovação".
- **Chave inválida.** `11.111.111/1111-11`. Resultado: "Chave Pix inválida".
- **Copia e cola com valor fixo.** Código de "Ipê Alimentos Ltda.", Campinas, `R$ 1.000,00`. Resultado: valor não editável; segue à revisão.
- **Copia e cola sem valor.** Código de "Ipê Alimentos Ltda.", sem valor. Resultado: aparece o campo Valor.
- **QR Code dinâmico.** `R$ 350,00`, descrição "Pedido 1042", chave CNPJ. Resultado: QR Code com validade de 24 horas.
- **Perfil sem permissão.** Caio (só V) abre o painel. Resultado: sem os atalhos Enviar e Receber; por link direto à tela de envio, "Você não tem acesso a esta tela. Fale com o Master da conta."
- **Quem inicia não aprova.** Marina envia R$ 60.000,00 (acima da alçada). Resultado: "Enviado para aprovação"; só a Beatriz vê "Aprovar", a Marina não.

Os códigos copia e cola dos cenários são gerados pelos testes com o mesmo formato do Banco Central (o web tem um gerador de código no pacote do IB); não coloque código de empresa real nos testes.

## Lacunas de contrato

O que as histórias pedem e `packages/contratos` (ou o BFF) **não tem hoje**. O PM decide se ativa o PO de Plataforma. Enquanto isso o app usa o serviço simulado (Q1).

1. **BFF sem rotas de Pix.** O BFF atende contas, extrato e TEF. Painel, chaves, cobrança, pagamento e agendamento de Pix não existem ali.
2. **Períodos de 7, 15, 30 e 60 dias.** `painelPixSchema.fluxos` usa 1D, 1S, 1M, 3M, 6M e 1A e `resumo` não tem período. O widget da Home (`widgetsHomeSchema.pix.resumo`) já tem 7, 15, 30 e 60, mas só com rótulo e valor, sem quantidade separada.
3. **Fluxo por dia.** Cada ponto do fluxo tem rótulo, entradas e saídas; serve se houver **um ponto por dia** e o saldo do período (calculável).
4. **Idempotência do pagamento.** `pagarPixSchema` não tem identificador da operação; `confirmarTransferenciaSchema` (E07) tem. RN-12 precisa dele.
5. **Resultado "enviado para aprovação".** `pagar` devolve só `PixTransacao`. O resultado de transferência (`resultadoTransferenciaSchema`) já separa `registrada` de `aprovacao`; o Pix precisa do mesmo.
6. **Consulta da chave.** Não há operação para consultar a chave e devolver nome, documento mascarado e instituição, nem o caso "chave não encontrada". Hoje é fictícia no front do web.
7. **Perfil e alçada de quem está logado.** O contrato de acessos tem a matriz por perfil e a alçada, mas o app precisa recebê-los da sessão para decidir RN-04 e RN-08.
8. **Contatos recorrentes por tipo.** `PixContato` só tem Pix (chave ou agência e conta); a etiqueta Pix, TEF e TED do protótipo não tem dado.
9. **Validade do QR dinâmico.** As 24 horas são calculadas no front do web; não estão no contrato de cobrança.
10. **Para depois (fora da primeira versão).** Vencimento, multa, juros de mora e abatimento no pagamento por código (Q3); favorecido por chave (Q5, `favorecidoSchema` pede banco, agência e conta).

## Perguntas em aberto

Q1 a Q7 já foram respondidas pelo Tide. Estas são novas. Cada uma tem a **recomendação** do PO e o que ela **trava**.

- **Q8. De onde vem o token no app?** O web diz "Gere um novo código no aplicativo". No app a pessoa já está no aplicativo. **Recomendação:** manter "token" de 6 dígitos e o texto sem "no aplicativo"; o Tide diz a origem (outro aplicativo, SMS, token do banco). **Trava:** texto de RN-11 e a tela do token (H6.A4).
- **Q9. A biometria vale para qualquer valor? E quantas tentativas de senha e token antes de bloquear?** **Recomendação:** sem teto, dentro do limite e da alçada; bloqueio pela regra de acesso do app (E02) quando existir. **Trava:** RN-13.
- **Q10. O que "Pix agendados" conta no Resumo quando o período muda?** Opções: (a) todos os agendados ativos, como o web; (b) agendados com envio nos próximos N dias; (c) agendados criados nos últimos N dias. **Recomendação:** (a) até o Design confirmar. **Trava:** RN-19.
- **Q11. Código copia e cola de cobrança com vencimento: pagar o valor lido ou avisar?** **Recomendação:** avisar, quando o serviço indicar que o código tem vencimento. **Trava:** RN-39 e H6.A5.
- **Q12. Sem "Salvar como favorecido", o campo "Nome/razão social (opcional)" sai da primeira versão?** **Recomendação:** sai. **Trava:** H6.A3 (RN-29).
- **Q13. TEF e TED em Transferir (e contatos com essa etiqueta, e contato só com agência e conta) abrem "Em breve" até o E07 e F6.A11?** **Recomendação:** sim. **Trava:** RN-25.
- **Q15. Com Ocultar valores ligado, o valor aparece na revisão e no comprovante?** **Recomendação:** aparece sempre, para ninguém confirmar um Pix sem ver o valor; o texto oculto fica `R$ *****`. **Trava:** RN-03, H6.A4.
- **Q16. A data futura ("Pagar quando") só sai junto com o Pix agendado, F6.A9?** **Recomendação:** sim (roadmap, item 9). **Trava:** RN-31.
- **Q17. O Receber Pix da primeira versão tem os dois tipos, Estático e Dinâmico (como o web foi construído)?** O texto de H6.5 só descreve o QR com ou sem valor. **Recomendação:** igual ao web, e o PM atualiza H6.5. **Trava:** RN-40 e H6.A6.

**Pedidos ao PM (não são dúvidas de regra).**

- O **E07** deve apontar para H6.A2 como história da tela Transferir do app.
- Confirmar **quem faz o componente do gráfico** de H6.A8 (o Tide disse que já está em andamento), para o cartão não duplicar.
- Atualizar o texto de **H6.5 do web** com o QR Code Dinâmico (Q17).
- Com a Q7 respondida, **reordenar F6.A8** (hoje etapa 3 no roadmap).

## Sugestão de cartões front-mobile

O `apps/app` ainda não tem estrutura definitiva: os caminhos abaixo são **prováveis** e a base do app (passo 7 da arquitetura) confirma. Todos os cartões são do papel **front-mobile**. O app usa só os pacotes `tema` e `contratos` e o BFF, com serviço simulado onde o BFF não tem (Q1). Cada cartão cobre o código, os testes dos critérios da história e a acessibilidade nos dois temas.

**Pré-requisito (fora desta lista).** A base do app: login, cabeçalho com saldo e olho, botão Início, navegação, tema e marca do CMS, e o ocultar valores compartilhado.

- **S1 · Serviço Pix do app.** Cliente do BFF para o Pix com o serviço simulado por trás (painel, consulta de chave, pagar, cobrar, cobranças), tipos de `packages/contratos`, hook de dados do Pix e o perfil e a alçada do usuário (RN-04, RN-08). Arquivos prováveis: `apps/app/src/servicos/pix/` e `apps/app/src/features/pix/usePix.ts`. **Depende de:** base do app.
- **S2 · Painel Pix (H6.A1).** Atalhos, busca, Resumo com períodos, Minhas chaves (copiar e compartilhar), cartão Aprovações, estados de erro e vazio. Arquivos prováveis: `apps/app/src/features/pix/painel/`. **Depende de:** S1 e a base do app. A faixa de atalhos e os chips de período podem ser componentes comuns do app.
- **S3 · Transferir (H6.A2).** Busca, opções Pix, TEF e TED (os dois últimos "Em breve") e contatos recorrentes. Arquivos prováveis: `apps/app/src/features/pix/transferir/`. **Depende de:** S2. Serve também ao E07.
- **S4 · Enviar por chave (H6.A3).** Formulário com reconhecimento do tipo, consulta, erros e atalhos "Você também pode usar". Arquivos prováveis: `apps/app/src/features/pix/chave/`. **Depende de:** S3.
- **S5 · Confirmação do envio.** Componente de biometria do aparelho com queda para senha de 6 dígitos e token (RN-09 a RN-13), usado por todos os envios. Arquivos prováveis: `apps/app/src/features/pix/confirmacao/`. **Depende de:** base do app (S1 só para o token da demonstração). Pode andar em paralelo a S3 e S4. **Fica travado em Q8** só no texto do token.
- **S6 · Valor, revisão e comprovante (H6.A4).** Valor com máscara, mensagem, regras de RN-06 a RN-08, revisão, resultado "Enviado para aprovação" e comprovante. Arquivos prováveis: `apps/app/src/features/pix/envio/`. **Depende de:** S4 e S5.
- **S7 · Pix copia e cola (H6.A5).** Leitura do código, valor fixo, erros, e entrada para S6. Arquivos prováveis: `apps/app/src/features/pix/copia-e-cola/`. **Depende de:** S6. Aguarda a resposta da Q11 só na regra RN-39.
- **S8 · Receber Pix (H6.A6).** Tipo estático e dinâmico, valor e descrição, QR Code, copiar e compartilhar, lista de últimos QR Codes, estados sem chave e sem cobrança. Arquivos prováveis: `apps/app/src/features/pix/receber/`. **Depende de:** S2 e S1; **Design** (sem protótipo); Q17.
- **S9 · Ler QR Code (H6.A7).** Câmera, permissão, leitura, caminho "Colar código" e entrada para S7. Arquivos prováveis: `apps/app/src/features/pix/ler-qr/`. **Depende de:** S7; **Design** (Figma sem PNG).
- **S10 · Fluxo de caixa Pix (H6.A8).** Bloco do painel: períodos, totais, dia escolhido, gráfico de duas linhas e as alternativas acessíveis. Arquivos prováveis: `apps/app/src/features/pix/painel/fluxo/` e o componente de gráfico do app. **Depende de:** S2 e do contrato com os períodos de 7, 15, 30 e 60 dias (lacuna 2); confirmar com o PM quem faz o gráfico para não duplicar.

**Dependências em resumo:** base do app → S1 → S2 → S3 → S4 → S6 → S7 → S9; S5 → S6; S2 → S8; S2 → S10. Os cartões S5 e S8 podem andar ao lado do caminho principal.
