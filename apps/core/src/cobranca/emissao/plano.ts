import { randomUUID } from 'node:crypto'
import { ErroCore } from '../../erro.ts'
import { fracao } from '../../dinheiro.ts'
import type { EstadoCobranca } from '../estado.ts'
import type { CedenteDaCobranca, PagadorDaCobranca } from '../repositorio.ts'
import { gerarCodigoBoleto } from './linha-digitavel.ts'
import type { BoletoCoreV1, EmitirBoletosCore } from './tipos.ts'

// Plano da emissão (COB-D2; SDD-07 CB-01, CB-02, CB-05 a CB-13). Função pura: recebe o pedido já
// validado pelo contrato e o que as duas implementações leram do armazenamento (conta, cedentes
// travados, pagador, limites) e devolve tudo o que deve ser gravado, ou lança `ErroCore` sem ter
// tocado em nada (CB-11, tudo ou nada). Arquivo e Postgres só gravam o plano.

export const NOSSO_NUMERO_MAXIMO = 9_999_999_999

type Serie = EstadoCobranca['series'][number]
type Boleto = EstadoCobranca['boletos'][number]
type Registro = EstadoCobranca['registros'][number]
type NossoNumero = EstadoCobranca['nossosNumeros'][number]
type Evento = Omit<EstadoCobranca['eventos'][number], 'seq'>
type Envio = EstadoCobranca['envios'][number]
type Pagador = EstadoCobranca['pagadores'][number]
type PagadorVersao = EstadoCobranca['pagadorVersoes'][number]

export interface EntradaDoPlano {
  parceiro: string
  conta: string
  /** `vinculo:<id>` do Master (D-ator). */
  ator: string
  /** `Idempotency-Key`: guardada como `solicitacao` do boleto e da série. */
  chave: string
  instante: Date
  /** Data contábil de hoje. */
  hoje: string
  /** `configuracao.banco.codigo`. */
  banco: string
  /** Menor entre `cobranca.valorMaximoBoletoCentavos` e `limites.valorMaximoOperacaoCentavos`. */
  limiteCentavos: number
  situacaoConta: string
  pedido: EmitirBoletosCore
  /** Só os cedentes da conta que o pedido cita; o que faltar é `404 cedente_inexistente`. */
  cedentes: ReadonlyMap<string, CedenteDaCobranca>
  /** Pagador `cadastrado` da conta, ou `null` se não existe. */
  pagadorCadastrado: PagadorDaCobranca | null
  novoId?: () => string
}

export interface BoletoPlanejado {
  boleto: Boleto
  registro: Registro
  nossoNumero: NossoNumero
  evento: Evento
  envio: Envio
}

export interface Plano {
  serie: Serie | null
  pagadorNovo: { pagador: Pagador; versao: PagadorVersao } | null
  boletos: BoletoPlanejado[]
  /** Último nosso número de cada cedente depois da emissão. */
  ultimos: ReadonlyMap<string, number>
  /** Resposta do contrato, na ordem das parcelas. */
  resposta: BoletoCoreV1[]
  /** Só ids e valores: nada de documento (CB-62). */
  resumoParaTrilha: { conta: string; boletos: string[]; valorTotalCentavos: number }
}

const somenteDigitos = (texto: string) => texto.replaceAll(/\D/g, '')

function dividirAtor(ator: string): { tipo: Evento['atorTipo']; id: string } {
  const separador = ator.indexOf(':')
  const tipo = separador < 0 ? '' : ator.slice(0, separador)
  const id = separador < 0 ? ator : ator.slice(separador + 1)
  const conhecidos = ['vinculo', 'pessoa', 'operador', 'publico', 'sistema'] as const
  const achado = conhecidos.find((item) => item === tipo)
  return { tipo: achado ?? 'sistema', id }
}

/** A pagar hoje (CB-20): com a emissão, `hoje <= vencimento`, então só o desconto pode mexer no valor. */
function valorAtual(
  valor: number,
  encargos: { descontoPb: number; descontoAte: string | null },
  hoje: string,
) {
  if (encargos.descontoPb > 0 && encargos.descontoAte !== null && hoje <= encargos.descontoAte)
    return valor - fracao(valor, encargos.descontoPb, 10_000)
  return valor
}

const erroNoBoleto = (indice: number, campo: string, problema: string) => [
  { campo: 'boletos.' + String(indice) + '.' + campo, problema },
]

