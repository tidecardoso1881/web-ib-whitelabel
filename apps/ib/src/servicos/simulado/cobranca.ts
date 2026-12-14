import { addDays, differenceInCalendarDays, parseISO } from 'date-fns'
import { z } from 'zod'
import { lerAprovacoes } from '@/demo/aprovacoes'
import { onlyDigits } from '@/lib/cpf'
import { gerarCodigoBoleto } from '@/features/cobranca/comum/linhaDigitavel'
import {
  calcularValorBoleto,
  dataIso,
  vencimentosMensais,
} from '@/features/cobranca/comum/regrasBoleto'
import {
  adicionarPagadoresAoGrupoSchema,
  boletoSchema,
  cedenteSchema,
  criarGrupoPagadoresSchema,
  encargosPadrao,
  nomeGrupoPagadoresSchema,
  pagadorSchema,
  salvarPagadorSchema,
  schemasCobranca,
  type AcaoBoleto,
  type AcaoEmLoteBoleto,
  type Boleto,
  type Cedente,
  type CobrancaServico,
  type EmitirBoletos,
  type FiltrosBoletos,
  type Pagador,
  type ResultadoAcaoBoleto,
} from '@ib/contratos/cobranca'
import { contaSchema } from '@ib/contratos/comum'
import { armazenamentoSimulado, ErroServico, normalizarErroServico, simularRede } from '../http'
import { acessosSimulado } from './acessos'
import { aprovacoesSimulado } from './aprovacoes'
import { notificarMudanca } from './assinaturas'
import { executarSimulado, exigirConta, paginar } from './comum'
import { lancamentosSimulado } from './lancamentos'

const dominio = 'cobranca'
const chave = (conta: string) => `ib:cobranca:${conta}`
const validar = (mensagem: string): never => {
  throw new ErroServico('validacao', mensagem)
}
const instrucaoPendenteSchema = z.object({
  id: z.string(),
  ids: z.array(z.string()),
  acao: schemasCobranca.acaoSchema,
})
const estadoSchema = z.object({
  v: z.literal(1),
  boletos: z.array(boletoSchema),
  pagadores: z.array(pagadorSchema),
  gruposPagadores: z.array(nomeGrupoPagadoresSchema).default([]),
  sequencias: z.record(z.string(), z.number().int().nonnegative()).default({}),
  instrucoes: z.array(instrucaoPendenteSchema).default([]),
  liquidacoes: z.record(z.string(), boletoSchema).default({}),
})
type Estado = z.infer<typeof estadoSchema>

const cedentes: Cedente[] = [
  { id: '1', nome: 'Faturamento principal' },
  { id: '2', nome: 'Unidade Vale do Ipê' },
  { id: '3', nome: 'Unidade Pátio das Nuvens' },
]

const pagadores: Pagador[] = [
  'Armazém Lago de Cedro',
  'Oficina Vento de Âmbar',
  'Papelaria Fio de Linho',
  'Empório Vale do Lírio',
  'Gráfica Riacho de Vidro',
  'Mercado Casa do Horizonte',
  'Ateliê Serra das Nuvens',
  'Padaria Semente Dourada',
  'Tecelagem Pétala de Prata',
  'Livraria Trilha do Sol',
  'Café Pátio do Pinho',
  'Ferragens Pedra de Lua',
  'Restaurante Sabiá de Papel',
  'Florista Sombra do Salgueiro',
  'Marcenaria Ramo de Cobre',
].map((nome, indice) => {
  const base = `${43128001 + indice}0001`
  const dv = (digitos: string) => {
    const resto =
      [...digitos].reverse().reduce((total, n, i) => total + Number(n) * (2 + (i % 8)), 0) % 11
    return resto < 2 ? 0 : 11 - resto
  }
  const primeiro = base + dv(base)
  return {
    id: `pagador-${indice + 1}`,
    nome,
    documento: primeiro + dv(primeiro),
    email: `pagador${indice + 1}@example.test`,
    cep: '00000-001',
    endereco: `Rua Jardim das Nuvens, ${indice + 1}`,
    grupo: ['Comércio', 'Serviços', 'Indústria'][indice % 3] ?? 'Comércio',
  }
})

