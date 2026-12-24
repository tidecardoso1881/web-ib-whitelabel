import type { z } from 'zod'
import type { BoletoCore } from '@ib/contratos/core-boletos'
import type { ContaCore, LancamentoCore } from '@ib/contratos/core-contas'
import { aplicarMassaCobranca } from './cobranca/semente-cobranca.ts'
import { efetivar } from './razao.ts'
import {
  efeitoAbrirConta,
  efeitoAprovarAbertura,
  efeitoCadastrarEmpresa,
  efeitoHabilitarParceiro,
  efeitoLiberarConta,
  efeitoVerificarEmpresa,
  efeitoVincularMaster,
} from './efeitos-empresa.ts'
import type { Cenario, Efeito } from './efeitos.ts'
import type { Contexto } from './repositorio.ts'
import {
  PARCEIRO_DEMO,
  buscarInterna,
  completar,
  configuracaoInicial,
  estadoSchema,
  finalidadesInternas,
  novaInterna,
  type Estado,
  type OperacaoArquivo,
} from './estado.ts'

/** Data no fuso do parceiro (R-13). Recebe o instante para os testes fixarem a hora. */
export function hoje(agora = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora)
}

export function boletosIniciais(): BoletoCore[] {
  const base = Date.parse(hoje())
  function boleto(
    conta: string,
    nossoNumero: string,
    pagador: string,
    valorCentavos: number,
    dias: number,
  ): BoletoCore {
    return {
      id: conta + '-' + nossoNumero,
      conta,
      nossoNumero,
      pagador,
      valorCentavos,
      vencimento: new Date(base + dias * 86_400_000).toISOString().slice(0, 10),
      status: 'aberto',
    }
  }
  return [
    boleto('atlas', '000101-2', 'Mercado Vale Azul', 125035, 0),
    boleto('nova-rota', '000102-0', 'Papelaria Lua Nova', 84390, 1),
    boleto('atlas', '000103-9', 'Empório das Brisas', 289900, 3),
    boleto('nova-rota', '000104-7', 'Tecidos Serra Clara', 372048, 5),
  ]
}

/** Formato do arquivo, antes dos padrões: as contas de cliente ficam como no contrato. */
export type SementeCore = z.input<typeof estadoSchema> & { boletos: BoletoCore[] }

/**
 * Semente do parceiro `demo`: três contas de cliente, as contas internas e, para cada lançamento
 * de abertura, uma operação `abertura` com a contrapartida em `interna:demo:abertura` (3.3).
 */
export function semente(agora = new Date()): SementeCore {
  const contas: ContaCore[] = [
    {
      id: 'atlas',
      agencia: '0001',
      numero: '12345-6',
      titular: 'Atlas Comércio de Alimentos Ltda',
      saldo: 24_893_015,
    },
    {
      id: 'nova-rota',
      agencia: '0001',
      numero: '23456-7',
      titular: 'Nova Rota Logística S.A.',
      saldo: 108_241_790,
    },
    {
      id: 'atelie-verde',
      agencia: '0001',
      numero: '34567-8',
      titular: 'Ateliê Verde Design ME',
      saldo: 1_820_460,
    },
  ]
  const data = hoje(agora)
  const efetivadaEm = agora.toISOString()
  const internas = finalidadesInternas.map((finalidade) => novaInterna(PARCEIRO_DEMO, finalidade))
  const abertura = internas.find((conta) => conta.id.endsWith(':abertura'))!
  const operacoes: OperacaoArquivo[] = []
  const lancamentos: LancamentoCore[] = []
  const contrapartidas: LancamentoCore[] = []
  for (const conta of contas) {
    // Ordem cronológica: abertura, recebimento, pagamento.
    const passos = [
      [
        'abertura',
        conta.saldo + 175_000,
        'Crédito',
        'Saldo inicial',
        'Abertura da conta',
        'Administração',
      ],
      ['m2', 345_000, 'Pix', 'Pix recebido', 'Recebimento de vendas', 'Comercial Sol Ltda.'],
      ['m1', -520_000, 'TED', 'TED enviada', 'Pagamento de insumos', 'Fornecedor Alfa Ltda.'],
    ] as const
    let acumulado = 0
    const doCliente = new Map<string, LancamentoCore>()
    for (const [sufixo, valor, canal, tipo, descricao, contraparte] of passos) {
      const operacao = conta.id + '-' + sufixo + '-op'
      operacoes.push({
        id: operacao,
        tipo: 'abertura',
        estornoDe: null,
        dataContabil: data,
        efetivadaEm,
        parceiro: PARCEIRO_DEMO,
        modulo: 'semente',
        ator: 'sistema:semente',
        canal: null,
        requisicao: 'semente',
        pedido: null,
      })
      acumulado += valor
      abertura.saldo -= valor
      doCliente.set(sufixo, {
        id: conta.id + '-' + sufixo,
        conta: conta.id,
        data,
        canal,
        tipo,
        contraparte,
        descricao,
        valor,
        status: 'efetivado',
        operacao,
        saldoApos: acumulado,
        dataContabil: data,
      })
      contrapartidas.push({
        id: conta.id + '-' + sufixo + '-contra',
        conta: abertura.id,
        data,
        canal: 'Crédito',
        tipo: 'Saldo inicial',
        contraparte: conta.titular,
        descricao,
        valor: -valor,
        status: 'efetivado',
        operacao,
        saldoApos: abertura.saldo,
        dataContabil: data,
      })
    }
    // A lista segue a ordem de sempre: m1, m2, abertura.
    lancamentos.push(doCliente.get('m1')!, doCliente.get('m2')!, doCliente.get('abertura')!)
  }
  return {
    contas,
    internas,
    lancamentos: [...lancamentos, ...contrapartidas],
    operacoes,
    boletos: boletosIniciais(),
    configuracoes: [configuracaoInicial(PARCEIRO_DEMO, agora)],
  }
}

