/** Fundo das janelas sobre a tela (modal, painel, popup): o mesmo degradê do app, um pouco destacado. */
export const panelClass =
  'border border-line-subtle bg-linear-to-br from-app-end to-app text-content shadow-md'

/** Camada escura atrás de modal e painel lateral. */
export const backdropClass = 'fixed inset-0 z-40 bg-overlay'

/** Lista branca de ações (mesma do Select), para menus. */
export const menuPanelClass =
  'z-50 min-w-48 overflow-hidden rounded-md bg-light py-1 text-content-on-light shadow-md'

export const menuItemClass =
  'flex min-h-10 cursor-pointer items-center gap-3 px-3 py-2 text-body outline-none select-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-light-subtle'
