export const areas = ['home', 'pix', 'transferencias', 'credito', 'ajuda'] as const
export type Tela = (typeof areas)[number] | 'receber' | 'ted'
export const titulos = {
  pix: 'Pix',
  transferencias: 'Transferências e pagamentos',
  credito: 'Crédito',
  ajuda: 'Ajuda',
  receber: 'Cobrar com QR Code',
  ted: 'Transferir por TED',
}
export const subtitulos = {
  pix: undefined,
  credito: undefined,
  transferencias: 'Acompanhe suas transferências e pagamentos.',
  ajuda: 'Encontre respostas ou fale com a gente.',
  receber: 'Gere um QR Code Pix para receber de um cliente, com ou sem valor.',
  ted: 'Envie dinheiro para uma conta em outro banco.',
}
