import { listaContasSchema, type ContaBancaria } from '@ib/contratos/contas'
import { favorecidoSchema, type Favorecido } from '@ib/contratos/favorecidos'
import {
  lancamentoSchema,
  paginaLancamentosSchema,
  type Lancamento,
} from '@ib/contratos/lancamentos'
import { pixChaveSchema, type PixChave } from '@ib/contratos/pix'
import {
  resultadoTransferenciaSchema,
  type EntradaTransferencia,
  type ResultadoTransferencia,
} from '@ib/contratos/transferencias'

/**
 * Modo demonstração: o mesmo que o BFF devolve, mas com dados fictícios gerados aqui, sem rede.
 * O saldo e os lançamentos ficam em memória e mudam quando o usuário envia um Pix ou uma
 * transferência; somem ao fechar o app. Tudo passa pelos schemas de `@ib/contratos`.
 */

const diasDeHistorico = 60
const fuso = '-03:00'

interface Cadastro {
  id: string
  agencia: string
  conta: string
  razaoSocial: string
  cnpj: string
  categoria: string
  /** Saldo inicial em centavos. */
  saldo: number
  /** Escala dos valores dos lançamentos: contas maiores movimentam mais. */
  fator: number
}

// Mesmas contas e CNPJs do BFF de demonstração, para as duas fontes se parecerem.
const cadastros: readonly Cadastro[] = [
  {
    id: 'atlas',
    agencia: '0001',
    conta: '12345-6',
    razaoSocial: 'Atlas Comércio de Alimentos Ltda',
    cnpj: '11.222.333/0001-81',
    categoria: 'Conta PJ Empresarial',
    saldo: 24_893_015,
    fator: 1,
  },
  {
    id: 'nova-rota',
    agencia: '0001',
    conta: '23456-7',
    razaoSocial: 'Nova Rota Logística S.A.',
    cnpj: '44.555.666/0001-81',
    categoria: 'Conta PJ Premium',
    saldo: 108_241_790,
    fator: 4.3,
  },
  {
    id: 'atelie-verde',
    agencia: '0001',
    conta: '34567-8',
    razaoSocial: 'Ateliê Verde Design ME',
    cnpj: '77.888.999/0001-81',
    categoria: 'Conta PJ Essencial',
    saldo: 1_820_460,
    fator: 0.1,
  },
]

type Canal = Lancamento['canal']
interface Modelo {
  canal: Canal
  tipo: string
  contrapartes: readonly string[]
  /** Menor e maior valor em reais, para a conta Atlas. */
  faixa: readonly [number, number]
  entrada: boolean
  /** Quantas vezes o modelo entra no sorteio, em relação aos outros. */
  peso: number
}

const modelos: readonly Modelo[] = [
  {
    canal: 'Pix',
    tipo: 'Pix recebido',
    contrapartes: [
      'Comercial Sol Ltda.',
      'Estúdio Nuvem',
      'Lucas Vale',
      'Marina Duarte',
      'Oficina do Lago',
      'Padaria Trigo Bom',
    ],
    faixa: [90, 4800],
    entrada: true,
    peso: 5,
  },
  {
    canal: 'Cobrança',
    tipo: 'Boleto recebido',
    contrapartes: [
      'Mercado Bom Preço Ltda.',
      'Restaurante Sabor da Serra',
      'Distribuidora Planalto',
      'Hotel Vista Verde',
    ],
    faixa: [350, 9200],
    entrada: true,
    peso: 3,
  },
  {
    canal: 'TED',
    tipo: 'TED recebida',
    contrapartes: ['Distribuidora Planalto', 'Grupo Ipê Alimentos'],
    faixa: [1500, 14000],
    entrada: true,
    peso: 1,
  },
  {
    canal: 'Crédito',
    tipo: 'Crédito de vendas no cartão',
    contrapartes: ['Maquininha Ponto Certo'],
    faixa: [600, 6500],
    entrada: true,
    peso: 2,
  },
  {
    canal: 'Pix',
    tipo: 'Pix enviado',
    contrapartes: [
      'Fornecedor Alfa Ltda.',
      'Gráfica Horizonte',
      'Marina Duarte',
      'Oficina do Lago',
      'Transportes Rota Sul',
      'Lucas Vale',
    ],
    faixa: [60, 3400],
    entrada: false,
    peso: 5,
  },
  {
    canal: 'Boleto',
    tipo: 'Pagamento de boleto',
    contrapartes: [
      'Fornecedor Alfa Ltda.',
      'Embalagens Pinheiro',
      'Contabilidade Ábaco',
      'Imobiliária Cedro',
    ],
    faixa: [180, 5200],
    entrada: false,
    peso: 3,
  },
  {
    canal: 'Convênio',
    tipo: 'Pagamento de convênio',
    contrapartes: ['Companhia de Energia Aurora', 'Água Serra Azul', 'Fibra Azul Telecom'],
    faixa: [160, 1300],
    entrada: false,
    peso: 1,
  },
  {
    canal: 'TED',
    tipo: 'TED enviada',
    contrapartes: ['Fornecedor Alfa Ltda.', 'Embalagens Pinheiro'],
    faixa: [900, 7800],
    entrada: false,
    peso: 1,
  },
  {
    canal: 'Cartão',
    tipo: 'Compra no débito',
    contrapartes: ['Posto Rota 12', 'Papelaria Central', 'Mercado Bom Preço Ltda.'],
    faixa: [18, 640],
    entrada: false,
    peso: 2,
  },
]
const sorteados = modelos.flatMap((modelo) => Array.from({ length: modelo.peso }, () => modelo))

