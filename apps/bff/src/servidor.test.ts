import { once } from 'node:events'
import { createServer, type Server } from 'node:http'
import { afterEach, expect, it } from 'vitest'
import type { LancamentoCore } from '@ib/contratos/core-contas'
import { clienteHttp, type ClienteCore } from './clienteCore.ts'
import { criarServidor } from './servidor.ts'
import { centavos } from './transferencia.ts'

const servidores: Server[] = []
async function ouvir(servidor: Server) {
  servidores.push(servidor)
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível')
  return 'http://127.0.0.1:' + endereco.port
}

afterEach(async () => {
  await Promise.all(
    servidores.splice(0).map(
      (servidor) =>
        new Promise<void>((resolve) => {
          servidor.close(() => resolve())
          servidor.closeAllConnections()
        }),
    ),
  )
})

const pedido = {
  id: 'pedido-1',
  canal: 'TEF',
  valor: 12.34,
  agendada: false,
  data: '2026-12-15',
  finalidade: 'Serviços',
  destinoContaId: 'nova-rota',
  destino: {
    nome: 'Nova Rota',
    documento: '44.555.666/0001-81',
    banco: '999',
    agencia: '0001',
    conta: '23456-7',
    tipoConta: 'corrente',
  },
}

function falso(): ClienteCore {
  const itens: LancamentoCore[] = []
  return {
    async conta(id) {
      return {
        id,
        agencia: '0001',
        numero: id === 'nova-rota' ? '23456-7' : '12345-6',
        titular: id,
        saldo: 1234,
      }
    },
    async lancamentos(id) {
      return itens.filter((item) => item.conta === id)
    },
    async transferir(entrada) {
      const id = 'comprovante-' + entrada.idempotencia
      const base = {
        data: pedido.data,
        descricao: entrada.descricao,
        origem: { modulo: 'transferencias', id },
        canal: 'TEF',
        status: 'efetivado',
      } as const
      itens.push(
        {
          ...base,
          id: 'debito-' + id,
          conta: entrada.origem,
          tipo: 'TEF enviada',
          contraparte: entrada.destino,
          valor: -entrada.valorCentavos,
        },
        {
          ...base,
          id: 'credito-' + id,
          conta: entrada.destino,
          tipo: 'TEF recebida',
          contraparte: entrada.origem,
          valor: entrada.valorCentavos,
        },
      )
      return { id, transferencia: entrada }
    },
  }
}

async function iniciar(core = falso()) {
  const base = await ouvir(criarServidor(core))
  return async (rota: string, corpo?: unknown, sessao = 'usuario-demo') => {
    const resposta = await fetch(base + '/api/contas' + rota, {
      method: corpo === undefined ? 'GET' : 'POST',
      headers: { ...(sessao && { 'X-Sessao': sessao }), 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    })
    return { status: resposta.status, dados: (await resposta.json()) as unknown }
  }
}

it('converte centavos sem aceitar frações de centavo', () => {
  expect(centavos(12.34)).toBe(1234)
  expect(centavos(0.29)).toBe(29)
  expect(() => centavos(1.005)).toThrow()
})

it('lista somente as contas da sessão e traz conta e saldo em reais', async () => {
  const consultar = await iniciar()
  const atlas = { id: 'atlas', saldo: 12.34, conta: '12345-6' }
  expect((await consultar('', undefined, 'usuario-atlas')).dados).toMatchObject({ itens: [atlas] })
  expect((await consultar('/atlas')).dados).toMatchObject(atlas)
  expect((await consultar('/atlas/saldo')).dados).toEqual({ saldo: 12.34 })
})

it('nega sessão ausente, desconhecida, leitura e movimentação de outra conta', async () => {
  const consultar = await iniciar()
  for (const sessao of ['', 'desconhecida', 'constructor'])
    expect((await consultar('', undefined, sessao)).status).toBe(401)
  expect((await consultar('/nova-rota/saldo', undefined, 'usuario-atlas')).status).toBe(403)
  expect((await consultar('/nova-rota/transferencias', pedido, 'usuario-atlas')).status).toBe(403)
  expect((await consultar('/atlas/transferencias', pedido, 'usuario-atlas')).status).toBe(403)
})

it('retorna 501 para recursos fora do escopo', async () => {
  const consultar = await iniciar()
  expect(await consultar('/atlas/pix/chaves')).toEqual({
    status: 501,
    dados: { erro: 'nao_implementado' },
  })
  expect((await consultar('/atlas/transferencias', { ...pedido, canal: 'TED' })).status).toBe(501)
})

it('registra TEF nas duas contas e preserva o id do débito no detalhe', async () => {
  const consultar = await iniciar()
  const debito = { id: 'debito-comprovante-pedido-1', valor: -12.34 }
  const resultado = await consultar('/atlas/transferencias', pedido)
  expect(resultado).toMatchObject({
    status: 200,
    dados: { tipo: 'registrada', lancamento: debito },
  })
  expect((await consultar('/atlas/lancamentos/' + debito.id)).dados).toMatchObject(debito)
  expect((await consultar('/nova-rota/lancamentos/' + debito.id)).status).toBe(404)
  expect((await consultar('/nova-rota/lancamentos')).dados).toMatchObject({
    entradas: 12.34,
    itens: [{ valor: 12.34 }],
  })
  await consultar('/atlas/transferencias', { ...pedido, id: 'pedido-2', valor: 0.29 })
  expect(
    (await consultar('/atlas/lancamentos?movimento=saidas&pagina=1&tamanho=1')).dados,
  ).toMatchObject({ itens: [debito], saidas: 12.63, total: 2 })
  expect((await consultar('/atlas/lancamentos?canal=Pix')).dados).toMatchObject({ total: 0 })
})

it('rejeita filtros, corpo e destino inconsistentes antes de movimentar', async () => {
  const consultar = await iniciar()
  expect((await consultar('/atlas/lancamentos?tamanho=101')).status).toBe(400)
  for (const alteracao of [
    { conta: 'nova-rota' },
    { valor: 1.001 },
    { destinoContaId: 'atelie-verde' },
    { finalidade: 'a'.repeat(17000) },
  ]) {
    expect((await consultar('/atlas/transferencias', { ...pedido, ...alteracao })).status).toBe(400)
  }
  expect((await consultar('/atlas/lancamentos')).dados).toMatchObject({ total: 0 })
})

it.each([
  ['saldo_insuficiente', 422, 'limite', 'Saldo insuficiente.'],
  ['conta_inexistente', 404, 'nao-encontrado', 'Conta não encontrada.'],
  ['erro_interno', 502, 'indisponivel', 'O serviço está indisponível no momento.'],
] as const)('traduz %s sem expor a mensagem do core', async (erro, status, codigo, mensagem) => {
  const base = await ouvir(
    createServer((_req, res) => {
      res.writeHead(status).end(JSON.stringify({ erro, mensagem: 'detalhes internos' }))
    }),
  )
  const consultar = await iniciar(clienteHttp(base))
  expect(await consultar('/atlas/saldo')).toEqual({ status, dados: { erro: codigo, mensagem } })
})

it('não repassa resposta inválida do core', async () => {
  const base = await ouvir(createServer((_req, res) => res.end('{"saldo":0.55}')))
  const consultar = await iniciar(clienteHttp(base))
  expect((await consultar('/atlas/saldo')).status).toBe(502)
})