function evento(descricao: string, data = new Date().toISOString()) {
  return { descricao, data }
}

function codigo(cedente: Cedente, numero: string, vencimento: string, valor: number) {
  return gerarCodigoBoleto(Number(cedente.id), numero, vencimento, valor)
}

function serie(conta: string): Estado {
  const hoje = new Date()
  const boletos = Array.from({ length: 42 }, (_, indice): Boleto => {
    const cedente = cedentes[indice % cedentes.length] ?? cedentes[0]
    const pagador = pagadores[indice % pagadores.length] ?? pagadores[0]
    const grupo = Math.floor(indice / 3)
    const status: Boleto['status'] =
      grupo < 4
        ? 'a-vencer'
        : grupo < 8
          ? 'vencido'
          : grupo < 11
            ? 'pago'
            : grupo === 11
              ? 'protestado'
              : grupo === 12
                ? 'negativado'
                : 'negociado'
    const diasPagamento = [2, 11, 21][grupo - 8] ?? 0
    const deslocamento =
      status === 'a-vencer'
        ? grupo * 5 + 1
        : status === 'pago'
          ? -diasPagamento - 2
          : -(3 + ((grupo + (indice % 3)) % 24))
    const [vencimento = dataIso(hoje)] = vencimentosMensais(dataIso(addDays(hoje, deslocamento)), 1)
    const pagoEm = status === 'pago' ? addDays(hoje, -diasPagamento).toISOString() : undefined
    const valor = Math.round((185.39 + (indice + 1) * 47.25) * 100) / 100
    const nossoNumero = String(grupo + 1).padStart(10, '0')
    const emitidoEm = addDays(hoje, -40 - (indice % 8)).toISOString()
    return {
      id: `${conta}-boleto-${indice + 1}`,
      nossoNumero,
      cedente,
      pagador,
      valor,
      vencimento,
      tipo: grupo % 5 === 0 ? 'recorrente' : 'simples',
      descricao: 'Fornecimento mensal',
      encargos: { ...encargosPadrao },
      status,
      emitidoEm,
      pagoEm,
      valorPago: pagoEm ? valor : undefined,
      ...codigo(cedente, nossoNumero, vencimento, valor),
      historico: [
        evento('Emitido', emitidoEm),
        evento('Enviado', emitidoEm),
        evento('Visualizado', addDays(hoje, -36).toISOString()),
        ...(pagoEm ? [evento('Pago', pagoEm)] : []),
      ],
    }
  })
  return {
    v: 1,
    boletos,
    pagadores: [...pagadores],
    gruposPagadores: [],
    sequencias: {},
    instrucoes: [],
    liquidacoes: {},
  }
}

function ler(conta: string): Estado {
  exigirConta(conta)
  const salvo = armazenamentoSimulado().get(chave(conta))
  if (salvo) {
    const validado = estadoSchema.safeParse(lerJson(salvo))
    if (validado.success) return reconciliarInstrucoes(conta, validado.data)
  }
  const estado = serie(conta)
  armazenamentoSimulado().set(chave(conta), JSON.stringify(estado))
  return estado
}

function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

function gravar(conta: string, estado: Estado) {
  armazenamentoSimulado().set(chave(conta), JSON.stringify(estado))
  notificarMudanca(dominio)
}

const semGrupo = 'Sem grupo'

