# Registro de decisões

Mais recentes no topo. "Tide" = decidido pelo Tide; "proposta aceita" = recomendação aprovada pelo Tide; "PM" = decisão de produto do PM dentro do que o Tide já definiu, que o Tide pode reverter; "pergunta aberta" = aguarda resposta do Tide.

## 18/12/2026

### Pix no app: ordem das features (PM)

- **O E6 passa a ter dois canais.** O web continua como está. O app ganha 11 features (F6.A1 a F6.A11), listadas no [E06](produto/epicos/E06-pix.md#pix-no-app) com a tela de referência, o canal e a situação de cada uma. A numeração segue a prioridade de hoje; se a ordem mudar, os códigos ficam.
- **Quatro etapas.** 1) painel, Transferir, envio por chave e confirmação com comprovante, o primeiro Pix de ponta a ponta; 2) copia e cola, Receber e Ler QR Code; 3) fluxo de caixa, Pix agendado e Minhas chaves; 4) agência e conta. Os critérios (valor, risco, dependência e esforço) e o porquê de cada posição estão no [roadmap](01-roadmap.md#pix-no-app-e6-canal-app).
- **O gráfico do Fluxo de caixa fica na etapa 3**, apesar de ser um bloco de destaque do protótipo: informa e não move dinheiro, tem esforço grande no celular e os períodos do protótipo não batem com o contrato. O Tide pode subi-lo (Q7).
- **A tela Transferir do app é uma só.** O PO de Transferências e Pagamentos escreve a história uma vez: o E06 descreve o caminho Pix e o E07, TEF e TED.
- **Regras que o PO reaproveita do web no app** (já decididas pelo Tide): Pix agendado não é Pix Automático; todo valor respeita "Ocultar valores"; dados fictícios; nada da marca do protótipo; o app usa tema e contratos e a marca vem do CMS (decisões de 14/12). Cada regra que mudar no app é marcada na história.
- **Pix por aproximação e MED ficam fora** do Pix no app nesta rodada (escopo do pedido).
- **PO e Design trabalham já; o dev só começa depois da Q1.** Prazos: o Design confirma até segunda 21/12, o PO escreve a etapa 1 até terça 22/12 e a etapa 2 até quarta 23/12.

### Pix no app: perguntas abertas ao Tide

Pergunta aberta, sem regra inventada. A "sugestão do PM" não está decidida: vale só se o Tide concordar.

**Q1. Quando o app começa e com que dados?** O `apps/app` ainda não existe. Na arquitetura, o app (passo 7) vem depois do core e do BFF (passos 5 e 6) e só usa tema, contratos e BFF. O Pix do app espera o BFF ou o app começa antes, com serviço simulado próprio, como o IB fez? **Trava:** o início do desenvolvimento, não o trabalho de PO e Design. **Sugestão do PM:** PO e Design seguem agora; o dev só começa quando houver a base do app e esta resposta.

**Q2. Como o app confirma um envio?** No web, o Pix pede senha eletrônica de 6 dígitos e token. No app, a confirmação é a mesma, ou entra biometria ou a senha do aparelho? Nenhum protótipo mostra a confirmação. **Trava:** F6.A4 e tudo que usa a confirmação (envio por chave, copia e cola, QR Code, agência e conta, agendar e cancelar, chaves). **Sugestão do PM:** a história parte da regra do web e a marca como provisória até a resposta.

**Q3. O app paga Pix com vencimento?** O protótipo do copia e cola traz data de vencimento, valor do título, multa, juros de mora, abatimento, valor a pagar e "Pagar quando" (Escolher data ou No vencimento), além de um campo Valor. O web só trata código com valor fixo, sem esses campos, e o valor do código não pode ser mudado. Quatro perguntas: (a) o app trata esses campos? (b) quem calcula multa, juros e abatimento? (c) "Pagar quando" cria um Pix agendado ou é outra coisa? (d) o campo Valor pode ser editado? O exemplo também não fecha: título de R$ 1.235,00, multa, juros e abatimento zerados e valor a pagar de R$ 1.000,00. É só dado de exemplo ou há um desconto? **Trava:** F6.A5 e, por consequência, F6.A7. **Sugestão do PM:** o PO escreve F6.A5 só depois da resposta, e a data futura só é liberada junto com o Pix agendado (F6.A9).

**Q4. Quais períodos o painel do app usa?** O protótipo usa últimos 7 dias, 15, 30 e 60 no Fluxo de caixa e no Resumo de transações. O web usa 1D, 1S, 1M, 3M, 6M e 1A no fluxo, e o resumo do painel não tem período. A Home do web já usa 7, 15, 30 e 60 no cartão de Pix. O app segue o protótipo? **Trava:** F6.A8 e o bloco Resumo de F6.A1; a resposta muda o contrato do painel (PO de Plataforma). **Sugestão do PM:** seguir o protótipo, que foi desenhado para o celular.

**Q5. O que "Salvar como favorecido" guarda numa transferência por chave?** O protótipo tem o interruptor. O contrato de favorecidos (E07) guarda banco, agência e conta, e uma chave Pix não tem esses dados. No web, "Favorecidos cadastrados" do Pix abre "Em breve" e os contatos recorrentes vêm do histórico de envios. Guardar uma chave como favorecido é regra nova. **Trava:** só o interruptor de F6.A3. **Sugestão do PM:** a primeira entrega de F6.A3 sai sem o interruptor, até haver resposta.

**Q6. Quais atalhos e áreas o app terá além dos quatro protótipos?** O painel mostra os atalhos Pix automático e Limites e um cartão de Aprovações. O web tem ainda Enviar por planilha, Favorecidos cadastrados, Extrato Pix e Organizar atalhos, e a devolução nasce do Extrato; o app não desenha nenhum deles. No app, cada um abre "Em breve", abre a área própria (se o app tiver) ou fica fora? **Trava:** a lista de atalhos de F6.A1. **Sugestão do PM:** Pix automático e Limites "Em breve", como o web fez no início; Aprovações abre a área quando o app tiver uma; Extrato Pix, Devolver Pix, planilha, favorecidos e Organizar atalhos ficam fora até haver protótipo.

**Q7. O gráfico do Fluxo de caixa pode esperar a etapa 3?** O PM o colocou depois de enviar, receber e agendar (ver acima). Concorda? **Se não:** F6.A8 sobe para a etapa 1 e a etapa fica maior (esforço G).

## 14/12/2026

### CI mais econômico: automações 1 a 4 (Tide)

- **PR só de documentação ou de testes unitários não roda testes de navegador.**
- **PR roda os testes de navegador só da área alterada** (e de quem usa o código dela, mais a varredura e a regressão). Mudança em arquivo comum roda tudo.
- **O envio para `develop` e `main` e os PRs para `main` rodam sempre a bateria completa.**
- **Guarda do repositório limpo no CI:** PR com arquivo de processo fica vermelho.
- **Resumo dos testes comentado no PR**, para o agente não ler o log inteiro.
- Detalhes e as outras 7 automações propostas: [licoes-aprendidas.md](licoes-aprendidas.md).

### Arquitetura atualizada: oito projetos (Tide)

- **Retaguarda com BFF próprio.** Novo projeto `apps/bff-retaguarda`: confere o crachá de operador e chama a API de administração do core. A retaguarda não fala direto com o core (substitui o item da decisão abaixo).
- **Core e BFFs em Node com TypeScript**, com contrato do core em OpenAPI e as regras de dinheiro (centavos inteiros, validação de entrada, transações, idempotência, lançamentos imutáveis).
- **Ferramentas confirmadas:** npm workspaces e app em React Native com Expo.
- Desenho e estado de cada passo: [arquitetura.md](arquitetura.md).

### Monorepo com sete projetos e pacotes compartilhados (Tide)

Desenho completo: artefato "Arquitetura do monorepo" (14/12). Começa só depois dos cartões em andamento (P18/P18b, P23/P23b e P23c).

- **Projetos em `apps/`.**
  - **comercial**: landing e Monte seu banco, com prévia própria.
  - **ib**: o Internet Banking.
  - **cms**: cadastro de cada cliente (logo, nome, cores, imagens, layout do login).
  - **bff**: porta única do IB e do app. Guarda só sessão e cache, nunca dados de negócio.
  - **core**: core bancário simulado, único dono do banco de dados. Contas, saldos e lançamentos; transferência debita uma conta e credita outra.
  - **retaguarda**: sistema dos operadores (clientes, contas, ajuste de saldo, simulação de eventos como compensação de boleto). Fala direto com o core por uma API de administração com permissão de operador, sem passar pelo BFF dos clientes.
  - **app**: aplicativo de celular.
- **Pacotes em `packages/`.** `ui` (design system, componentes e catálogo), `tema` (paleta, contraste, claro e escuro) e `contratos` (o que o BFF promete entregar). Pacotes só usam uns aos outros, nunca um projeto de `apps/`.
- **Fronteiras (checagem automática no CI a partir do passo 3).**
  - Comercial e IB não se usam em nenhum sentido.
  - A marca do cliente sempre vem do CMS.
  - Até o CMS, Comercial e IB rodam na mesma origem por encaminhamento do servidor do Comercial.
  - Só o BFF e a retaguarda falam com o core.
  - O app usa tema, contratos e BFF, não os componentes web.
- **A prévia do Comercial não carrega o IB (Tide).** O Comercial terá telas de prévia próprias, montadas com os componentes compartilhados e dados fictícios. Ele nunca embute nem carrega o IB. A prévia atual por iframe do portal (P18/P18b) é provisória e sai no passo 3.
- **Banco de dados (Tide).** Supabase (PostgreSQL), pertence ao core. Sem regras dentro do banco (nem funções nem gatilhos): as regras ficam no código do core. O acesso automático do navegador ao banco fica desligado e a chave fica só no core.
- **Ordem da migração.**
  1. Mover o projeto atual para `apps/ib` sem mudar nada; todos os testes verdes.
  2. Extrair `ui`, `tema` e `contratos` para `packages/`.
  3. Separar o Comercial do IB, com prévia própria, e ligar a checagem de fronteiras.
  4. Criar o CMS; a marca sai do navegador.
  5. Core simulado e BFF juntos (o core primeiro).
  6. Retaguarda.
  7. App.
- **Ferramentas (propostas).** npm workspaces (Turborepo só se os testes ficarem lentos); Node com TypeScript no BFF e no core; React Native com Expo no app.
- **Por quê.** Cada produto evolui e é publicado separado, e o IB pode um dia ser vendido sozinho (SaaS ou código) sem desmontar nada. Em aberto: SaaS ou entrega de código.

## 12/12/2026

### Identidade das páginas do design system (Tide)

- Componentes e Tokens e marca usam o logo, a paleta, a tipografia e a escala da Sinergia Soft. A personalização do banco fica em Monte seu banco.

### Novo modelo de trabalho até a demonstração de 14/12 (Tide: "Sim, pode começar")

- **Papéis.** O Claude (Opus) é PO, arquiteto, QA e orquestrador: escreve critérios e cartões de tarefa, revisa (code review e security review), testa e faz o merge na `develop`. Não coda funcionalidade. O desenvolvimento é do Codex (dev sênior, raciocínio médio; alto na base e na Cobrança) e do Claude Code (dev júnior, Sonnet), cada um num terminal no computador do Tide, como líder que abre subagentes paralelos (1 a 6 por cartão, cada um numa subpasta).
- **Pipeline local.** A comunicação é uma pasta de trabalho local, fora do Git, com Kanban, cartões e logs; cada dev roda um loop visível de 5 em 5 minutos e o Claude acompanha de 10 em 10. O Tide não acompanha a execução: vê o produto pronto e só é chamado para bloqueios.
- **Merge só neste fim de semana.** O código entra na `develop` pelo porteiro técnico do Claude (pipeline verde, revisões, testes de navegador), sem esperar a tela. No domingo o Tide valida na tela; a `main` só recebe o que ele aprovar.
- **Escopo.** Todo o código no sábado; domingo de refino; segunda a demonstração roda no computador do Tide. Plano: `entregas/plano-entrega-ib-completo.html`. Contrato da base: `produto/contrato-ib.md`.
- **Publicação e BFF ficam para depois.** Nada é publicado agora (Vercel ou Cloudflare, e um BFF com APIs simuladas, numa fase seguinte).
- **GitHub limpo e profissional** (Tide: "o GitHub tem que ter um trabalho muito bem estruturado"). O repositório pode ser baixado por quem for ver o produto, então nada do processo local entra nele: pasta de orquestração, cartões, logs, pastas de trabalho dos agentes, rascunhos, prints e resultados de teste. As regras de ignorar cobrem isso e o Claude confere em cada PR que só há código e documentação do produto.

### E6 Pix: finalizado (Tide: tela inicial, Receber, Enviar, Minhas chaves e Pix agendado "Aprovado"; Ler QR Code e área branca: "ok para as 2 perguntas")

- PRs 24, 27, 31, 30, 29, 28 e 36 juntados no develop. H6.7 Extrato Pix e H6.8 Devolver Pix ficam para a próxima rodada.
- O Ler QR Code passou a aceitar PNG, JPG, WEBP e GIF: a sigla de um formato de imagem coincidia com um termo proibido do projeto e foi retirada.

### E6 Pix em 6 agentes paralelos (Tide: "Pode seguir assim")

- Agente 1 entrega a base (tela inicial, rotas, dados, componentes comuns) e o contrato; depois os agentes 2 a 6 constroem Pagar, Ler QR Code, Cobrar, Minhas chaves e Pix agendado ao mesmo tempo, cada um na sua pasta e branch. Um agente de QA testa no navegador contra os critérios.
- Histórias reorganizadas pelas 6 features. Códigos antigos mantidos (H6.3 e H6.4 entraram em H6.2; Ler QR Code é H6.10). Extrato Pix (H6.7) e Devolver Pix (H6.8) ficam para a próxima rodada.
- Para não haver conflito, os agentes não editam roadmap, changelog e decisões: cada um escreve no próprio relatório e o coordenador consolida.
- **Pix agendado ≠ Pix Automático.** O atalho "Pix automático" (produto do Bacen, débito autorizado ao recebedor) mostra "Em breve"; o Pix agendado abre pelo link do Resumo das transações. Agendados ativos devem aparecer como lançamentos futuros no Extrato Pix e no Extrato da conta. (Tide, 12/12, revendo a decisão anterior)
- Dependências novas na base, para os agentes não mexerem no `package.json`: `qrcode` (desenhar o QR Code) e `jsqr` (ler QR Code de imagem). Tudo roda no navegador.

### E4 Home e padrões do benchmark: finalizados (Tide: "o restante aprovado", "Aprovado comprovante")

- Todos os itens validados na tela. O comprovante passou a abrir pelo nome de qualquer lançamento do Extrato.
- Próximo: "Baixar comprovante" gera um PDF de verdade a partir de um modelo com o logo e as cores da marca (Tide: "seria melhor montar um template que gere um pdf e não um print da Tela"), reaproveitado nos comprovantes do Pix.

### Padrões do benchmark aplicados no IB (Tide: "Aceito aplicar sua recomendação já")

- As 6 melhorias prioritárias do estudo de um IB PJ de mercado entram no banco: tipografia mais leve (títulos 24px, texto 16px, menu 16px regular com o ativo só pelo fundo), cabeçalho padrão com trilha em todas as telas (Tide: "importante implementar a trilha"), ocultar valores em tudo com teste, faixa de atalhos por área, molde de lista PJ e comprovante em página.
- Sem copiar marca, textos ou imagens do banco estudado. A ferramenta (Monte seu banco, catálogo) mantém os tamanhos de texto do Figma.
- Risco aceito: a tipografia do banco se afasta um pouco do Figma.
- Os outros padrões da seção "Componentes e padrões que valem aprender" (Tide gostou dela para a componentização) ficam no backlog, cada um ligado ao épico que vai usá-lo. Relatório: `entregas/padroes-benchmark.html`.

### E4: cards fiéis aos prints de 3 alturas (Tide)

- Cada card tem as 3 alturas do Figma, com o conteúdo crescendo por altura. Cartão da empresa e Aprovações têm um tamanho só. Todos começam pequenos (Tide: "como padrão todos iniciam com visão de 1x3"); o Resetar volta a isso.
- Controles do modo organizar na coluna à direita do card, como no Figma: tamanho, mover, lápis (largura em 1, 2 ou 3 colunas) e X. Card pequeno com 240px de altura.
- No notebook (card estreito), Extrato e Pix pequenos usam um arranjo compacto para caber.

### E4: grade da Home e dados fictícios (proposta)

- 3 colunas a partir de 1280px de largura (notebook com o menu aberto), 2 a partir de 768px e 1 abaixo. A largura salva não muda em telas menores.
- Dados de cada conta numa fonte só (`src/demo/conta.ts`), proporcionais ao saldo; a conta Ateliê Verde fica sem boletos nem aprovações para mostrar os cards vazios.
- Arrastar com a biblioteca dnd-kit (mouse, toque e teclado, avisos em português).

### E3 Estrutura do portal: finalizado (Tide: "seguir para o próximo épico")

- Aprovado depois dos ajustes: fundo da marca no banco, rodapé fino, balão de dúvidas compacto, avaliação com comentário opcional e Enviar, Editar marca voltando direto ao banco e menu por nível de zoom. Próximo: E4 Home e painel de widgets.

### Responsividade do portal por zoom (Tide: "pode seguir")

- O navegador não informa o zoom, só a largura útil; a regra usa larguras equivalentes a um notebook de 1440 px.
- Até ~125% (1150 px ou mais): menu lateral completo. De 125% a ~175% (820 a 1150 px): menu só com ícones, abrindo por cima. De 175% a 200% (720 a 820 px): menu escondido atrás do botão ☰ do topo, abrindo como gaveta. Acima de 200% (menos de 720 px): aviso de tela pequena, que cabe inteiro na tela, sem rolagem.
- Sem barra de menu embaixo: é padrão de celular, que a demonstração não atende, e não comporta 12 áreas.
- **Ressalva aceita para a demonstração:** a norma de acessibilidade WCAG 1.4.10 (reflow) pede que o site funcione até 400% de zoom. Um banco de verdade precisaria funcionar além de 200%.

### E2 Acesso: finalizado (Tide: "Testado e aprovado")

- Login nos 3 layouts, token, escolha da conta, esqueci a senha e sair aprovados na tela. Próximo: E3 Estrutura do portal.

### E1 Monte seu banco: parcialmente aprovado (Tide: "quero deixar essa parte parcialmente aprovada [...] Somente deixe registrado que não está 100% finalizado")

- **Situação:** E1 aprovado em parte para seguir com a onda 1 e ganhar mais insumo. **Não está 100% finalizado.**
- **Pendência:** os componentes da prévia do Portal (cartões, atalhos, gráfico, listas) ainda incomodam o Tide; voltam a ser revisados depois, com o que as próximas telas ensinarem.
- **Ajustes de 12/12 já feitos:** sem nome do banco em texto (só o logo ou o lugar dele); logo normal, negativo e símbolo em 3 quadrados; imagem do login em retângulo; tudo em Roboto (escolha de fonte vai para H1.8); tipos de degradê em miniaturas, sem Repetido; degradês suaves (curva suave em Oklab, alças a 20% no mínimo) e "Tamanho do centro" em radial, cônico e diamante; botão inverter cores; "Sugerir cores" pelo logo; sugestões de fundo e de degradê da paleta da marca; alerta de fundo parecido com a marca; cor do texto em tons claros no tema escuro; botão Compartilhar para o fim da jornada (H1.9).
- **Próximo:** E2 Acesso.

### Onda 1 (Tide: "Sim para as 2", "Importante que a página seja responsiva", depois "desktop e tablet, celular não")

- **D1:** a construção começa pela onda 1 (Monte seu banco, Acesso, Estrutura, Home, Contato).
- **D5:** os cards da Home mudam de altura **e de largura** (1, 2 ou 3 colunas), além do que o Figma mostra.
- **Telas suportadas:** desktop (1920/1440/1366) e tablet (768 px ou mais). Abaixo disso, inclusive celular, aparece um aviso com a marca pedindo tela maior ou menos zoom; não há layout de celular. (Tide corrigiu: "funcionar em desktop e tablet, celular não".)

### Ajustes da tela "Monte seu banco" (Tide, 11/12/2026)

- Página inicial: ilustração neutra (preto, cinza e branco) com "Logo do seu banco"; sem o bloco da marca no topo.
- **Tema claro e login (regra do Tide, 12/12/2026):** no tema claro o fundo do IB é sempre branco e a cor secundária vai para os textos; a cor principal continua como destaque. O fundo escolhido (sólido ou degradê) vale só no tema escuro. A tela de login é sempre branca (classe `.ib-brand-light`): muda só a imagem e, no layout com cartão, a transparência do cartão.
- **Ferramenta x internet banking (regra do Tide):** a ferramenta que customiza o banco (página inicial, editor e aviso de tela pequena) usa sempre as cores da Sinergia Soft, fixas (classe `.ib-tool`). O internet banking (prévias do Portal e do Login e o próprio banco) nasce em preto, cinza e branco e só muda com o que o visitante escolhe (classe `.ib-brand`, marca `neutralBrand`). Tema só Escuro e Claro.
- Editor: sem lista de marcas prontas, sem nome e slogan (ficam para depois, H1.7) e começando em preto, cinza e branco.

### Git Flow e fase 3

- **Fase 3 liberada:** biblioteca de componentes mostrada num catálogo visual, com troca de marca e tema ao vivo. (Tide)
- **Git Flow por feature:** `main` (demonstração), `develop` (integração), `feature/<epico>-<feature>` com PR para `develop` e `hotfix/<nome>`; release `develop → main` depois da validação. Pensado para 3 ou 4 agentes em paralelo, cada um com branch, pasta (worktree) e porta próprias. (Tide)

- **Plano da fase 3 aprovado** (Git Flow, catálogo, grupos e ordem, decisões A a E). **Sem agentes simultâneos por enquanto:** os grupos são feitos em sequência; o fluxo continua pronto para paralelo no futuro. (Tide)

### Gestão do projeto

- **Pasta `gestao-projeto/`** com visão, roadmap, decisões, changelog, regras de trabalho, produto e cópia dos relatórios .html de cada entrega. Atualizada a cada entrega. (Tide)

### Fase 2: tokens e white-label

- **Escopo da fase 2:** só fundação (tokens, temas claro e escuro, regra contra cor fixa, troca de marca, fundo e logo). Nenhuma tela. (Tide)
- **Marca editável ao vivo pelo visitante**, não só por arquivo, por causa do objetivo da vitrine. (Tide)
- **Logo do cartão da Home** acompanha o logo enviado pela pessoa, e as cores do cartão acompanham a marca. (Tide)
- **Login configurável por marca com 3 layouts:** imagem à esquerda, imagem à direita, ou imagem de fundo com cartão centralizado. (Tide)
- **Landing:** cada cliente tem a própria. A landing do Figma é só referência e aponta para o login. (Tide)
- Segunda marca de exemplo: **Banco Aurora** (fictícia). (Tide, item 9 da validação da fase 2)
- Imagem padrão do login: **ilustração abstrata em código** nas cores da marca. (Proposta aceita na validação da fase 2)
- Tema padrão **escuro**, e cada marca pode definir o seu. (Proposta aceita na validação da fase 2)
- **Link compartilhável sem servidor**: leva cores, textos e layout. Imagens enviadas ficam só no navegador do visitante. (Proposta aceita na validação da fase 2)
- Cor da marca em dois tokens: `brand-primary` (texto legível) e `brand-fill` (cor exata, para preenchimentos). (Técnica, fase 2)

### Normalização de componentes (11 itens aprovados: "tudo ok")

1. Cabeçalho de tabela na cor de destaque, 18px.
2. Ação por linha: seta para uma ação, três pontos para várias.
3. Paginação com o total ("1 - 25 de 120").
4. Filtros ativos: número no botão e chips removíveis.
5. Popups em 4 larguras (440, 520, 640, 960) e 3 estilos de título.
6. Lista do select branca sobre o tema escuro.
7. Campos em 2 alturas: 40 e 32 px.
8. Botão preenchido na ação principal, contorno nas secundárias.
9. Abas do DDA unificadas com as abas sublinhadas.
10. Toast com cor e ícone por tipo.
11. Estados de vazio, carregando e erro criados no código.

### Fase 1: identidade (7 itens aprovados: "tudo ok")

1. Logo da Sinergia Soft recriado em SVG.
2. Cor de destaque verde-água `#3CC8C1` sobre azul-marinho.
3. De-para das cores do Figma para os tokens.
4. Fontes: Roboto; Montserrat no logo e em títulos de marca.
5. Telas adaptadas para notebooks de 1366 a 1440 px (Figma em 1920).
6. Ícones: lucide-react (continuação do Feather do Figma).
7. 6 grupos e 36 componentes.

### Git e identidade

- **Claude cuida de todo o Git** (branches, commits, PRs, merges). Aprovar a lista de validação de um PR = autorização para o merge. Nunca reescrever o histórico da `main` nem apagar nada sem perguntar. (Tide)
- **Autor dos commits:** usuário `tidecardoso1881`, com o e-mail pessoal da conta do GitHub. O nome antigo deixou de ser usado; commits antigos ficam como estão. (Tide)

- **O Tide valida só a tela**; "tela ok" aprova a entrega e o Claude cuida de PRs e merges sem pedir validação de Git. (Tide, 11/12/2026)
- **Pipeline sem GitHub Pro:** o GitHub Actions confere todo PR, mas o bloqueio de merge é regra do Claude (só junta com tudo verde), porque o plano gratuito não tem proteção de branch em repositório privado. (Tide, 11/12/2026)

- **Documentação de produto em 4 níveis:** um PRD para o produto, histórias com critérios Dado/Quando/Então por feature (o Tide valida na tela), uma spec técnica (SDD) por história (o agente constrói e testa a partir dela) e o Figma com o catálogo como protótipo. (Tide, 11/12/2026)

### Marca e conteúdo

- **Nenhuma referência à marca original do Figma** em nome, logo, textos, fotos, cores ou nomes de token. Marca padrão: **Sinergia Soft**. (Tide)

### Abordagem

- **Camada de serviços com contrato de API e respostas simuladas (Tide, 12/12).** O web consome serviços assíncronos definidos por contratos Zod. O BFF vai implementar essas rotas quando as APIs reais estiverem disponíveis.
- **Computador e tablet no web (Tide, 12/12).** Em telas menores, o portal mantém a mensagem para usar uma tela maior. O app de celular será o segundo projeto, em React Native, e reaproveitará os contratos de serviço.

- **Fonte da verdade: Figma.** Primeiro a biblioteca de componentes, depois épico a épico. (Tide)
- **React + Tailwind com tokens em variáveis CSS**, para trocar fundo, cores e logo por cliente. (Tide)
- **Oxlint em vez de ESLint**, porque o typescript-eslint ainda não suporta TypeScript 7. (Técnica, fase 0)
- **Leitura do Figma pela API REST com cache local**, por causa do limite de chamadas do plano. (Técnica, fase 1)
- **Recursos bloqueáveis para a demonstração comercial (Tide, 12/12).** O IB completo segue sendo construído; na demonstração só os recursos mais atraentes ficam abertos e os demais aparecem com cadeado e a tela "Disponível na versão completa". O padrão é tudo liberado até o Tide fechar a lista. Controle de vitrine por registro (`src/config/recursos.ts`) e página de administração só no modo administrador; a proteção de verdade virá do BFF.
