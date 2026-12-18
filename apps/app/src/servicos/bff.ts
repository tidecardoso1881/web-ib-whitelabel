import { listaContasSchema } from '@ib/contratos/contas'
import { paginaLancamentosSchema, type Lancamento } from '@ib/contratos/lancamentos'

export function criarCliente(url = process.env.EXPO_PUBLIC_BFF_URL) {
  async function consultar(caminho: string): Promise<unknown> {
    if (!url) throw new Error('Configure EXPO_PUBLIC_BFF_URL.')
    const resposta = await fetch(url.replace(/\/$/, '') + '/contas' + caminho, {
      headers: { 'X-Sessao': 'usuario-demo' },
    })
    if (!resposta.ok) throw new Error('Não foi possível consultar a conta.')
    return resposta.json()
  }
  return {
    async entrar() {
      const [conta] = listaContasSchema.parse(await consultar('')).itens
      if (!conta) throw new Error('Nenhuma conta disponível.')
      return conta
    },
    async movimentos(conta: string, resumo = false) {
      const itens: Lancamento[] = []
      let pagina = 1
      while (true) {
        const dados = paginaLancamentosSchema.parse(
          await consultar(
            `/${encodeURIComponent(conta)}/lancamentos?pagina=${pagina}&tamanho=${resumo ? 5 : 100}`,
          ),
        )
        itens.push(...dados.itens)
        if (resumo || itens.length >= dados.total || !dados.itens.length) return itens
        pagina++
      }
    },
  }
}
export const cliente = criarCliente()
