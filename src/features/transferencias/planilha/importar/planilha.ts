import { z } from 'zod'
import { detectChaveTipo, normalizeChave } from '@/features/pix/lib/chave'
import { diaIsoTed, horarioTed } from '@/features/transferencias/ted/dataTed'
import { LIMITE_LINHAS_LOTE, linhaLoteSchema, type LinhaLote } from '@/servicos/contratos/lotes'
import { lerRegistrosCsv, separadorDoCabecalho } from './csv'

export const colunasPlanilha = {
  nome: 'nome',
  documento: 'documento',
  banco: 'banco',
  agencia: 'agência',
  conta: 'conta',
  tipo: 'tipo',
  chavePix: 'chave Pix',
  valor: 'valor',
  data: 'data',
  descricao: 'descrição',
} as const

type CampoPlanilha = keyof typeof colunasPlanilha
export type CamposLinhaPlanilha = Record<CampoPlanilha, string>
type ErrosPorCampo = Partial<Record<CampoPlanilha, string>>

export interface LinhaPlanilha {
  numero: number
  campos: CamposLinhaPlanilha
  pagamento?: LinhaLote
  erros: string[]
  errosPorCampo?: ErrosPorCampo
}

export const limiteLinhasPlanilha = LIMITE_LINHAS_LOTE
export const limiteBytesPlanilha = 5 * 1024 * 1024
export const hojeIsoPlanilha = (agora = new Date()) => diaIsoTed(horarioTed(agora).hoje)

const camposPlanilha = Object.keys(colunasPlanilha) as CampoPlanilha[]
const normalizarColuna = (texto: string) =>
  texto
    .replace(/\s*\([^()]*\)\s*$/u, '')
    .normalize('NFD')
    .replace(/[^a-z\d]/gi, '')
    .toLowerCase()

const nomesColunas = new Map(
  camposPlanilha.map((campo) => [normalizarColuna(colunasPlanilha[campo]), campo]),
)
nomesColunas.set('cpfcnpj', 'documento')

const erroCabecalho = 'Confira as colunas do CSV. Use o modelo disponível nesta tela.'
const formatoData = z.iso.date()

function converterData(texto: string) {
  const dataBr = /^(\d{2})\/(\d{2})\/(\d{4})$/u.exec(texto)
  const dataIso = dataBr ? `${dataBr[3]}-${dataBr[2]}-${dataBr[1]}` : texto
  return formatoData.safeParse(dataIso).success ? dataIso : undefined
}

function converterValor(texto: string) {
  const numero = texto.replace(/^R\$\s*/iu, '')
  const brasileiro = /^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/u.test(numero)
  if (brasileiro) return Number(numero.replaceAll('.', '').replace(',', '.'))
  if (/^-?\d+\.\d{1,2}$/u.test(numero)) return Number(numero)
}

const mensagens: Record<CampoPlanilha, string> = {
  nome: 'Informe um nome de até 120 caracteres.',
  documento: 'Documento inválido.',
  banco: 'Banco desconhecido.',
  agencia: 'Informe uma agência válida.',
  conta: 'Informe uma conta válida.',
  tipo: 'Escolha TED, TEF ou Pix.',
  chavePix: 'Chave Pix inválida.',
  valor: 'Informe um valor em reais com até duas casas decimais.',
  data: 'Informe uma data válida.',
  descricao: 'Informe uma descrição de até 180 caracteres.',
}

