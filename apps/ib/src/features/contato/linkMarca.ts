/**
 * Leva o link da marca para a tela de entrada, mantendo só o código (#marca=...).
 * O BrandProvider ignora a marca vinda de link em endereços do portal (/banco/...),
 * então um link tirado de lá não aplicaria a marca em quem abre.
 */
export function linkDaMarca(link: string): string {
  const url = new URL(link)
  url.pathname = '/entrar'
  url.search = ''
  return url.toString()
}
