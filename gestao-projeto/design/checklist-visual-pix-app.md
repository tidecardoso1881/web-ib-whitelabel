# Checklist visual: Pix no app

**Design · 18/12/2026 · Para o QA, no teste completo da feature · Referência: [pix-app.md](pix-app.md) e [design-system/](design-system/README.md)**

O Design não revisa tela pronta; este checklist é do QA. Cada item é "passa" ou "não passa". Ao reprovar, registre o código do item (por exemplo `C-03`, `P1-06`), o aparelho, o tema e a marca.

## 1. Como testar

| O quê            | Como                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Larguras         | 360 × 800 dp (Android pequeno), **390 × 844 dp (referência)**, 412 × 915 dp (Android grande) e 375 × 667 dp (altura curta).                             |
| Temas            | **Claro e Escuro** (troque no sistema). Todo item vale nos dois, salvo os marcados "só escuro" ou "só claro".                                           |
| Marcas           | Marca neutra do app (`#181818`) e uma marca colorida de teste vinda do CMS (uma azul e uma clara, como amarelo, para testar o texto sobre o cabeçalho). |
| Valores          | Com "Ocultar valores" desligado e ligado.                                                                                                               |
| Texto do sistema | 100% e 200%.                                                                                                                                            |
| Leitor de tela   | TalkBack (Android) e VoiceOver (iOS). No navegador (Expo web): teclado, com `Tab` e `Enter`.                                                            |
| Dados            | Fictícios. Teste com nome muito longo, com lista vazia e com falha de rede.                                                                             |
| Contraste        | Meça com o seletor de cor do aparelho ou da captura e confirme no pacote `tema` (`wcagContrast`). Valores esperados na seção 3.                         |

## 2. Regras gerais (valem para toda tela do Pix)

**Marca e tokens**

- [ ] **G-01** Nada da marca do protótipo aparece: logo, nome do banco, empresas, pessoas, CNPJ, agência e conta, nem no comprovante nem no texto compartilhado.
- [ ] **G-02** Trocar a marca (neutra, azul, clara) muda cabeçalho, botão principal, chip ativo, etiqueta e botão Início. Nenhum outro elemento fica preso à cor antiga.
- [ ] **G-03** Trocar o tema (Claro e Escuro) muda todas as telas por inteiro: nenhum texto, ícone ou fundo fica com a cor do outro tema.
- [ ] **G-04** Nenhum ícone é caractere de texto; todos têm a mesma espessura e o mesmo tamanho por contexto (16, 20, 24 dp).

**Espaçamento e hierarquia**

- [ ] **G-05** Margem lateral de 20 dp em todas as telas; blocos separados por 24 dp; nada encosta na borda.
- [ ] **G-06** Hierarquia: título de tela (20 dp, 600) acima do título de bloco (20 dp, 600), acima de rótulo e valor (16 dp), acima de apoio (14 dp). Um só título de tela por tela.
- [ ] **G-07** Textos em português do Brasil, frases curtas, sem texto cortado em 360 dp (exceto nome longo, que quebra em 2 linhas ou termina em reticências, nunca some).
- [ ] **G-08** O botão Início fica centralizado no rodapé, acima da barra de gestos. Rolando até o fim, ele não cobre o último conteúdo. Com o teclado aberto, ele some.
- [ ] **G-09** Elevação: no tema claro os cartões têm sombra leve; no escuro, borda fina. Nenhum cartão fica "chapado" contra o fundo.

**Valores ocultos**

- [ ] **G-10** Com "Ocultar valores" ligado, todo valor em reais vira `R$ ••••••`: cabeçalho, Resumo, Fluxo de caixa (linha do dia, totais, saldo), dados do copia e cola, ajuda e erro dos campos de valor, comprovante. Nenhum número aparece. O leitor de tela diz "valor oculto".
- [ ] **G-11** O gráfico com valores ocultos mostra "Valores ocultos" na mesma altura (a tela não pula).

## 3. Contraste AA nos dois temas

Mínimos: **texto 4,5:1**; **ícones, bordas de campo, interruptor, linhas do gráfico e anel de foco 3:1**. Estado desabilitado não exige contraste, mas o texto continua legível. Valores esperados com a marca neutra (cálculo do Design; a ferramenta manda):

