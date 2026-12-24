import type {
  BoletoCoreV1,
  PaginaBoletosCore,
  ResumoCarteiraCore,
} from '@ib/contratos/core-fundacao'
import { hoje as dataContabil } from '../../semente.ts'
import type { BoletoDaCobranca, CobrancaDoParceiro } from '../repositorio.ts'
import { diasEntre, proximoDiaUtil, valorAPagar } from './valor.ts'

// COB-E2: leitura da carteira (lista, detalhe, resumo). Tudo parte de uma fotografia só da conta
// (boletos, cedentes e feriados lidos juntos) e de um `hoje` só, para a lista, as contagens e o
// resumo baterem entre si (CB-25). O status é derivado aqui (CB-24); nada disso grava.

export type StatusDoCore = BoletoCoreV1['status']
export type Relogio = () => Date

export interface FiltrosLista {
  status?: StatusDoCore | 'recorrencias'
  busca?: string
  cedenteId?: string
  de?: string
  ate?: string
  pagina?: number
  tamanho?: number
}

/**
 * `em-registro` e `recusado` entram nas contagens, mas o filtro `status` não os aceita e a lista
 * não os mostra (QA-CC07-3). DÚVIDA aberta (P156 pergunta 7): se a lista sem filtro deveria mostrá-los.
 */
const FORA_DA_LISTA: readonly StatusDoCore[] = ['em-registro', 'recusado']

const STATUS_CONTADOS = [
  'a-vencer',
  'vencido',
  'pago',
  'protestado',
  'negativado',
  'negociado',
  'cancelado',
  'em-registro',
  'recusado',
] as const satisfies readonly StatusDoCore[]

/** Fotografia da conta lida de uma vez, com o `hoje` do relógio do repositório. */
export interface Fotografia {
  hoje: string
  feriados: ReadonlySet<string>
  boletos: BoletoDaCobranca[]
  nomesDosCedentes: ReadonlyMap<string, string>
  series: ReadonlyMap<string, number>
}

export async function fotografar(
  cobranca: CobrancaDoParceiro,
  conta: string,
  relogio: Relogio,
): Promise<Fotografia> {
  const [boletos, cedentes, feriados] = await Promise.all([
    cobranca.boletos(conta),
    cobranca.cedentes(conta),
    cobranca.feriados(),
  ])
  const series = new Map<string, number>()
  for (const boleto of boletos)
    if (boleto.serie) series.set(boleto.serie, (series.get(boleto.serie) ?? 0) + 1)
  return {
    hoje: dataContabil(relogio()),
    feriados: new Set(feriados.map((item) => item.data)),
    boletos,
    nomesDosCedentes: new Map(cedentes.map((item) => [item.id, item.nome])),
    series,
  }
}

/** Status do portal (CB-24), nesta ordem. */
export function statusDo(boleto: BoletoDaCobranca, foto: Pick<Fotografia, 'hoje' | 'feriados'>) {
  if (boleto.situacao === 'em_registro') return 'em-registro' as const
  if (boleto.situacao === 'recusado') return 'recusado' as const
  if (boleto.situacao === 'cancelado') return 'cancelado' as const
  if (boleto.situacao === 'pago') return 'pago' as const
  if (boleto.protesto === 'protestado') return 'protestado' as const
  if (boleto.negativacao === 'negativado') return 'negativado' as const
  if (boleto.negociado) return 'negociado' as const
  return foto.hoje > proximoDiaUtil(boleto.registro.vencimento, foto.feriados)
    ? ('vencido' as const)
    : ('a-vencer' as const)
}

/** Valor a pagar hoje. Boleto que não está aberto não ganha encargo. */
export function valorAtual(boleto: BoletoDaCobranca, foto: Pick<Fotografia, 'hoje' | 'feriados'>) {
  if (boleto.situacao === 'pago') return boleto.valorPagoCentavos ?? boleto.registro.valorCentavos
  if (boleto.situacao !== 'aberto') return boleto.registro.valorCentavos
  return valorAPagar(
    {
      valorCentavos: boleto.registro.valorCentavos,
      vencimento: boleto.registro.vencimento,
      jurosPbMes: boleto.jurosPbMes,
      multaPb: boleto.multaPb,
      descontoPb: boleto.descontoPb,
      descontoAte: boleto.descontoAte,
    },
    foto.hoje,
    foto.feriados,
  )
}

const texto = (valor: unknown, padrao = '') => (typeof valor === 'string' ? valor : padrao)

