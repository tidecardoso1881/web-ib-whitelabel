# Console do CMS: resumo do design (E15)

**Para o Tide escolher.** Três protótipos de navegação, com as **mesmas telas** para comparar de verdade. Abra `prototipos/cms-admin/index.html` no navegador (clique duplo; não precisa de servidor). Tudo é fictício: parceiros inventados, nenhuma marca do protótipo do Figma, nada salvo nem enviado.

**Telas em cada opção:** lista de parceiros · editor de marca com prévia ao lado (web desktop, web tablet e app; Claro e Escuro; Publicado × Rascunho) · conteúdos (institucional, avisos, ajuda, textos legais) · produtos e canais ligados · domínio · fluxo de publicação (rascunho, prévia, verificação, revisão, aprovação, publicação) com histórico de versões, comparar, restaurar e desfazer. O canto "Ver como" troca entre operador da Sinergia, outro operador e administrador do parceiro, para ver as regras de aprovação (RN-21, RN-23, RN-29) funcionando.

## As opções lado a lado

| Critério               | A · Por parceiro primeiro                                                                        | B · Por tipo de conteúdo primeiro                                             | C · Assistente em passos                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Como se chega          | Lista de parceiros → espaço do parceiro                                                          | Menu por tipo, com filtro de parceiro no alto                                 | Lista de parceiros → trilha de 7 passos                                                                             |
| Menu                   | Visão geral · Marca · Conteúdos · Produtos e canais · Domínio · Publicações · Equipe · Auditoria | Parceiros · Marca · Conteúdos · Produtos · Domínios · Publicações · Auditoria | Sem menu: Identidade · Cores e fonte · Login e fundo · Conteúdos · Produtos e canais · Domínio · Revisar e publicar |
| Qual parceiro estou    | Barra fixa em toda tela: nome, logo, status, versão ativa, rascunho (RN-06)                      | Filtro e uma etiqueta no alto; não é fixa                                     | Barra fixa compacta + "Passo n de 7"                                                                                |
| Admin do parceiro      | Abre direto na Visão geral, sem lista                                                            | Filtro travado no parceiro dele; vira a mesma tela da A, sem a Visão geral    | Abre no passo em que parou                                                                                          |
| Produtos               | Árvore de recursos do parceiro                                                                   | **Matriz parceiros × recursos** ("quem tem Cobrança liberada?") e a árvore    | Passo 5, mesma árvore                                                                                               |
| Publicações            | Tela própria, com histórico                                                                      | Tela própria + **fila de revisão entre parceiros**                            | Passo 7: revisão e histórico juntos                                                                                 |
| Parceiro novo (pacote) | Visão geral mostra "Primeira configuração" e abre o assistente                                   | Cai na Marca; nada guia a primeira vez                                        | Brisa Pay abre no passo 3, cada passo marcado "Conferir"                                                            |

**Prós e contras**

| Opção | Prós                                                                                                                                                 | Contras                                                                                                                                       |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| A     | Espelha Sinergia → parceiro. A barra fixa evita editar o banco errado. Uma só tela serve ao operador e ao admin. O assistente da C cabe dentro dela. | Agir em vários parceiros é repetitivo: um de cada vez. Oito itens de menu (Equipe e Auditoria ficaram fora do protótipo).                     |
| B     | Compara e age em lote: a matriz de produtos e a fila de revisão só fazem sentido aqui.                                                               | O parceiro é só um filtro: fácil errar. Para ter a barra fixa da RN-06 é preciso gastar altura. Para o admin do parceiro não acrescenta nada. |
| C     | Quem nunca usou um CMS não esquece um passo. O pacote importado entra "para conferir". Reaproveita o jeito do Monte seu banco.                       | Trocar só um texto leva o operador ao passo 4. Ordem rígida. O histórico fica escondido no último passo.                                      |

## Recomendação do design

**A como estrutura, com a C só na primeira configuração.** É a mesma conclusão do PM e o protótipo a confirma: na A, o parceiro novo (Brisa Pay) mostra o cartão "Primeira configuração" na Visão geral e abre a trilha da C no passo 3; depois, o dia a dia usa o menu. Os pontos fortes da B (matriz de produtos, fila de revisão) viram **visões de leitura** na fase 3, reaproveitando as tabelas já desenhadas em `opcao-b-por-tipo.html`.