const contatos: readonly Favorecido[] = [
  {
    id: 'contato-marina',
    nome: 'Marina Duarte',
    documento: '529.982.247-25',
    banco: '001',
    agencia: '0420',
    conta: '51234-5',
    tipoConta: 'corrente',
    apelido: 'Marina',
  },
  {
    id: 'contato-nova-rota',
    nome: 'Nova Rota Logística S.A.',
    documento: '44.555.666/0001-81',
    banco: '999',
    agencia: '0001',
    conta: '23456-7',
    tipoConta: 'corrente',
    apelido: 'Nova Rota',
  },
  {
    id: 'contato-atelie-verde',
    nome: 'Ateliê Verde Design ME',
    documento: '77.888.999/0001-81',
    banco: '999',
    agencia: '0001',
    conta: '34567-8',
    tipoConta: 'corrente',
    apelido: 'Ateliê Verde',
  },
  {
    id: 'contato-estudio-nuvem',
    nome: 'Estúdio Nuvem',
    documento: '12.345.678/0001-95',
    banco: '260',
    agencia: '0001',
    conta: '8765432-1',
    tipoConta: 'pagamento',
  },
  {
    id: 'contato-lucas',
    nome: 'Lucas Vale',
    documento: '111.444.777-35',
    banco: '077',
    agencia: '1234',
    conta: '90817-6',
    tipoConta: 'poupanca',
  },
  {
    id: 'contato-oficina-do-lago',
    nome: 'Oficina do Lago',
    documento: '22.233.344/0001-83',
    banco: '756',
    agencia: '3021',
    conta: '44556-0',
    tipoConta: 'corrente',
  },
]

