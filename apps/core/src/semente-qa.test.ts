import { describe, expect, it } from 'vitest'
import { OPERADORES_QA, estadoDaSemente } from './semente.ts'

const agora = new Date('2026-12-21T12:00:00Z')

describe('semente da homologação (massa do QA)', () => {
  const estado = estadoDaSemente(agora, { massaQa: true })

  it('traz demo e os três parceiros do QA, boreal-teste suspenso', () => {
    const situacoes = Object.fromEntries(estado.parceiros.map((p) => [p.id, p.situacao]))
    expect(situacoes).toEqual({
      demo: 'ativo',
      'aurora-teste': 'ativo',
      'cometa-teste': 'ativo',
      'boreal-teste': 'suspenso',
    })
  })

  it('dá configuração e contas internas a cada parceiro, sem empresas nem contas de cliente', () => {
    for (const id of ['aurora-teste', 'cometa-teste', 'boreal-teste']) {
      expect(estado.configuracoes.filter((c) => c.parceiro === id)).toHaveLength(1)
      expect(estado.internas.filter((c) => c.parceiro === id)).toHaveLength(3)
      expect(estado.contas.filter((c) => c.parceiro === id)).toHaveLength(0)
    }
    expect(estado.empresas).toHaveLength(0)
    expect(estado.habilitacoes).toHaveLength(0)
  })

  it('não duplica quando gerada duas vezes e lista os operadores do plano', () => {
    const outra = estadoDaSemente(agora, { massaQa: true })
    expect(outra.parceiros).toEqual(estado.parceiros)
    expect(new Set(estado.parceiros.map((p) => p.id)).size).toBe(estado.parceiros.length)
    expect(OPERADORES_QA).toHaveLength(6)
  })

  it('sem a opção, a semente segue só com o demo', () => {
    expect(estadoDaSemente(agora, { massaQa: false }).parceiros.map((p) => p.id)).toEqual(['demo'])
  })
})