function gruposPagadores(estado: Estado) {
  const grupos = new Set(estado.gruposPagadores)
  for (const pagador of estado.pagadores) {
    if (pagador.grupo !== semGrupo) grupos.add(pagador.grupo)
  }
  return [...grupos].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

function salvarPagador({ conta, id, dados }: z.infer<typeof salvarPagadorSchema>) {
  const estado = ler(conta)
  const existente = id && estado.pagadores.find((pagador) => pagador.id === id)
  if (id && !existente) throw new ErroServico('nao-encontrado', 'Pagador não encontrado.')

  const documento = onlyDigits(dados.documento)
  if (
    estado.pagadores.some(
      (pagador) => pagador.id !== id && onlyDigits(pagador.documento) === documento,
    )
  ) {
    validar('Já existe um pagador com este CPF ou CNPJ.')
  }
  const pagador = existente
    ? { ...existente, ...dados }
    : { ...dados, id: `pagador-${crypto.randomUUID()}`, grupo: semGrupo }
  estado.pagadores = existente
    ? estado.pagadores.map((atual) => (atual.id === id ? pagador : atual))
    : [...estado.pagadores, pagador]
  gravar(conta, estado)
  return pagador
}

function criarGrupoPagadores({ conta, nome }: z.infer<typeof criarGrupoPagadoresSchema>) {
  const estado = ler(conta)
  const grupos = gruposPagadores(estado)
  const corresponde = (grupo: string) =>
    grupo.localeCompare(nome, 'pt-BR', { sensitivity: 'base' }) === 0
  if (corresponde(semGrupo)) validar('Escolha outro nome para o grupo.')
  if (grupos.some(corresponde)) validar('Já existe um grupo com esse nome.')

  estado.gruposPagadores = [...grupos, nome]
  gravar(conta, estado)
  return nome
}

function adicionarPagadoresAoGrupo({
  conta,
  grupo,
  ids,
}: z.infer<typeof adicionarPagadoresAoGrupoSchema>) {
  const estado = ler(conta)
  const grupos = gruposPagadores(estado)
  if (!grupos.includes(grupo)) throw new ErroServico('nao-encontrado', 'Grupo não encontrado.')
  const selecao = new Set(ids)
  if (estado.pagadores.filter(({ id }) => selecao.has(id)).length !== selecao.size) {
    throw new ErroServico('nao-encontrado', 'Um pagador selecionado não está mais disponível.')
  }

  estado.gruposPagadores = grupos
  estado.pagadores = estado.pagadores.map((pagador) =>
    selecao.has(pagador.id) ? { ...pagador, grupo } : pagador,
  )
  gravar(conta, estado)
  return estado.pagadores.filter(({ id }) => selecao.has(id))
}

function buscarCedente(id: string) {
  return cedentes.find((cedente) => cedente.id === id) ?? validar('Cedente não encontrado.')
}

function comStatusAtual(boleto: Boleto, hoje = dataIso()): Boleto {
  return boleto.status === 'a-vencer' && boleto.vencimento < hoje
    ? { ...boleto, status: 'vencido' }
    : boleto
}

function novoNumero(estado: Estado, cedente: Cedente) {
  const ultimo =
    estado.sequencias[cedente.id] ??
    estado.boletos.reduce(
      (maior, b) => (b.cedente.id === cedente.id ? Math.max(maior, Number(b.nossoNumero)) : maior),
      0,
    )
  estado.sequencias[cedente.id] = ultimo + 1
  return String(estado.sequencias[cedente.id]).padStart(10, '0')
}

function emitir({ conta, solicitacaoId, pagador, boletos }: EmitirBoletos) {
  const estado = ler(conta)
  const prefixo = `emitido-${solicitacaoId}-`
  const anteriores = estado.boletos.filter((boleto) => boleto.serieId === prefixo)
  if (anteriores.length) return anteriores
  const hoje = dataIso()
  if (boletos.some((boleto) => boleto.vencimento < hoje))
    validar('Informe um vencimento a partir de hoje.')
  const primeiro = boletos[0]
  const quantidade = boletos.length
  const datas = vencimentosMensais(primeiro.vencimento, quantidade)
  if (
    boletos.some((b) => b.tipo !== primeiro.tipo || b.cedenteId !== primeiro.cedenteId) ||
    (primeiro.tipo === 'simples' && quantidade !== 1) ||
    (primeiro.tipo === 'parcelado' && (quantidade < 2 || quantidade > 12)) ||
    (primeiro.tipo === 'recorrente' && quantidade < 2) ||
    boletos.some(
      (b, i) =>
        b.vencimento !== datas[i] || (primeiro.tipo === 'recorrente' && b.valor !== primeiro.valor),
    )
  ) {
    validar('Confira o tipo de cobrança e os vencimentos.')
  }
  const existente =
    pagador.tipo === 'cadastrado'
      ? estado.pagadores.find((p) => p.id === pagador.id)
      : estado.pagadores.find(
          (p) => onlyDigits(p.documento) === onlyDigits(pagador.dados.documento),
        )
  // Documento já salvo com outros dados: o boleto leva os dados que a pessoa confirmou na tela e
  // o cadastro antigo não muda (nada é trocado em silêncio). Os dados novos não viram cadastro.
  const pagadorBoleto =
    existente && pagador.tipo === 'novo'
      ? { ...pagador.dados, id: existente.id, grupo: existente.grupo }
      : (existente ??
        (pagador.tipo === 'novo'
          ? { ...pagador.dados, id: `pagador-${crypto.randomUUID()}`, grupo: semGrupo }
          : validar('Pagador não encontrado.')))
  if (!existente && pagador.tipo === 'novo' && pagador.salvar) estado.pagadores.push(pagadorBoleto)
  const emitidos = boletos.map(({ cedenteId, ...dados }, indice): Boleto => {
    const cedente = buscarCedente(cedenteId)
    const nossoNumero = novoNumero(estado, cedente)
    const emitidoEm = new Date().toISOString()
    const boleto: Boleto = {
      ...dados,
      id: `boleto-${crypto.randomUUID()}`,
      cedente,
      nossoNumero,
      pagador: pagadorBoleto,
      status: 'a-vencer',
      emitidoEm,
      serieId: prefixo,
      parcela: quantidade > 1 ? { numero: indice + 1, total: quantidade } : undefined,
      ...codigo(cedente, nossoNumero, dados.vencimento, dados.valor),
      historico: [evento('Emitido', emitidoEm)],
    }
    estado.boletos.push(boleto)
    return boleto
  })
  gravar(conta, estado)
  return emitidos
}

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')
}

