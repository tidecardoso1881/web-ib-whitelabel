# E06 · Pix

**Onda 2 · Tamanho G · SDD: [E06](../sdd/E06-pix.md) · Contrato dos agentes: [pix-contrato.md](../pix-contrato.md)**

## Objetivo

Mostrar o Pix completo de uma empresa: enviar, pagar QR Code, cobrar, gerenciar chaves e agendar, a partir de uma tela inicial do Pix.

## Telas do Figma

PIX - Painel, Transferir - PIX (chave e dados bancários), Popup - confirmação PIX, Receber PIX, Minhas chaves PIX (e Portabilidade), Extrato PIX (Agendados, Recorrentes), Modal - Detalhes - PIX agendado.

## Organização (Tide, 12/12/2026)

O épico foi reorganizado nas **6 features** que o Tide definiu, uma por agente, construídas em paralelo depois da base (tela inicial). Os códigos das histórias antigas foram mantidos para não confundir os testes: H6.3 e H6.4 entraram em H6.2, e Ler QR Code ganhou o código novo H6.10.

| #    | Feature            | História | Agente | Situação        |
| ---- | ------------------ | -------- | ------ | --------------- |
| F6.1 | Tela inicial Pix   | H6.1     | 1      | Em construção   |
| F6.2 | Pagar com Pix      | H6.2     | 2      | Aguardando base |
| F6.3 | Ler QR Code        | H6.10    | 3      | Aguardando base |
| F6.4 | Cobrar com QR Code | H6.5     | 4      | Aguardando base |
| F6.5 | Minhas chaves      | H6.6     | 5      | Aguardando base |
| F6.6 | Pix agendado       | H6.9     | 6      | Aguardando base |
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