export interface HistoricoItem {
  descricao: string
  data: string
}

/** Boleto do Core no formato do contrato (sem `historico`, que só o detalhe traz). */
export function paraBoletoCore(boleto: BoletoDaCobranca, foto: Fotografia): BoletoCoreV1 {
  const pagador = boleto.pagadorFoto
  const telefone = texto(pagador.telefone)
  const total = boleto.serie ? foto.series.get(boleto.serie) : undefined
  return {
    id: boleto.id,
    conta: boleto.conta,
    nossoNumero: boleto.registro.nossoNumero,
    cedente: {
      id: boleto.cedente,
      nome: foto.nomesDosCedentes.get(boleto.cedente) ?? boleto.cedente,
    },
    pagador: {
      ...(boleto.pagador && { id: boleto.pagador }),
      nome: texto(pagador.nome),
      documento: texto(pagador.documento),
      email: texto(pagador.email),
      cep: texto(pagador.cep),
      endereco: texto(pagador.endereco),
      grupo: texto(pagador.grupo, 'Sem grupo'),
      ...(telefone && { telefone }),
    },
    tipo: boleto.tipo,
    ...(boleto.parcelaNumero && total && { parcela: { numero: boleto.parcelaNumero, total } }),
    ...(boleto.serie && { serieId: boleto.serie }),
    valorOriginalCentavos: boleto.valorOriginalCentavos,
    valorCentavos: boleto.registro.valorCentavos,
    valorAtualCentavos: valorAtual(boleto, foto),
    ...(boleto.valorPagoCentavos !== null && { valorPagoCentavos: boleto.valorPagoCentavos }),
    vencimento: boleto.registro.vencimento,
    descricao: boleto.descricao,
    encargos: {
      jurosPbMes: boleto.jurosPbMes,
      multaPb: boleto.multaPb,
      descontoPb: boleto.descontoPb,
      ...(boleto.descontoAte && boleto.descontoPb > 0 && { descontoAte: boleto.descontoAte }),
    },
    situacao: boleto.situacao,
    status: statusDo(boleto, foto),
    protestado: boleto.protesto === 'protestado',
    negativado: boleto.negativacao === 'negativado',
    negociado: boleto.negociado,
    ...(boleto.motivoRecusa && { motivoRecusa: boleto.motivoRecusa }),
    emitidoEm: boleto.emitidoEm,
    ...(boleto.pagoEm && { pagoEm: boleto.pagoEm }),
    linhaDigitavel: boleto.registro.linhaDigitavel,
    codigoBarras: boleto.registro.codigoBarras,
  }
}

function casaBusca(boleto: BoletoCoreV1, busca: string) {
  const alvo = busca.toLocaleLowerCase('pt-BR')
  const digitos = busca.replace(/\D/g, '')
  return (
    [boleto.pagador.nome, boleto.descricao, boleto.nossoNumero].some((campo) =>
      campo.toLocaleLowerCase('pt-BR').includes(alvo),
    ) ||
    (digitos !== '' && boleto.pagador.documento.replace(/\D/g, '').includes(digitos))
  )
}

/** Lista paginada e contagens, da mesma fotografia (CB-25). */
export function listar(foto: Fotografia, filtros: FiltrosLista): PaginaBoletosCore {
  const base = foto.boletos
    .map((boleto) => paraBoletoCore(boleto, foto))
    .filter(
      (boleto) =>
        (!filtros.cedenteId || boleto.cedente.id === filtros.cedenteId) &&
        (!filtros.de || boleto.vencimento >= filtros.de) &&
        (!filtros.ate || boleto.vencimento <= filtros.ate) &&
        (!filtros.busca || casaBusca(boleto, filtros.busca)),
    )
  const visiveis = base.filter((boleto) => !FORA_DA_LISTA.includes(boleto.status))
  const contagens: NonNullable<PaginaBoletosCore['contagens']> = {
    todos: visiveis.length,
    recorrencias: visiveis.filter((boleto) => boleto.tipo === 'recorrente').length,
  }
  for (const status of STATUS_CONTADOS)
    contagens[status] = base.filter((boleto) => boleto.status === status).length
  const escolhidos =
    filtros.status === undefined
      ? visiveis
      : filtros.status === 'recorrencias'
        ? visiveis.filter((boleto) => boleto.tipo === 'recorrente')
        : visiveis.filter((boleto) => boleto.status === filtros.status)
  const tamanho = filtros.tamanho ?? 20
  const pagina = filtros.pagina ?? 1
  return {
    itens: escolhidos.slice((pagina - 1) * tamanho, pagina * tamanho),
    total: escolhidos.length,
    pagina,
    tamanho,
    contagens,
  }
}