export function planejarEmissao(entrada: EntradaDoPlano): Plano {
  const { pedido, hoje, instante, parceiro, conta, chave } = entrada
  const novoId = entrada.novoId ?? randomUUID
  const emitidoEm = instante.toISOString()

  // CB-13: só conta ativa emite. Emitir não move dinheiro e não exige saldo.
  if (entrada.situacaoConta !== 'ativa') throw new ErroCore('conta_indisponivel')

  // CB-01: cedente da própria conta (outro: 404 igual ao de id inventado) e ativo.
  for (const dados of pedido.boletos) {
    const cedente = entrada.cedentes.get(dados.cedenteId)
    if (!cedente) throw new ErroCore('cedente_inexistente')
    if (cedente.situacao !== 'ativo') throw new ErroCore('cedente_inativo')
  }

  // CB-09: pagador cadastrado da conta; `novo` já passou pelo contrato.
  if (pedido.pagador.tipo === 'cadastrado' && !entrada.pagadorCadastrado)
    throw new ErroCore('pagador_inexistente')

  // CB-10: `simples` é 1 boleto; as séries têm de 2 a 120, de vencimentos distintos.
  const total = pedido.boletos.length
  if (pedido.tipo === 'simples' ? total !== 1 : total < 2) throw new ErroCore('serie_invalida')
  if (new Set(pedido.boletos.map((item) => item.vencimento)).size !== total)
    throw new ErroCore('serie_invalida')

  // CB-05, CB-07, CB-08: cada boleto, na ordem do pedido, para o erro apontar o item.
  pedido.boletos.forEach((dados, indice) => {
    if (dados.vencimento < hoje)
      throw new ErroCore(
        'vencimento_invalido',
        erroNoBoleto(indice, 'vencimento', 'anterior a hoje'),
      )
    const { descontoPb, descontoAte } = dados.encargos
    if (descontoPb > 0 && (descontoAte === undefined || descontoAte > dados.vencimento))
      throw new ErroCore(
        'desconto_invalido',
        erroNoBoleto(indice, 'encargos.descontoAte', 'obrigatória e até o vencimento'),
      )
    if (dados.valorCentavos > entrada.limiteCentavos)
      throw new ErroCore(
        'valor_acima_do_limite',
        erroNoBoleto(indice, 'valorCentavos', 'acima do limite'),
      )
  })

  // Pagador: a fotografia do boleto (RC-04) e, com `salvar`, o cadastro novo (CB-09).
  const ator = dividirAtor(entrada.ator)
  let pagadorId: string | null = null
  let pagadorNovo: Plano['pagadorNovo'] = null
  let foto: Record<string, string | null>
  if (pedido.pagador.tipo === 'cadastrado') {
    const base = entrada.pagadorCadastrado!
    pagadorId = base.id
    foto = {
      nome: base.nome,
      documento: base.documento,
      email: base.email,
      telefone: base.telefone,
      cep: base.cep,
      endereco: base.endereco,
      grupo: base.grupo,
    }
  } else {
    const dados = pedido.pagador.dados
    foto = {
      nome: dados.nome,
      documento: somenteDigitos(dados.documento),
      email: dados.email,
      telefone: null,
      cep: somenteDigitos(dados.cep),
      endereco: dados.endereco,
      grupo: null,
    }
    if (pedido.pagador.salvar) {
      pagadorId = novoId()
      pagadorNovo = {
        pagador: { id: pagadorId, parceiro, conta, criadoEm: emitidoEm },
        versao: {
          pagador: pagadorId,
          versao: 1,
          parceiro,
          conta,
          nome: dados.nome,
          documento: foto.documento!,
          email: dados.email,
          telefone: null,
          cep: foto.cep!,
          endereco: dados.endereco,
          grupo: null,
          ator: entrada.ator,
          criadoEm: emitidoEm,
        },
      }
    }
  }

  // CB-10: ordena por vencimento e numera as parcelas de 1 a N.
  const ordenados = pedido.boletos
    .map((dados, indice) => ({ dados, indice }))
    .toSorted((a, b) => a.dados.vencimento.localeCompare(b.dados.vencimento) || a.indice - b.indice)
  const serie: Serie | null =
    pedido.tipo === 'simples'
      ? null
      : {
          id: novoId(),
          parceiro,
          conta,
          tipo: pedido.tipo,
          total,
          solicitacao: chave,
          criadoEm: emitidoEm,
        }

  // CB-02: soma 1 ao último número do cedente, em ordem; passou de 9999999999, esgotou.
  const ultimos = new Map<string, number>()
  const boletos: BoletoPlanejado[] = []
  const resposta: BoletoCoreV1[] = []
  let valorTotalCentavos = 0
  for (const [posicao, { dados }] of ordenados.entries()) {
    const cedente = entrada.cedentes.get(dados.cedenteId)!
    const numero = (ultimos.get(cedente.id) ?? cedente.ultimoNossoNumero) + 1
    if (numero > NOSSO_NUMERO_MAXIMO) throw new ErroCore('nosso_numero_esgotado')
    ultimos.set(cedente.id, numero)
    const nossoNumero = String(numero).padStart(10, '0')
    const id = novoId()
    const parcela = serie ? posicao + 1 : null
    const descontoAte = dados.encargos.descontoPb > 0 ? (dados.encargos.descontoAte ?? null) : null
    const codigo = gerarCodigoBoleto({
      banco: entrada.banco,
      codigoCedente: cedente.codigoCedente,
      nossoNumero,
      vencimento: dados.vencimento,
      valorCentavos: dados.valorCentavos,
    })
    valorTotalCentavos += dados.valorCentavos
    boletos.push({
      boleto: {
        id,
        parceiro,
        conta,
        cedente: cedente.id,
        tipo: pedido.tipo,
        serie: serie?.id ?? null,
        parcelaNumero: parcela,
        pagador: pagadorId,
        pagadorFoto: foto,
        descricao: dados.descricao,
        valorOriginalCentavos: dados.valorCentavos,
        jurosPbMes: dados.encargos.jurosPbMes,
        multaPb: dados.encargos.multaPb,
        descontoPb: dados.encargos.descontoPb,
        descontoAte,
        situacao: 'em_registro', // COB-D3 registra; aqui o boleto só nasce (CB-12)
        protesto: 'nenhum',
        negativacao: 'nenhuma',
        negociado: false,
        versaoRegistro: 1,
        link: null,
        emitidoPor: entrada.ator,
        sessaoEmissao: null,
        solicitacao: chave,
        dataEmissao: hoje,
        emitidoEm,
        pagoEm: null,
        valorPagoCentavos: null,
        baixaEfetiva: null,
        motivoRecusa: null,
        atualizadoEm: emitidoEm,
      },
      registro: {
        boleto: id,
        versao: 1,
        parceiro,
        cedente: cedente.id,
        nossoNumero,
        valorCentavos: dados.valorCentavos,
        vencimento: dados.vencimento,
        linhaDigitavel: codigo.linhaDigitavel,
        codigoBarras: codigo.codigoBarras,
        motivo: 'emissao',
        instrucao: null,
        criadoEm: emitidoEm,
      },
      nossoNumero: {
        cedente: cedente.id,
        numero: nossoNumero,
        parceiro,
        boleto: id,
        criadoEm: emitidoEm,
      },
      evento: {
        boleto: id,
        parceiro,
        tipo: 'emitido',
        descricao: 'Boleto emitido',
        dados: null, // sem documento nem e-mail do pagador (CB-62)
        atorTipo: ator.tipo,
        atorId: ator.id,
        instrucao: null,
        quando: emitidoEm,
      },
      envio: {
        id: novoId(),
        parceiro,
        boleto: id,
        versao: 1,
        pedido: 'registrar',
        situacao: 'pendente',
        tentativas: 0,
        proximaTentativaEm: emitidoEm,
        codigoResposta: null,
        motivo: null,
        criadoEm: emitidoEm,
        respondidoEm: null,
      },
    })
    resposta.push({
      id,
      conta,
      nossoNumero,
      cedente: { id: cedente.id, nome: cedente.nome },
      pagador: {
        ...(pagadorId !== null && { id: pagadorId }),
        nome: foto.nome!,
        documento: foto.documento!,
        email: foto.email!,
        ...(foto.telefone && { telefone: foto.telefone }),
        cep: foto.cep!,
        endereco: foto.endereco!,
        grupo: foto.grupo ?? 'Sem grupo',
      },
      tipo: pedido.tipo,
      ...(parcela !== null && { parcela: { numero: parcela, total } }),
      ...(serie && { serieId: serie.id }),
      valorOriginalCentavos: dados.valorCentavos,
      valorCentavos: dados.valorCentavos,
      valorAtualCentavos: valorAtual(
        dados.valorCentavos,
        { descontoPb: dados.encargos.descontoPb, descontoAte },
        hoje,
      ),
      vencimento: dados.vencimento,
      descricao: dados.descricao,
      encargos: {
        jurosPbMes: dados.encargos.jurosPbMes,
        multaPb: dados.encargos.multaPb,
        descontoPb: dados.encargos.descontoPb,
        ...(descontoAte !== null && { descontoAte }),
      },
      situacao: 'em_registro',
      status: 'em-registro',
      protestado: false,
      negativado: false,
      negociado: false,
      emitidoEm,
      linhaDigitavel: codigo.linhaDigitavel,
      codigoBarras: codigo.codigoBarras,
    })
  }
  return {
    serie,
    pagadorNovo,
    boletos,
    ultimos,
    resposta,
    resumoParaTrilha: { conta, boletos: resposta.map((item) => item.id), valorTotalCentavos },
  }
}