function listar({ conta, status, busca, de, ate, cedenteId, pagina, tamanho }: FiltrosBoletos) {
  const termo = normalizar(busca ?? '')
  const hoje = dataIso()
  const filtrados = ler(conta)
    .boletos.map((boleto) => comStatusAtual(boleto, hoje))
    .filter(
      (boleto) =>
        (!de || boleto.vencimento >= de) &&
        (!ate || boleto.vencimento <= ate) &&
        (!cedenteId || boleto.cedente.id === cedenteId) &&
        normalizar(
          `${boleto.nossoNumero} ${boleto.pagador.nome} ${boleto.pagador.documento}`,
        ).includes(termo),
    )
    .sort((a, b) => b.emitidoEm.localeCompare(a.emitidoEm))
  const contagens: Partial<Record<Boleto['status'] | 'todos' | 'recorrencias', number>> = {
    todos: filtrados.length,
    recorrencias: 0,
  }
  for (const boleto of filtrados) {
    contagens[boleto.status] = (contagens[boleto.status] ?? 0) + 1
    if (boleto.tipo === 'recorrente') contagens.recorrencias = (contagens.recorrencias ?? 0) + 1
  }
  const itens = filtrados.filter(
    (boleto) =>
      !status ||
      (status === 'recorrencias' ? boleto.tipo === 'recorrente' : boleto.status === status),
  )
  return { ...paginar(itens, { pagina, tamanho }), contagens }
}

