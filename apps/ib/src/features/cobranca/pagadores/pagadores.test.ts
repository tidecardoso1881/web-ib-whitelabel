import { describe, expect, it } from 'vitest'
import type { Pagador } from '@/servicos/contratos/cobranca'
import { correspondeBusca, csvPagadores } from './pagadores'

const pagador: Pagador = {
  id: 'papelaria-pomar-azul',
  nome: 'Papelaria Pomar Azul',
  documento: '11.222.333/0001-81',
  email: 'pomar@example.test',
  cep: '12345-678',
  endereco: 'Rua Lua de Linho, 10',
  grupo: 'Comércio',
}

describe('Pagadores', () => {
  it('busca por nome sem acento e por documento com ou sem pontuação', () => {
    expect(correspondeBusca({ ...pagador, nome: 'Café Pomar Azul' }, '  CAFE ')).toBe(true)
    expect(correspondeBusca(pagador, '0001-81')).toBe(true)
    expect(correspondeBusca(pagador, '11222333000181')).toBe(true)
    expect(correspondeBusca(pagador, 'outro 81')).toBe(false)
    expect(correspondeBusca(pagador, '/')).toBe(false)
  })

  it('protege a exportação contra fórmulas e preserva aspas e separadores no texto', () => {
    const csv = csvPagadores([{ ...pagador, nome: ' =1+1', grupo: 'Café; "Cambuci"' }])
    expect(csv.split('\r\n')).toEqual([
      '"Pagador";"CPF ou CNPJ";"E-mail";"Grupo"',
      `"' =1+1";"11.222.333/0001-81";"pomar@example.test";"Café; ""Cambuci"""`,
    ])
  })
})
