import { dadosDaConta as dadosHome } from '@/demo/conta'
import { lerAprovacoes } from '@/demo/aprovacoes'
import { periodoConfiguradoDosLimites } from './limites'
import { saldoAtual } from '@/demo/lancamentos'
import { cabeNoLimite, lerLimites } from '@/demo/limites'
import {
  addChave,
  agendarPix,
  atualizarAgendamento,
  cancelarAgendamento,
  criarCobranca,
  fluxoPix,
  resumoPix,
  readPix,
  registrarDevolucao,
  registrarEnvio,
  removeChave,
  valorDisponivelDevolucao,
  type PixDados,
} from '@/demo/pix'
import { validarNovaChave, vagasRestantes } from '@/features/pix/chaves/regras'
import { isValidChave } from '@/features/pix/lib/chave'
import { consultarChave, isoDate, lerCodigo, validarConta } from '@/features/pix/pagar/pagar'
import { contaSchema } from '@ib/contratos/comum'
import {
  agendarPixSchema,
  atualizarAgendamentoPixSchema,
  cadastrarChavePixSchema,
  cancelarAgendamentoPixSchema,
  chaveRemovidaSchema,
  cobrarPixSchema,
  consultarDevolucaoPixSchema,
  devolverPixSchema,
  disponivelDevolucaoPixSchema,
  listaChavesPixSchema,
  listarAgendadosPixSchema,
  listarCobrancasPixSchema,
  painelPixSchema,
  pagarPixSchema,
  paginaAgendadosPixSchema,
  paginaCobrancasPixSchema,
  pixAgendamentoSchema,
  pixChaveSchema,
  pixCobrancaSchema,
  pixTransacaoSchema,
  removerChavePixSchema,
  type PixAgendamento,
  type PixServico,
} from '@ib/contratos/pix'
import { ErroServico } from '../http'
import { executarSimulado, exigirConta, paginar } from './comum'

function dadosDaConta(conta: string) {
  const dados = readPix(conta)
  if (!dados) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
  return dados
}

type PagamentoPix = Parameters<PixServico['pagar']>[0]

function contrapartePagamento(
  { destino, valor }: PagamentoPix,
  { contatos }: PixDados,
): { contraparte: string; contatoId?: string } {
  if (destino.via === 'chave') {
    const { tipo, valor } = destino.chave
    const contato = consultarChave(tipo, valor, contatos)
    const cadastrada = contatos.some(
      (c) => c.id === contato.contatoId && c.chave?.tipo === tipo && c.chave.valor === valor,
    )
    if (!cadastrada && !isValidChave(tipo, valor))
      throw new ErroServico('validacao', 'Chave Pix inválida.')
    return { contraparte: contato.nome, contatoId: contato.contatoId }
  }

  if (destino.via === 'codigo') {
    const destinatario = lerCodigo(destino.payload)
    if (destinatario?.destino.via !== 'codigo') {
      throw new ErroServico('validacao', 'Código Pix inválido.')
    }
    const valorDoCodigo = destinatario.destino.codigo.valor
    if (valorDoCodigo !== null && valorDoCodigo !== valor) {
      throw new ErroServico('validacao', 'O valor precisa ser igual ao informado no código Pix.')
    }
    return { contraparte: destinatario.nome }
  }

  const { nome, documento, bancario } = destino
  const contato = contatos.find(
    (item) =>
      item.nome === nome &&
      item.documento === documento &&
      item.bancario?.banco === bancario.banco &&
      item.bancario.agencia === bancario.agencia &&
      item.bancario.conta === bancario.conta &&
      (item.bancario.tipo ?? 'corrente') === bancario.tipo,
  )
  const erros = validarConta(
    { ...bancario, tipoConta: bancario.tipo, nome, documento },
    { documentoDoContato: Boolean(contato) },
  )
  if (Object.keys(erros).length) {
    throw new ErroServico('validacao', 'Confira os dados de quem vai receber o Pix.', erros)
  }
  return { contraparte: nome, contatoId: contato?.id }
}

type DadosAgendamento = Parameters<PixServico['agendar']>[0]['agendamento']

