import { listaContasSchema, type ContaBancaria } from '@ib/contratos/contas'

/** Lista as contas do usuário para a tela Trocar de conta. O cliente de bff.ts só entra na primeira. */
export function criarServicoContas(url = process.env.EXPO_PUBLIC_BFF_URL) {
  return {
    async listar(): Promise<ContaBancaria[]> {
      if (!url) throw new Error('Configure EXPO_PUBLIC_BFF_URL.')
      const resposta = await fetch(url.replace(/\/$/, '') + '/contas', {
        headers: { 'X-Sessao': 'usuario-demo' },
      })
      if (!resposta.ok) throw new Error('Não foi possível consultar as contas.')
      return listaContasSchema.parse(await resposta.json()).itens
    },
  }
}
export const servicoContas = criarServicoContas()