function agrupar(boletos: Boleto[], chaveDoGrupo: (boleto: Boleto) => string) {
  const grupos = new Map<string, Boleto[]>()
  for (const boleto of boletos) {
    const chave = chaveDoGrupo(boleto)
    const grupo = grupos.get(chave)
    if (grupo) grupo.push(boleto)
    else grupos.set(chave, [boleto])
  }
  return grupos
}

function resumo({ conta, cedenteId, periodo }: Parameters<CobrancaServico['resumoCarteira']>[0]) {
  const agora = new Date()
  const hoje = dataIso(agora)
  const de = periodo === 'total' ? '' : dataIso(addDays(agora, 1 - periodo))
  const ate = periodo === 'total' ? '9999-12-31' : dataIso(addDays(agora, periodo - 1))
  const boletos = ler(conta)
    .boletos.filter((boleto) => !cedenteId || boleto.cedente.id === cedenteId)
    .map((boleto) => comStatusAtual(boleto, hoje))
  const aVencer = boletos
    .filter((boleto) => boleto.status === 'a-vencer' && boleto.vencimento <= ate)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
  const vencidos = boletos
    .filter(
      (boleto) =>
        ['vencido', 'protestado', 'negativado', 'negociado'].includes(boleto.status) &&
        boleto.vencimento >= de,
    )
    .sort((a, b) => b.valor - a.valor)
  const pagos = boletos.filter((boleto) => boleto.pagoEm && dataIso(new Date(boleto.pagoEm)) >= de)
  const soma = (itens: Boleto[]) => ({
    quantidade: itens.length,
    valor: itens.reduce((total, b) => total + Math.round((b.valorPago ?? b.valor) * 100), 0) / 100,
  })
  const dias = new Map<string, number>()
  for (const boleto of pagos) {
    const dia = dataIso(new Date(boleto.pagoEm ?? boleto.emitidoEm))
    dias.set(dia, (dias.get(dia) ?? 0) + Math.round((boleto.valorPago ?? boleto.valor) * 100))
  }
  const porPagador = agrupar(vencidos, (boleto) => boleto.pagador.id)
  const pagadoresEmAtraso = Array.from(porPagador.values(), (itens) => {
    const boleto = itens[0]
    return {
      id: boleto.pagador.id,
      nome: boleto.pagador.nome,
      grupo: boleto.pagador.grupo,
      valor: soma(itens).valor,
      boletoId: boleto.id,
    }
  })
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 5)
  const porGrupo = agrupar(vencidos, (boleto) => boleto.pagador.grupo)
  return {
    aVencer: soma(aVencer),
    vencidos: soma(vencidos),
    pagos: soma(pagos),
    recebidosPorDia: Array.from(dias, ([dia, valor]) => ({ dia, valor: valor / 100 })).sort(
      (a, b) => a.dia.localeCompare(b.dia),
    ),
    proximosVencimentos: aVencer.slice(0, 5),
    pagadoresEmAtraso,
    gruposEmAtraso: Array.from(porGrupo, ([grupo, itens]) => ({
      grupo,
      valor: soma(itens).valor,
    })).sort((a, b) => b.valor - a.valor),
  }
}

function selecionar(estado: Estado, ids: string[]) {
  return [...new Set(ids)].map((id) =>
    comStatusAtual(estado.boletos.find((b) => b.id === id) ?? naoEncontrado()),
  )
}

function naoEncontrado(): never {
  throw new ErroServico('nao-encontrado', 'Um dos boletos selecionados não está disponível.')
}