| Código | Par                                                                                            | Mínimo | Claro  | Escuro | Passa |
| ------ | ---------------------------------------------------------------------------------------------- | ------ | ------ | ------ | ----- |
| C-01   | Texto principal sobre o fundo da tela                                                          | 4,5:1  | 17,8:1 | 18,7:1 | [ ]   |
| C-02   | Texto de apoio (14 dp) sobre o fundo da tela                                                   | 4,5:1  | 5,5:1  | 6,2:1  | [ ]   |
| C-03   | Texto de apoio sobre cartão, chip e campo de busca                                             | 4,5:1  | 5,0:1  | 4,5:1  | [ ]   |
| C-04   | Texto e ícones sobre o cabeçalho, botão principal, chip ativo, etiqueta, botão Início          | 4,5:1  | 17,8:1 | 17,8:1 | [ ]   |
| C-05   | Texto de erro sobre o fundo da tela                                                            | 4,5:1  | AA     | 5,4:1  | [ ]   |
| C-06   | Texto de erro **não** está sobre `bg-app-end` (escuro: 3,9:1)                                  | 4,5:1  | —      | evitar | [ ]   |
| C-07   | Linha inferior dos campos, borda da busca                                                      | 3:1    | 5,5:1  | 6,2:1  | [ ]   |
| C-08   | Anel de foco                                                                                   | 3:1    | 17,8:1 | 6,2:1  | [ ]   |
| C-09   | Interruptor ligado e desligado contra o fundo                                                  | 3:1    | 17,8:1 | 6,2:1  | [ ]   |
| C-10   | Linha "Saídas" do gráfico contra o fundo                                                       | 3:1    | 4,3:1  | 4,4:1  | [ ]   |
| C-11   | Linha "Saídas" contra um cartão ou chip (`bg-surface`, `bg-app-end`)                           | 3:1    | 3,9:1  | 3,2:1  | [ ]   |
| C-12   | Texto sobre o banner de sucesso e sobre o aviso de erro                                        | 4,5:1  | medir  | medir  | [ ]   |
| C-13   | Só escuro: cabeçalho, botão principal e botão Início contra o fundo (borda de `brand-primary`) | 3:1    | —      | medir  | [ ]   |

Com uma marca colorida, repita C-04 (texto sobre o cabeçalho, o botão e a etiqueta, em especial com a marca clara), C-08 e C-09.

**A cor nunca é a única informação:**

- [ ] **C-14** Entradas e saídas têm a seta (↙ e ↗) e o texto, não só cor.
- [ ] **C-15** Erro tem ícone e texto, não só linha vermelha.
- [ ] **C-16** Chip e opção selecionados diferem por fundo **e** por peso ou rótulo ("Últimos 7 dias" contra "15").
- [ ] **C-17** As duas linhas do gráfico se distinguem em tons de cinza: uma sólida com ponto redondo e outra tracejada com ponto quadrado.

## 4. Área de toque

Mínimo **44 × 44 dp**. Meça com a opção "mostrar limites de layout" do sistema ou com o inspetor de acessibilidade.

| Código | Elemento                                                                                         | Área esperada                         | Passa |
| ------ | ------------------------------------------------------------------------------------------------ | ------------------------------------- | ----- |
| T-01   | Seta Voltar da barra de título                                                                   | 44 × 44 dp                            | [ ]   |
| T-02   | Olho de ocultar valores no cabeçalho                                                             | 44 × 44 dp                            | [ ]   |
| T-03   | Atalho da faixa (cartão mais rótulo)                                                             | 88 × cerca de 90 dp                   | [ ]   |
| T-04   | Chips de período (visual de 32 dp)                                                               | 44 dp de altura                       | [ ]   |
| T-05   | Copiar e compartilhar da chave (visual de 40 dp)                                                 | 44 × 44 dp cada, sem tocar no vizinho | [ ]   |
| T-06   | Linha de contato                                                                                 | Linha inteira (76 dp)                 | [ ]   |
| T-07   | Linha de "Você também pode usar"                                                                 | Linha inteira (80 dp)                 | [ ]   |
| T-08   | Interruptor "Salvar como favorecido"                                                             | Linha inteira (56 dp)                 | [ ]   |
| T-09   | Opções "Escolher data" e "No vencimento" (visual de 32 dp no protótipo)                          | 44 dp de altura                       | [ ]   |
| T-10   | Campo de data (linha com calendário)                                                             | 44 dp de altura                       | [ ]   |
| T-11   | Botões "Continuar", "Ir para Minhas chaves", "Compartilhar"                                      | 44 dp de altura, largura total        | [ ]   |
| T-12   | Botão Início                                                                                     | 104 × 64 dp ou mais                   | [ ]   |
| T-13   | Copiar ID da transação no comprovante                                                            | 44 × 44 dp                            | [ ]   |
| T-14   | Cartão de Aprovações                                                                             | Cartão inteiro (72 dp)                | [ ]   |
| T-15   | Dois toques vizinhos não se confundem (chips, copiar e compartilhar, rótulos do eixo do gráfico) | 8 dp entre áreas                      | [ ]   |

