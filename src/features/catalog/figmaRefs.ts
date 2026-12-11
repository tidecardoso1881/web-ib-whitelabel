/**
 * Recortes do Figma feitos na análise de normalização. As imagens ficam só no cache local
 * (.figma-cache/renders/norm), fora do Git, porque mostram a marca original do arquivo.
 * Aqui ficam apenas o nome do arquivo e a legenda.
 */
export const figmaRefs = {
  'menu-lateral': {
    file: 'menu-lateral.png',
    caption: 'Menu lateral recolhido (ícones dos épicos)',
  },
  'menu-icones': { file: 'menu-icones.png', caption: 'Menu lateral: ícones e estados' },
  'menu-itens-1': { file: 'menu-itens-1.png', caption: 'Itens do menu: Home a Tarifas' },
  'menu-itens-2': {
    file: 'menu-itens-2.png',
    caption: 'Itens do menu: Aprovações a Crédito e Abrir menu',
  },
  'tabela-lista': {
    file: '16933-70747.png',
    caption: 'Lista com abas, exportar, filtros e seleção',
  },
  'tabela-acoes-lote': {
    file: '16933-75314.png',
    caption: 'Lista com menu de três pontos e ações em lote',
  },
  'tabela-copiar': { file: '16933-93917.png', caption: 'Lista com copiar na célula' },
  'tabela-expansivel': { file: '16933-90808.png', caption: 'Resumo com linhas expansíveis' },
  'tabela-precos': { file: '16933-110977.png', caption: 'Tabela de preços' },
  'detalhes-modal': { file: '16933-71979.png', caption: 'Lista de detalhes num painel lateral' },
  paginacao: { file: '16933-68876.png', caption: 'Paginação padrão' },
  'filtros-secoes': { file: '16933-67095.png', caption: 'Filtros com seções fechadas' },
  'filtro-periodo': { file: '16933-204663.png', caption: 'Filtro de período com datas' },
  'modal-confirmacao': { file: '16933-69996.png', caption: 'Confirmação' },
  'modal-exportar': { file: '16933-70559.png', caption: 'Exportar relatório' },
  'modal-token': { file: '16933-72562.png', caption: 'Token' },
  'modal-senha': { file: '16933-72484.png', caption: 'Senha com teclado virtual' },
  'modal-titulo-alt': {
    file: '16933-94925.png',
    caption: 'Confirmação com outro estilo de título',
  },
  'painel-lateral': { file: '16933-69418.png', caption: 'Painel lateral de detalhes' },
  'select-estados': { file: '487-5491.png', caption: 'Select do design system (estados)' },
  'select-telas': { file: '16933-77658.png', caption: '"Selecione" nas telas' },
  'select-preenchido': { file: '16933-85400.png', caption: 'Dropdown preenchido' },
  'busca-sugestoes': { file: '16933-131770.png', caption: 'Busca com sugestões' },
  'campo-grande': { file: '16933-83816.png', caption: 'Campo de texto' },
  'campo-unidade': { file: '16933-79369.png', caption: 'Campo pequeno com unidade' },
  'busca-pilula': { file: '16933-68730.png', caption: 'Busca em pílula' },
  botoes: { file: '3038-55181.png', caption: 'Botões do design system' },
  'botao-detalhes': { file: '7070-40552.png', caption: 'Botão "ver detalhes"' },
  'atalho-bloco': { file: '7070-40860.png', caption: 'Atalho em bloco' },
  chips: { file: '16933-125364.png', caption: 'Chips em pílula (estados)' },
  toast: { file: '16933-67089.png', caption: 'Toast' },
  'toast-texto': { file: '16933-119521.png', caption: 'Toast com texto' },
  tooltip: { file: '16933-72474.png', caption: 'Tooltip escuro' },
  'dica-destaque': { file: '16933-75495.png', caption: 'Dica de destaque' },
  selos: { file: '16933-99002.png', caption: 'Selos de status' },
  checkbox: { file: '421-1331.png', caption: 'Checkbox' },
  radio: { file: '429-1032.png', caption: 'Radio' },
  switch: { file: '429-1026.png', caption: 'Switch' },
  calendario: { file: '16933-90311.png', caption: 'Calendário' },
  'sino-alerta': { file: '9150-97501.png', caption: 'Sino com contador e lista de notificações' },
  notificacoes: { file: '16933-131864.png', caption: 'Página de notificações' },
  'widget-vazio': { file: '16933-123807.png', caption: 'Card da Home cheio e vazio' },
  carregando: { file: '16933-126824.png', caption: 'Home carregando' },
} as const

export type FigmaRefId = keyof typeof figmaRefs

/** Endereço servido só pelo servidor de desenvolvimento (ver vite.config.ts). */
export const FIGMA_REF_PREFIX = '/__figma-ref/'