function validarAgendamento(conta: string, agendamento: DadosAgendamento, atual?: PixAgendamento) {
  const { chave, bancario, data, ate, recorrencia, valor } = agendamento
  if ((!chave && !bancario) || (chave && bancario)) {
    throw new ErroServico(
      'validacao',
      'Informe uma chave Pix ou os dados bancários do destinatário.',
    )
  }
  if (chave && (chave.tipo !== atual?.chave?.tipo || chave.valor !== atual.chave?.valor)) {
    // Alguns contatos fictícios têm CNPJ sem dígitos verificadores válidos.
    const cadastrada = dadosDaConta(conta).contatos.some(
      (c) =>
        c.nome === agendamento.contatoNome &&
        c.chave?.tipo === chave.tipo &&
        c.chave.valor === chave.valor,
    )
    if (!cadastrada && !isValidChave(chave.tipo, chave.valor)) {
      throw new ErroServico('validacao', 'Chave Pix inválida.')
    }
  }
  if (data !== atual?.data && data <= isoDate(new Date())) {
    throw new ErroServico('validacao', 'Escolha uma data a partir de amanhã.')
  }
  if (ate && (recorrencia === 'unica' || ate < data)) {
    throw new ErroServico('validacao', 'Confira a data final da recorrência.')
  }
  const total = lerLimites(conta)?.tipos.Pix.pj.total ?? 0
  if (valor > total) throw new ErroServico('limite', 'Valor acima do limite da conta para Pix.')
}

function obterAgendamento(conta: string, id: string): PixAgendamento {
  const agendamento = dadosDaConta(conta).agendamentos.find((item) => item.id === id)
  if (!agendamento) throw new ErroServico('nao-encontrado', 'Agendamento não encontrado.')
  return agendamento
}

function painel({ conta }: { conta: string }) {
  const dados = dadosDaConta(conta)
  const recebidosHome = dadosHome(exigirConta(conta)).movimentos.filter(
    (m) => m.canal === 'Pix' && m.tipo.startsWith('Pix recebido'),
  )
  const recebidos = [...recebidosHome, ...dados.transacoes.filter((t) => t.direcao === 'recebido')]
  return {
    ...dados,
    limites: { ...dados.limites, faixa: periodoConfiguradoDosLimites(conta) },
    aprovacoesPendentes: lerAprovacoes(conta).filter((p) => p.status === 'pendente').length,
    recebidosHome,
    disponiveis: Object.fromEntries(
      recebidos.map(({ id }) => [id, valorDisponivelDevolucao(conta, id)]),
    ),
    resumo: resumoPix(dados, '1M'),
    fluxos: {
      '1D': fluxoPix('1D', conta),
      '1S': fluxoPix('1S', conta),
      '1M': fluxoPix('1M', conta),
      '3M': fluxoPix('3M', conta),
      '6M': fluxoPix('6M', conta),
      '1A': fluxoPix('1A', conta),
    },
  }
}

export function painelInicial(conta: string) {
  return painelPixSchema.safeParse(painel({ conta })).data
}