// Data e hora de São Paulo (a mesma data de `hoje()` em pix/regras.ts). O Brasil não tem horário de
// verão desde 2019, então o fuso é sempre -03:00 e a conta dispensa o `Intl`.
function agoraLocal(momento: Date) {
  const iso = new Date(momento.getTime() - 3 * 3_600_000).toISOString()
  return { data: iso.slice(0, 10), hora: iso.slice(11, 19) }
}
function deslocar(data: string, dias: number) {
  const d = new Date(data + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}
const diaDaSemana = (data: string) => new Date(data + 'T12:00:00Z').getUTCDay()
const doisDigitos = (n: number) => String(n).padStart(2, '0')
const reais = (valor: number) => Math.round(valor * 100) / 100

// Sorteio com semente: a mesma conta gera sempre os mesmos lançamentos no mesmo dia.
function semente(texto: string) {
  let h = 2166136261
  for (const letra of texto) h = Math.imul(h ^ letra.charCodeAt(0), 16777619)
  return h >>> 0
}
function sorteio(inicial: number) {
  let a = inicial
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Rascunho = Omit<Lancamento, 'id'>

function gerarLancamentos(cadastro: Cadastro, agora: ReturnType<typeof agoraLocal>): Lancamento[] {
  const sortear = sorteio(semente(cadastro.id))
  const escolher = <T>(lista: readonly T[]) => lista[Math.floor(sortear() * lista.length)]
  const horaAtual = Number(agora.hora.slice(0, 2))
  const rascunhos: Rascunho[] = []
  const incluir = (data: string, hora: number, r: Omit<Rascunho, 'data'>) => {
    const minuto = Math.floor(sortear() * 60)
    rascunhos.push({ ...r, data: `${data}T${doisDigitos(hora)}:${doisDigitos(minuto)}:00${fuso}` })
  }
  for (let atras = 0; atras < diasDeHistorico; atras++) {
    const data = deslocar(agora.data, -atras)
    const fimDeSemana = [0, 6].includes(diaDaSemana(data))
    const quantidade = fimDeSemana ? Math.floor(sortear() * 2) : 1 + Math.floor(sortear() * 3)
    for (let i = 0; i < quantidade; i++) {
      const modelo = escolher(sorteados)
      const [menor, maior] = modelo.faixa
      // O quadrado do sorteio favorece valores menores, como numa conta de verdade.
      const valor = Math.max(
        0.01,
        reais((menor + (maior - menor) * sortear() ** 2) * cadastro.fator),
      )
      const hora = Math.min(8 + Math.floor(sortear() * 11), atras === 0 ? horaAtual : 23)
      incluir(data, hora, {
        canal: modelo.canal,
        tipo: modelo.tipo,
        contraparte: escolher(modelo.contrapartes),
        valor: modelo.entrada ? valor : -valor,
        status: 'efetivado',
      })
    }
    if (atras % 30 === 12)
      incluir(data, 6, {
        canal: 'Tarifa',
        tipo: 'Tarifa de manutenção',
        contraparte: 'Conta PJ',
        valor: -35.5,
        status: 'efetivado',
      })
  }
  // Pix recebidos e enviados espalhados pelos 60 dias, com picos e dias parados, para as duas linhas
  // do fluxo de caixa terem forma (e não ficarem retas na base). Vem depois do sorteio acima para
  // não mudar os lançamentos que já existiam.
  const pix = modelos.filter((m) => m.canal === 'Pix')
  for (let atras = 0; atras < diasDeHistorico; atras++) {
    const data = deslocar(agora.data, -atras)
    // Ondas defasadas: as entradas e as saídas sobem e descem em ritmos diferentes.
    const onda = (periodo: number, fase: number) =>
      0.5 + 0.5 * Math.sin((2 * Math.PI * (atras + fase)) / periodo)
    for (const modelo of pix) {
      const chance = modelo.entrada ? 0.25 + 0.65 * onda(17, 3) : 0.25 + 0.65 * onda(11, 8)
      if (sortear() > chance) continue
      const [menor, maior] = modelo.faixa
      const valor = Math.max(
        0.01,
        reais((menor + (maior - menor) * sortear() ** 2 * (0.4 + onda(23, 5))) * cadastro.fator),
      )
      // Hoje só até a hora anterior à atual, para nenhum Pix cair no futuro (os minutos são sorteados).
      if (atras === 0 && horaAtual === 0) continue
      const hora = Math.min(8 + Math.floor(sortear() * 11), atras === 0 ? horaAtual - 1 : 23)
      incluir(data, hora, {
        canal: 'Pix',
        tipo: modelo.tipo,
        contraparte: escolher(modelo.contrapartes),
        valor: modelo.entrada ? valor : -valor,
        status: 'efetivado',
      })
    }
  }
  const outra = cadastros.find((c) => c.id !== cadastro.id) ?? cadastro
  incluir(deslocar(agora.data, -9), 10, {
    canal: 'TEF',
    tipo: 'Transferência enviada',
    contraparte: outra.razaoSocial,
    valor: -reais(15000 * cadastro.fator),
    status: 'efetivado',
  })
  incluir(deslocar(agora.data, -6), 15, {
    canal: 'Boleto',
    tipo: 'Pagamento de boleto',
    contraparte: 'Embalagens Pinheiro',
    valor: -reais(1840 * cadastro.fator),
    status: 'cancelado',
  })
  // Agendamentos: entram na aba Agendados e não mexem no saldo.
  const agendados: [number, Omit<Rascunho, 'data'>][] = [
    [
      1,
      {
        canal: 'Boleto',
        tipo: 'Pagamento de boleto',
        contraparte: 'Imobiliária Cedro',
        valor: -4200,
        status: 'futuro',
      },
    ],
    [
      3,
      {
        canal: 'Pix',
        tipo: 'Pix agendado',
        contraparte: 'Lucas Vale',
        valor: -850,
        status: 'futuro',
      },
    ],
    [
      5,
      {
        canal: 'Convênio',
        tipo: 'Pagamento de convênio',
        contraparte: 'Companhia de Energia Aurora',
        valor: -690.4,
        status: 'futuro',
      },
    ],
    [
      8,
      {
        canal: 'TED',
        tipo: 'TED agendada',
        contraparte: 'Fornecedor Alfa Ltda.',
        valor: -3150,
        status: 'futuro',
      },
    ],
    [
      12,
      {
        canal: 'Pix',
        tipo: 'Pix agendado',
        contraparte: 'Marina Duarte',
        valor: -1200,
        status: 'futuro',
      },
    ],
  ]
  for (const [adiante, r] of agendados)
    incluir(deslocar(agora.data, adiante), 9, { ...r, valor: reais(r.valor * cadastro.fator) })
  // Os números seguem a ordem do tempo (o mais antigo é o 001); a lista sai do mais novo ao mais antigo.
  return rascunhos
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0))
    .map((r, i) =>
      lancamentoSchema.parse({ ...r, id: `${cadastro.id}-${String(i + 1).padStart(3, '0')}` }),
    )
    .reverse()
}

