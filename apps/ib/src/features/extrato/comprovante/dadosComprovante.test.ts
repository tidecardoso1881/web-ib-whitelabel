import { describe, expect, it } from 'vitest'
import type { Lancamento } from '@/servicos'
import { dadosComprovante, resumoComprovante } from './dadosComprovante'

const ted: Lancamento = {
  id: 'm1',
  data: '2026-12-12',
  canal: 'TED',
  tipo: 'TED enviada',
  contraparte: 'Fornecedor Alfa Ltda.',
  valor: -5200,
  status: 'efetivado',
}

describe('Dados do comprovante do extrato', () => {
  it('representa uma saída com data local e código estável por conta e lançamento', () => {
    const dados = dadosComprovante('atlas', ted)
    expect(dados).toMatchObject({ valor: 5200, dataFormatada: '12/12/2026', status: 'Concluída' })
    expect(dados.linhas).toContainEqual({ label: 'Para', value: ted.contraparte })
    expect(dados.authCode).toMatch(/^E[0-9A-F]{8}$/)
    expect(dadosComprovante('atlas', ted).authCode).toBe(dados.authCode)
    expect(dadosComprovante('nova-rota', ted).authCode).not.toBe(dados.authCode)
  })

  it('compartilha apenas canal, data, situação e valor quando estiver visível', () => {
    const lancamento = { ...ted, tipo: 'TED enviada para 123.456.789-09' }
    const resumo = resumoComprovante('atlas', lancamento, false)
    expect(resumo).toBe(
      'Comprovante de demonstração · TED\nData: 12/12/2026\nSituação: Concluída\nValor enviado: R$\u00a05.200,00',
    )
    expect(resumoComprovante('atlas', lancamento, true)).toBe(
      'Comprovante de demonstração · TED\nData: 12/12/2026\nSituação: Concluída',
    )
  })
})