function alterarBoleto(boleto: Boleto, acao: AcaoBoleto, estado: Estado): Boleto {
  const { status } = boleto
  const aberto = status !== 'pago' && status !== 'cancelado'
  const comEvento = (descricao: string, dados?: Partial<Boleto>): Boleto => ({
    ...boleto,
    ...dados,
    historico: [...boleto.historico, evento(descricao)],
  })
  const vencido = boleto.vencimento < dataIso()
  if (acao.tipo === 'exportar') return boleto
  if (acao.tipo === 'enviar-email') return comEvento('Enviado')
  if (!aberto) validar('A ação só pode ser feita em boletos em aberto.')
  switch (acao.tipo) {
    case 'cancelar':
      return comEvento('Baixado e cancelado', { status: 'cancelado' })
    case 'prorrogar': {
      if (acao.vencimento <= boleto.vencimento || acao.vencimento < dataIso())
        validar('Escolha uma data após o vencimento atual e a partir de hoje.')
      return comEvento('Vencimento alterado', {
        status: status === 'vencido' ? 'a-vencer' : status,
        vencimento: acao.vencimento,
        ...codigo(boleto.cedente, boleto.nossoNumero, acao.vencimento, boleto.valor),
      })
    }
    case 'protestar':
      if (
        status !== 'vencido' ||
        differenceInCalendarDays(new Date(), parseISO(boleto.vencimento)) < 5
      )
        validar('O protesto está disponível após 5 dias de atraso.')
      return comEvento('Protestado', { status: 'protestado' })
    case 'negativar':
      if (!vencido || status === 'negativado')
        validar('Selecione um boleto vencido que ainda não foi negativado.')
      return comEvento('Negativado', { status: 'negativado' })
    case 'abater': {
      if (!vencido || Math.round(boleto.valor * 100) - Math.round(acao.valor * 100) < 100)
        validar('O abatimento deve deixar um saldo de pelo menos R$ 1,00 no boleto vencido.')
      const valor = Math.round((boleto.valor - acao.valor) * 100) / 100
      return comEvento('Abatimento concedido', {
        status: 'negociado',
        valor,
        ...codigo(boleto.cedente, boleto.nossoNumero, boleto.vencimento, valor),
      })
    }
    case 'trocar-cedente': {
      const cedente = buscarCedente(acao.cedenteId)
      if (boleto.cedente.id === cedente.id) return boleto
      estado.sequencias[boleto.cedente.id] = Math.max(
        estado.sequencias[boleto.cedente.id] ?? 0,
        Number(boleto.nossoNumero),
      )
      const nossoNumero = novoNumero(estado, cedente)
      return comEvento('Cedente alterado', {
        cedente,
        nossoNumero,
        ...codigo(cedente, nossoNumero, boleto.vencimento, boleto.valor),
      })
    }
    case 'simular-pagamento': {
      const pagoEm = new Date().toISOString()
      return comEvento('Pago (simulação)', {
        status: 'pago',
        pagoEm,
        valorPago: calcularValorBoleto(boleto.valor, boleto.vencimento, boleto.encargos),
      })
    }
  }
}

function aplicar(estado: Estado, ids: string[], acao: AcaoBoleto) {
  if (ids.some((id) => estado.liquidacoes[id])) {
    validar('Conclua a simulação de pagamento antes de alterar o boleto.')
  }
  let alterados = 0
  const boletos = selecionar(estado, ids).map((boleto) => {
    const atualizado = alterarBoleto(boleto, acao, estado)
    if (atualizado !== boleto) alterados++
    estado.boletos = estado.boletos.map((b) => (b.id === boleto.id ? atualizado : b))
    return atualizado
  })
  return { alterados, boletos }
}

function reconciliarInstrucoes(conta: string, estado: Estado): Estado {
  if (!estado.instrucoes.length) return estado
  const decisoes = lerAprovacoes(conta)
  let atual = estado
  const pendentes: Estado['instrucoes'] = []
  for (const instrucao of estado.instrucoes) {
    const decisao = decisoes.find((pendencia) => pendencia.id === instrucao.id)
    if (!decisao || decisao.status === 'pendente') {
      pendentes.push(instrucao)
      continue
    }
    if (decisao.status === 'reprovada') continue
    const rascunho = { ...atual, sequencias: { ...atual.sequencias } }
    try {
      aplicar(rascunho, instrucao.ids, instrucao.acao)
      atual = rascunho
    } catch (erro) {
      if (!(erro instanceof ErroServico)) throw erro
      const selecionados = new Set(instrucao.ids)
      atual.boletos = atual.boletos.map((boleto) =>
        selecionados.has(boleto.id)
          ? {
              ...boleto,
              historico: [
                ...boleto.historico,
                evento('Instrução aprovada. Boleto indisponível para a ação.'),
              ],
            }
          : boleto,
      )
    }
  }
  if (pendentes.length !== estado.instrucoes.length) {
    atual.instrucoes = pendentes
    gravar(conta, atual)
  }
  return atual
}

