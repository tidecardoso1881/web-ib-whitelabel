export const BANCO_PROPRIO = '999'

/** Bancos fictícios da demonstração (código de 3 números + nome inventado). */
export const BANCOS = [
  { value: '001', label: '001 - Banco Aurora' },
  { value: '033', label: '033 - Banco Meridiano' },
  { value: '077', label: '077 - Banco Nimbus' },
  { value: '104', label: '104 - Banco Vale Forte' },
  { value: '237', label: '237 - Banco Estrela' },
  { value: '260', label: '260 - Conta Digital Lumen' },
  { value: '341', label: '341 - Banco Atlântico' },
  { value: '756', label: '756 - Cooperativa Raízes' },
]

export const bancosTransferencia = [
  ...BANCOS,
  { value: '748', label: '748 - Cooperativa Campo Claro' },
  { value: BANCO_PROPRIO, label: '999 - Banco da demonstração' },
]
