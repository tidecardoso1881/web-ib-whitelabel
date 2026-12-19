export const atalhos = [
  { icone: '❖', rotulo: 'Pix' },
  { icone: '⇄', rotulo: 'Transferir' },
  { icone: '▥', rotulo: 'Pagar' },
  { icone: '◎', rotulo: 'Cobrar' },
  { icone: '≡', rotulo: 'Extrato' },
] as const

export type Painel =
  { tipo: 'token' } | { tipo: 'atalhos' } | { tipo: 'aviso'; titulo: string } | null
