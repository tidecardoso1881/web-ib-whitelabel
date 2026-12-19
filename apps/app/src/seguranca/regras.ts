export const tamanhoCodigo = 6
export const mensagemIncorretos = 'Senha ou token incorretos.'
// Valores fictícios de demonstração, descritos no README do app.
const senhaDemonstracao = '246810'
const tokenDemonstracao = '135790'
const codigo = new RegExp('^\\d{' + tamanhoCodigo + '}$')

/** Mantém só os dígitos digitados, até o tamanho do código. */
export function somenteDigitos(texto: string) {
  return texto.replace(/\D/g, '').slice(0, tamanhoCodigo)
}
/** Senha e token têm exatamente 6 dígitos numéricos cada. */
export function codigoCompleto(valor: string) {
  return codigo.test(valor)
}
export function senhaTokenCompletos(senha: string, token: string) {
  return codigoCompleto(senha) && codigoCompleto(token)
}
export function senhaTokenCorretos(senha: string, token: string) {
  return (
    senhaTokenCompletos(senha, token) && senha === senhaDemonstracao && token === tokenDemonstracao
  )
}
