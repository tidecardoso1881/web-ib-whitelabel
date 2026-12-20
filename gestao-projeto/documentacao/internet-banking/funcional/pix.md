# Pix · Internet Banking (funcional)

- **Produto:** Internet Banking (web e app)
- **Área:** Pix
- **Tipo:** funcional
- **Fontes:** [E06 Pix](../../../produto/epicos/E06-pix.md), [SDD E06](../../../produto/sdd/E06-pix.md), [contrato dos agentes do Pix](../../../produto/pix-contrato.md), [contrato do IB](../../../produto/contrato-ib.md), [registro de decisões](../../../02-decisoes.md), [contrato `pix.ts`](../../../../packages/contratos/src/pix.ts)
- **Estado:** rascunho, para revisão do PO
- **Atualizada em:** 18/12/2026

## 1. Visão geral

O Pix do Internet Banking mostra o Pix completo de uma empresa a partir de uma tela inicial: enviar, pagar um QR Code, cobrar, gerenciar chaves, agendar, acompanhar o extrato e devolver um Pix recebido.

Tudo roda com **dados fictícios** e serviços simulados no navegador. Nenhum dinheiro se move de verdade e nenhuma consulta sai para a rede Pix. A confirmação usa senha eletrônica e token de demonstração (RN-16).

O que existe hoje, por tela (situação conforme o [SDD E06](../../../produto/sdd/E06-pix.md) e o código):

- **Painel do Pix** (H6.1): entregue.
- **Pagar com Pix** (H6.2): entregue.
- **Ler QR Code** (H6.10): entregue.
- **Cobrar com QR Code** (H6.5): entregue.
- **Minhas chaves** (H6.6): entregue.
- **Pix agendado** (H6.9): entregue.
- **Extrato Pix** (H6.7): entregue (P02).
- **Devolver Pix** (H6.8): entregue (P02 e P02b).
- **Pix automático, Enviar por planilha e Favorecidos cadastrados:** "Em breve", fora desta rodada.

