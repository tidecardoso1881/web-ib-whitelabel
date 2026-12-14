import { describe, expect, it } from 'vitest'
import type { Pendencia } from '@/servicos/contratos/aprovacoes'
import {
  csvDasOperacoes,
  operacoesPendentes,
  semanaDoPainel,
  ultimasOperacoes,
  type OperacaoPainel,
} from './painel'

const lancamento: OperacaoPainel = {
  id: 'teste-h7-1',
  data: '2026-12-10',
  canal: 'TEF',
  tipo: 'Repasse entre contas',
  contraparte: 'Ateliê Verde Design ME',
  valor: -820,
  situacao: 'agendada',
}
const pendencia: Pendencia = {
  id: 'pendencia-h7-1',
  tipo: 'TEF',
  descricao: 'Repasse entre contas',
  valor: 820,
  criadaEm: '2026-12-08T12:00:00-03:00',
  criadaPor: 'Marina Duarte',
  status: 'pendente',
  lancamento,
}

describe('painel de transferências', () => {
  it('soma somente pendências dos canais da área abertas durante a semana corrente', () => {
    const semana = semanaDoPainel(new Date(2026, 11, 9))
    const anteriores: Pendencia = {
      ...pendencia,
      id: 'anterior',
      criadaEm: '2026-12-06T12:00:00-03:00',
      valor: 450,
    }
    const pix: Pendencia = {
      ...pendencia,
      id: 'pix',
      tipo: 'Pix',
      lancamento: { ...pendencia.lancamento, canal: 'Pix' },
    }
    const resultado = operacoesPendentes([pendencia, anteriores, pix], semana)
    expect(semana).toEqual({ de: '2026-12-07', ate: '2026-12-13' })
    expect(resultado.valor).toBe(820)
    expect(resultado.operacoes.map((item) => item.id)).toEqual([
      'pendente-pendencia-h7-1',
      'pendente-anterior',
    ])
  })

  it('ordena operações por data e separa as situações', () => {
    const realizada = {
      ...lancamento,
      id: 'realizada',
      data: '2026-12-09T12:00:00-03:00',
      situacao: 'realizada',
    } as const
    expect(ultimasOperacoes([realizada, lancamento], 'todas')).toEqual([lancamento, realizada])
    expect(ultimasOperacoes([realizada, lancamento], 'realizada')).toEqual([realizada])
  })

  it('retira valores ocultos do CSV e protege células com texto de usuários', () => {
    const operacao = { ...lancamento, contraparte: '=1+1' }
    const csv = csvDasOperacoes([operacao], true)
    expect(csv).toContain('Valor oculto')
    expect(csv).not.toContain('820')
    expect(csv).toContain(`"'=1+1"`)
  })
})