## 5. Foco e leitor de tela

- [ ] **F-01** Ordem de leitura em toda tela: cabeçalho, barra de título, conteúdo de cima para baixo, botão Início por último.
- [ ] **F-02** Todo elemento interativo mostra o foco com anel de 2 dp em `line-focus` (teclado externo ou navegador com `Tab`). O anel não é cortado pela borda do cartão.
- [ ] **F-03** Botões só com ícone têm nome: "Voltar", "Ocultar valores" e "Mostrar valores", "Notificações", "Copiar chave CNPJ", "Compartilhar chave CNPJ" (o tipo faz parte do nome), "Limpar busca", "Ir para o início", "Copiar ID da transação", "Data de pagamento, 05/03/2026".
- [ ] **F-04** O estado é anunciado: chip e opção "selecionado", interruptor "ligado" ou "desligado", botão "desabilitado", campo com erro lê a mensagem.
- [ ] **F-05** Mensagens que aparecem sozinhas são anunciadas sem mover o foco: erro de campo, "Chave copiada", "ID copiado", banner de sucesso, "N favorecidos encontrados".
- [ ] **F-06** Ícones decorativos e círculos de seta são ignorados pelo leitor; etiquetas Pix, TEF e TED são lidas dentro do nome da linha.
- [ ] **F-07** O teclado nunca cobre o campo em foco; no navegador, `Enter` aciona "Continuar" quando ele está ativo.
- [ ] **F-08** Texto do sistema a 200%: nada sobreposto nem cortado, a rolagem alcança todo o conteúdo, o botão Início não cobre campos.
- [ ] **F-09** Movimento reduzido ligado: sem animação do interruptor nem do gráfico.
- [ ] **F-10** Os cabeçalhos de seção ("Enviar Pix", "Fluxo de caixa Pix", "Minhas chaves", "Resumo de transações", "Você também pode usar") são navegáveis como títulos.

## 6. Por tela: estados e hierarquia

### Painel Pix (`1 Painel Pix.png`)

- [ ] **P1-01** Cabeçalho: empresa, agência e conta, saldo e olho. O olho troca entre `R$ ••••••` e o valor.
- [ ] **P1-02** Barra de título: seta à esquerda, "Pix" com ícone centralizado **na tela** (não deslocado pela seta).
- [ ] **P1-03** Faixa de atalhos na ordem Enviar, Receber, Pix automático, Chaves, Limites. O último atalho aparece cortado na borda direita em 360, 390 e 412 dp. Rolar mostra "Limites" inteiro. "Pix automático" quebra em 2 linhas sem corte.
- [ ] **P1-04** Atalho ainda indisponível mostra "Em breve", sem erro e sem tela vazia.
- [ ] **P1-05** Busca: pílula de 44 dp com lupa; uma letra não abre lista; duas abrem; sem resultado mostra "Nenhum favorecido encontrado."; com texto aparece "Limpar busca".
- [ ] **P1-06** Fluxo de caixa: título, saldo do período com ícone, chips 7, 15, 30 e 60 ("Últimos 7 dias" por extenso só no selecionado), linha do dia selecionado, eixo de dias, duas linhas, guias tracejadas, totais embaixo. Trocar o período atualiza tudo.
- [ ] **P1-07** Gráfico: tocar num dia o destaca (guia mais forte e um ponto em cada linha) e atualiza a linha "Entradas e Saídas" do dia. Em 15, 30 e 60 dias, no máximo 7 rótulos no eixo, sem sobreposição.
- [ ] **P1-08** Gráfico, estados: carregando (esqueleto), período sem movimentos ("Sem movimentações nos últimos N dias"), erro (aviso com "Tentar de novo"), valores ocultos.
- [ ] **P1-09** Minhas chaves: cartões com barra de acento de 4 dp, tipo, valor formatado, copiar e compartilhar. Copiar troca o ícone por visto por 2 segundos e anuncia "Chave copiada". Compartilhar abre a folha do sistema ou copia.
- [ ] **P1-10** Minhas chaves, estados: carregando (3 esqueletos), sem chave ("Você ainda não tem chave Pix"), erro com "Tentar de novo", chave longa terminando em reticências no meio.
- [ ] **P1-11** "Ir para Minhas chaves": botão principal de largura total.
- [ ] **P1-12** Resumo de transações: três linhas (recebidos, enviados, agendados) com quantidade e valor; singular ("1 Pix recebido") e plural; zero ("0 Pix recebidos", `R$ 0,00`); chips independentes dos do gráfico.
- [ ] **P1-13** Aprovações: cartão com ícone, título, descrição e seta redonda; singular e plural; zero ("Nenhuma aprovação pendente na categoria Pix").
- [ ] **P1-14** A tela inteira: carregando, erro do painel (aviso com "Tentar de novo"), conta sem movimentos. Rolar até o fim: o cartão de Aprovações fica acima do botão Início.