O E06 e o registro de decisões ainda mostram algumas telas como "aguardando base" ou "próxima rodada". Isso está em [Pendências](#9-pendências).

## 2. Perfis de usuário

- **Usuário:** opera a conta da empresa. Envia, cobra, cadastra chaves, agenda e devolve. _Origem: E06; [personagens dos épicos](../../../produto/epicos/README.md)._
- **Aprovador:** aprova ou reprova o que passa da alçada. No Pix, hoje só a devolução acima da alçada vai para a fila (RN-57). _Origem: E06 H6.8-d; E09._
- **Perfis de acesso (E12):** Administrador, Aprovador, Operador e Consulta existem no cadastro de usuários, mas **não há regra de Pix por perfil** (seção 6). _Origem: E12 H12.2-b._

## 3. Jornadas

### 3.1 Mapa das telas

```mermaid
flowchart LR
  painel["Painel do Pix<br/>/banco/pix"]
  pagar["Pagar com Pix<br/>chave, agência e conta, copia e cola"]
  lerqr["Ler QR Code"]
  cobrar["Cobrar com QR Code"]
  chaves["Minhas chaves"]
  agendado["Pix agendado"]
  extrato["Extrato Pix"]
  devolver["Devolver Pix"]
  embreve["Em breve<br/>Pix automático, planilha, favorecidos"]
  limites["Limites"]
  aprovacoes["Aprovações"]

  painel --> pagar
  painel --> lerqr
  painel --> cobrar
  painel --> chaves
  painel --> agendado
  painel --> extrato
  painel --> embreve
  painel --> limites
  painel --> aprovacoes
  pagar --> lerqr
  pagar -->|"data futura"| agendado
  lerqr -->|"código lido"| pagar
  cobrar -.->|"sem chave ativa"| chaves
  extrato -->|"Pix recebido"| devolver
  devolver -.->|"acima da alçada"| aprovacoes
```

### 3.2 Enviar um Pix

O envio tem quatro jeitos de informar quem recebe e o mesmo caminho depois do valor.

```mermaid
flowchart TD
  inicio(["Enviar Pix"]) --> modo{"Como informar quem recebe?"}
  modo -->|"chave"| chave["Digita a chave<br/>o tipo é reconhecido sozinho"]
  modo -->|"agência e conta"| conta["Preenche banco, agência, conta,<br/>tipo, nome e CPF ou CNPJ"]
  modo -->|"copia e cola"| codigo["Cola o código Pix"]
  modo -->|"QR Code"| qr["Lê o QR Code por imagem ou câmera"]
  chave --> valor["Informa o valor e a mensagem<br/>o valor do código não muda"]
  conta --> valor
  codigo --> valor
  qr --> valor
  valor --> quando{"Quando enviar?"}
  quando -->|"agora"| revisar["Revisa os dados"]
  quando -->|"data futura"| revisar
  revisar --> confirma["Senha eletrônica e token"]
  confirma -->|"token recusado"| confirma
  confirma -->|"aceito, envio agora"| comprovante(["Comprovante e Pix no painel"])
  confirma -->|"aceito, data futura"| agendamento(["Agendamento em Pix agendado"])
```

### 3.3 Painel

1. O usuário clica em Pix no menu.
2. Vê a trilha "Início › Pix", o título, os atalhos, os jeitos de enviar, os contatos recorrentes, as chaves, o fluxo de caixa, o resumo, as aprovações pendentes e os limites.
3. Pode buscar um favorecido, trocar o período do fluxo e abrir qualquer tela do Pix.

**Resultado:** o usuário enxerga o Pix da empresa num lugar só e chega a cada tela em um clique. Regras: RN-01 a RN-10.

### 3.4 Enviar por chave

1. No painel, "Enviar Pix" abre Pagar com Pix. O usuário escolhe "Chave Pix" e digita a chave.
2. A tela reconhece o tipo (CPF, CNPJ, e-mail, celular ou aleatória) e mostra o nome e o documento mascarado de quem recebe.
3. O usuário informa o valor e, se quiser, uma mensagem.
4. Revisa, confirma com senha eletrônica e token e vê o comprovante.

**Resultado:** comprovante com valor, para quem, chave, data e hora e identificador (com copiar). O Pix aparece no painel e no extrato. Regras: RN-11, RN-14 a RN-17, RN-21.

### 3.5 Enviar por agência e conta

Igual a 3.4, mas o usuário preenche banco, agência, conta, tipo de conta, nome e CPF ou CNPJ de quem recebe. Cada erro aparece no próprio campo. Contato da agenda já vem preenchido. Regras: RN-12, RN-18.

### 3.6 Enviar por copia e cola

1. O usuário escolhe "Copia e cola" e cola o código Pix.
2. A tela mostra quem recebe, a cidade e o valor do código. Se o código traz valor, ele não pode ser mudado; se não traz, o usuário digita.
3. Confirma com senha eletrônica e token e vê o comprovante.

**Resultado:** como em 3.4. Código inválido mostra "Código Pix inválido". Regras: RN-13, RN-14, RN-16.

### 3.7 Pagar um QR Code

1. No painel, o bloco Enviar leva a "Ler QR Code".
2. O usuário envia uma imagem com o QR Code (arrastando ou escolhendo o arquivo) ou aponta a câmera, se o computador tiver uma e ele permitir.
3. A tela mostra quem recebe, a cidade e o valor. O usuário confere e confirma com senha eletrônica e token.

**Resultado:** comprovante, como em Pagar com Pix. Imagem sem QR Code Pix mostra "Não encontramos um QR Code Pix nesta imagem". Regras: RN-22 a RN-28.

### 3.8 Receber: cobrar com QR Code

1. No painel, "Receber Pix" abre Cobrar com QR Code.
2. O usuário escolhe uma das chaves ativas, informa um valor e uma descrição (os dois são opcionais) e gera o QR Code.
3. Vê a imagem, o valor (ou "Sem valor definido") e o código copia e cola. Pode copiar, baixar a imagem ou compartilhar.
4. A lista "Últimos QR Codes" mostra as cobranças e deixa reabrir cada uma.

**Resultado:** um QR Code para o cliente pagar. Sem chave ativa, a tela leva a Minhas chaves. Regras: RN-29 a RN-35.

### 3.9 Gerir as chaves

1. "Minhas chaves" lista as chaves com tipo, valor, data de cadastro e copiar, e diz quantas ainda podem ser cadastradas.
2. O usuário cadastra uma chave (CNPJ, e-mail, celular ou aleatória) ou pede a portabilidade de uma chave de outro banco. Os dois pedem senha eletrônica e token.
3. Pode excluir uma chave, depois de confirmar, e compartilhar uma chave ativa.

**Resultado:** a lista e o painel mudam na hora. Regras: RN-36 a RN-42.

### 3.10 Agendar um Pix

1. O usuário abre Pix agendado, pelo link "N Pix agendados" do Resumo do painel, ou escolhe uma data futura em Pagar com Pix.
2. Escolhe quem recebe (contato ou chave), o valor, a data (a partir de amanhã) e a recorrência: uma vez, toda semana ou todo mês, com data final opcional.
3. Confirma com senha eletrônica e token.
4. Depois, pode ver os detalhes, editar, cancelar só o próximo envio ou cancelar a recorrência inteira.

**Resultado:** o agendamento aparece em Pix agendado, no painel e, como lançamento futuro, no extrato. Regras: RN-19, RN-20, RN-43 a RN-51.

### 3.11 Acompanhar e devolver

1. "Extrato Pix" lista os Pix por dia, com abas Todos, Recebidos, Enviados e Agendados, filtro de período e busca.
2. Numa linha realizada, o usuário abre o comprovante. Numa linha "Pix recebido", usa "Devolver".
3. Escolhe devolver o valor total ou parte dele, informa o motivo e confirma com senha eletrônica e token.

**Resultado:** a devolução aparece no extrato como "Pix devolvido" e o valor disponível para devolver diminui. Regras: RN-52 a RN-57.

## 4. Regras de negócio

Cada regra cita a origem. `H6.x-a` é o critério (Dado/Quando/Então) da história no [E06](../../../produto/epicos/E06-pix.md). "SDD" é o [SDD E06](../../../produto/sdd/E06-pix.md).

### 4.1 Painel

- **RN-01** O painel mostra a trilha "Início › Pix", o título "Pix" e os atalhos nesta ordem: Receber Pix, Enviar Pix, Pix automático, Enviar por planilha, Minhas chaves, Favorecidos cadastrados, Limites da conta, Extrato Pix, Aprovações (com o número de pendentes) e Organizar atalhos, que deixa escolher quais atalhos aparecem. _Origem: E06 H6.1-a._
- **RN-02** Pix automático, Enviar por planilha e Favorecidos cadastrados abrem "Em breve nesta demonstração", sem erro. _Origem: E06 H6.1-b e tabela de atalhos._
- **RN-03** Pix agendado não é Pix Automático. Pix agendado é o envio que o próprio cliente programa, uma vez ou de forma recorrente. Pix Automático é o produto do Banco Central em que o cliente autoriza um recebedor a debitar valores periódicos; fica para uma rodada futura. _Origem: E06 "Organização" e H6.9; 02-decisoes.md, 12/12/2026 ("E6 Pix em 6 agentes paralelos")._
- **RN-04** "Contatos recorrentes" mostra os 10 contatos para quem mais se enviou Pix, com a chave (ou agência e conta) e o botão "Enviar Pix para" com o nome do contato, que abre Pagar já com o contato. _Origem: E06 H6.1-c._
- **RN-05** A busca de favorecido começa com 2 letras, procura por nome ou documento, com ou sem acento, e leva a Pagar com o contato. Sem resultado, mostra "Nenhum favorecido encontrado". _Origem: E06 H6.1-d._
- **RN-06** "Minhas chaves" no painel mostra cada chave ativa com o tipo e o botão de copiar; "Gerir chaves Pix" leva a Minhas chaves. Sem chave, mostra "Você ainda não tem chave Pix". _Origem: E06 H6.1-e._
- **RN-07** "Fluxo de caixa Pix" tem os períodos 1D, 1S, 1M, 3M, 6M e 1A e mostra entradas, saídas e saldo do período. Abaixo ficam o Resumo das transações (recebidos, enviados e agendados), as Aprovações pendentes e os Limites disponíveis. _Origem: E06 H6.1-f._
- **RN-08** O número "Pix agendados" do Resumo soma só o próximo envio de cada agendamento; a tela Pix agendado soma todos os envios dos próximos 30 dias. Os números são diferentes de propósito, com nomes diferentes na tela. _Origem: SDD H6.9 "Riscos e decisões"._
- **RN-09** Com "Ocultar valores" ligado, todo valor do Pix aparece como "R$ •••" e o gráfico esconde as linhas e os valores do eixo. A regra vale em todas as telas do Pix. _Origem: E06 H6.1-g e H6.7-e; E06 "Regras que valem para todas"._
- **RN-10** O que o usuário faz em outra tela do Pix (cadastrar chave, enviar, agendar) já aparece no painel ao voltar. _Origem: E06 H6.1-h._

### 4.2 Enviar

- **RN-11** Em "Chave Pix", o tipo (CPF, CNPJ, e-mail, celular ou aleatória) é reconhecido sozinho. Chave válida mostra o nome e o documento mascarado de quem recebe; chave inválida mostra "Chave Pix inválida". _Origem: E06 H6.2-a._
- **RN-12** Em "Agência e conta", o usuário preenche banco, agência (4 números), conta com dígito, tipo de conta, nome (3 letras ou mais) e CPF ou CNPJ válido. Campo vazio ou documento inválido mostra o erro no próprio campo. Contato da agenda não precisa redigitar o documento. _Origem: E06 H6.2-b; SDD H6.2._
- **RN-13** Em "Copia e cola", um código válido mostra quem recebe, a cidade e o valor do código. Se o código traz valor, ele não pode ser mudado; sem valor, o usuário digita. Código inválido mostra "Código Pix inválido". _Origem: E06 H6.2-c; SDD H6.2._
- **RN-14** O valor zero, acima do saldo ou acima do limite Pix disponível é recusado, com o motivo. A mensagem é opcional e tem até 140 caracteres. _Origem: E06 H6.2-d; SDD H6.2; contrato `pix.ts` (`mensagemSchema`)._
- **RN-15** O limite Pix disponível vale só para o envio de agora. O agendado usa o limite do dia em que sair. _Origem: SDD H6.2 "Valor"._
- **RN-16** Todo envio, cadastro, agendamento e devolução do Pix é confirmado com senha eletrônica e token. Token recusado mostra o erro e deixa tentar de novo. Na demonstração, qualquer senha de 6 dígitos vale e qualquer token vale, menos 000000. _Origem: E06 H6.2-e e "Regras que valem para todas"; SDD "Confirmação"._
- **RN-17** O comprovante mostra valor, para quem, chave ou conta, data e hora e o identificador do Pix, com copiar. O Pix passa a aparecer no painel. _Origem: E06 H6.2-e; SDD H6.2 "Comprovante"._
- **RN-18** Quem chega por um contato (do painel ou da busca) encontra o contato já preenchido. _Origem: E06 H6.2-f._
- **RN-19** Escolher uma data futura, em vez de "agora", transforma o envio em agendamento, que aparece em Pix agendado. A primeira data possível é amanhã. _Origem: E06 H6.2-g; SDD H6.2 "Data"._
- **RN-20** Ao agendar em Pagar, "Criar Pix recorrente" oferece repetir toda semana ou todo mês, com "Até" opcional, que não pode vir antes do primeiro envio. É Pix agendado recorrente, não Pix Automático. _Origem: SDD H6.2 "Recorrência" (pedido de 12/12). Sem critério no E06; veja Pendências._
- **RN-21** O Pix enviado entra no razão da conta como lançamento efetivado e reduz o saldo e o limite Pix disponível. Os agendamentos ativos entram como lançamentos futuros. _Origem: contrato do IB, regras 1 e 4._

### 4.3 Ler QR Code

- **RN-22** O usuário pode enviar uma imagem (arrastando ou escolhendo o arquivo) com um QR Code Pix. O código é lido no próprio navegador e a tela mostra quem recebe, a cidade e o valor. Formatos aceitos: PNG, JPG, WEBP e GIF, até 10 MB. _Origem: E06 H6.10-a; SDD H6.10 "Comportamento"._
- **RN-23** Imagem sem QR Code legível, ou com um QR Code que não é de Pix, mostra "Não encontramos um QR Code Pix nesta imagem" e deixa tentar outra imagem ou colar o código. _Origem: E06 H6.10-b._
- **RN-24** A câmera é opcional: só aparece se o computador tem câmera e o usuário permite o acesso. Sem câmera ou sem permissão, a opção de imagem continua, sem erro. A câmera desliga ao ler, ao fechar e ao sair da tela, e nada é gravado. _Origem: E06 H6.10-c; SDD H6.10._
- **RN-25** Se o QR Code traz valor, o valor não pode ser mudado; se não traz, o usuário digita. Zero, acima do saldo e acima do limite Pix disponível são recusados com o motivo. _Origem: SDD H6.10 "Conferir"._
- **RN-26** O pagamento do QR Code lido é confirmado com senha eletrônica e token e termina no comprovante, como em Pagar com Pix. _Origem: E06 H6.10-d._
- **RN-27** Um QR Code gerado em Cobrar, quando lido aqui, mostra os mesmos dados da cobrança (nome, valor e identificador). Se o QR Code é de uma cobrança da própria conta, a tela avisa. _Origem: E06 H6.10-e; SDD H6.10._
- **RN-28** A leitura trata o conteúdo do QR Code como texto não confiável: confere formato e CRC, aceita o valor só no formato `123.45`, exige chave válida e mostra o endereço de um QR Code dinâmico apenas como texto, sem abrir nem buscar. _Origem: SDD H6.10 "Segurança do payload"._

### 4.4 Receber: cobrar com QR Code

- **RN-29** O usuário escolhe uma das suas chaves, informa valor e descrição (opcionais) e gera o QR Code. A tela mostra a imagem, o valor (ou "Sem valor definido") e o código copia e cola. _Origem: E06 H6.5-a._
- **RN-30** Copiar o código mostra "Código copiado" e coloca o código na área de transferência; baixar salva a imagem do QR Code em PNG. _Origem: E06 H6.5-b; SDD H6.5._
- **RN-31** Só chaves ativas servem para cobrar; uma chave com portabilidade em andamento não cobra. Sem chave ativa, a tela mostra o aviso e o caminho para cadastrar uma chave em Minhas chaves. _Origem: E06 H6.5-c e H6.6-d; SDD H6.5._
- **RN-32** "Últimos QR Codes" mostra valor, descrição, tipo, data e situação (aberta, paga ou expirada) e permite abrir o QR Code de novo. _Origem: E06 H6.5-d; SDD H6.5._
- **RN-33** O QR Code é **estático** (sem valor obrigatório, reutilizável) ou **dinâmico** (valor obrigatório, identificador único e validade de 24 horas). Dinâmico aberto vira "Expirada" depois de 24 horas. _Origem: SDD H6.5 "Dados e estado". Sem critério no E06; veja Pendências._
- **RN-34** O valor vai até R$ 99.999.999,99. A descrição tem o tamanho limitado ao espaço que sobra no código com a chave escolhida, para quem paga ver exatamente o que foi digitado. _Origem: SDD H6.5 "Comportamento"._
- **RN-35** "Compartilhar" só aparece quando o navegador oferece o compartilhamento do sistema. _Origem: SDD H6.5. Sem critério no E06; veja Pendências._

### 4.5 Minhas chaves

- **RN-36** A tela lista cada chave com tipo, valor, data de cadastro e copiar, e diz quantas chaves ainda podem ser cadastradas. O limite é de 20 chaves por conta de pessoa jurídica, contando as que estão em portabilidade. _Origem: E06 H6.6-a; SDD H6.6._
- **RN-37** O usuário cadastra chave CNPJ, e-mail, celular ou aleatória, depois de confirmar com senha eletrônica e token. CPF não se cadastra, porque a conta é da empresa. A chave CNPJ só pode ser o CNPJ da empresa. Chave repetida ou inválida é recusada, com o motivo. _Origem: E06 H6.6-b; SDD H6.6._
- **RN-38** Excluir uma chave pede confirmação ("Sim, excluir" ou "Não, voltar"); depois, a chave sai da lista e do painel. _Origem: E06 H6.6-c; SDD H6.6._
- **RN-39** A portabilidade traz uma chave de outro banco e vale para CNPJ, e-mail e celular; a chave aleatória não tem portabilidade. A chave aparece como "Portabilidade em andamento" e não serve para cobrar até concluir. Na chave em portabilidade, a ação vira "Cancelar portabilidade". _Origem: E06 H6.6-d; SDD H6.6._
- **RN-40** Ao chegar ao limite de chaves, os botões de cadastrar e de trazer chave ficam indisponíveis, com a explicação visível. _Origem: E06 H6.6-e; SDD H6.6._
- **RN-41** Numa chave ativa, "compartilhar" deixa copiar um texto pronto com a chave, o tipo e o nome da empresa (ou usar o compartilhamento do sistema, quando o navegador oferece) e mostra "Chave copiada". _Origem: E06 H6.6-f._
- **RN-42** Sem nenhuma chave, a tela mostra "Você ainda não tem chave Pix", explica que é preciso uma chave para receber e oferece "Cadastrar a primeira chave". _Origem: E06 H6.6-g._

### 4.6 Pix agendado

- **RN-43** A tela lista os agendamentos ativos, do mais próximo ao mais distante, com para quem, valor, data, recorrência (única, semanal ou mensal) e o total do período (os próximos 30 dias, contando cada envio das recorrências e respeitando a data final). _Origem: E06 H6.9-a; SDD H6.9 "Comportamento"._
- **RN-44** Para agendar, o usuário escolhe quem recebe (contato com chave, ou chave digitada), valor, data a partir de amanhã e recorrência, com data final opcional e descrição de até 140 caracteres. A data final não pode ser antes do primeiro envio. O valor deve ser maior que zero e ficar dentro do limite total da conta para Pix. Data de hoje ou passada é recusada. _Origem: E06 H6.9-b; SDD H6.9._
- **RN-45** Nos detalhes, o usuário cancela só o próximo envio ou a recorrência inteira, com confirmação. Cancelar o envio de uma recorrência pula para a próxima data; se não houver próxima (passou da data final) ou o Pix for único, o agendamento é cancelado. _Origem: E06 H6.9-c; SDD H6.9._
- **RN-46** Sem agendamentos, a tela mostra "Nenhum Pix agendado" e o botão para agendar. _Origem: E06 H6.9-d._
- **RN-47** As abas "Agendados" e "Cancelados" mostram só os agendamentos de cada tipo. _Origem: E06 H6.9-e._
- **RN-48** Num agendamento ativo, "Editar" muda quem recebe, valor, data, recorrência ou descrição, depois de senha eletrônica e token. _Origem: E06 H6.9-f._
- **RN-49** Um Pix mensal agendado para o dia 31 sai no último dia dos meses mais curtos. _Origem: SDD H6.9 "Comportamento"._
- **RN-50** Todo agendamento ativo (único ou cada envio de uma recorrência) aparece, com data, para quem e valor, como lançamento futuro no Extrato Pix e no Extrato da conta, separado dos realizados. Agendamento cancelado sai dos dois. _Origem: E06 H6.9 (requisito de 12/12), H6.7-b e H6.7-f; contrato do IB, regra 1._
- **RN-51** Na demonstração, o agendamento não é executado na data: ele só aparece e pode ser alterado ou cancelado. _Origem: SDD H6.9 "Escopo"._

### 4.7 Extrato Pix e devolução

- **RN-52** O Extrato Pix mostra a trilha "Início › Pix › Extrato Pix" e a lista agrupada por dia, do mais recente ao mais antigo, com o total do dia em cada faixa (entradas menos saídas). _Origem: E06 H6.7-a; SDD "Extrato Pix"._
- **RN-53** As abas Todos, Recebidos, Enviados e Agendados filtram a lista. Enviados inclui as devoluções, que são envios. Agendados mostra os ativos como futuros, com "Recorrente" quando for, e cada envio futuro de uma recorrência aparece numa linha (até 3), sem passar da data final. O período (padrão: últimos 30 dias) não vale para os agendados. A busca procura por nome, chave, descrição ou identificador, sem acento e sem maiúsculas. Sem resultado, aparece o estado vazio com "Limpar filtros". _Origem: E06 H6.7-b, H6.7-c e H6.7-h; SDD "Extrato Pix"._
- **RN-54** Uma linha realizada abre o comprovante. Uma linha "Pix recebido" tem a ação "Devolver". Com o recurso bloqueado na demonstração, "Devolver" mostra um cadeado. _Origem: E06 H6.7-d e H6.7-g._
- **RN-55** Na devolução, o usuário escolhe devolver o valor total disponível ou parte dele (valor maior que zero e até o disponível) e informa o motivo: "Pagamento em duplicidade", "Valor errado", "Não reconheço" ou "Outro", com texto de até 140 caracteres. Os erros aparecem no campo antes de pedir senha eletrônica e token. _Origem: E06 H6.8-a e H6.8-b; SDD "Devolver Pix"._
- **RN-56** Depois da devolução, o extrato mostra "Pix devolvido" e o valor disponível para devolver diminui. Devolvido por inteiro, o botão "Devolver" some. _Origem: E06 H6.8-c._
- **RN-57** Antes de gravar a devolução, o limite Pix é conferido de novo. Acima do limite disponível, nada é gravado e aparece o erro de limite. Acima da alçada, a devolução vai para a fila de Aprovações ("Enviado para aprovação"). _Origem: E06 H6.8-d; SDD "Ajustes do P02b"._

### 4.8 Transversal

- **RN-58** O Pix funciona em computador e tablet, nos temas Escuro e Claro. O banco nasce neutro e muda só com a marca do visitante. Nomes, documentos e valores são fictícios. _Origem: E06 "Regras que valem para todas"; 02-decisoes.md, 12/12/2026 ("Computador e tablet no web")._

## 5. Telas

- **Painel do Pix**, `/banco/pix` (H6.1)
- **Pagar com Pix**, `/banco/pix/pagar` (H6.2)
- **Ler QR Code**, `/banco/pix/ler-qr` (H6.10)
- **Cobrar com QR Code**, `/banco/pix/cobrar` (H6.5)
- **Minhas chaves**, `/banco/pix/chaves` (H6.6)
- **Pix agendado**, `/banco/pix/agendado` (H6.9)
- **Extrato Pix**, `/banco/pix/extrato` (H6.7)
- **Devolver Pix**, `/banco/pix/devolver/:id` (H6.8)
- **Pix automático** (em breve), `/banco/pix/automatico` (H6.1-b)
- **Enviar por planilha** (em breve), `/banco/pix/planilha` (H6.1-b)
- **Favorecidos cadastrados** (em breve), `/banco/pix/favorecidos` (H6.1-b)
- **Comprovante**, `/banco/comprovante/:id` (contrato do IB)
- **Limites** e **Aprovações**, `/banco/limites` e `/banco/aprovacoes` (E12 e E09)

A tela Pagar com Pix aceita no endereço `?modo=` (com `chave`, `agencia` ou `copia-e-cola`), `?contato=` (com o id do contato) e `?codigo=` (com o código Pix), para abrir já no jeito certo. Origem: [contrato dos agentes do Pix](../../../produto/pix-contrato.md), seção 3.

## 6. Permissões

**Pendente do épico E14.** Nenhuma regra de "quem pode o quê" no Pix está definida na base. O épico E14 ainda não existe: os épicos vão de E01 a E13.

A permissão exigida de cada ação abaixo está **Pendente (E14)**:

- Ver o painel e o Extrato Pix.
- Enviar Pix (chave, agência e conta, copia e cola, QR Code).
- Agendar, editar e cancelar Pix agendado.
- Cobrar com QR Code.
- Cadastrar, excluir e trazer chave de outro banco.
- Devolver Pix.
- Aprovar um envio ou devolução acima da alçada.

O que existe hoje e não deve ser confundido com permissão por perfil:

- **Alçada em reais por usuário.** O cadastro de usuários pede perfil (Administrador, Aprovador, Operador, Consulta) e alçada (E12 H12.2-b). A aba Perfis mostra uma matriz de consultar, incluir, aprovar e administrar por área, só para leitura, sem linha própria do Pix (E12 H12.2-d).
- **Cadeado de vitrine.** Na demonstração comercial, cada tela do Pix pode ficar bloqueada ("Disponível na versão completa"). É controle da vitrine, não permissão do usuário (02-decisoes.md, 12/12/2026, "Recursos bloqueáveis").

## 7. Modelo de dados (visão de negócio)

- **Chave Pix:** o apelido que identifica a conta para receber. Guarda tipo (CNPJ, CPF, e-mail, celular, aleatória), valor, data de cadastro e situação (ativa ou portabilidade em andamento). Pertence à conta (até 20 por conta PJ) e é a chave de uma cobrança.
- **Contato:** alguém para quem a empresa já enviou Pix. Guarda nome, documento mascarado, chave ou agência e conta, e a quantidade de envios. Alimenta "Contatos recorrentes" e a busca. A relação com "Favorecidos cadastrados" está em aberto.
- **Pix (transação):** um Pix enviado, recebido ou devolvido. Guarda direção, de ou para quem, valor, data e hora, mensagem, identificador e situação (concluído ou devolvido). Pertence à conta; uma devolução aponta para o Pix recebido que ela devolve; entra no extrato.
- **Agendamento:** o envio que o cliente programou. Guarda para quem (chave ou agência e conta), valor, próxima data, recorrência, data final, descrição e situação (ativo ou cancelado). Pertence à conta e aparece como lançamento futuro no extrato.
- **Cobrança (QR Code):** o pedido de pagamento gerado pelo cliente. Guarda valor (opcional), descrição, identificador da cobrança, código copia e cola, data e situação (aberta, paga ou expirada). Pertence à conta e usa uma chave ativa.
- **Limite Pix:** quanto a conta pode enviar. Guarda período, faixa, total e disponível para pessoa jurídica e para pessoa física. Diminui a cada Pix enviado.
- **Aprovação pendente:** operação acima da alçada, à espera de um aprovador. Guarda tipo, descrição, valor e o lançamento que será gravado. Fica na fila de Aprovações (E09); no Pix, só a devolução entra.

O modelo técnico (campos, tipos e diagrama ER) está em [Pix · Internet Banking (técnica)](../tecnica/pix.md).

## 8. Diferenças entre canais

O Pix está construído e documentado **só para a web**. O app é o passo 7 da migração e ainda não foi iniciado ([`arquitetura.md`](../../../arquitetura.md)), e a base não tem épico, história nem SDD do Pix no app.

- **Telas.** Web: computador e tablet (a partir de 768 px); abaixo disso, aviso de tela pequena (02-decisoes.md, 12/12/2026). App: celular, em React Native com Expo (02-decisoes.md, 12/12/2026 e 14/12/2026).
- **Componentes.** Web: catálogo compartilhado em `packages/ui`. App: componentes próprios, reaproveitando só tema e contratos (`arquitetura.md`).
- **Regras e contratos.** Web: contratos Zod em `packages/contratos`. App: os mesmos contratos de serviço (02-decisoes.md, 12/12/2026).
- **Ler QR Code.** Web: por imagem enviada ou pela câmera do computador, quando existe (RN-22 a RN-24). App: não definido.
- **Confirmação.** Web: senha eletrônica e token de demonstração (RN-16). App: não definido.
- **Copiar, baixar e compartilhar.** Web: copiar o código, baixar o QR Code em PNG e compartilhar pelo navegador, quando ele oferece (RN-30, RN-35, RN-41). App: não definido.

O que cada item "não definido" vai virar depende de um épico do app. Veja [Pendências](#9-pendências).

## 9. Pendências

Cada linha diz quem decide. Nada aqui foi decidido pela documentação.

**Regras que faltam**

1. **Permissões do Pix por perfil.** Pendente do épico E14, que não existe na base. A matriz de E12 H12.2-d não detalha o Pix. _Quem decide: PO._
2. **Alçada no envio.** O contrato do IB (seção 3, regra 2) manda enfileirar a operação que excede o limite ou a alçada. No Pix, só a devolução faz isso (RN-57). Pagar com Pix, Ler QR Code e Pix agendado só conferem saldo e limite. _Quem decide: PO._
3. **Execução do Pix agendado na data.** Não há regra para saldo insuficiente, limite estourado, aviso ao cliente ou nova tentativa. A demonstração não executa o agendamento (RN-51). _Quem decide: PO._
4. **Como um Pix chega à conta.** Hoje o Pix recebido e a situação "paga" de uma cobrança vêm só dos dados fictícios, sem evento. A retaguarda simula eventos (por exemplo, a compensação de boleto), mas não há evento definido para o Pix. _Quem decide: PO e arquiteto._
5. **Portabilidade de chave.** Não há regra sobre o que acontece depois de "em andamento": concluir, ser recusada ou expirar (RN-39). _Quem decide: PO._
6. **Devolução.** A base não traz prazo máximo para devolver um Pix recebido nem outras regras além da lista de motivos (RN-55). Nada foi documentado além do que está no E06. _Quem decide: PO._
7. **Contatos e Favorecidos.** O contato do Pix (RN-04, RN-05) e a área "Favorecidos cadastrados" (hoje "Em breve") se parecem, e o E07 trata de favorecidos. A relação entre os dois não está definida. _Quem decide: PO._
8. **Pix Automático, Enviar por planilha e Favorecidos cadastrados.** Estão como "Em breve" e não têm história (RN-02). _Quem decide: PO._
9. **Pix no app.** Não há épico, história nem SDD (seção 8). _Quem decide: PO e arquiteto._

**Regras sem critério de aceite no E06**

10. **Pix recorrente ao enviar (RN-20), estático × dinâmico (RN-33) e compartilhar a cobrança (RN-35).** Vieram do pedido da feature ou do SDD e não têm critério Dado/Quando/Então. O SDD H6.2 propõe um "H6.2-h". Por isso não têm teste de navegador. _Quem decide: PO._

**Fontes que se contradizem ou estão desatualizadas**

11. **Situação das telas.** A tabela de situação do E06 ainda mostra as features F6.2 a F6.6 como "Aguardando base" e H6.7 e H6.8 como "Rodada 2". O SDD E06 e o código já as têm entregues. _Quem decide: PO, que atualiza o épico._
12. **Extrato Pix e Devolver Pix.** O registro de decisões de 12/12/2026 diz que H6.7 e H6.8 "ficam para a próxima rodada"; o SDD E06 (P02 e P02b) e o código já os trazem. _Quem decide: PO, que atualiza o registro._
13. **Confirmação da devolução.** O critério H6.8-b diz "confirmo com token"; o SDD e o código pedem senha eletrônica e token, como no resto do Pix (RN-16). Esta página segue o SDD. _Quem decide: PO, que corrige o critério._
14. **Saldo na demonstração.** O contrato dos agentes do Pix (seção 4) diz que "na demonstração o saldo não diminui; o limite disponível sim". O contrato do IB (razão único) e o código atual descontam o Pix enviado do saldo (RN-21). Esta página segue o contrato do IB. _Quem decide: arquiteto._
15. **Agendar por agência e conta.** O SDD H6.9 diz que o envio por agência e conta agendado "não entra" na tela Pix agendado; o SDD H6.2 e o código permitem agendar por agência e conta em Pagar com data futura (RN-19). _Quem decide: PO._
16. **"QR Code dinâmico" com dois sentidos.** Em Cobrar (SDD H6.5), "dinâmico" é o QR Code com valor, identificador único e validade de 24 horas, que ainda carrega a chave no código. Em Ler QR Code (SDD H6.10), "dinâmico" é o QR Code do padrão do Banco Central, que traz só o endereço da cobrança. O mesmo nome cobre dois conceitos. _Quem decide: PO, para escolher o nome na tela._

## 10. Glossário

- **Chave Pix:** apelido que identifica uma conta para receber Pix. Tipos: CPF, CNPJ, e-mail, celular e aleatória.
- **Copia e cola:** o código de texto de um Pix ou de uma cobrança (o conteúdo do QR Code). Segue o padrão BR Code do Banco Central.
- **QR Code estático:** QR Code reutilizável, que pode ou não ter valor. Quem paga digita o valor quando não há.
- **QR Code dinâmico:** em Cobrar, o QR Code com valor definido, identificador único e validade de 24 horas (RN-33). No padrão do Banco Central, o QR Code dinâmico de verdade traz só o endereço da cobrança; Ler QR Code mostra esse endereço como texto e nunca o abre (RN-28).
- **Identificador do Pix:** código único de cada Pix, mostrado no comprovante (o E2E ID do Banco Central; na demonstração, fictício).
- **Portabilidade:** trazer para esta conta uma chave que está em outro banco.
- **Pix agendado:** envio que o cliente programa para uma data futura, uma vez ou de forma recorrente.
- **Pix Automático:** produto do Banco Central em que o cliente autoriza um recebedor a debitar valores periódicos. Não é o Pix agendado.
- **Alçada:** valor até o qual um usuário opera sozinho; acima dele, a operação vai para um aprovador.
- **Limite Pix:** quanto a conta pode enviar por Pix em cada período.

## 11. Referências

- [E06 Pix](../../../produto/epicos/E06-pix.md)
- [SDD E06 Pix](../../../produto/sdd/E06-pix.md)
- [Contrato dos agentes do Pix](../../../produto/pix-contrato.md)
- [Contrato do IB](../../../produto/contrato-ib.md)
- [Registro de decisões](../../../02-decisoes.md)
- [Contrato `pix.ts`](../../../../packages/contratos/src/pix.ts)
- [Pix · Internet Banking (técnica)](../tecnica/pix.md)