const filas = new Map<string, Promise<unknown>>()

function serializar<T>(conta: string, operar: () => Promise<T>) {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(chave(conta), operar)
  }
  const anterior = filas.get(conta) ?? Promise.resolve()
  const atual = anterior.catch(() => undefined).then(operar)
  filas.set(conta, atual)
  return atual.finally(() => {
    if (filas.get(conta) === atual) filas.delete(conta)
  })
}

const rotuloInstrucao: Partial<Record<AcaoBoleto['tipo'], string>> = {
  protestar: 'Protesto',
  negativar: 'Negativação',
  abater: 'Abatimento',
  prorrogar: 'Alteração de vencimento',
}

async function executarAcao(entrada: AcaoEmLoteBoleto): Promise<ResultadoAcaoBoleto> {
  const { conta, ids, acao, instrucao } = entrada
  const estado = ler(conta)
  const selecionados = selecionar(estado, ids)
  if (acao.tipo === 'exportar') return { alterados: selecionados.length, boletos: selecionados }
  if (acao.tipo === 'simular-pagamento' && selecionados.length !== 1)
    validar('Simule o pagamento de um boleto por vez.')
  if (acao.tipo === 'simular-pagamento' && selecionados[0]?.status === 'pago') {
    return { alterados: 1, boletos: selecionados }
  }
  const descricao = rotuloInstrucao[acao.tipo]
  // Instruções (protesto, negativação, abatimento, prorrogação) sempre passam pela política
  // de perfil e alçada, venha o pedido de Instruções ou da Gestão.
  if (descricao && !instrucao)
    throw new ErroServico('validacao', 'Informe quem está pedindo a instrução.')
  if (instrucao && descricao) {
    const usuarios = await acessosSimulado.listar({
      conta,
      usuario: instrucao.usuario,
      status: 'ativo',
    })
    const perfil = usuarios.find((usuario) => usuario.eu)
    if (!perfil || perfil.perfil === 'consulta')
      throw new ErroServico('nao-autorizado', 'Seu perfil não pode incluir instruções.')
    const valor = selecionados.reduce((total, boleto) => total + boleto.valor, 0)
    if (perfil.perfil === 'operador' || valor > perfil.alcada) {
      const id = `cobranca-instrucao-${instrucao.solicitacaoId}`
      if (estado.instrucoes.some((pendencia) => pendencia.id === id)) {
        return { alterados: 0, boletos: selecionados, aprovacaoId: id }
      }
      aplicar({ ...estado, sequencias: { ...estado.sequencias } }, ids, acao)
      await aprovacoesSimulado.enfileirar({
        conta,
        pendencia: {
          id,
          tipo: 'Instrução de cobrança',
          descricao: `${descricao} · ${ids.length} boleto(s)`,
          valor,
          lancamento: {
            data: new Date().toISOString(),
            canal: 'Cobrança',
            tipo: 'Instrução aprovada sem movimentação',
            contraparte: selecionados[0].pagador.nome,
            valor: 0,
            origem: { modulo: 'cobranca', id: selecionados[0].id },
          },
        },
      })
      estado.instrucoes.push({ id, ids, acao })
      gravar(conta, estado)
      return { alterados: 0, boletos: selecionados, aprovacaoId: id }
    }
  }
  if (acao.tipo === 'simular-pagamento') {
    const id = selecionados[0].id
    const boleto = estado.liquidacoes[id] ?? alterarBoleto(selecionados[0], acao, estado)
    estado.liquidacoes[id] = boleto
    gravar(conta, estado)
    await lancamentosSimulado.registrar({
      conta,
      lancamento: {
        id: `cobranca-${boleto.id}`,
        data: boleto.pagoEm ?? new Date().toISOString(),
        canal: 'Cobrança',
        tipo: 'Recebimento de boleto',
        contraparte: boleto.pagador.nome,
        valor: boleto.valorPago ?? boleto.valor,
        status: 'efetivado',
        origem: { modulo: 'cobranca', id: boleto.id },
      },
    })
    estado.boletos = estado.boletos.map((item) => (item.id === id ? boleto : item))
    delete estado.liquidacoes[id]
    gravar(conta, estado)
    return { alterados: 1, boletos: [boleto] }
  }
  const resultado = aplicar(estado, ids, acao)
  if (resultado.alterados) gravar(conta, estado)
  return resultado
}