export const pixSimulado: PixServico = {
  painel: (entrada) => executarSimulado('pix', contaSchema, painelPixSchema, entrada, painel),
  listarChaves: (entrada) =>
    executarSimulado(
      'pix',
      contaSchema,
      listaChavesPixSchema,
      entrada,
      ({ conta }) => dadosDaConta(conta).chaves,
    ),
  cadastrarChave: (entrada) =>
    executarSimulado(
      'pix',
      cadastrarChavePixSchema,
      pixChaveSchema,
      entrada,
      ({ conta, tipo, valor, portabilidade }) => {
        const account = exigirConta(conta)
        const { chaves } = dadosDaConta(conta)
        if (vagasRestantes(chaves) === 0) {
          throw new ErroServico('limite', 'A conta atingiu o limite de chaves Pix.')
        }
        const validacao = validarNovaChave(chaves, account, tipo, valor)
        if (!validacao.ok) throw new ErroServico('validacao', validacao.erro)
        return addChave(conta, { tipo, valor: validacao.valor, portabilidade })
      },
    ),
  removerChave: (entrada) =>
    executarSimulado(
      'pix',
      removerChavePixSchema,
      chaveRemovidaSchema,
      entrada,
      ({ conta, chaveId }) => {
        if (!dadosDaConta(conta).chaves.some((chave) => chave.id === chaveId)) {
          throw new ErroServico('nao-encontrado', 'Chave Pix não encontrada.')
        }
        removeChave(conta, chaveId)
        return { id: chaveId }
      },
    ),
  listarCobrancas: (entrada) =>
    executarSimulado(
      'pix',
      listarCobrancasPixSchema,
      paginaCobrancasPixSchema,
      entrada,
      (filtros) => {
        const { cobrancas } = dadosDaConta(filtros.conta)
        const selecionadas = cobrancas.filter(
          ({ status }) => !filtros.status || filtros.status === status,
        )
        return paginar(selecionadas, filtros)
      },
    ),
  cobrar: (entrada) =>
    executarSimulado(
      'pix',
      cobrarPixSchema,
      pixCobrancaSchema,
      entrada,
      ({ conta, chaveId, ...dados }) => {
        const chave = dadosDaConta(conta).chaves.find((item) => item.id === chaveId)
        if (!chave) throw new ErroServico('nao-encontrado', 'Chave Pix não encontrada.')
        if (chave.status !== 'ativa')
          throw new ErroServico('validacao', 'Escolha uma chave Pix ativa.')
        const cobranca = criarCobranca(conta, { ...dados, chave })
        if (!cobranca) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
        return cobranca
      },
    ),
  pagar: (entrada) =>
    executarSimulado('pix', pagarPixSchema, pixTransacaoSchema, entrada, (pagamento) => {
      const { conta, valor, descricao } = pagamento
      const destinatario = contrapartePagamento(pagamento, dadosDaConta(conta))
      if (valor > saldoAtual(conta))
        throw new ErroServico('limite', 'Valor acima do saldo disponível.')
      if (!cabeNoLimite(conta, 'Pix', valor)) {
        throw new ErroServico('limite', 'Valor acima do limite Pix disponível agora.')
      }
      return registrarEnvio(conta, { ...destinatario, valor, descricao })
    }),
  listarAgendados: (entrada) =>
    executarSimulado(
      'pix',
      listarAgendadosPixSchema,
      paginaAgendadosPixSchema,
      entrada,
      (filtros) => {
        const { agendamentos } = dadosDaConta(filtros.conta)
        const selecionados = agendamentos
          .filter(({ status }) => !filtros.status || filtros.status === status)
          .sort((a, b) => a.data.localeCompare(b.data))
        return paginar(selecionados, filtros)
      },
    ),
  agendar: (entrada) =>
    executarSimulado(
      'pix',
      agendarPixSchema,
      pixAgendamentoSchema,
      entrada,
      ({ conta, agendamento }) => {
        exigirConta(conta)
        validarAgendamento(conta, agendamento)
        return agendarPix(conta, agendamento)
      },
    ),
  atualizarAgendamento: (entrada) =>
    executarSimulado(
      'pix',
      atualizarAgendamentoPixSchema,
      pixAgendamentoSchema,
      entrada,
      ({ conta, agendamentoId, alteracoes }) => {
        const atual = obterAgendamento(conta, agendamentoId)
        if (atual.status !== 'ativo') {
          throw new ErroServico('validacao', 'O agendamento já foi cancelado.')
        }
        const { ate, descricao, diaDoMes, ...campos } = alteracoes
        const novosDados = {
          ...atual,
          ...campos,
          descricao: descricao === null ? undefined : (descricao ?? atual.descricao),
          diaDoMes:
            diaDoMes === null || (campos.recorrencia && campos.recorrencia !== 'mensal')
              ? undefined
              : (diaDoMes ?? atual.diaDoMes),
          ate: campos.recorrencia === 'unica' || ate === null ? undefined : (ate ?? atual.ate),
        }
        const validado = agendarPixSchema.safeParse({ conta, agendamento: novosDados })
        if (!validado.success) {
          throw new ErroServico(
            'validacao',
            'Confira os dados do agendamento.',
            validado.error.issues,
          )
        }
        validarAgendamento(conta, validado.data.agendamento, atual)
        const atualizado = atualizarAgendamento(conta, agendamentoId, validado.data.agendamento)
        if (!atualizado) throw new ErroServico('nao-encontrado', 'Agendamento não encontrado.')
        return atualizado
      },
    ),
  cancelarAgendamento: (entrada) =>
    executarSimulado(
      'pix',
      cancelarAgendamentoPixSchema,
      pixAgendamentoSchema,
      entrada,
      ({ conta, agendamentoId }) => {
        const atual = obterAgendamento(conta, agendamentoId)
        if (atual.status === 'ativo') cancelarAgendamento(conta, agendamentoId)
        return { ...atual, status: 'cancelado' }
      },
    ),
  disponivelParaDevolucao: (entrada) =>
    executarSimulado(
      'pix',
      consultarDevolucaoPixSchema,
      disponivelDevolucaoPixSchema,
      entrada,
      ({ conta, transacaoId }) => {
        exigirConta(conta)
        return { disponivel: valorDisponivelDevolucao(conta, transacaoId) }
      },
    ),
  devolver: (entrada) =>
    executarSimulado(
      'pix',
      devolverPixSchema,
      pixTransacaoSchema,
      entrada,
      ({ conta, transacaoId, valor, motivo }) => {
        exigirConta(conta)
        const devolucao = registrarDevolucao(conta, transacaoId, valor, motivo)
        if (!devolucao) throw new ErroServico('limite', 'Valor indisponível para devolução.')
        return devolucao
      },
    ),
}