### Transferir (`2 Transferir escolha e contatos.png`)

- [ ] **P2-01** Busca com o texto completo "Favorecido (Nome, CPF/CNPJ, Chave Pix)" sem quebrar o layout em 360 dp (termina em reticências).
- [ ] **P2-02** Frase de apoio "Busque um favorecido cadastrado ou escolha o tipo de transferência para iniciar." (com "de").
- [ ] **P2-03** Três opções Pix, TEF e TED, mesma largura, ícone e rótulo centralizados, mesmo espaço (24 dp) entre elas.
- [ ] **P2-04** Aviso informativo neutro (cinza, não azul), ícone de informação, texto legível.
- [ ] **P2-05** Dez contatos recorrentes: nome, etiqueta e seta redonda; separador entre linhas e **nenhum** depois da última. Etiquetas na mesma cor nos três tipos.
- [ ] **P2-06** Nome muito longo: 2 linhas, etiqueta continua visível, seta continua alinhada.
- [ ] **P2-07** Tocar em qualquer ponto da linha abre a transferência com o contato.
- [ ] **P2-08** Estados: carregando (esqueletos), sem contatos, busca sem resultado, erro de busca, teclado aberto sobre a busca.

### Transferência Pix por chave (`3 Transferencia Pix por chave.png`)

- [ ] **P3-01** Campos só com linha inferior; texto recuado 16 dp em relação ao rótulo; rótulo 16 dp em 600; "(opcional)" em minúscula no campo de nome.
- [ ] **P3-02** Formulário vazio: "Continuar" desabilitado e **legível**; o leitor diz "desabilitado".
- [ ] **P3-03** Chave inválida: depois de sair do campo ou tocar em "Continuar", linha vermelha de 2 dp, ícone e "Chave Pix inválida", anunciado. O erro **não** aparece a cada tecla.
- [ ] **P3-04** Chave em validação: indicador pequeno e "Consultando a chave…"; chave válida: "Continuar" ativo.
- [ ] **P3-05** Interruptor "Salvar como favorecido": desligado (contorno) e ligado (preenchido), a linha inteira toca. Só entra na primeira entrega se a Q5 tiver resposta.
- [ ] **P3-06** "Você também pode usar": Pix copia e cola, Ler QR Code e Agência e conta; círculo de 40 dp; separador pontilhado depois de cada linha, **inclusive a última**.
- [ ] **P3-07** Com o teclado aberto, o campo ativo fica visível e o botão Início some.

### Pix copia e cola (`4 Pix QR code e copia e cola.png`)

- [ ] **P4-01** Código QR code em várias linhas, fonte monoespaçada de 14 dp; mais de 6 linhas rolam dentro do campo.
- [ ] **P4-02** Dados do título (Beneficiário, Data de vencimento, Valor do título, Multa, Juros de mora, Abatimento, Valor a pagar) em somente leitura: rótulo em 600 e valor abaixo; sem linha inferior.
- [ ] **P4-03** Os números do exemplo fecham (título menos abatimento mais multa e juros é igual a Valor a pagar).
- [ ] **P4-04** "Pagar quando": duas opções de 44 dp; a selecionada tem fundo e peso diferentes; trocar para "No vencimento" esconde o campo de data.
- [ ] **P4-05** Campo de data: abre o seletor do sistema; datas fora do intervalo (hoje até o vencimento) desabilitadas; erro "Escolha uma data entre hoje e o vencimento."
- [ ] **P4-06** Campo Valor: editável ou somente leitura conforme a Q3; "Valor acima do saldo." e "Valor acima do limite Pix disponível." sem número quando os valores estão ocultos.
- [ ] **P4-07** Código inválido: "Código Pix inválido" com ícone; código vazio: sem erro e sem os dados do título.
- [ ] **P4-08** "Continuar" e o botão Início não se sobrepõem.

### Valor e mensagem ([protótipo HTML](prototipos/pix-app/etapa-1-envio.html))