const {
  emitirSchema,
  listarSchema,
  paginaBoletosSchema,
  obterSchema,
  resumoEntradaSchema,
  resumoSchema,
  acaoEmLoteSchema,
  resultadoAcaoSchema,
} = schemasCobranca

async function executar<Entrada extends { conta: string }, Saida>(
  entrada: Entrada,
  esquemaEntrada: z.ZodType<Entrada>,
  esquemaSaida: z.ZodType<Saida>,
  operar: (pedido: Entrada) => Saida | Promise<Saida>,
): Promise<Saida> {
  await simularRede(() => undefined, { servico: dominio })
  const pedido = esquemaEntrada.safeParse(entrada)
  if (!pedido.success) {
    throw new ErroServico('validacao', 'Confira os dados informados.', pedido.error.issues)
  }
  try {
    return await serializar(pedido.data.conta, async () =>
      esquemaSaida.parse(await operar(pedido.data)),
    )
  } catch (erro) {
    throw normalizarErroServico(erro)
  }
}

export const cobrancaSimulado: CobrancaServico = {
  listarBoletos: (entrada) => executar(entrada, listarSchema, paginaBoletosSchema, listar),
  obterBoleto: (entrada) =>
    executar(
      entrada,
      obterSchema,
      boletoSchema,
      ({ conta, id }) => selecionar(ler(conta), [id])[0],
    ),
  emitir: (entrada) => executar(entrada, emitirSchema, z.array(boletoSchema), emitir),
  acaoEmLote: (entrada) => executar(entrada, acaoEmLoteSchema, resultadoAcaoSchema, executarAcao),
  resumoCarteira: (entrada) => executar(entrada, resumoEntradaSchema, resumoSchema, resumo),
  listarCedentes: (entrada) =>
    executarSimulado(dominio, contaSchema, z.array(cedenteSchema), entrada, ({ conta }) => {
      exigirConta(conta)
      return cedentes
    }),
  listarPagadores: (entrada) =>
    executar(entrada, contaSchema, z.array(pagadorSchema), ({ conta }) => ler(conta).pagadores),
  salvarPagador: (entrada) => executar(entrada, salvarPagadorSchema, pagadorSchema, salvarPagador),
  listarGruposPagadores: (entrada) =>
    executar(entrada, contaSchema, z.array(nomeGrupoPagadoresSchema), ({ conta }) =>
      gruposPagadores(ler(conta)),
    ),
  criarGrupoPagadores: (entrada) =>
    executar(entrada, criarGrupoPagadoresSchema, nomeGrupoPagadoresSchema, criarGrupoPagadores),
  adicionarPagadoresAoGrupo: (entrada) =>
    executar(
      entrada,
      adicionarPagadoresAoGrupoSchema,
      z.array(pagadorSchema),
      adicionarPagadoresAoGrupo,
    ),
}