/** Parceiros fictícios do QA independente (plano, seção 3.1). Sem empresas nem contas: o QA cria pelas APIs. */
export const PARCEIROS_QA = [
  { id: 'aurora-teste', nome: 'Aurora (teste)', situacao: 'ativo' },
  { id: 'cometa-teste', nome: 'Cometa (teste)', situacao: 'ativo' },
  { id: 'boreal-teste', nome: 'Boreal (teste)', situacao: 'suspenso' },
] as const

/**
 * Operadores do plano (3.2). Não há o que gravar: `operador:` é só o ator do cabeçalho e os
 * `vinculo:` nascem presos a uma conta, que o QA abre no J-04. Fica a lista para conferência.
 */
export const OPERADORES_QA = [
  'operador:qa-ana',
  'vinculo:qa-master-padaria',
  'vinculo:qa-oper-paulo',
  'vinculo:qa-master-oficina',
  'vinculo:qa-oper-olga',
  'vinculo:qa-oper-otto',
] as const

/**
 * Massa de leitura (B-5, decisão 6 de 22/12): contas de cliente que nasceram pela jornada do P136
 * (habilitação, empresa validada, pedido, aprovação, Master, liberação), com lançamentos fictícios em
 * datas espalhadas. Ids fixos: gerar duas vezes dá o mesmo resultado. CNPJ sem dígito verificador válido.
 */
export interface ContaDaMassa {
  parceiro: string
  chave: string
  cnpj: string
  razaoSocial: string
  master: string
  nomeMaster: string
  /** Padrão: a conta é liberada. `false` deixa a conta `em_abertura`, já com o Master vinculado. */
  liberar?: boolean
  /** Padrão: os 24 lançamentos da massa de leitura. Com a lista, um crédito de saldo inicial por valor (centavos). */
  creditos?: readonly number[]
}

export const CONTAS_MASSA_LEITURA: readonly ContaDaMassa[] = [
  {
    parceiro: 'aurora-teste',
    chave: 'aurora-leitura-1',
    cnpj: '11111111000101',
    razaoSocial: 'Padaria Fictícia Aurora Ltda',
    master: 'vinculo:massa-master-aurora-1',
    nomeMaster: 'Marta Fictícia',
  },
  {
    parceiro: 'aurora-teste',
    chave: 'aurora-leitura-2',
    cnpj: '11111111000202',
    razaoSocial: 'Oficina Fictícia Aurora ME',
    master: 'vinculo:massa-master-aurora-2',
    nomeMaster: 'Otávio Fictício',
  },
  {
    parceiro: 'cometa-teste',
    chave: 'cometa-leitura-1',
    cnpj: '22222222000103',
    razaoSocial: 'Mercearia Fictícia Cometa Ltda',
    master: 'vinculo:massa-master-cometa-1',
    nomeMaster: 'Carla Fictícia',
  },
]