function chavesPix(cadastro: Cadastro): PixChave[] {
  const criadaEm = '2025-03-10T12:00:00.000Z'
  return [
    { id: `${cadastro.id}-chave-cnpj`, tipo: 'cnpj', valor: cadastro.cnpj },
    { id: `${cadastro.id}-chave-email`, tipo: 'email', valor: `${cadastro.id}@example.com` },
    { id: `${cadastro.id}-chave-celular`, tipo: 'celular', valor: '(11) 90000-0000' },
  ].map((chave) => pixChaveSchema.parse({ ...chave, criadaEm, status: 'ativa' }))
}

interface ContaDemo {
  cadastro: Cadastro
  centavos: number
  lancamentos: Lancamento[]
}

const maisNovoPrimeiro = (a: Lancamento, b: Lancamento) =>
  a.data < b.data ? 1 : a.data > b.data ? -1 : 0

/** Cria um mundo de demonstração. Os testes usam um relógio fixo; o app usa `demo()`. */
export function criarDemo(relogio: () => Date = () => new Date()) {
  const inicio = agoraLocal(relogio())
  const estado = new Map<string, ContaDemo>(
    cadastros.map((cadastro) => [
      cadastro.id,
      { cadastro, centavos: cadastro.saldo, lancamentos: gerarLancamentos(cadastro, inicio) },
    ]),
  )
  const obter = (id: string) => {
    const conta = estado.get(id)
    if (!conta) throw new Error('Conta não encontrada.')
    return conta
  }
  const visao = ({ cadastro, centavos }: ContaDemo): ContaBancaria => ({
    id: cadastro.id,
    agencia: cadastro.agencia,
    conta: cadastro.conta,
    razaoSocial: cadastro.razaoSocial,
    cnpj: cadastro.cnpj,
    categoria: cadastro.categoria,
    saldo: centavos / 100,
  })
  const registrar = (conta: ContaDemo, lancamento: Lancamento) => {
    conta.lancamentos = [lancamentoSchema.parse(lancamento), ...conta.lancamentos].sort(
      maisNovoPrimeiro,
    )
  }
  const agora = () => {
    const { data, hora } = agoraLocal(relogio())
    return { dia: data, instante: `${data}T${hora}${fuso}` }
  }

  function listarContas() {
    return listaContasSchema.parse({ itens: [...estado.values()].map(visao) }).itens
  }
  return {
    contatos: contatos.map((contato) => favorecidoSchema.parse(contato)),
    chavesPix: (conta: string) => chavesPix(obter(conta).cadastro),
    listarContas,
    entrar() {
      const [conta] = listarContas()
      if (!conta) throw new Error('Nenhuma conta disponível.')
      return conta
    },
    /** Com `resumo`, só os cinco últimos lançamentos efetivados, como na tela Início. */
    movimentos(conta: string, resumo = false) {
      const { lancamentos } = obter(conta)
      const efetivados = lancamentos.filter((l) => l.status === 'efetivado')
      let entradas = 0
      let saidas = 0
      for (const { valor } of efetivados) {
        const centavos = Math.round(valor * 100)
        if (centavos > 0) entradas += centavos
        else saidas -= centavos
      }
      const itens = resumo ? efetivados.slice(0, 5) : lancamentos
      return paginaLancamentosSchema.parse({
        itens,
        total: lancamentos.length,
        pagina: 1,
        tamanho: Math.max(1, itens.length),
        entradas: entradas / 100,
        saidas: saidas / 100,
      }).itens
    },
    /**
     * Envia um Pix: debita o saldo, grava o lançamento e devolve os dois. Com data futura,
     * só agenda. O mesmo `id` nunca debita duas vezes, como num pedido repetido.
     */
    enviarPix(conta: string, nome: string, valor: number, data: string, id: string) {
      const origem = obter(conta)
      const feito = origem.lancamentos.find((l) => l.id === id)
      if (feito) return { saldo: origem.centavos / 100, lancamento: feito }
      const centavos = Math.round(valor * 100)
      if (!(centavos > 0)) throw new Error('Informe um valor positivo.')
      const { dia, instante } = agora()
      const agendado = data > dia
      if (!agendado && centavos > origem.centavos) throw new Error('Saldo insuficiente.')
      const lancamento = lancamentoSchema.parse({
        id,
        data: agendado ? `${data}T09:00:00${fuso}` : instante,
        canal: 'Pix',
        tipo: agendado ? 'Pix agendado' : 'Pix enviado',
        contraparte: nome,
        valor: -centavos / 100,
        status: agendado ? 'futuro' : 'efetivado',
      })
      if (!agendado) origem.centavos -= centavos
      registrar(origem, lancamento)
      return { saldo: origem.centavos / 100, lancamento }
    },
    /** TEF e TED entre as contas da demonstração: debita a origem e credita o destino. */
    transferir(pedido: EntradaTransferencia): ResultadoTransferencia {
      const origem = obter(pedido.conta)
      const feito = origem.lancamentos.find((l) => l.id === pedido.id)
      if (feito)
        return resultadoTransferenciaSchema.parse({ tipo: 'registrada', lancamento: feito })
      const destino = pedido.destinoContaId ? estado.get(pedido.destinoContaId) : undefined
      if (!destino || destino === origem) throw new Error('Conta de destino não encontrada.')
      const centavos = Math.round(pedido.valor * 100)
      const { dia, instante } = agora()
      const agendada = pedido.agendada || pedido.data.slice(0, 10) > dia
      if (!agendada && centavos > origem.centavos) throw new Error('Saldo insuficiente.')
      const lancamento = lancamentoSchema.parse({
        id: pedido.id,
        data: agendada ? `${pedido.data.slice(0, 10)}T09:00:00${fuso}` : instante,
        canal: pedido.canal,
        tipo: agendada ? 'Transferência agendada' : 'Transferência enviada',
        contraparte: destino.cadastro.razaoSocial,
        valor: -centavos / 100,
        status: agendada ? 'futuro' : 'efetivado',
      })
      registrar(origem, lancamento)
      if (!agendada) {
        origem.centavos -= centavos
        destino.centavos += centavos
        registrar(destino, {
          id: pedido.id + '-recebida',
          data: instante,
          canal: pedido.canal,
          tipo: 'Transferência recebida',
          contraparte: origem.cadastro.razaoSocial,
          valor: centavos / 100,
          status: 'efetivado',
        })
      }
      return resultadoTransferenciaSchema.parse({ tipo: 'registrada', lancamento })
    },
  }
}
export type Demo = ReturnType<typeof criarDemo>

let compartilhado: Demo | undefined
/** O mundo único do app: criado na primeira vez que alguém pede dados e mantido até fechar o app. */
export function demo() {
  return (compartilhado ??= criarDemo())
}

/** Mesma interface do cliente do BFF (`criarCliente` em bff.ts). */
export const clienteDemo = {
  async entrar() {
    return demo().entrar()
  },
  async movimentos(conta: string, resumo = false) {
    return demo().movimentos(conta, resumo)
  },
}
