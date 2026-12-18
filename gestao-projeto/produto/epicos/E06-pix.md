# E06 · Pix

**Onda 2 · Tamanho G · Canais: web (IB) e app · SDD: [E06](../sdd/E06-pix.md) · Contrato dos agentes: [pix-contrato.md](../pix-contrato.md)**

## Objetivo

Mostrar o Pix completo de uma empresa: enviar, pagar QR Code, cobrar, gerenciar chaves e agendar, a partir de uma tela inicial do Pix.

O Pix tem dois canais. O **web** (IB) já foi construído: as seções "Telas do Figma", "Organização" e "Histórias" abaixo são dele, e o [roadmap](../../01-roadmap.md) tem a situação. O **app** (React Native, `apps/app`) está em planejamento e tem a sua seção, [Pix no app](#pix-no-app), no fim deste arquivo.

## Telas do Figma

PIX - Painel, Transferir - PIX (chave e dados bancários), Popup - confirmação PIX, Receber PIX, Minhas chaves PIX (e Portabilidade), Extrato PIX (Agendados, Recorrentes), Modal - Detalhes - PIX agendado.

## Organização (Tide, 12/12/2026)

O épico foi reorganizado nas **6 features** que o Tide definiu, uma por agente, construídas em paralelo depois da base (tela inicial). Os códigos das histórias antigas foram mantidos para não confundir os testes: H6.3 e H6.4 entraram em H6.2, e Ler QR Code ganhou o código novo H6.10.

| #    | Feature            | História | Agente | Situação        |
| ---- | ------------------ | -------- | ------ | --------------- |
| F6.1 | Tela inicial Pix   | H6.1     | 1      | Finalizado      |
| F6.2 | Pagar com Pix      | H6.2     | 2      | Finalizado      |
| F6.3 | Ler QR Code        | H6.10    | 3      | Finalizado      |
| F6.4 | Cobrar com QR Code | H6.5     | 4      | Finalizado      |
| F6.5 | Minhas chaves      | H6.6     | 5      | Finalizado      |
| F6.6 | Pix agendado       | H6.9     | 6      | Finalizado      |
| —    | Extrato Pix        | H6.7     | —      | Rodada 2 (P02)  |
| —    | Devolver Pix       | H6.8     | —      | Rodada 2 (P02)  |

### Onde cada feature aparece na tela inicial (atalhos do protótipo do Tide, 12/12)

| Atalho                  | Abre                                                                                  | Agente  |
| ----------------------- | ------------------------------------------------------------------------------------- | ------- |
| Receber Pix             | Cobrar com QR Code                                                                    | 4       |
| Enviar Pix              | Pagar com Pix (chave, agência e conta, copia e cola), que tem o link para Ler QR Code | 2 (e 3) |
| Pix automático          | "Em breve": é o Pix Automático do Bacen, outro produto (fora desta rodada)            | —       |
| Enviar por planilha     | "Em breve" (fora desta rodada)                                                        | —       |
| Minhas chaves           | Minhas chaves                                                                         | 5       |
| Favorecidos cadastrados | "Em breve" (fora desta rodada)                                                        | —       |
| Limites da conta        | Área Limites ("Em breve" até o épico chegar)                                          | —       |
| Extrato Pix             | Extrato Pix (H6.7, P02)                                                               | —       |
| Aprovações (número)     | Área Aprovações ("Em breve" até o E9); o número é de pendentes                        | —       |
| Organizar atalhos       | Escolher quais atalhos aparecem (faixa padrão ShortcutStrip, guardado no navegador)   | —       |

Ler QR Code também abre direto pelo bloco "Enviar" da tela inicial ("Pagar com QR Code").

**Pix agendado não é Pix Automático (Tide, 12/12).** Pix agendado é um envio que o próprio cliente programa (uma vez ou recorrente). Pix Automático é o produto do Bacen em que o cliente autoriza um recebedor a debitar valores periódicos. Por isso o atalho "Pix automático" mostra "Em breve" e o Pix agendado abre pelo link "N Pix agendados" do bloco Resumo das transações.

Regras que valem para todas: computador e tablet; temas Escuro e Claro; o banco nasce neutro e muda só com a marca do visitante; todo valor usa "Ocultar valores"; dados fictícios; confirmação com senha eletrônica e token (na demonstração, qualquer senha de 6 dígitos e qualquer token menos 000000).

## Histórias

### H6.1 Tela inicial do Pix

**Como** usuário, **quero** ver o resumo do Pix num lugar só, **para** enviar, receber e acompanhar sem procurar.

- **a. Dado** que entrei no banco, **quando** clico em Pix no menu, **então** vejo a trilha "Início › Pix", o título "Pix" e os atalhos do protótipo, nesta ordem: Receber Pix, Enviar Pix, Pix automático, Enviar por planilha, Minhas chaves, Favorecidos cadastrados, Limites da conta, Extrato Pix, Aprovações (com o número de pendentes) e Organizar atalhos, que deixa escolher quais atalhos aparecem.
- **b. Dado** que estou na tela inicial do Pix, **quando** clico num atalho (Receber Pix abre Cobrar; Enviar Pix abre Pagar; o link "N Pix agendados" do Resumo abre Pix agendado; Pix automático, Enviar por planilha e Favorecidos cadastrados abrem "Em breve") ou num jeito de enviar (copia e cola, QR Code, agência e conta, chave Pix), **então** abro a tela daquela feature, com a trilha "Início › Pix › nome da tela"; o que ainda não existe mostra "Em breve nesta demonstração", sem erro.
- **c. Dado** que estou na tela inicial, **quando** olho "Contatos recorrentes", **então** vejo os 10 contatos para quem mais enviei Pix, com a chave (ou agência e conta) e um botão "Enviar Pix para <nome>" que abre Pagar já com esse contato.
- **d. Dado** que digito pelo menos 2 letras na busca de favorecido, **quando** existe um contato com esse nome ou documento (com ou sem acento), **então** ele aparece numa lista e leva a Pagar com ele; se não existe, vejo "Nenhum favorecido encontrado".
- **e. Dado** que tenho chaves ativas, **quando** olho "Minhas chaves", **então** vejo cada chave com o tipo e um botão de copiar, e "Gerir chaves Pix" leva a Minhas chaves; sem chave, vejo "Você ainda não tem chave Pix".
- **f. Dado** que olho a coluna da direita, **quando** troco o período do "Fluxo de caixa Pix" (1D, 1S, 1M, 3M, 6M, 1A), **então** as duas linhas suaves (entradas e saídas, com eixo em reais abreviados e uma guia tracejada por dia) e os totais de entradas (↙), saídas (↗) e saldo (⇅) mudam; ao clicar num dia do eixo, ele fica em destaque e as duas linhas ganham um ponto nele; abaixo vejo o Resumo das transações (recebidos, enviados, agendados), as Aprovações pendentes e os Limites disponíveis.
- **g. Dado** que ativei "Ocultar valores", **quando** abro a tela inicial do Pix, **então** todos os valores aparecem como "R$ •••" e o gráfico esconde as linhas e os valores do eixo.
- **h. Dado** que fiz algo em outra tela do Pix (cadastrei uma chave, enviei ou agendei um Pix), **quando** volto à tela inicial, **então** a mudança já aparece.

### H6.2 Pagar com Pix (chave, agência e conta, copia e cola)

**Como** usuário, **quero** enviar um Pix pela chave, por agência e conta ou colando o código, **para** pagar alguém em segundos.

- **a. Dado** que abro Pagar com Pix, **quando** escolho "Chave Pix" e digito a chave, **então** o tipo (CPF, CNPJ, e-mail, celular ou aleatória) é reconhecido sozinho e, se a chave for válida, vejo o nome e o documento mascarado de quem recebe; se não for, vejo "Chave Pix inválida".
- **b. Dado** que escolho "Agência e conta", **quando** preencho banco, agência, conta, tipo de conta, nome e CPF/CNPJ, **então** sigo para o valor; campo vazio ou CPF/CNPJ inválido mostra o erro no campo.
- **c. Dado** que escolho "Copia e cola", **quando** colo um código Pix válido, **então** vejo quem recebe, a cidade e o valor do código (que não pode ser mudado; sem valor no código, eu digito); código inválido mostra "Código Pix inválido".
- **d. Dado** que informei quem recebe, **quando** digito o valor e uma mensagem opcional, **então** valor zero, acima do saldo ou acima do limite disponível é recusado com o motivo.
- **e. Dado** que revisei os dados, **quando** confirmo, **então** peço senha eletrônica e token; com token recusado vejo o erro e posso tentar de novo; com sucesso vejo o comprovante (valor, para quem, chave ou conta, data e hora, identificador com copiar) e o Pix aparece na tela inicial.
- **f. Dado** que cheguei por um contato (tela inicial ou busca), **quando** a tela abre, **então** o contato já vem preenchido.
- **g. Dado** que escolho uma data futura em vez de "agora", **quando** confirmo, **então** o Pix vira um agendamento e aparece em Pix agendado.

### H6.10 Ler QR Code

**Como** usuário, **quero** pagar um QR Code Pix pelo computador, **para** quitar uma cobrança sem digitar nada.

- **a. Dado** que abro Ler QR Code, **quando** envio uma imagem (arrastando ou escolhendo o arquivo) com um QR Code Pix, **então** o código é lido no próprio navegador e vejo quem recebe, a cidade e o valor.
- **b. Dado** que a imagem não tem QR Code legível, ou o QR não é de Pix, **quando** ela é lida, **então** vejo "Não encontramos um QR Code Pix nesta imagem" e posso tentar outra ou colar o código.
- **c. Dado** que o computador tem câmera e eu permito o acesso, **quando** aponto o QR Code, **então** ele é lido como na imagem; sem câmera ou sem permissão, a opção de imagem continua disponível, sem erro.
- **d. Dado** que o QR Code foi lido, **quando** confirmo com senha e token, **então** vejo o comprovante, como em Pagar com Pix (H6.2-e).
- **e. Dado** que gerei um QR Code em Cobrar, **quando** leio esse QR Code aqui, **então** os dados batem com a cobrança (nome, valor e identificador).

### H6.5 Cobrar com QR Code

**Como** usuário, **quero** gerar um QR Code com ou sem valor, **para** cobrar um cliente.

- **a. Dado** que abro Cobrar com QR Code, **quando** escolho uma das minhas chaves, digito um valor (opcional) e uma descrição (opcional), **então** gero o QR Code e vejo a imagem, o valor (ou "Sem valor definido") e o código copia e cola.
- **b. Dado** que o QR Code foi gerado, **quando** clico em copiar o código, **então** vejo "Código copiado" e o código vai para a área de transferência; **quando** clico em baixar, salvo a imagem do QR Code.
- **c. Dado** que não tenho chave ativa, **quando** abro Cobrar, **então** vejo o aviso e o caminho para cadastrar uma chave em Minhas chaves.
- **d. Dado** que já gerei cobranças, **quando** olho a lista "Últimos QR Codes", **então** vejo valor, descrição, data e situação (aberta, paga, expirada), e posso abrir o QR Code de novo.

### H6.6 Minhas chaves

**Como** usuário, **quero** cadastrar, excluir e trazer chaves de outro banco, **para** organizar como recebo.

- **a. Dado** que abro Minhas chaves, **quando** a tela carrega, **então** vejo cada chave com tipo, valor, data de cadastro e copiar, e quantas ainda posso cadastrar (até 20 por conta PJ).
- **b. Dado** que cadastro uma chave CNPJ, e-mail, celular ou aleatória, **quando** confirmo com senha e token, **então** a chave aparece na lista e na tela inicial; CNPJ só pode ser o da empresa; chave repetida ou inválida é recusada com o motivo.
- **c. Dado** que excluo uma chave, **quando** confirmo no aviso de confirmação, **então** ela sai da lista e da tela inicial.
- **d. Dado** que peço a portabilidade de uma chave que está em outro banco, **quando** confirmo, **então** ela aparece como "Portabilidade em andamento", sem poder ser usada para cobrar até concluir.
- **e. Dado** que cheguei ao limite de chaves, **quando** tento cadastrar outra, **então** o botão fica indisponível com a explicação.
- **f. Dado** que tenho uma chave ativa, **quando** clico em compartilhar nela, **então** posso copiar um texto pronto com a chave, o tipo e o nome da empresa (ou usar o compartilhamento do sistema, quando o navegador oferece), e vejo "Chave copiada" ao copiar.
- **g. Dado** que não tenho nenhuma chave (todas excluídas), **quando** abro Minhas chaves, **então** vejo "Você ainda não tem chave Pix", a explicação de que é preciso uma chave para receber e o botão para cadastrar a primeira.

### H6.9 Pix agendado

**Como** usuário, **quero** agendar Pix únicos e recorrentes, **para** não esquecer pagamentos fixos.

- **a. Dado** que abro Pix agendado, **quando** a tela carrega, **então** vejo os agendamentos ativos do mais próximo ao mais distante, com para quem, valor, data, recorrência (única, semanal, mensal) e total do período.
- **b. Dado** que crio um agendamento, **quando** escolho quem recebe (contato ou chave), valor, data a partir de amanhã e recorrência (com data final opcional), **então**, depois de senha e token, ele aparece na lista e na tela inicial; data passada é recusada.
- **c. Dado** que abro um agendamento, **quando** vejo os detalhes, **então** posso cancelar só aquele envio ou a recorrência inteira, com confirmação.
- **d. Dado** que não tenho agendamentos, **quando** abro a tela, **então** vejo "Nenhum Pix agendado" e o botão para agendar.
- **e. Dado** que alterno entre "Agendados" e "Cancelados", **quando** troco a aba, **então** a lista mostra só os daquele tipo.
- **f. Dado** que abro um agendamento ativo, **quando** clico em Editar, mudo quem recebe, valor, data, recorrência ou descrição e confirmo com senha e token, **então** a lista mostra os dados novos. _(incluído em 12/12 pelo agente 6: o coordenador pediu editar e não havia critério)_

> **Pix agendado não é Pix Automático (Tide, 12/12).** Pix agendado são envios únicos e recorrentes que a própria empresa programa; o Pix Automático do Banco Central é a autorização de débito recorrente pedida pelo recebedor, que o pagador aprova uma vez. São conceitos diferentes: esta história é só o Pix agendado, e o Pix Automático fica para uma feature futura (o ponto de entrada da tela é definido pela base).
>
> **Requisito para H6.7 Extrato Pix e para o épico E05 Extrato:** os Pix agendados (únicos e cada envio das recorrências) aparecem no extrato Pix e no extrato da conta como lançamentos **futuros/programados**, separados dos realizados.

Requisito para as próximas rodadas (Tide, 12/12): todo Pix agendado ativo aparece como **lançamento futuro** no Extrato Pix (H6.7) e no Extrato da conta (épico Extrato), com data, para quem e valor. Cancelado sai dos dois.

### H6.7 Extrato Pix

**Como** usuário, quero ver os Pix enviados, recebidos, agendados e recorrentes, para acompanhar só o Pix. Os agendados ativos aparecem como lançamentos futuros (ver H6.9).

- **a. Dado** que clico no atalho "Extrato Pix", **quando** a tela abre, **então** vejo a trilha "Início › Pix › Extrato Pix" e a lista agrupada por dia (faixa do dia com o total do dia), do mais recente ao mais antigo.
- **b. Dado** a lista, **quando** escolho a aba Todos, Recebidos, Enviados ou Agendados, **então** só aparecem os daquele tipo; Agendados mostra os ativos como futuros (data, para quem, valor, "Recorrente" quando for).
- **c. Dado** o filtro de período e a busca por nome ou chave, **quando** uso, **então** a lista se ajusta; sem resultado aparece o estado vazio com a ação "Limpar filtros".
- **d. Dado** uma linha realizada, **quando** clico, **então** abre o comprovante; numa linha "Pix recebido" há a ação "Devolver" (vai para H6.8).
- **e. Dado** "Ocultar valores", **quando** ligo, **então** nenhum valor aparece.
- **f. Dado** que cancelo um agendamento em Pix agendado, **quando** volto ao Extrato Pix, **então** ele não aparece mais.
- **g. Dado** que o recurso "Devolver Pix" está bloqueado na demonstração, **quando** vejo um Pix recebido no extrato, **então** o "Devolver" mostra um cadeado e o aviso "(bloqueado na demonstração)" para o leitor de tela.
- **h. Dado** um Pix recorrente com envios futuros, **quando** abro a aba Agendados, **então** cada envio futuro aparece numa linha (até 3), sem passar da data final.

### H6.8 Devolver Pix

**Como** usuário, quero devolver um Pix recebido, total ou parcial, para corrigir um recebimento errado.

- **a. Dado** um Pix recebido, **quando** clico em "Devolver", **então** abre `/banco/pix/devolver/:id` com os dados do Pix e o valor que ainda pode ser devolvido.
- **b. Dado** que escolho total ou parcial (valor maior que zero e até o disponível) e um motivo (lista: "Pagamento em duplicidade", "Valor errado", "Não reconheço", "Outro" com texto até 140 caracteres), **quando** confirmo com token, **então** vejo o comprovante da devolução.
- **c. Dado** a devolução feita, **quando** volto ao Extrato Pix, **então** ela aparece como "Pix devolvido" e o disponível para devolver diminui; devolvido por inteiro, o botão some.
- **d. Dado** uma devolução acima do limite Pix disponível, **quando** confirmo, **então** ela não é gravada e aparece o erro de limite; acima da alçada, ela vai para a fila de Aprovações ("Enviado para aprovação").
- **e. Dado** "Ocultar valores", **quando** uso a tela de devolução, **então** a ajuda e o erro do valor não mostram o número.
- **f. Dado** um Pix recebido que vem da Home (movimento antigo, como "m2"), **quando** clico em "Devolver", **então** abre a devolução dele.

## Pix no app

**Canal: app (React Native, `apps/app`) · PM, 18/12/2026 · Ordem e critérios: [roadmap](../../01-roadmap.md) · Perguntas ao Tide: [decisões](../../02-decisoes.md)**

O app terá o Pix a partir de quatro telas de protótipo: painel Pix, Transferir, Pix por chave e Pix por QR Code e copia e cola. Esta seção diz quais features o app tem, de que tela cada uma parte e em que pé está. As histórias detalhadas são do PO.

### Ponto de partida

- **O app ainda não existe.** `apps/app` não está no repositório. Na [arquitetura](../../arquitetura.md) ele é o passo 7 ("não iniciado"), depois do core e do BFF (pergunta Q1).
- **Os contratos de Pix já existem.** `packages/contratos` cobre painel, chaves, cobrança, pagamento, agendamento e devolução, e o app usa tema, contratos e BFF (não os componentes web). Faltam três coisas que o protótipo pede: Pix com vencimento (Q3), períodos do painel (Q4) e favorecido por chave (Q5).
- **Os protótipos são parciais.** São quatro telas em PNG. O Figma do app tem mais páginas ("3. Transferir via dados bancários" e "4. QR Code") sem PNG no cache de imagens, e nenhuma tela mostra valor, confirmação ou comprovante.
- **Regras que valem no app**, já decididas pelo Tide: Pix agendado não é Pix Automático; todo valor respeita "Ocultar valores"; dados fictícios; nada da marca do protótipo; o banco nasce neutro e a marca vem do CMS, com o tema do pacote `tema`. O PO parte das histórias do web e marca, regra por regra, o que muda no app.
- **Regras ainda sem resposta para o app:** como o envio é confirmado (Q2) e o Pix com vencimento (Q3).

### Features do app

| Código | Feature                          | Tela de referência                  | Canal | Situação           |
| ------ | -------------------------------- | ----------------------------------- | ----- | ------------------ |
| F6.A1  | Painel Pix                       | 1 Painel Pix                        | App   | Protótipo recebido |
| F6.A2  | Transferir (escolha e contatos)  | 2 Transferir escolha e contatos     | App   | Protótipo recebido |
| F6.A3  | Enviar Pix por chave             | 3 Transferencia Pix por chave       | App   | Protótipo recebido |
| F6.A4  | Valor, confirmação e comprovante | Nenhuma                             | App   | Sem protótipo      |
| F6.A5  | Pix copia e cola                 | 4 Pix QR code e copia e cola        | App   | Protótipo parcial  |
| F6.A6  | Receber Pix (cobrar com QR Code) | Nenhuma (atalho Receber do painel)  | App   | Sem protótipo      |
| F6.A7  | Ler QR Code com a câmera         | Figma: 4. QR Code (sem PNG)         | App   | Figma sem PNG      |
| F6.A8  | Fluxo de caixa Pix               | 1 Painel Pix (bloco Fluxo de caixa) | App   | Protótipo recebido |
| F6.A9  | Pix agendado                     | Nenhuma (contagem no painel)        | App   | Sem protótipo      |
| F6.A10 | Minhas chaves (gestão)           | 1 Painel Pix (bloco Minhas chaves)  | App   | Sem protótipo      |
| F6.A11 | Enviar Pix por agência e conta   | Figma: 3. dados bancários (sem PNG) | App   | Figma sem PNG      |

**Situação:** "Protótipo recebido" tem PNG e falta a história do PO. "Protótipo parcial" tem PNG, mas faltam passos ou há dúvida. "Figma sem PNG" é página que existe no Figma e não foi exportada. "Sem protótipo" é o que o Design ainda precisa desenhar. Nenhuma feature tem história escrita nem código.

A numeração segue a prioridade de 18/12 (etapas e porquê no [roadmap](../../01-roadmap.md)). Se a ordem mudar, os códigos ficam. Os códigos das histórias são do PO; para não colidir com H6.1 a H6.10 do web, a sugestão é H6.A1, H6.A2 e assim por diante.

### O que cada protótipo mostra

- **1 Painel Pix:** dados da conta com saldo e "ocultar valores"; título "Pix" com voltar; faixa de atalhos que continua além da borda (Enviar, Receber, Pix automático, Chaves, Limites); "Enviar Pix" com busca de favorecido; "Fluxo de caixa Pix" com total, períodos (últimos 7 dias, 15, 30 e 60), entradas, saídas e gráfico de duas linhas; "Minhas chaves" com copiar e compartilhar em cada chave e "Ir para Minhas chaves"; "Resumo de transações" (Pix recebidos, enviados e agendados, com quantidade e valor, nos mesmos períodos); cartão de aprovações pendentes na categoria Pix; botão Início fixo no rodapé.
- **2 Transferir escolha e contatos:** título "Transferir"; busca de favorecido por nome, CPF/CNPJ ou chave Pix; escolha do tipo (Pix, TEF ou TED); "Contatos recorrentes" com um aviso explicativo e, em cada contato, a etiqueta do tipo e a seta para transferir de novo.
- **3 Transferencia Pix por chave:** "Transferência Pix" com Chave Pix (CPF/CNPJ, celular, e-mail ou aleatória), Nome/razão social (opcional), interruptor "Salvar como favorecido" e Continuar (desabilitado com o formulário vazio). Abaixo, "Você também pode usar": Pix copia e cola, Ler QR Code e Agência e conta. O saldo aparece oculto (`R$ *****`).
- **4 Pix QR code e copia e cola:** "Transferência Pix" com "Código QR code" (o código), Beneficiário, Data de vencimento, Valor do título, Multa, Juros de mora, Abatimento, Valor a pagar, "Pagar quando" (Escolher data ou No vencimento) com a data, Valor e Continuar.

### Próximos passos

Quem faz o quê, nesta ordem: o Design confirma, o PO escreve, o PM valida e só então o dev recebe a etapa. O dev só começa quando houver a base do app e a resposta da Q1.

**O que o PO de Transferências e Pagamentos escreve**

1. **Etapa 1, até terça 22/12:** as histórias de F6.A1 a F6.A4, no padrão 3C (cartão, conversa e confirmação), com critérios Dado/Quando/Então e regras de negócio numeradas. Partir das histórias do web (H6.1 e H6.2) e do E07 (Transferir), marcando em cada regra se é "igual ao web" ou "muda no app".
2. **Etapa 2, até quarta 23/12:** as histórias de F6.A5 a F6.A7, partindo de H6.2-c, H6.5 e H6.10. F6.A5 só fecha depois da resposta da Q3; sem a resposta, o PO entrega o que não depende dela e deixa a dúvida escrita na história.
3. **Etapas 3 e 4 (F6.A8 a F6.A11):** não escrever agora. O PM chama quando a etapa 1 estiver validada.
4. **Uma história só para a tela Transferir (F6.A2).** Ela serve ao Pix (E06) e a TEF e TED (E07), e o mesmo PO cuida dos dois épicos: escreve uma vez e o outro épico aponta para ela. O E06 descreve só o caminho Pix.
5. **Tela de referência e canal em cada história**, pelo nome do PNG da tabela acima.
6. **Lacunas de contrato:** o PO lista o que a história pede e `packages/contratos` não tem. Já vistas: vencimento, multa, juros e abatimento no pagamento por código; períodos de 7, 15, 30 e 60 dias no painel; favorecido por chave. O PM decide se ativa o PO de Plataforma.
7. **Dúvida que não está no web nem no protótipo vira pergunta ao Tide, nunca regra.** O PO manda a pergunta ao PM. As abertas hoje são Q1 a Q7.

**O que o Design confirma, até segunda 21/12**

1. **Telas que faltam no cache:** exportar as páginas "3. Transferir via dados bancários" e "4. QR Code" do Figma do app, ou dizer que não existem.
2. **Telas a desenhar para a etapa 1:** valor e mensagem opcional, revisão, comprovante e os estados de erro e vazio (chave inválida, sem favorecido, valor acima do saldo ou do limite). A tela de confirmação espera a Q2.
3. **Exemplo do copia e cola:** título de R$ 1.235,00 com multa, juros e abatimento zerados e valor a pagar de R$ 1.000,00, e vencimento (10/03) depois da data escolhida (05/03). Confirmar se são só dados de exemplo e se o campo Valor é editável (a regra é do Tide, Q3).
4. **Faixa de atalhos do painel:** ela é cortada no protótipo. Listar todos os atalhos e a ordem; quais existem no app é a Q6.
5. **Componentes do app:** para cada um, o nome, os estados (normal, foco, erro, desabilitado, carregando e vazio) e o que sai do pacote `tema`. Os que aparecem nos protótipos: faixa de atalhos rolável, cartão de chave com copiar e compartilhar, busca arredondada, campo com linha inferior, botão principal (normal e desabilitado), chips de período, seletor de duas opções (Escolher data e No vencimento), interruptor, etiqueta de tipo (Pix, TEF e TED), aviso informativo, gráfico de duas linhas e botão Início fixo.
6. **Temas e marca:** os PNG mostram um tema só. Confirmar o protótipo nos temas Escuro e Claro, com a marca vinda do CMS e contraste AA.
7. **Texto do valor oculto:** o protótipo usa `R$ *****` e o web usa `R$ •••`. Dizer qual vale no app.

**O que fica fora**

- Pix por aproximação e MED: fora do escopo deste pedido.
- Pix automático: produto do Bacen, diferente do Pix agendado. Como no web, a proposta é "Em breve" no app (Q6).
- Limites e Aprovações como áreas: o painel só tem o ponto de entrada, e as áreas são de outros épicos (E12 e E9) (Q6).
- Extrato Pix, Devolver Pix, Enviar por planilha, Favorecidos cadastrados e Organizar atalhos no app: sem protótipo (Q6).
- TEF e TED: são do E07.
- Histórias detalhadas e código: o PM só prioriza. As histórias são do PO e o código é do dev.
- Mudanças de contrato, BFF e core: se aparecerem, vão para o PO de Plataforma.

**Validação do PM:** quando as histórias de uma etapa chegarem, o PM confere o padrão 3C com Dado/Quando/Então, as regras numeradas, a tela de referência, o canal e se nenhuma regra foi inventada. Só depois a etapa segue ao dev.

**Perguntas ao Tide**, abertas em [02-decisoes.md](../../02-decisoes.md#pix-no-app-perguntas-abertas-ao-tide): Q1 quando o app começa; Q2 como o app confirma um envio; Q3 se o app paga Pix com vencimento; Q4 períodos do painel; Q5 favorecido por chave; Q6 atalhos e áreas além dos protótipos; Q7 ordem do gráfico.