/** Lançamentos por conta da massa: mais de 20, para paginar. */
export const LANCAMENTOS_POR_CONTA_MASSA = 24

const DIA_MS = 86_400_000

function passoDaMassa(indice: number) {
  const base = 12_500 + ((indice * 7_919) % 90_000)
  const ciclo = indice % 4
  if (indice === 0)
    return {
      valor: 8_000_000,
      canal: 'Crédito',
      tipo: 'Saldo inicial',
      contraparte: 'Administração',
      descricao: 'Abertura da conta',
    } as const
  if (ciclo === 1)
    return {
      valor: base * 3,
      canal: 'Pix',
      tipo: 'Pix recebido',
      contraparte: 'Cliente Fictício ' + indice,
      descricao: 'Recebimento de vendas',
    } as const
  if (ciclo === 2)
    return {
      valor: -base,
      canal: 'TED',
      tipo: 'TED enviada',
      contraparte: 'Fornecedor Fictício ' + indice,
      descricao: 'Pagamento de insumos',
    } as const
  if (ciclo === 3)
    return {
      valor: base * 2,
      canal: 'Pix',
      tipo: 'Pix recebido',
      contraparte: 'Cliente Fictício ' + indice,
      descricao: 'Recebimento de serviços',
    } as const
  return {
    valor: -Math.round(base / 2),
    canal: 'Pix',
    tipo: 'Pix enviado',
    contraparte: 'Fornecedor Fictício ' + indice,
    descricao: 'Pagamento de despesas',
  } as const
}

/**
 * Massa de TEF, fase 1 (T-M, MASSA 3.3). Papéis das contas `l-xx` e `o-02`, nos parceiros fictícios
 * aurora-teste e cometa-teste (TP-5). Ids fixos (`tef-l-02-conta`...); CNPJ sem dígito verificador válido.
 * - l-02: R$ 1.000,00 (origem) · l-03: zerada (destino) · l-05: R$ 100,00 (origem)
 * - l-09: `em_abertura`, com Master · o-02: ativa no parceiro vizinho (cometa-teste), zerada
 */
export const CONTAS_MASSA_TEF: readonly ContaDaMassa[] = [
  {
    parceiro: 'aurora-teste',
    chave: 'tef-l-02',
    cnpj: '33333333000102',
    razaoSocial: 'Origem Mil Fictícia Aurora Ltda',
    master: 'vinculo:massa-master-tef-l-02',
    nomeMaster: 'Lúcia Fictícia',
    creditos: [100_000],
  },
  {
    parceiro: 'aurora-teste',
    chave: 'tef-l-03',
    cnpj: '33333333000203',
    razaoSocial: 'Destino Zerado Fictício Aurora ME',
    master: 'vinculo:massa-master-tef-l-03',
    nomeMaster: 'Leonardo Fictício',
    creditos: [],
  },
  {
    parceiro: 'aurora-teste',
    chave: 'tef-l-05',
    cnpj: '33333333000305',
    razaoSocial: 'Origem Cem Fictícia Aurora Ltda',
    master: 'vinculo:massa-master-tef-l-05',
    nomeMaster: 'Lara Fictícia',
    creditos: [10_000],
  },
  {
    parceiro: 'aurora-teste',
    chave: 'tef-l-09',
    cnpj: '33333333000409',
    razaoSocial: 'Conta em Abertura Fictícia Aurora Ltda',
    master: 'vinculo:massa-master-tef-l-09',
    nomeMaster: 'Lívia Fictícia',
    liberar: false,
    creditos: [],
  },
  {
    parceiro: 'cometa-teste',
    chave: 'tef-o-02',
    cnpj: '44444444000102',
    razaoSocial: 'Vizinha Ativa Fictícia Cometa Ltda',
    master: 'vinculo:massa-master-tef-o-02',
    nomeMaster: 'Olívia Fictícia',
    creditos: [],
  },
]

