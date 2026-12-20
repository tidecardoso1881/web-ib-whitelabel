# E06 · Pix

**Onda 2 · Tamanho G · Canais: web (IB) e app · SDD: [E06](../sdd/E06-pix.md) · Contrato dos agentes: [pix-contrato.md](../pix-contrato.md)**
**Onda 2 · Tamanho G · SDD: [E06](../sdd/E06-pix.md) · Contrato dos agentes: [pix-contrato.md](../pix-contrato.md) · PO Pagamentos (P64) · Padrão: [README do backlog](../backlog/README.md)**

## Objetivo

Mostrar o Pix completo de uma empresa: enviar, pagar QR Code, cobrar, gerenciar chaves e agendar, a partir de uma tela inicial do Pix.

O Pix tem dois canais. O **web** (IB) já foi construído: as seções "Telas do Figma", "Organização" e "Histórias" abaixo são dele, e o [roadmap](../../01-roadmap.md) tem a situação. O **app** (React Native, `apps/app`) está em planejamento e tem a sua seção, [Pix no app](#pix-no-app), no fim deste arquivo.

## Telas do Figma

PIX - Painel, Transferir - PIX (chave e dados bancários), Popup - confirmação PIX, Receber PIX, Minhas chaves PIX (e Portabilidade), Extrato PIX (Agendados, Recorrentes), Modal - Detalhes - PIX agendado.

## Organização (Tide, 12/12/2026)

O épico foi reorganizado nas **6 features** que o Tide definiu, uma por agente, construídas em paralelo depois da base (tela inicial). Os códigos das histórias antigas foram mantidos para não confundir os testes: H6.3 e H6.4 entraram em H6.2 (e **não são reaproveitados**), e Ler QR Code ganhou o código novo H6.10.

| #    | Feature              | História | Agente                                         | Situação       |
| ---- | -------------------- | -------- | ---------------------------------------------- | -------------- |
| F6.1 | Tela inicial Pix     | H6.1     | 1                                              | Finalizado     |
| F6.2 | Pagar com Pix        | H6.2     | 2                                              | Finalizado     |
| F6.3 | Ler QR Code          | H6.10    | 3                                              | Finalizado     |
| F6.4 | Cobrar com QR Code   | H6.5     | 4                                              | Finalizado     |
| F6.5 | Minhas chaves        | H6.6     | 5                                              | Finalizado     |
| F6.6 | Pix agendado         | H6.9     | 6                                              | Finalizado     |
| —    | Extrato Pix          | H6.7     | —                                              | Rodada 2 (P02) |
| —    | Devolver Pix         | H6.8     | —                                              | Rodada 2 (P02) |
| #    | Feature              | História | Situação (19/12/2026)                          |
| ---- | -------------------- | -------- | ---------------------------------------------- |
| F6.1 | Tela inicial Pix     | H6.1     | em dev                                         |
| F6.2 | Pagar com Pix        | H6.2     | em dev                                         |
| F6.3 | Ler QR Code          | H6.10    | em dev                                         |
| F6.4 | Cobrar com QR Code   | H6.5     | em dev                                         |
| F6.5 | Minhas chaves        | H6.6     | em dev                                         |
| F6.6 | Pix agendado         | H6.9     | em dev                                         |
| F6.7 | Extrato Pix          | H6.7     | em dev                                         |
| F6.8 | Devolver Pix         | H6.8     | em dev                                         |
| F6.9 | Pix em análise (MED) | H6.11    | em refinamento (código novo, proposto pelo PO) |

### Onde cada feature aparece na tela inicial (atalhos do protótipo do Tide, 12/12)

| Atalho                  | Abre                                                                                  | Agente  |
| ----------------------- | ------------------------------------------------------------------------------------- | ------- |
| Receber Pix             | Cobrar com QR Code                                                                    | 4       |
| Enviar Pix              | Pagar com Pix (chave, agência e conta, copia e cola), que tem o link para Ler QR Code | 2 (e 3) |
| Pix automático          | "Em breve": é o Pix Automático do Bacen, outro produto (fora desta rodada)            | —       |
| Enviar por planilha     | "Em breve" (fora desta rodada; a planilha de pagamentos está em E7 H7.7)              | —       |
| Minhas chaves           | Minhas chaves                                                                         | 5       |
| Favorecidos cadastrados | "Em breve" (fora desta rodada; o cadastro está em E7 H7.6)                            | —       |
| Limites da conta        | Área Limites ("Em breve" até o épico chegar)                                          | —       |
| Extrato Pix             | Extrato Pix (H6.7)                                                                    | —       |
| Aprovações (número)     | Área Aprovações (E9); o número é de pendentes                                         | —       |
| Organizar atalhos       | Escolher quais atalhos aparecem (faixa padrão ShortcutStrip, guardado no navegador)   | —       |

Ler QR Code também abre direto pelo bloco "Enviar" da tela inicial ("Pagar com QR Code").

**Pix agendado não é Pix Automático (Tide, 12/12).** Pix agendado é um envio que o próprio cliente programa (uma vez ou recorrente). Pix Automático é o produto do Bacen em que o cliente autoriza um recebedor a debitar valores periódicos. Por isso o atalho "Pix automático" mostra "Em breve" e o Pix agendado abre pelo link "N Pix agendados" do bloco Resumo das transações.

Regras que valem para todas as histórias: computador e tablet; temas Escuro e Claro; o banco nasce neutro e muda só com a marca do visitante; todo valor usa "Ocultar valores"; dados fictícios; confirmação com senha eletrônica e token (na demonstração, qualquer senha de 6 dígitos e qualquer token menos 000000).

## Regras do épico (valem para mais de uma história)

Consulta às fontes oficiais em **19/12/2026**. A busca na web não abriu o texto integral dos atos; onde o número do artigo ou o valor não foi confirmado no texto oficial, a regra vai marcada **verificar**.

- **RN-6.1** O Pix funciona 24 horas por dia, todos os dias, inclusive feriados. Fonte: Regulamento do Pix, anexo à Resolução BCB nº 1, de 12/08/2020 (bcb.gov.br/estabilidadefinanceira/pix); artigo **verificar**.
- **RN-6.2** Toda operação Pix que mexe no dinheiro (enviar, agendar, devolver, cadastrar ou excluir chave) pede **senha eletrônica e token**. Na devolução, o fluxo já construído pede token e senha pelo mesmo `usePixAuthorize`. Fonte: existente (SDD E06) e E14 RN-26.
- **RN-6.3** O envio respeita três tetos, nesta ordem: **saldo**, **limite Pix disponível** da conta (E12 H12.1) e **alçada** de quem opera (E9). Acima do limite, a operação é recusada com o motivo; acima da alçada, vai para Aprovações com o aviso "Enviado para aprovação". Fonte: existente (SDD E06 P02b) e E14 RN-20. Hoje o **envio** de Pix não passa por alçada (só a devolução): ver pergunta 3.
- **RN-6.4** Limite noturno: pessoas físicas e MEI têm teto de R$ 1.000,00 por operação entre 20h e 6h, que o cliente pode reduzir e, com pedido ao banco, aumentar. Aplicação a empresas (PJ) e horário exato (20h ou 22h): **verificar**. Fonte: Resolução BCB nº 142, de 23/09/2021 (consulta de 19/12/2026 por notícias; texto oficial não aberto) e alterações posteriores. Pergunta 4 ao Tide.
- **RN-6.5** Quem recebe e quem envia vê o nome e o documento **mascarado** da outra ponta antes de confirmar. Fonte: Regulamento do Pix (consulta de chave, DICT; artigo **verificar**) e LGPD, Lei 13.709/2018, art. 6º, III.
- **RN-6.6** Todo Pix tem um identificador ponta a ponta (`EndToEndId`) e o comprovante o mostra com a ação copiar. Fonte: Manual de Padrões para Iniciação do Pix, Banco Central (versão **verificar**).
- **RN-6.7** O que o usuário não pode fazer por falta de permissão: com só Visualizar, ele vê telas, chaves, extrato e comprovantes, e não envia, cobra, agenda, cancela, devolve nem cadastra chave; o botão some ou fica desabilitado com explicação, e o servidor recusa. Fonte: E14 RN-34 e H14.15.
- **RN-6.8** Valores em reais com duas casas, sempre pelo componente de dinheiro do portal; nunca ponto flutuante nos cálculos (centavos inteiros). Fonte: padrão do projeto (E17 H17.1).

## Histórias

### H6.1 Tela inicial do Pix

**Cartão.** Como usuário, quero ver o resumo do Pix num lugar só, para enviar, receber e acompanhar sem procurar.

**Conversa.**

- **RN-6.9** Atalhos na ordem do protótipo: Receber Pix, Enviar Pix, Pix automático, Enviar por planilha, Minhas chaves, Favorecidos cadastrados, Limites da conta, Extrato Pix, Aprovações (com o número de pendentes) e Organizar atalhos. Fonte: Tide, 12/12/2026.
- **RN-6.10** "Contatos recorrentes": os 10 favorecidos para quem mais enviei Pix. Busca de favorecido a partir de 2 letras, sem acento e sem maiúscula, por nome ou documento. Fonte: existente (SDD E06).
- **RN-6.11** O "Fluxo de caixa Pix" tem períodos 1D, 1S, 1M, 3M, 6M e 1A; mostra entradas, saídas e saldo, com um dia em destaque ao clicar. Fonte: existente (protótipo do Tide, 12/12).
- **RN-6.12** O que é "Em breve" (Pix automático, Enviar por planilha, Favorecidos) mostra "Em breve nesta demonstração", nunca erro. Fonte: Tide, 12/12/2026.
- **RN-6.13** A tela lê o mesmo estado das outras: o que se faz em outra tela aparece aqui na hora. Fonte: existente (SDD E06).
- SDD: [E06 › H6.1](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** que entrei no banco, **quando** clico em Pix no menu, **então** vejo a trilha "Início › Pix", o título "Pix" e os atalhos, nesta ordem: Receber Pix, Enviar Pix, Pix automático, Enviar por planilha, Minhas chaves, Favorecidos cadastrados, Limites da conta, Extrato Pix, Aprovações (com o número de pendentes) e Organizar atalhos, que deixa escolher quais atalhos aparecem. (RN-6.9)
- **b. Dado** que estou na tela inicial do Pix, **quando** clico num atalho (Receber Pix abre Cobrar; Enviar Pix abre Pagar; o link "N Pix agendados" do Resumo abre Pix agendado; Pix automático, Enviar por planilha e Favorecidos cadastrados abrem "Em breve") ou num jeito de enviar (copia e cola, QR Code, agência e conta, chave Pix), **então** abro a tela daquela feature, com a trilha "Início › Pix › nome da tela"; o que ainda não existe mostra "Em breve nesta demonstração", sem erro. (RN-6.12)
- **c. Dado** que estou na tela inicial, **quando** olho "Contatos recorrentes", **então** vejo os 10 contatos para quem mais enviei Pix, com a chave (ou agência e conta) e um botão "Enviar Pix para <nome>" que abre Pagar já com esse contato. (RN-6.10)
- **d. Dado** que digito pelo menos 2 letras na busca de favorecido, **quando** existe um contato com esse nome ou documento (com ou sem acento), **então** ele aparece numa lista e leva a Pagar com ele; se não existe, vejo "Nenhum favorecido encontrado". (RN-6.10)
- **e. Dado** que tenho chaves ativas, **quando** olho "Minhas chaves", **então** vejo cada chave com o tipo e um botão de copiar, e "Gerir chaves Pix" leva a Minhas chaves; sem chave, vejo "Você ainda não tem chave Pix". (RN-6.13)
- **f. Dado** que olho a coluna da direita, **quando** troco o período do "Fluxo de caixa Pix" (1D, 1S, 1M, 3M, 6M, 1A), **então** as duas linhas (entradas e saídas, com eixo em reais abreviados e uma guia tracejada por dia) e os totais de entradas, saídas e saldo mudam; ao clicar num dia do eixo, ele fica em destaque e as duas linhas ganham um ponto nele; abaixo vejo o Resumo das transações (recebidos, enviados, agendados), as Aprovações pendentes e os Limites disponíveis. (RN-6.11)
- **g. Dado** que ativei "Ocultar valores", **quando** abro a tela inicial do Pix, **então** todos os valores aparecem como "R$ •••" e o gráfico esconde as linhas e os valores do eixo. (RN-6.8)
- **h. Dado** que fiz algo em outra tela do Pix (cadastrei uma chave, enviei ou agendei um Pix), **quando** volto à tela inicial, **então** a mudança já aparece. (RN-6.13)
- **i. Dado** que não tenho nenhum contato recorrente nem Pix no período, **quando** abro a tela inicial, **então** cada bloco mostra o seu estado vazio ("Nenhum contato ainda", fluxo zerado), sem erro. (RN-6.10, RN-6.11)

**Situação:** em dev

### H6.2 Pagar com Pix (chave, agência e conta, copia e cola)

**Cartão.** Como usuário, quero enviar um Pix pela chave, por agência e conta ou colando o código, para pagar alguém em segundos.

**Conversa.**

- **RN-6.14** Tipos de chave: CPF, CNPJ, e-mail, celular (+55 e DDD) e aleatória (UUID). O tipo é reconhecido sozinho; chave inválida mostra "Chave Pix inválida". Fonte: Regulamento do Pix e Manual do DICT (formato; versão **verificar**); existente (SDD E06).
- **RN-6.15** Por agência e conta pedem-se: banco (código ISPB e nome), agência (4 números), conta com dígito, tipo de conta (corrente, poupança, pagamento), nome (3 letras ou mais) e CPF/CNPJ com dígitos verificadores válidos. Fonte: existente (SDD E06); formato do ISPB e tipos de conta: Regulamento do Pix (**verificar**).
- **RN-6.16** Copia e cola: o código segue o padrão EMV do Bacen com CRC16. Com valor no código, o valor **não muda**; sem valor, a pessoa digita. Código inválido mostra "Código Pix inválido". Fonte: Manual de Padrões para Iniciação do Pix (**verificar** a versão); existente (SDD E06).
- **RN-6.17** Valor: maior que zero, até o saldo e (para "agora") até o limite Pix PJ disponível; o agendado usa o limite do dia em que sair. Mensagem opcional até **140 caracteres**. Fonte: existente (SDD E06); o tamanho da mensagem segue o campo de informação ao recebedor do Pix, **verificar** no manual.
- **RN-6.18** Data futura transforma o envio em agendamento (H6.9). A recorrência semanal ou mensal, com data final opcional, é do Pix agendado, não do Pix Automático. Fonte: Tide, 12/12/2026.
- **RN-6.19** Pix **agora** é efetivado na hora e o comprovante mostra "Pix enviado". Falha no banco (indisponibilidade, recusa do recebedor) mostra "Não foi possível enviar o Pix. O valor não saiu da sua conta" e nada é debitado. Fonte: proposta do PO; base: Regulamento do Pix (liquidação em segundos; **verificar**) e idempotência E17 H17.2.
- **RN-6.20** Repetir a confirmação (duplo clique, volta da rede) **não duplica** o Pix: o identificador da revisão acompanha a gravação. Fonte: existente (SDD E07) e E17 H17.2.
- **RN-6.21** Acima da alçada de quem opera, o envio vai para Aprovações. Fonte: E14 RN-20, E14 H14.15-g. **[aberto]** pergunta 3: hoje o envio de Pix não passa por alçada.
- SDD: [E06 › H6.2](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** que abro Pagar com Pix, **quando** escolho "Chave Pix" e digito a chave, **então** o tipo (CPF, CNPJ, e-mail, celular ou aleatória) é reconhecido sozinho e, se a chave for válida, vejo o nome e o documento mascarado de quem recebe; se não for, vejo "Chave Pix inválida". (RN-6.14, RN-6.5)
- **b. Dado** que escolho "Agência e conta", **quando** preencho banco, agência, conta, tipo de conta, nome e CPF/CNPJ, **então** sigo para o valor; campo vazio ou CPF/CNPJ inválido mostra o erro no campo. (RN-6.15)
- **c. Dado** que escolho "Copia e cola", **quando** colo um código Pix válido, **então** vejo quem recebe, a cidade e o valor do código (que não pode ser mudado; sem valor no código, eu digito); código inválido mostra "Código Pix inválido". (RN-6.16)
- **d. Dado** que informei quem recebe, **quando** digito o valor e uma mensagem opcional, **então** valor zero, acima do saldo ou acima do limite disponível é recusado com o motivo. (RN-6.17)
- **e. Dado** que revisei os dados, **quando** confirmo, **então** peço senha eletrônica e token; com token recusado vejo o erro e posso tentar de novo; com sucesso vejo o comprovante (valor, para quem, chave ou conta, data e hora, identificador com copiar) e o Pix aparece na tela inicial. (RN-6.2, RN-6.6)
- **f. Dado** que cheguei por um contato (tela inicial ou busca), **quando** a tela abre, **então** o contato já vem preenchido. (RN-6.10)
- **g. Dado** que escolho uma data futura em vez de "agora", **quando** confirmo, **então** o Pix vira um agendamento e aparece em Pix agendado. (RN-6.18)
- **h. Dado** que agendo e ligo "Criar Pix recorrente", **quando** escolho "toda semana" ou "todo mês" e uma data final antes do primeiro envio, **então** a data final é recusada com o motivo; com data válida, a recorrência aparece em Pix agendado. (RN-6.18) _(proposta do agente 2 em 12/12, adotada pelo PO)_
- **i. Dado** que o envio falha por erro do banco, **quando** confirmo, **então** vejo "Não foi possível enviar o Pix. O valor não saiu da sua conta", o saldo não muda e posso tentar de novo. (RN-6.19)
- **j. Dado** que confirmei e a rede caiu, **quando** repito a confirmação, **então** o Pix aparece uma só vez no extrato. (RN-6.20)
- **k. Dado** um usuário só com Visualizar, **quando** abre Pagar com Pix pelo endereço, **então** vê o aviso "Você não tem permissão para enviar Pix" e nenhum botão de confirmar. (RN-6.7)
- **l. Dado** que uso só o teclado e leitor de tela, **quando** percorro o formulário, **então** cada erro está ligado ao seu campo e o comprovante é anunciado como status. (RN-6.14)

**Situação:** em dev. A pergunta 3 (alçada no envio) é uma evolução e não bloqueia o aceite de hoje.

### H6.10 Ler QR Code

**Cartão.** Como usuário, quero pagar um QR Code Pix pelo computador, para quitar uma cobrança sem digitar nada.

**Conversa.**

- **RN-6.22** Leitura por imagem (PNG, JPG, WEBP ou GIF, até 10 MB), arrastando ou escolhendo, feita no navegador; por câmera, só quando o navegador oferece e a pessoa permite; ou por código colado (até 512 letras). Fonte: existente (SDD E06).
- **RN-6.23** QR estático (chave no código) e dinâmico (endereço da cobrança) são lidos; o endereço do dinâmico só é mostrado como texto, nunca aberto nem buscado. Fonte: existente (SDD E06); padrão EMV do Bacen (**verificar** versão do manual).
- **RN-6.24** Segurança do conteúdo: CRC válido; valor só no formato `123.45` (sem notação científica) e até R$ 9.999.999.999,99; chave válida; nome, cidade e descrição sem caracteres de controle e de direção de texto (evita nome disfarçado). Fonte: existente (SDD E06).
- **RN-6.25** Valor do QR não muda; sem valor, a pessoa digita. Zero, acima do saldo e acima do limite são recusados. QR de uma cobrança da própria conta mostra "Este QR Code é de uma cobrança da sua conta". Fonte: existente (SDD E06).
- **RN-6.26** QR dinâmico vencido ou já pago é recusado com "Esta cobrança expirou ou já foi paga". Fonte: proposta do PO; base: Manual de Padrões para Iniciação do Pix (**verificar**). Na demonstração não há consulta ao endereço, então esse caso só é verificável quando houver o core (E17).
- Fora: Pix com troco ou saque; pagar QR com valor diferente do definido.
- SDD: [E06 › H6.10](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** que abro Ler QR Code, **quando** envio uma imagem (arrastando ou escolhendo o arquivo) com um QR Code Pix, **então** o código é lido no próprio navegador e vejo quem recebe, a cidade e o valor. (RN-6.22)
- **b. Dado** que a imagem não tem QR Code legível, ou o QR não é de Pix, **quando** ela é lida, **então** vejo "Não encontramos um QR Code Pix nesta imagem" e posso tentar outra ou colar o código. (RN-6.22)
- **c. Dado** que o computador tem câmera e eu permito o acesso, **quando** aponto o QR Code, **então** ele é lido como na imagem; sem câmera ou sem permissão, a opção de imagem continua disponível, sem erro. (RN-6.22)
- **d. Dado** que o QR Code foi lido, **quando** confirmo com senha e token, **então** vejo o comprovante, como em Pagar com Pix (H6.2-e). (RN-6.2)
- **e. Dado** que gerei um QR Code em Cobrar, **quando** leio esse QR Code aqui, **então** os dados batem com a cobrança (nome, valor e identificador) e vejo o aviso de que é da minha conta. (RN-6.25)
- **f. Dado** uma imagem de mais de 10 MB ou de um tipo que não é imagem, **quando** envio, **então** vejo "Envie uma imagem PNG, JPG, WEBP ou GIF de até 10 MB". (RN-6.22)
- **g. Dado** um QR com valor fixo de R$ 350,00 e saldo de R$ 100,00, **quando** confirmo, **então** o pagamento é recusado com "Saldo insuficiente", sem debitar. (RN-6.25)
- **h. Dado** um QR com endereço `javascript:alert(1)` ou nome com caracteres de controle, **quando** o leio, **então** o endereço aparece só como texto e os caracteres de controle somem. (RN-6.24)

**Situação:** em dev

### H6.5 Cobrar com QR Code

**Cartão.** Como usuário, quero gerar um QR Code com ou sem valor, para cobrar um cliente.

**Conversa.**

- **RN-6.27** Estático (sem identificador, reutilizável, com ou sem valor) e dinâmico (identificador único, valor obrigatório, validade de 24 horas na demonstração). Fonte: existente (SDD E06); conceitos: Manual de Padrões para Iniciação do Pix (**verificar**).
- **RN-6.28** Só chaves **ativas** cobram; chave em portabilidade não cobra. Sem chave ativa, aviso e link para Minhas chaves. Fonte: existente (SDD E06) e H6.6-d.
- **RN-6.29** Valor até R$ 99.999.999,99; descrição limitada ao que cabe no código com a chave escolhida (até 72 letras). Fonte: existente (SDD E06).
- **RN-6.30** "Últimos QR Codes": 10 mais recentes, 5 por página, com valor, descrição, tipo, data e situação (aberta, paga, expirada). Fonte: existente (SDD E06).
- **RN-6.31** O QR **dinâmico real** (cobrança com vencimento, juros e multa, o "Pix Cobrança") depende de PSP e do core: está fora da demonstração. Fonte: existente (SDD E06); **verificar** o manual de QR dinâmico com vencimento antes de especificar.
- Fora: pagamento real da cobrança, editar ou cancelar cobrança, validade escolhida pela pessoa.
- SDD: [E06 › H6.5](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** que abro Cobrar com QR Code, **quando** escolho uma das minhas chaves, digito um valor (opcional) e uma descrição (opcional), **então** gero o QR Code e vejo a imagem, o valor (ou "Sem valor definido") e o código copia e cola. (RN-6.27)
- **b. Dado** que o QR Code foi gerado, **quando** clico em copiar o código, **então** vejo "Código copiado" e o código vai para a área de transferência; **quando** clico em baixar, salvo a imagem do QR Code. (RN-6.27)
- **c. Dado** que não tenho chave ativa, **quando** abro Cobrar, **então** vejo o aviso e o caminho para cadastrar uma chave em Minhas chaves. (RN-6.28)
- **d. Dado** que já gerei cobranças, **quando** olho a lista "Últimos QR Codes", **então** vejo valor, descrição, data e situação (aberta, paga, expirada), e posso abrir o QR Code de novo. (RN-6.30)
- **e. Dado** que escolho QR dinâmico, **quando** deixo o valor vazio e gero, **então** o campo mostra o erro "Informe o valor da cobrança". (RN-6.27)
- **f. Dado** que tenho só uma chave em portabilidade, **quando** abro Cobrar, **então** ela não aparece na lista de chaves para cobrar. (RN-6.28)
- **g. Dado** uma cobrança dinâmica de mais de 24 horas, **quando** olho a lista, **então** ela está "Expirada". (RN-6.27, RN-6.30)
- **h. Dado** um usuário só com Visualizar, **quando** abro Cobrar, **então** vê a lista de cobranças passadas e o formulário não aparece. (RN-6.7)

**Situação:** em dev

### H6.6 Minhas chaves

**Cartão.** Como usuário, quero cadastrar, excluir e trazer chaves de outro banco, para organizar como recebo.

**Conversa.**

- **RN-6.32** Limite de **20 chaves por conta PJ**, contando as em portabilidade. Fonte: Regulamento do Pix / Manual de Operação do DICT, 20 chaves para conta de pessoa jurídica (consulta de 19/12/2026 por fontes secundárias; ato e artigo **verificar**).
- **RN-6.33** Tipos cadastráveis por empresa: CNPJ (só o da própria empresa), e-mail, celular e aleatória; CPF não. Portabilidade: só CNPJ, e-mail e celular. Chave repetida (valor normalizado) e inválida são recusadas com o motivo. Fonte: existente (SDD E06).
- **RN-6.34** Cadastrar, excluir e pedir portabilidade pedem senha e token. Excluir tem confirmação "Sim, excluir" / "Não, voltar". Fonte: existente (SDD E06); E14 RN-26.
- **RN-6.35** Chave em portabilidade fica "Portabilidade em andamento", sem poder cobrar até concluir; a ação vira "Cancelar portabilidade". Fonte: existente (SDD E06). Prazos e fluxo de confirmação da portabilidade entre PSPs: Regulamento do Pix e Manual do DICT (**verificar**).
- **RN-6.36** Chave de celular ou e-mail só vale após **validação** por código enviado ao contato. Fonte: Manual do DICT (validação de posse; **verificar**). Na demonstração não há envio. **[aberto]** pergunta 5.
- **RN-6.37** Compartilhar copia "Chave Pix de <empresa> (<tipo>): <valor>" ou usa o compartilhamento do sistema. Fonte: existente (SDD E06).
- SDD: [E06 › H6.6](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** que abro Minhas chaves, **quando** a tela carrega, **então** vejo cada chave com tipo, valor, data de cadastro e copiar, e quantas ainda posso cadastrar (até 20 por conta PJ). (RN-6.32)
- **b. Dado** que cadastro uma chave CNPJ, e-mail, celular ou aleatória, **quando** confirmo com senha e token, **então** a chave aparece na lista e na tela inicial; CNPJ só pode ser o da empresa; chave repetida ou inválida é recusada com o motivo. (RN-6.33, RN-6.34)
- **c. Dado** que excluo uma chave, **quando** confirmo no aviso de confirmação, **então** ela sai da lista e da tela inicial. (RN-6.34)
- **d. Dado** que peço a portabilidade de uma chave que está em outro banco, **quando** confirmo, **então** ela aparece como "Portabilidade em andamento", sem poder ser usada para cobrar até concluir. (RN-6.35)
- **e. Dado** que cheguei ao limite de chaves, **quando** tento cadastrar outra, **então** o botão fica indisponível com a explicação. (RN-6.32)
- **f. Dado** que tenho uma chave ativa, **quando** clico em compartilhar nela, **então** posso copiar um texto pronto com a chave, o tipo e o nome da empresa (ou usar o compartilhamento do sistema, quando o navegador oferece), e vejo "Chave copiada" ao copiar. (RN-6.37)
- **g. Dado** que não tenho nenhuma chave (todas excluídas), **quando** abro Minhas chaves, **então** vejo "Você ainda não tem chave Pix", a explicação de que é preciso uma chave para receber e o botão para cadastrar a primeira. (RN-6.32)
- **h. Dado** que o token é recusado ao cadastrar, **quando** confirmo, **então** vejo o erro e nada é gravado. (RN-6.34)
- **i. Dado** a portabilidade em andamento, **quando** clico em "Cancelar portabilidade" e confirmo, **então** a chave sai da lista. (RN-6.35)
- **j. Dado** um usuário só com Visualizar, **quando** abre Minhas chaves, **então** vê a lista e os botões de cadastrar e excluir não aparecem. (RN-6.7)

**Situação:** em dev

### H6.9 Pix agendado

**Cartão.** Como usuário, quero agendar Pix únicos e recorrentes, para não esquecer pagamentos fixos.

**Conversa.**

- **RN-6.38** Data do agendamento: **a partir de amanhã**; hoje ou passada é recusada. Na data, o Pix sai (no banco real) pelo limite e pela alçada **do dia da execução**. Fonte: existente (SDD E06); regra do Pix agendado no Regulamento (**verificar**).
- **RN-6.39** Recorrência: única, semanal ou mensal, com data final opcional, que não pode vir antes do primeiro envio. Mensal no dia 31 vira o último dia dos meses curtos. Fonte: existente (SDD E06).
- **RN-6.40** Valor maior que zero e até o limite total PJ; descrição até 140 caracteres. Fonte: existente (SDD E06).
- **RN-6.41** Cancelar só este envio (a recorrência pula para a próxima data; sem próxima, cancela o agendamento) ou cancelar a recorrência inteira. Cancelado vai para a aba Cancelados e **sai do extrato**. Fonte: existente (SDD E06) e Tide, 12/12/2026.
- **RN-6.42** Agendado ativo aparece como lançamento futuro no Extrato Pix e no Extrato da conta. Fonte: Tide, 12/12/2026 (E5 RN-5.4).
- **RN-6.43** Quando o saldo for insuficiente na data, o Pix **não sai**, a pessoa é avisada e o envio fica "Falhou: saldo insuficiente". Fonte: proposta do PO (fluxo da execução real, E17); na demonstração o agendamento não "sai". **[aberto]** pergunta 6 (tentar de novo no mesmo dia?).
- **RN-6.44** A tela mostra o total dos próximos 30 dias (recorrência semanal conta 4 ou 5 vezes). O número do Resumo da tela inicial soma só o próximo envio de cada agendamento: são números diferentes de propósito. Fonte: existente (SDD E06).
- Fora: Pix Automático do Banco Central.
- SDD: [E06 › H6.9](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** que abro Pix agendado, **quando** a tela carrega, **então** vejo os agendamentos ativos do mais próximo ao mais distante, com para quem, valor, data, recorrência (única, semanal, mensal) e total do período. (RN-6.44)
- **b. Dado** que crio um agendamento, **quando** escolho quem recebe (contato ou chave), valor, data a partir de amanhã e recorrência (com data final opcional), **então**, depois de senha e token, ele aparece na lista e na tela inicial; data passada é recusada. (RN-6.38, RN-6.39)
- **c. Dado** que abro um agendamento, **quando** vejo os detalhes, **então** posso cancelar só aquele envio ou a recorrência inteira, com confirmação. (RN-6.41)
- **d. Dado** que não tenho agendamentos, **quando** abro a tela, **então** vejo "Nenhum Pix agendado" e o botão para agendar. (RN-6.38)
- **e. Dado** que alterno entre "Agendados" e "Cancelados", **quando** troco a aba, **então** a lista mostra só os daquele tipo. (RN-6.41)
- **f. Dado** que abro um agendamento ativo, **quando** clico em Editar, mudo quem recebe, valor, data, recorrência ou descrição e confirmo com senha e token, **então** a lista mostra os dados novos. (RN-6.40) _(incluído em 12/12 pelo agente 6)_
- **g. Dado** um Pix mensal marcado para o dia 31, **quando** olho os próximos envios, **então** fevereiro cai no dia 28 (ou 29). (RN-6.39)
- **h. Dado** data final anterior ao primeiro envio, **quando** confirmo, **então** o campo recusa com o motivo. (RN-6.39)
- **i. Dado** que cancelei uma recorrência, **quando** abro o Extrato Pix e o Extrato da conta, **então** os envios futuros dela não aparecem. (RN-6.41, RN-6.42)
- **j. Dado** um usuário só com Visualizar, **quando** abre a tela, **então** vê a lista e não vê agendar, editar nem cancelar. (RN-6.7)

**Situação:** em dev

### H6.7 Extrato Pix

**Cartão.** Como usuário, quero ver os Pix enviados, recebidos, agendados e recorrentes, para acompanhar só o Pix.

**Conversa.**

- **RN-6.45** Lista agrupada por dia (mais recente primeiro), com o total do dia (entradas menos saídas). Abas Todos, Recebidos, Enviados (inclui devoluções) e Agendados. Fonte: existente (SDD E06 P02).
- **RN-6.46** Agendados ativos aparecem como futuros, uma linha por envio futuro (até 3 por recorrência, sem passar da data final); cancelado não aparece. O período não se aplica aos agendados. Fonte: existente (SDD E06 P02b) e Tide, 12/12/2026.
- **RN-6.47** Filtro de período (padrão 30 dias) e busca por nome, chave, descrição ou identificador, sem acento. Sem resultado: estado vazio com "Limpar filtros". Fonte: existente (SDD E06).
- **RN-6.48** Linha realizada abre o comprovante; Pix recebido com valor disponível tem "Devolver", que fica com cadeado e "(bloqueado na demonstração)" quando a rota está bloqueada. Fonte: existente (SDD E06 P02b).
- **RN-6.49** "Baixar tabela" gera um CSV do que está na tela. A exportação completa do período é a do Extrato (E5 H5.6). Fonte: existente (SDD E06).
- SDD: [E06 › H6.7](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** que clico no atalho "Extrato Pix", **quando** a tela abre, **então** vejo a trilha "Início › Pix › Extrato Pix" e a lista agrupada por dia (faixa do dia com o total do dia), do mais recente ao mais antigo. (RN-6.45)
- **b. Dado** a lista, **quando** escolho a aba Todos, Recebidos, Enviados ou Agendados, **então** só aparecem os daquele tipo; Agendados mostra os ativos como futuros (data, para quem, valor, "Recorrente" quando for). (RN-6.45, RN-6.46)
- **c. Dado** o filtro de período e a busca por nome ou chave, **quando** uso, **então** a lista se ajusta; sem resultado aparece o estado vazio com a ação "Limpar filtros". (RN-6.47)
- **d. Dado** uma linha realizada, **quando** clico, **então** abre o comprovante; numa linha "Pix recebido" há a ação "Devolver" (vai para H6.8). (RN-6.48)
- **e. Dado** "Ocultar valores", **quando** ligo, **então** nenhum valor aparece. (RN-6.8)
- **f. Dado** que cancelo um agendamento em Pix agendado, **quando** volto ao Extrato Pix, **então** ele não aparece mais. (RN-6.46)
- **g. Dado** que o recurso "Devolver Pix" está bloqueado na demonstração, **quando** vejo um Pix recebido no extrato, **então** o "Devolver" mostra um cadeado e o aviso "(bloqueado na demonstração)" para o leitor de tela. (RN-6.48)
- **h. Dado** um Pix recorrente com envios futuros, **quando** abro a aba Agendados, **então** cada envio futuro aparece numa linha (até 3), sem passar da data final. (RN-6.46)
- **i. Dado** que clico em "Baixar tabela", **quando** o arquivo abre, **então** ele traz só as linhas que estão na tela, com valores em reais. (RN-6.49)
- **j. Dado** uma conta sem Pix, **quando** abro o Extrato Pix, **então** vejo "Nenhum Pix por aqui ainda" e o botão "Enviar Pix". (RN-6.45)

**Situação:** em dev

### H6.8 Devolver Pix

**Cartão.** Como usuário, quero devolver um Pix recebido, total ou parcial, para corrigir um recebimento errado.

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
**Conversa.**

- **RN-6.50** Devolução total ou parcial de um Pix recebido, até o valor ainda disponível (o recebido menos o já devolvido). Cada devolução leva o seu identificador. Fonte: Regulamento do Pix (devolução, Resolução BCB nº 1/2020; artigo **verificar**).
- **RN-6.51** Prazo para devolver: o regulamento admite devolução por solicitação do recebedor em até **90 dias** da liquidação do Pix original. **Verificar** o texto antes de bloquear a tela depois desse prazo; consulta feita em 19/12/2026 sem acesso ao texto integral. **[aberto]** pergunta 7.
- **RN-6.52** Motivo obrigatório: "Pagamento em duplicidade", "Valor errado", "Não reconheço" ou "Outro" com texto de até 140 caracteres. Fonte: existente (SDD E06). Os códigos de motivo do arranjo (`BE08`, `FR01`, `MD06`, `SL02`) são **verificar**.
- **RN-6.53** A devolução passa por limite Pix e alçada. Fora do limite: "Valor acima do limite Pix disponível agora." e nada é gravado. Acima da alçada: "Enviado para aprovação". Fonte: existente (SDD E06 P02b).
- **RN-6.54** Confirmação com senha e token. Fonte: RN-6.2. _(O critério original dizia só "token"; a tela construída pede senha e token e o PO adota os dois.)_
- **RN-6.55** O Pix devolvido por inteiro vira "devolvido" e o botão some; o Extrato mostra "Pix devolvido" e o disponível diminui. Fonte: existente (SDD E06).
- **RN-6.56** Devolução por suspeita de fraude **não** é esta tela: é o MED (H6.11). Fonte: Regulamento do Pix, MED (**verificar**).
- SDD: [E06 › H6.8](../sdd/E06-pix.md).

**Confirmação.**

- **a. Dado** um Pix recebido, **quando** clico em "Devolver", **então** abre `/banco/pix/devolver/:id` com os dados do Pix e o valor que ainda pode ser devolvido. (RN-6.50)
- **b. Dado** que escolho total ou parcial (valor maior que zero e até o disponível) e um motivo (lista: "Pagamento em duplicidade", "Valor errado", "Não reconheço", "Outro" com texto até 140 caracteres), **quando** confirmo com senha e token, **então** vejo o comprovante da devolução. (RN-6.52, RN-6.54)
- **c. Dado** a devolução feita, **quando** volto ao Extrato Pix, **então** ela aparece como "Pix devolvido" e o disponível para devolver diminui; devolvido por inteiro, o botão some. (RN-6.55)
- **d. Dado** uma devolução acima do limite Pix disponível, **quando** confirmo, **então** ela não é gravada e aparece o erro de limite; acima da alçada, ela vai para a fila de Aprovações ("Enviado para aprovação"). (RN-6.53)
- **e. Dado** "Ocultar valores", **quando** uso a tela de devolução, **então** a ajuda e o erro do valor não mostram o número. (RN-6.8)
- **f. Dado** um Pix recebido que vem da Home (movimento antigo, como "m2"), **quando** clico em "Devolver", **então** abre a devolução dele. (RN-6.50)
- **g. Dado** o valor parcial R$ 0,00 ou maior que o disponível, **quando** confirmo, **então** o campo mostra o erro (sem o número, se ocultei valores) e nada é pedido de senha. (RN-6.50)
- **h. Dado** "Outro" sem texto, **quando** confirmo, **então** o campo de texto mostra o erro. (RN-6.52)
- **i. Dado** um identificador desconhecido ou Pix já todo devolvido, **quando** abro o endereço, **então** a tela explica e volta ao Extrato. (RN-6.55)
- **j. Dado** um usuário só com Visualizar, **quando** abre o endereço de devolução, **então** vê o aviso de falta de permissão e o servidor recusa. (RN-6.7)

**Situação:** em dev

### H6.11 Acompanhar Pix em análise de fraude (MED) _(código novo, proposto pelo PO)_

**Cartão.** Como usuário, quero ver e responder quando um Pix que recebi entra em análise de fraude, para saber por que um valor ficou bloqueado e defender o meu recebimento.

**Conversa.**

- **RN-6.57** O Mecanismo Especial de Devolução (MED) permite que quem foi vítima de fraude peça a devolução; o valor pode ser **bloqueado de forma cautelar** na conta do recebedor enquanto o caso é analisado. Fonte: Regulamento do Pix, anexo à Resolução BCB nº 1/2020 (consulta de 19/12/2026; capítulo e artigos **verificar**).
- **RN-6.58** Prazos: a vítima tem **80 dias** da transação para acionar o MED, e o recebedor tem **80 dias** da devolução para contestá-la (ampliado de 30 para 80 dias). Fonte: Instrução Normativa BCB nº 766 e notícias de 01/09/2026 (consulta de 19/12/2026); texto oficial **não aberto**: **verificar** número, vigência e prazos de análise entre os bancos (7 e 11 dias foram citados, com divergência).
- **RN-6.59** A empresa vê o bloqueio no extrato como "Valor em análise" e na tela de Pix, com o motivo, a data e o prazo para resposta. Fonte: proposta do PO.
- **RN-6.60** Cabe ao usuário com Incluir, alterar e excluir **contestar** a devolução (se ela já ocorreu) ou **anexar esclarecimentos**. Fonte: proposta do PO; Regulamento do Pix (**verificar** o fluxo exato do MED 2.0).
- Todas as pontas dependem do core e do SPI (E17 H17.14); sem SDD. **[aberto]** pergunta 8: fazer agora no protótipo ou deixar para o banco real?

**Confirmação.**

- **a. Dado** um Pix recebido bloqueado pelo MED, **quando** abro o Extrato Pix, **então** a linha mostra "Valor em análise", o valor bloqueado e o prazo. (RN-6.59)
- **b. Dado** um valor em análise, **quando** abro os detalhes, **então** vejo o motivo, a data do pedido e as ações "Enviar esclarecimento" e, se já devolvido, "Contestar devolução". (RN-6.59, RN-6.60)
- **c. Dado** que já passaram os 80 dias da devolução, **quando** tento contestar, **então** a ação não existe e vejo "O prazo para contestar terminou em dd/mm/aaaa". (RN-6.58)
- **d. Dado** um usuário só com Visualizar, **quando** abre o detalhe, **então** vê as informações e não vê as ações. (RN-6.7)

**Situação:** em refinamento (pergunta 8 aberta)
