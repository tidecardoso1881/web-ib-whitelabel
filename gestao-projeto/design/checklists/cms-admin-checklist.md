# Checklist visual · console do CMS (E15)

Para o QA conferir a tela construída contra `../prototipos/cms-admin/`. Vale para a opção que o Tide escolher. Marque cada item nos dois temas (Claro e Escuro) e em computador e tablet.

## Casca e navegação

- [ ] Cabeçalho com a identidade Sinergia Soft; nenhuma cor do parceiro fora das prévias e das amostras de cor e logo (RN-05).
- [ ] Barra do parceiro (opções A e C) fixa abaixo do cabeçalho em toda tela do parceiro: nome, status, versão ativa, rascunho (RN-06).
- [ ] O item do menu (ou o passo) atual tem `aria-current` e destaque que não depende só de cor.
- [ ] Em tablet, o menu lateral vira faixa horizontal com rolagem; nada fica cortado.

## Espaçamento e hierarquia

- [ ] Título da página 24/30; seções 18/21; rótulos 14/16 em negrito; ajuda 12/14. Nada fora dessa escala.
- [ ] Cartões com 20 px de respiro; 16 px entre cartões; 24 px entre áreas da página; raios 10 px (cartão) e 5 px (campo e botão).
- [ ] Linhas de tabela com 48 px; botões de 40 px (e 32 px nas tabelas); controles agrupados sem folga.
- [ ] Um só botão principal (preenchido) por área; os demais são secundários ou de texto.

## Estados (cada tela)

- [ ] **Vazio:** lista de parceiros sem resultado (com "Limpar filtros"); histórico sem versão; rascunho igual ao publicado.
- [ ] **Carregando:** `Skeleton` na lista, na prévia e no histórico (não aparece no protótipo estático; vem da implementação).
- [ ] **Erro:** campo inválido com mensagem em texto e `aria-invalid`; subdomínio ocupado ou reservado; nota curta; falha na verificação com "Ir para o campo".
- [ ] **Só leitura:** parceiro suspenso ou encerrado mostra `Alert` e todos os campos desabilitados.
- [ ] **Desabilitado com motivo:** "Aprovar" apagado diz por quê (quem pediu não aprova; só a Sinergia aprova item sensível).
- [ ] **Sensível:** o selo "Sensível" aparece em nome do banco, produtos, domínio e textos legais.

## Prévia

- [ ] Canais web desktop, web tablet e app (moldura de celular); temas Claro e Escuro; telas login, início, Pix, institucional e aviso.
- [ ] No Claro, fundo branco e login sempre branco (RN-18). Prévia usa o tema do parceiro, não o do console.
- [ ] "Publicado × Rascunho" mostra as duas molduras com legenda; sem versão publicada, a opção avisa.
- [ ] Mudar uma cor atualiza a prévia na hora; se o contraste ficar baixo, o tom é ajustado e há aviso discreto.

## Contraste, foco e toque

- [ ] Texto 4,5:1 e linhas de campo e foco 3:1 nos dois temas, no console e dentro das prévias (conferir com `contraste.html` e com o axe).
- [ ] Foco visível (anel de 2 px) em todo controle, inclusive nas opções do `SegmentedControl` e nos passos.
- [ ] Alvos de 32 px no mínimo; nenhum controle só com ícone sem nome acessível.
- [ ] Janelas (publicar, pedir revisão, voltar versão): foco entra na janela, Tab não escapa, Esc fecha, foco volta ao botão que abriu.
- [ ] Com "reduzir movimento" ligado, nada anima além do necessário.

## Texto

- [ ] Português do Brasil, frases curtas; empresas, pessoas e endereços inventados (domínio `.example`); nenhuma marca do protótipo do Figma.