/** M-X: agência e número inventados, sem conta no Core (destino que não existe). */
export const CONTA_INEXISTENTE_MX = { agencia: '9999', numero: '99999-9' } as const

/** Aplica a massa de leitura ao estado, pelas mesmas regras da jornada. Não duplica o que já existe. */
export function aplicarMassaLeitura(estado: Estado, agora: Date) {
  aplicarMassa(estado, agora, CONTAS_MASSA_LEITURA)
}

/** Aplica a massa de TEF (fase 1). Não duplica o que já existe. */
export function aplicarMassaTef(estado: Estado, agora: Date) {
  aplicarMassa(estado, agora, CONTAS_MASSA_TEF)
}

function aplicarMassa(estado: Estado, agora: Date, itens: readonly ContaDaMassa[]) {
  const contexto = (rota: string, chave: string): Contexto => ({
    ator: 'sistema:semente',
    requisicao: 'semente-leitura-' + chave,
    rota,
    motivo: 'Massa fictícia de leitura',
  })
  const trilhar = (cenario: Cenario, efeito: Efeito<unknown>) => {
    if (!efeito.acao) return
    estado.trilha.push({
      seq: estado.trilha.length + 1,
      quando: cenario.instante.toISOString(),
      parceiro: cenario.parceiro,
      acao: efeito.acao,
      ator: cenario.contexto.ator,
      canal: null,
      requisicao: cenario.contexto.requisicao,
      motivo: cenario.contexto.motivo ?? null,
      operacao: null,
      antes: efeito.antes ?? null,
      depois: efeito.depois ?? null,
    })
  }
  for (const item of itens) {
    const cenario = (rota: string): Cenario => ({
      parceiro: item.parceiro,
      contexto: contexto(rota, item.chave),
      estado,
      instante: agora,
    })
    const idEmpresa = item.chave + '-empresa'
    const idPedido = item.chave + '-pedido'
    const idConta = item.chave + '-conta'
    if (estado.contas.some((conta) => conta.id === idConta)) continue
    const trilhaInicial = estado.trilha.length
    const renomeados: [string, string][] = []
    let c = cenario('admin.parceiro.habilitar')
    trilhar(c, efeitoHabilitarParceiro(c, 'Massa fictícia de leitura'))
    c = cenario('admin.empresa.cadastrar')
    trilhar(
      c,
      efeitoCadastrarEmpresa(c, {
        cnpj: item.cnpj,
        razaoSocial: item.razaoSocial,
        responsavel: item.nomeMaster,
        endereco: 'Rua Fictícia, 100',
      }),
    )
    const empresa = estado.empresas.find(
      (e) => e.parceiro === item.parceiro && e.cnpj === item.cnpj,
    )!
    renomeados.push([empresa.id, idEmpresa])
    empresa.id = idEmpresa
    c = cenario('admin.empresa.verificar')
    trilhar(
      c,
      efeitoVerificarEmpresa(c, idEmpresa, { resultado: 'validada', motivo: 'Validação fictícia' }),
    )
    c = cenario('admin.empresa.abrir-conta')
    trilhar(c, efeitoAbrirConta(c, idEmpresa))
    const pedido = estado.pedidosAbertura.find((p) => p.empresa === idEmpresa)!
    renomeados.push([pedido.id, idPedido])
    pedido.id = idPedido
    c = cenario('admin.pedido.aprovar')
    trilhar(c, efeitoAprovarAbertura(c, idPedido, { motivo: 'Documentos conferidos' }))
    const conta = estado.contas.find((x) => x.id === pedido.conta)!
    renomeados.push([conta.id, idConta])
    conta.id = idConta
    pedido.conta = idConta
    c = cenario('admin.conta.master')
    trilhar(c, efeitoVincularMaster(c, idConta, { pessoa: item.master, nome: item.nomeMaster }))
    const vinculo = estado.vinculosMaster.find((v) => v.conta === idConta)!
    renomeados.push([vinculo.id, item.chave + '-master'])
    vinculo.id = item.chave + '-master'
    if (item.liberar !== false) {
      c = cenario('admin.conta.liberar')
      trilhar(c, efeitoLiberarConta(c, idConta, { motivo: 'Poderes do Master conferidos' }))
    }

    // A trilha guarda os ids sorteados pelas regras: troca pelos ids fixos, para a semente ser repetível.
    for (let k = trilhaInicial; k < estado.trilha.length; k++) {
      let texto = JSON.stringify(estado.trilha[k])
      for (const [de, para] of renomeados) texto = texto.replaceAll(de, para)
      estado.trilha[k] = JSON.parse(texto)
    }

    // Lançamentos do mais antigo ao mais novo, um a cada três dias, o último há três dias.
    const abertura = buscarInterna(estado, item.parceiro, 'abertura')
    const total = item.creditos?.length ?? LANCAMENTOS_POR_CONTA_MASSA
    for (let i = 0; i < total; i++) {
      const passo = item.creditos
        ? ({
            valor: item.creditos[i]!,
            canal: 'Crédito',
            tipo: 'Saldo inicial',
            contraparte: 'Administração',
            descricao: 'Abertura da conta',
          } as const)
        : passoDaMassa(i)
      const dias = (LANCAMENTOS_POR_CONTA_MASSA - i) * 3
      const instante = new Date(Date.parse(hoje(agora) + 'T15:00:00Z') - dias * DIA_MS)
      const id = idConta + '-op-' + String(i + 1).padStart(2, '0')
      const operacao = efetivar(estado, {
        parceiro: item.parceiro,
        tipo: 'abertura',
        modulo: 'semente',
        ator: 'sistema:semente',
        requisicao: 'semente-leitura-' + item.chave,
        pedido: null,
        agora: instante,
        id,
        partidas: [
          {
            conta,
            valor: passo.valor,
            canal: passo.canal,
            tipo: passo.tipo,
            contraparte: passo.contraparte,
            descricao: passo.descricao,
          },
          {
            conta: abertura,
            valor: -passo.valor,
            canal: 'Crédito',
            tipo: 'Saldo inicial',
            contraparte: conta.titular,
            descricao: passo.descricao,
          },
        ],
      })
      for (const lancamento of operacao.lancamentos)
        lancamento.id = id + (lancamento.conta === idConta ? '-cliente' : '-contra')
    }
  }
}