const somaDe = (itens: BoletoCoreV1[], valor: (boleto: BoletoCoreV1) => number) => ({
  quantidade: itens.length,
  valorCentavos: itens.reduce((total, boleto) => total + valor(boleto), 0),
})

const somarDias = (data: string, dias: number) =>
  new Date(Date.parse(data + 'T00:00:00Z') + dias * 86_400_000).toISOString().slice(0, 10)

/**
 * Resumo no período (mesma regra do IB simulado): a vencer até o fim da janela, vencidos desde o
 * começo dela, pagos pela data do pagamento. Valores a pagar com encargo de hoje.
 */
export function resumir(
  foto: Fotografia,
  periodo: '7' | '15' | '30' | 'total',
  cedenteId: string | undefined,
): ResumoCarteiraCore {
  const dataDoPagamento = (boleto: BoletoCoreV1) =>
    dataContabil(new Date(boleto.pagoEm ?? boleto.emitidoEm))
  const dias = periodo === 'total' ? undefined : Number(periodo)
  const de = dias === undefined ? '' : somarDias(foto.hoje, 1 - dias)
  const ate = dias === undefined ? '9999-12-31' : somarDias(foto.hoje, dias - 1)
  const boletos = foto.boletos
    .filter((boleto) => !cedenteId || boleto.cedente === cedenteId)
    .map((boleto) => paraBoletoCore(boleto, foto))
  const aVencer = boletos
    .filter((boleto) => boleto.status === 'a-vencer' && boleto.vencimento <= ate)
    .toSorted((a, b) => a.vencimento.localeCompare(b.vencimento))
  const vencidos = boletos
    .filter(
      (boleto) =>
        ['vencido', 'protestado', 'negativado', 'negociado'].includes(boleto.status) &&
        boleto.vencimento >= de &&
        diasEntre(boleto.vencimento, foto.hoje) > 0,
    )
    .toSorted((a, b) => b.valorAtualCentavos - a.valorAtualCentavos)
  const pagos = boletos.filter(
    (boleto) => boleto.status === 'pago' && boleto.pagoEm && dataDoPagamento(boleto) >= de,
  )
  const valorPago = (boleto: BoletoCoreV1) => boleto.valorPagoCentavos ?? boleto.valorCentavos
  const porDia = new Map<string, number>()
  for (const boleto of pagos) {
    const dia = dataDoPagamento(boleto)
    porDia.set(dia, (porDia.get(dia) ?? 0) + valorPago(boleto))
  }
  const porPagador = new Map<string, BoletoCoreV1[]>()
  const porGrupo = new Map<string, number>()
  for (const boleto of vencidos) {
    const chave = boleto.pagador.id ?? boleto.pagador.documento
    porPagador.set(chave, [...(porPagador.get(chave) ?? []), boleto])
    porGrupo.set(
      boleto.pagador.grupo,
      (porGrupo.get(boleto.pagador.grupo) ?? 0) + boleto.valorAtualCentavos,
    )
  }
  return {
    aVencer: somaDe(aVencer, (boleto) => boleto.valorAtualCentavos),
    vencidos: somaDe(vencidos, (boleto) => boleto.valorAtualCentavos),
    pagos: somaDe(pagos, valorPago),
    recebidosPorDia: [...porDia]
      .map(([dia, valorCentavos]) => ({ dia, valorCentavos }))
      .toSorted((a, b) => a.dia.localeCompare(b.dia)),
    proximosVencimentos: aVencer.slice(0, 5),
    pagadoresEmAtraso: [...porPagador.values()]
      .map((itens) => ({
        id: itens[0]!.pagador.id ?? itens[0]!.pagador.documento,
        nome: itens[0]!.pagador.nome,
        grupo: itens[0]!.pagador.grupo,
        valorCentavos: itens.reduce((total, boleto) => total + boleto.valorAtualCentavos, 0),
        boletoId: itens[0]!.id,
      }))
      .toSorted((a, b) => b.valorCentavos - a.valorCentavos)
      .slice(0, 5),
    gruposEmAtraso: [...porGrupo]
      .map(([grupo, valorCentavos]) => ({ grupo, valorCentavos }))
      .toSorted((a, b) => b.valorCentavos - a.valorCentavos),
  }
}
