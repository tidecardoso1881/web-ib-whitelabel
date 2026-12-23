import { describe, expect, it } from 'vitest'
import {
  CONTAS_MASSA_LEITURA,
  LANCAMENTOS_POR_CONTA_MASSA,
  aplicarMassaLeitura,
  estadoDaSemente,
} from '../src/semente.ts'
import { PODERES_MASTER } from '../src/empresa.ts'

// B-5: massa robusta de leitura. Contas nascidas pela jornada do P136, com Master e lançamentos fictícios.

const agora = new Date('2026-12-22T12:00:00Z')
const gerar = () => estadoDaSemente(agora, { massaLeitura: true, massaTef: false })

function cnpjValido(cnpj: string) {
  const n = [...cnpj].map(Number)
  const dv = (tamanho: number) => {
    const pesos =
      tamanho === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const resto = n.slice(0, tamanho).reduce((s, d, i) => s + d * pesos[i]!, 0) % 11
    return resto < 2 ? 0 : 11 - resto
  }
  return dv(12) === n[12] && dv(13) === n[13]
}

describe('massa de leitura (B-5)', () => {
  const estado = gerar()
  const clientes = estado.contas.filter((c) => c.id.includes('-leitura-'))

  it('cria duas contas ativas em aurora-teste e uma em cometa-teste', () => {
    expect(clientes.filter((c) => c.parceiro === 'aurora-teste')).toHaveLength(2)
    expect(clientes.filter((c) => c.parceiro === 'cometa-teste')).toHaveLength(1)
    for (const conta of clientes) expect(conta.situacao).toBe('ativa')
  })

  it('a) gerar duas vezes dá o mesmo resultado, sem duplicar', () => {
    const outra = gerar()
    expect(outra).toEqual(estado)
    expect(new Set(estado.contas.map((c) => c.id)).size).toBe(estado.contas.length)
    expect(new Set(estado.lancamentos.map((l) => l.id)).size).toBe(estado.lancamentos.length)
    expect(new Set(estado.empresas.map((e) => e.cnpj)).size).toBe(estado.empresas.length)
  })

  it('a) aplicar a massa duas vezes sobre o mesmo estado não aumenta contas, lançamentos nem trilha', () => {
    const e = gerar()
    const antes = structuredClone(e)
    aplicarMassaLeitura(e, agora)
    expect(e.contas).toHaveLength(antes.contas.length)
    expect(e.lancamentos).toHaveLength(antes.lancamentos.length)
    expect(e.trilha).toHaveLength(antes.trilha.length)
    expect(e.empresas).toHaveLength(antes.empresas.length)
    expect(e.vinculosMaster).toHaveLength(antes.vinculosMaster.length)
    expect(e.pedidosAbertura).toHaveLength(antes.pedidosAbertura.length)
    expect(e).toEqual(antes)
  })

  it('b) cada conta nasceu do pedido, tem Master com os poderes e saldo igual aos lançamentos', () => {
    for (const conta of clientes) {
      const pedido = estado.pedidosAbertura.find((p) => p.conta === conta.id)!
      expect(pedido.situacao).toBe('liberado')
      expect(pedido.parceiro).toBe(conta.parceiro)
      const empresa = estado.empresas.find((e) => e.id === pedido.empresa)!
      expect(empresa.validacao).toBe('validada')
      expect(conta.titular).toBe(empresa.razaoSocial)
      const masters = estado.vinculosMaster.filter((v) => v.conta === conta.id)
      expect(masters).toHaveLength(1)
      for (const poder of PODERES_MASTER) expect(masters[0]!.poderes).toContain(poder)
      const lancamentos = estado.lancamentos.filter((l) => l.conta === conta.id)
      expect(lancamentos.length).toBeGreaterThan(20)
      expect(lancamentos).toHaveLength(LANCAMENTOS_POR_CONTA_MASSA)
      expect(lancamentos.reduce((soma, l) => soma + l.valor, 0)).toBe(conta.saldo)
      expect(Number.isInteger(conta.saldo)).toBe(true)
      expect(conta.saldo).toBeGreaterThan(0)
      // Mais novo primeiro; saldoApos fecha com a soma acumulada; datas espalhadas.
      const cronologico = lancamentos.toReversed()
      let acumulado = 0
      for (const l of cronologico) {
        acumulado += l.valor
        expect(l.saldoApos).toBe(acumulado)
      }
      expect(new Set(lancamentos.map((l) => l.dataContabil)).size).toBeGreaterThan(20)
      // trilha da jornada
      const acoes = estado.trilha.filter((t) =>
        t.requisicao.endsWith(pedido.empresa.replace('-empresa', '')),
      )
      expect(acoes.map((t) => t.acao)).toEqual(
        expect.arrayContaining([
          'empresa.cadastrar',
          'conta.abrir',
          'conta.master.vincular',
          'conta.liberar',
        ]),
      )
    }
  })

  it('cada operação soma zero e a contrapartida fica na conta interna do mesmo parceiro', () => {
    for (const conta of clientes) {
      const operacoes = new Set(
        estado.lancamentos.filter((l) => l.conta === conta.id).map((l) => l.operacao),
      )
      for (const operacao of operacoes) {
        const partes = estado.lancamentos.filter((l) => l.operacao === operacao)
        expect(partes.reduce((s, l) => s + l.valor, 0)).toBe(0)
        const contra = partes.find((l) => l.conta !== conta.id)!
        expect(contra.conta).toBe('interna:' + conta.parceiro + ':abertura')
      }
    }
  })

  it('c) aurora-teste e cometa-teste não compartilham empresa, conta, Master nem lançamento', () => {
    const idsDe = (parceiro: string) =>
      clientes.filter((c) => c.parceiro === parceiro).map((c) => c.id)
    const aurora = idsDe('aurora-teste')
    const cometa = idsDe('cometa-teste')
    expect(aurora.filter((id) => cometa.includes(id))).toEqual([])
    for (const l of estado.lancamentos) {
      const dono = estado.contas.concat(estado.internas).find((c) => c.id === l.conta)!
      if (aurora.includes(l.conta)) expect(dono.parceiro).toBe('aurora-teste')
      if (cometa.includes(l.conta)) expect(dono.parceiro).toBe('cometa-teste')
    }
    for (const v of estado.vinculosMaster) {
      expect(clientes.find((c) => c.id === v.conta)!.parceiro).toBe(v.parceiro)
    }
    // cada contrapartida de uma conta do parceiro está numa interna do mesmo parceiro
    for (const id of cometa)
      for (const op of new Set(
        estado.lancamentos.filter((l) => l.conta === id).map((l) => l.operacao),
      ))
        for (const l of estado.lancamentos.filter((x) => x.operacao === op))
          expect(l.conta === id || l.conta.startsWith('interna:cometa-teste:')).toBe(true)
    // números de conta contam por parceiro: o primeiro de cada um é o mesmo número, em parceiros distintos
    const primeira = (p: string) => clientes.find((c) => c.parceiro === p)!
    expect(primeira('aurora-teste').numero).toBe(primeira('cometa-teste').numero)
  })

  it('só dados fictícios: nenhum CNPJ com dígito verificador válido', () => {
    expect(CONTAS_MASSA_LEITURA).toHaveLength(3)
    for (const item of CONTAS_MASSA_LEITURA) expect(cnpjValido(item.cnpj)).toBe(false)
  })

  it('sem a opção, a semente não traz contas de cliente nos parceiros do QA', () => {
    const sem = estadoDaSemente(agora, { massaQa: true, massaLeitura: false })
    expect(sem.contas.filter((c) => c.parceiro !== 'demo')).toHaveLength(0)
    expect(sem.empresas).toHaveLength(0)
  })
})
