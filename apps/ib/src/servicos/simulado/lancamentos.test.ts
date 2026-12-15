// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { lancamentoSchema, paginaLancamentosSchema, saldoSchema } from '@ib/contratos/lancamentos'
import { ErroServico } from '../http'
import { lancamentosSimulado as servico } from './lancamentos'

const conta = 'atlas'
const lancamento = {
  data: '2026-12-12T18:00:00Z',
  canal: 'TED',
  tipo: 'TED de teste',
  contraparte: 'Oficina Horizonte Dourado',
  valor: -1000,
  status: 'efetivado',
} as const

describe('P00c-d Lançamentos', () => {
  it('registra, consulta e reflete a alteração no saldo', async () => {
    const antes = saldoSchema.parse(await servico.saldo({ conta }))
    const registrado = lancamentoSchema.parse(await servico.registrar({ conta, lancamento }))
    expect(lancamentoSchema.parse(await servico.obter({ conta, id: registrado.id }))).toEqual(
      registrado,
    )
    expect(saldoSchema.parse(await servico.saldo({ conta })).saldo).toBe(antes.saldo - 1000)
  })

  it('filtra e pagina o razão com os totais de todo o período', async () => {
    await servico.registrar({ conta, lancamento: { ...lancamento, id: 'teste-1' } })
    await servico.registrar({ conta, lancamento: { ...lancamento, id: 'teste-2', valor: 500 } })
    const entrada = {
      conta,
      de: '2026-12-11',
      ate: '2026-12-13',
      tipo: lancamento.tipo,
      tamanho: 1,
    }
    const primeira = paginaLancamentosSchema.parse(await servico.listar(entrada))
    const segunda = paginaLancamentosSchema.parse(await servico.listar({ ...entrada, pagina: 2 }))
    expect(primeira).toMatchObject({ total: 2, pagina: 1, tamanho: 1, entradas: 500, saidas: 1000 })
    expect(primeira.itens).toHaveLength(1)
    expect(segunda.itens).toHaveLength(1)
    expect(segunda.itens).not.toEqual(primeira.itens)
  })

  it('rejeita entrada inválida em todos os métodos', async () => {
    const casos = [
      servico.listar({ conta, de: '2026-12-13', ate: '2026-12-11' }),
      servico.obter({ conta, id: '' }),
      servico.registrar({ conta, lancamento: { ...lancamento, valor: Infinity } }),
      servico.saldo({ conta: '' }),
    ]
    await Promise.all(
      casos.map(async (caso) =>
        expect(caso).rejects.toMatchObject({ name: 'ErroServico', codigo: 'validacao' }),
      ),
    )
  })

  it('retorna erros de serviço quando o domínio falha ou o lançamento não existe', async () => {
    localStorage.setItem('ib:servicos-falha', 'lancamentos')
    await expect(servico.saldo({ conta })).rejects.toMatchObject({ codigo: 'indisponivel' })
    localStorage.removeItem('ib:servicos-falha')
    await expect(servico.obter({ conta, id: 'desconhecido' })).rejects.toBeInstanceOf(ErroServico)
    await expect(servico.obter({ conta, id: 'desconhecido' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
  })
})