export type OpcoesSemente = {
  /** Inclui os parceiros do QA. Padrão: variável `CORE_SEMENTE_QA=1` (só a esteira de homologação liga). */
  massaQa?: boolean
  /** Inclui as contas de leitura (B-5), com os parceiros do QA. Padrão: `CORE_SEMENTE_LEITURA=1`. */
  massaLeitura?: boolean
  /** Inclui a massa de TEF, fase 1 (T-M). Padrão: acompanha a massa de leitura. */
  massaTef?: boolean
  /** Inclui a massa de cobrança (COB-M1). Padrão: acompanha a massa de leitura. */
  massaCobranca?: boolean
}

/** A semente já no formato do estado (com os padrões e a `versao` das contas). */
export function estadoDaSemente(agora = new Date(), opcoes: OpcoesSemente = {}) {
  const base = semente(agora)
  const massaLeitura = opcoes.massaLeitura ?? process.env.CORE_SEMENTE_LEITURA === '1'
  const massaTef = opcoes.massaTef ?? massaLeitura
  const massaCobranca = opcoes.massaCobranca ?? massaLeitura
  if (
    massaLeitura ||
    massaTef ||
    massaCobranca ||
    (opcoes.massaQa ?? process.env.CORE_SEMENTE_QA === '1')
  ) {
    base.parceiros = [
      { id: PARCEIRO_DEMO, nome: 'Demonstração', situacao: 'ativo' },
      ...PARCEIROS_QA,
    ]
    base.configuracoes = [
      ...(base.configuracoes ?? []),
      ...PARCEIROS_QA.map((p) => configuracaoInicial(p.id, agora)),
    ]
    base.internas = [
      ...(base.internas ?? []),
      ...PARCEIROS_QA.flatMap((p) => finalidadesInternas.map((f) => novaInterna(p.id, f))),
    ]
  }
  const estado = estadoSchema.parse(base)
  if (massaLeitura) aplicarMassaLeitura(estado, agora)
  if (massaTef) aplicarMassaTef(estado, agora)
  if (massaCobranca) aplicarMassaCobranca(estado, agora)
  return completar(estado)
}