- [ ] **P5-01** Topo com para quem vai o Pix (nome e chave).
- [ ] **P5-02** Campo de valor com "R$" fixo; digitar `1234` mostra `12,34`.
- [ ] **P5-03** Ajuda "Disponível para Pix": com valores ocultos mostra `R$ ••••••`, e o erro também.
- [ ] **P5-04** Erros: valor zero, acima do saldo e acima do limite, cada um com a sua frase.
- [ ] **P5-05** Mensagem opcional: campo de várias linhas, rótulo com "(opcional)".
- [ ] **P5-06** "Continuar" desabilitado até haver valor válido.

### Revisão (provisória até a Q2)

- [ ] **P6-01** Todos os dados do envio visíveis antes de confirmar: para quem, chave, valor, quando e mensagem.
- [ ] **P6-02** "Confirmar envio" (principal) e "Voltar e corrigir" (secundário).
- [ ] **P6-03** Estados: enviando (botão ocupado, sem toque duplo), erro de envio ("Não foi possível enviar o Pix. Tente de novo.") com ação.
- [ ] **P6-04** O passo de confirmação (senha e token, biometria ou senha do aparelho) só entra na conferência quando a Q2 tiver resposta.

### Comprovante (`comprovantes/png/Comprovante Pix.png`)

- [ ] **P7-01** Barra de título "Comprovante de transferência"; banner de sucesso "Pix realizado com sucesso" anunciado ao abrir.
- [ ] **P7-02** "Valor" em 24 dp 700 e "Realizado em dd/mm/aaaa, às hh:mm:ss".
- [ ] **P7-03** Cartão cinza com "Recebedor" e "Pagador", separados por linha pontilhada; identificadores em 14 dp.
- [ ] **P7-04** Copiar o ID da transação: ícone vira visto por 2 segundos e anuncia "ID copiado".
- [ ] **P7-05** "Compartilhar" abre a folha do sistema. Sem suporte: aviso "Não foi possível compartilhar neste dispositivo."
- [ ] **P7-06** Botões: "Compartilhar" (principal), "Fazer novo **Pix**" (nunca "novo TED"), "Fechar" (texto). Sem comentário, o bloco "Comentário" não aparece.
- [ ] **P7-07** Rodapé: marca do CMS ou nome em texto, razão social e CNPJ fictícios e "Demonstração sem movimentação de saldo".
- [ ] **P7-08** Com valores ocultos: valor da tela em `R$ ••••••` (regra do compartilhado pendente da pergunta 5 do PO).
- [ ] **P7-09** Rolar até o fim em 200%: nada cortado, botão Início não cobre "Fechar".

## 7. Dois temas lado a lado

Abra a mesma tela nos dois temas e confira:

- [ ] **D-01** Cartões e atalhos: sombra no claro, borda fina no escuro.
- [ ] **D-02** Cabeçalho, botão principal, chip ativo, etiqueta, círculos de opção e botão Início: no escuro, com a marca neutra, aparecem contornados (não somem contra o fundo).
- [ ] **D-03** Chip inativo, botão desabilitado e opção não selecionada usam a superfície do tema (`bg-surface` claro, `bg-app-end` escuro) e se distinguem do fundo.
- [ ] **D-04** Texto de erro só sobre o fundo da tela ou sobre o aviso de erro, nunca sobre superfície do escuro.
- [ ] **D-05** Banner de sucesso e aviso de erro legíveis nos dois temas.
- [ ] **D-06** Gráfico: linhas e guias visíveis nos dois temas; a guia do dia selecionado se destaca das outras.
- [ ] **D-07** Interruptor ligado visível contra o fundo escuro.
- [ ] **D-08** Placeholder e texto de apoio legíveis (4,5:1) em campo e busca nos dois temas.

## 8. Resultado do teste

| Gravidade  | O que é                                                                                                   | Libera?   |
| ---------- | --------------------------------------------------------------------------------------------------------- | --------- |
| Bloqueante | G-01, G-10, C-01 a C-05, C-08, T-11, F-01, F-03, qualquer valor que apareça com "Ocultar valores" ligado. | Não       |
| Alta       | Demais itens de contraste, área de toque, foco, estados que faltam (carregando, vazio, erro).             | Não       |
| Média      | Espaçamento, alinhamento, hierarquia, texto cortado em 360 dp.                                            | Com aviso |
| Baixa      | Diferença de 1 a 2 dp em medida decorativa.                                                               | Sim       |

Registro sugerido por defeito: **código do item, tela, aparelho, tema, marca, captura, gravidade**.
