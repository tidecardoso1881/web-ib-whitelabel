import { describe, expect, it } from 'vitest'
import {
  CONTAS_MASSA_TEF,
  CONTA_INEXISTENTE_MX,
  aplicarMassaTef,
  estadoDaSemente,
} from '../src/semente.ts'
import { PODERES_MASTER } from '../src/empresa.ts'

// T-M: massa de TEF, fase 1 (MASSA 3.3). Contas nascidas pela jornada do P136, só com dados fictícios.

const agora = new Date('2026-12-23T12:00:00Z')
const gerar = () => estadoDaSemente(agora, { massaTef: true, massaLeitura: false })

describe('massa de TEF, fase 1 (T-M)', () => {
  const estado = gerar()
  const conta = (chave: string) => estado.contas.find((c) => c.id === chave + '-conta')!

  it('a) cria os pares: l-02 com R$ 1.000,00, l-03 zerada, l-05 com R$ 100,00, l-09 em abertura, o-02 no vizinho', () => {
    expect(conta('tef-l-02')).toMatchObject({
      parceiro: 'aurora-teste',
      situacao: 'ativa',
      saldo: 100_000,
    })
    expect(conta('tef-l-03')).toMatchObject({
      parceiro: 'aurora-teste',
      situacao: 'ativa',
      saldo: 0,
    })
    expect(conta('tef-l-05')).toMatchObject({
      parceiro: 'aurora-teste',
      situacao: 'ativa',
      saldo: 10_000,
    })
    expect(conta('tef-l-09')).toMatchObject({
      parceiro: 'aurora-teste',
      situacao: 'em_abertura',
      saldo: 0,
    })
    expect(conta('tef-o-02')).toMatchObject({
      parceiro: 'cometa-teste',
      situacao: 'ativa',
      saldo: 0,
    })
  })

  it('a) gerar duas vezes dá o mesmo resultado, sem duplicar', () => {
    expect(gerar()).toEqual(estado)
    const e = gerar()
    const antes = structuredClone(e)
    aplicarMassaTef(e, agora)
    expect(e).toEqual(antes)
    expect(new Set(estado.contas.map((c) => c.id)).size).toBe(estado.contas.length)
    expect(new Set(estado.lancamentos.map((l) => l.id)).size).toBe(estado.lancamentos.length)
    expect(new Set(estado.empresas.map((x) => x.cnpj)).size).toBe(estado.empresas.length)
  })

  it('cada conta nasceu do pedido, com Master e saldo igual aos lançamentos (inteiros, em centavos)', () => {
    for (const item of CONTAS_MASSA_TEF) {
      const c = conta(item.chave)
      const pedido = estado.pedidosAbertura.find((p) => p.conta === c.id)!
      expect(pedido.situacao).toBe(item.liberar === false ? 'aprovado' : 'liberado')
      const masters = estado.vinculosMaster.filter((v) => v.conta === c.id)
      expect(masters).toHaveLength(1)
      for (const poder of PODERES_MASTER) expect(masters[0]!.poderes).toContain(poder)
      const lancamentos = estado.lancamentos.filter((l) => l.conta === c.id)
      expect(lancamentos.reduce((s, l) => s + l.valor, 0)).toBe(c.saldo)
      expect(Number.isInteger(c.saldo)).toBe(true)
    }
  })

  it('a contrapartida de cada origem fica na conta interna do mesmo parceiro e a operação soma zero', () => {
    for (const chave of ['tef-l-02', 'tef-l-05']) {
      const c = conta(chave)
      for (const l of estado.lancamentos.filter((x) => x.conta === c.id)) {
        const partes = estado.lancamentos.filter((x) => x.operacao === l.operacao)
        expect(partes.reduce((s, x) => s + x.valor, 0)).toBe(0)
        expect(partes.find((x) => x.conta !== c.id)!.conta).toBe('interna:aurora-teste:abertura')
      }
    }
  })

  it('o vizinho é outro parceiro e M-X não existe no Core', () => {
    expect(conta('tef-o-02').parceiro).not.toBe(conta('tef-l-02').parceiro)
    expect(
      estado.contas.some(
        (c) =>
          c.agencia === CONTA_INEXISTENTE_MX.agencia && c.numero === CONTA_INEXISTENTE_MX.numero,
      ),
    ).toBe(false)
  })

  it('b) só dados fictícios: CNPJ inválido, nomes e Masters inventados', () => {
    for (const item of CONTAS_MASSA_TEF) {
      expect(item.cnpj).toMatch(/^\d{14}$/)
      expect(item.razaoSocial).toContain('Fictíci')
      expect(item.master).toMatch(/^vinculo:massa-master-/)
    }
    // dígitos verificadores errados (nenhum CNPJ real)
    for (const { cnpj } of CONTAS_MASSA_TEF) {
      const n = [...cnpj].map(Number)
      const dv = (t: number) => {
        const pesos =
          t === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        const r = n.slice(0, t).reduce((s, d, i) => s + d * pesos[i]!, 0) % 11
        return r < 2 ? 0 : 11 - r
      }
      expect(dv(12) === n[12] && dv(13) === n[13]).toBe(false)
    }
  })

  it('sem a opção, a semente não traz as contas da massa de TEF', () => {
    const sem = estadoDaSemente(agora, { massaQa: true, massaLeitura: false, massaTef: false })
    expect(sem.contas.filter((c) => c.parceiro !== 'demo')).toHaveLength(0)
  })

  it('junto com a massa de leitura: sem duplicar ids e com o mesmo resultado nas duas vezes', () => {
    const juntas = () => estadoDaSemente(agora, { massaLeitura: true, massaTef: true })
    const e = juntas()
    expect(juntas()).toEqual(e)
    expect(new Set(e.contas.map((c) => c.id)).size).toBe(e.contas.length)
    expect(new Set(e.lancamentos.map((l) => l.id)).size).toBe(e.lancamentos.length)
    expect(e.contas.filter((c) => c.parceiro !== 'demo')).toHaveLength(8)
  })
})