## O que muda no Design System

Especificação completa (variantes, estados, tokens, acessibilidade, exemplo de uso) em [`design-system/cms-admin-componentes.md`](design-system/cms-admin-componentes.md). Quem implementa é o front-web, num cartão próprio.

| Item                                                       | Tipo             | Para quê                                                                                                                     |
| ---------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `line-control`                                             | **Token novo**   | Borda de campo e de controle com 3:1. O `line-subtle` atual dá cerca de 2,2:1.                                               |
| `feedback-success`, `-warning`, `-attention` no tema Claro | Token (variante) | Pontos, ícones e bordas com 3:1 sobre o branco. Os valores atuais (iguais nos dois temas) dão 2,6:1, 1,7:1 e 2,6:1 no Claro. |
| `SegmentedControl`                                         | Componente novo  | Canal, tema, estado do recurso, layout do login.                                                                             |
| `Steps` (fluxo e trilha)                                   | Componente novo  | Etapas do fluxo editorial e trilha do assistente.                                                                            |
| `PartnerBar`                                               | Componente novo  | Barra fixa do parceiro (RN-06).                                                                                              |
| `PreviewFrame`                                             | Componente novo  | Moldura web, tablet e celular, com escala e comparação Publicado × Rascunho.                                                 |
| `DiffBlock`                                                | Componente novo  | Antes × depois por área, com selo Sensível.                                                                                  |
| `Timeline`                                                 | Componente novo  | Eventos do histórico (publicada, revertida).                                                                                 |
| `Badge tone="sensivel"`                                    | Variante nova    | Item que exige segunda pessoa (contorno e cadeado).                                                                          |
| `DataTable` com linha ativa                                | Extensão         | Destaca a versão ativa no histórico.                                                                                         |

Já existentes e usados como estão: `Button` (primary, secondary, ghost; md e sm), `Badge`, `Alert`, `Tabs`, `DataTable`, `SearchField`, `Select`, `TextField`, `FileDrop`, `Checkbox`, `Accordion`, `PageHeader`, `SideNav`, `EmptyState`, `Modal`, `ConfirmDialog`, `Toaster`, `RecursoBloqueado`.

## Achados que o Tide precisa saber

- **Fundo do console é sólido (`#0b1220`), não o degradê da vitrine.** O `content-muted` (`#9e9e9e`) sobre a superfície no fim do degradê (`#0d3b40`) dá cerca de 3,9:1, abaixo do AA.
- **Texto de erro (`#f84b4b`) não vai sobre a superfície elevada no Escuro** (cerca de 4,2:1). No protótipo ele só aparece sobre o fundo e a superfície simples.
- **O console tem Claro e Escuro.** A ferramenta Monte seu banco existente é só Escuro; o Claro do console deriva da mesma cor da Sinergia Soft, com tons escurecidos até o AA.
- **No tema Claro da prévia, o fundo é branco e o login é sempre branco** (RN-18); a cor do parceiro entra em botões, links e detalhes.
- **O protótipo ainda não foi aberto num navegador.** O design não teve como executar nada neste ciclo; o código passou por duas leituras independentes (sem erro de sintaxe nem de ligação encontrado), mas a primeira abertura é a prova. Se algo não abrir ou não clicar, é defeito do protótipo: avise.
- **Contraste:** a página `prototipos/cms-admin/contraste.html` calcula ao vivo todos os pares do console e das marcas das prévias. Os valores foram escolhidos por cálculo, mas o design não pôde abrir a página neste ciclo (sem execução): o QA confere os números ali.

## Perguntas ao PO ou ao PM

1. O console precisa mesmo do tema Claro, ou segue só Escuro como o Monte seu banco? O protótipo entrega os dois porque o perfil de design pede.
2. Aceitam o token novo `line-control` (borda de campo 3:1)? Ele corrige também os campos que já existem no produto.
3. Na B, a barra fixa do parceiro (RN-06) é obrigatória? O protótipo mostra só a etiqueta, para o contraste entre as opções ficar honesto.
4. O console é só computador e tablet (regra do produto). O celular aparece apenas na moldura de prévia do app. Confirmam?
5. Equipe e Auditoria (H15.33, H15.34) ficaram como páginas "fora do protótipo", iguais nas três opções. Precisam de desenho antes da fase 1b?