export function validarLinhaPlanilha(
  campos: CamposLinhaPlanilha,
  numero: number,
  hoje = hojeIsoPlanilha(),
): LinhaPlanilha {
  const bancoInformado = campos.banco.trim()
  const banco = /^\d{1,3}$/u.test(bancoInformado) ? bancoInformado.padStart(3, '0') : bancoInformado
  const tipoInformado = campos.tipo.trim().toUpperCase()
  const tipo = tipoInformado === 'PIX' ? 'Pix' : tipoInformado
  const chaveInformada = campos.chavePix.trim()
  const chaveTipo = chaveInformada.length <= 77 ? detectChaveTipo(chaveInformada) : null
  const requerConta = tipo !== 'Pix' || !chaveTipo
  const data = converterData(campos.data.trim())
  const valor = converterValor(campos.valor.trim())
  const agencia = campos.agencia.trim()
  const conta = campos.conta.trim()
  const documento = campos.documento.trim()
  const errosPorCampo: ErrosPorCampo = {}

  if (requerConta) {
    if (!banco) errosPorCampo.banco = 'Informe o código do banco.'
    if (!agencia) errosPorCampo.agencia = mensagens.agencia
    if (!conta) errosPorCampo.conta = mensagens.conta
  }
  if (chaveInformada && !chaveTipo) errosPorCampo.chavePix = mensagens.chavePix
  if (chaveInformada && tipo !== 'Pix') {
    errosPorCampo.chavePix = 'Preencha a chave apenas em pagamentos Pix.'
  }
  if (data && data < hoje) errosPorCampo.data = 'Data passada. Escolha hoje ou uma data futura.'
  if (valor !== undefined && valor <= 0) errosPorCampo.valor = 'Valor deve ser maior que zero.'

  const resultado = linhaLoteSchema.safeParse({
    numero,
    nome: campos.nome.trim(),
    documento,
    banco,
    agencia,
    conta,
    tipo,
    chavePix: chaveTipo ? normalizeChave(chaveTipo, chaveInformada) : undefined,
    valor,
    data,
    descricao: campos.descricao.trim(),
  })
  const errosGerais: string[] = []
  if (!resultado.success) {
    for (const problema of resultado.error.issues) {
      const campo = camposPlanilha.find((nome) => nome === problema.path[0])
      if (campo === 'banco' && problema.code === 'custom') {
        errosPorCampo.banco ??= problema.message
      } else if (campo === 'valor' && problema.code === 'too_big') {
        errosPorCampo.valor ??= 'Valor deve ser de até R$ 99.999.999,99.'
      } else if (campo) {
        errosPorCampo[campo] ??= mensagens[campo]
      } else if (!errosGerais.length) errosGerais.push('Confira os dados da linha.')
    }
  }
  const erros = [
    ...camposPlanilha.flatMap((campo) => (errosPorCampo[campo] ? [errosPorCampo[campo]] : [])),
    ...errosGerais,
  ]
  if (resultado.success && erros.length === 0) {
    return { campos, numero, pagamento: resultado.data, erros }
  }
  return { campos, numero, erros, errosPorCampo }
}

export function lerPlanilhaCsv(entrada: string, hoje = hojeIsoPlanilha()): LinhaPlanilha[] {
  const texto = entrada.replace(/^\uFEFF/u, '')
  if (texto.includes('\0')) throw new Error('O arquivo não é um CSV de texto.')

  const registros = lerRegistrosCsv(texto, separadorDoCabecalho(texto))
  const primeiro = registros.next()
  if (primeiro.done) throw new Error(erroCabecalho)
  const colunas = new Map<CampoPlanilha, number>()
  primeiro.value.forEach((nome, indice) => {
    const campo = nomesColunas.get(normalizarColuna(nome))
    if (!campo || colunas.has(campo)) throw new Error(erroCabecalho)
    colunas.set(campo, indice)
  })
  if (camposPlanilha.some((campo) => campo !== 'chavePix' && !colunas.has(campo))) {
    throw new Error(erroCabecalho)
  }

  const linhas: string[][] = []
  for (const registro of registros) {
    if (linhas.length === limiteLinhasPlanilha) {
      throw new Error(`A planilha deve ter até ${limiteLinhasPlanilha} linhas de pagamento.`)
    }
    linhas.push(registro)
  }
  if (!linhas.length) throw new Error('A planilha está sem linhas de pagamento.')

  return linhas.map((registro, indice) => {
    const campos = {} as CamposLinhaPlanilha
    for (const campo of camposPlanilha) {
      const posicao = colunas.get(campo)
      campos[campo] = posicao === undefined ? '' : (registro[posicao] ?? '')
    }
    const linha = validarLinhaPlanilha(campos, indice + 1, hoje)
    if (registro.length === colunas.size) return linha
    return {
      ...linha,
      pagamento: undefined,
      erros: [`A linha deve ter ${colunas.size} colunas.`, ...linha.erros],
    }
  })
}
