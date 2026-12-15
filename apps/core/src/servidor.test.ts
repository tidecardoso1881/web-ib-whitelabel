import { once } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { boletoCoreSchema } from '@ib/contratos/core-boletos'
import { semente } from './semente.ts'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import {
  contaCoreSchema,
  lancamentoCoreSchema,
  comprovanteCoreSchema,
} from '@ib/contratos/core-contas'
import { repositorioLocal } from './repositorio.ts'
import { criarServidor } from './servidor.ts'

let pasta: string
let base: string
let servidor: ReturnType<typeof criarServidor>
async function iniciar() {
  servidor = criarServidor(repositorioLocal(pasta))
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
  base = 'http://127.0.0.1:' + endereco.port + '/core'
}
async function parar() {
  servidor.close()
  await once(servidor, 'close')
}
beforeEach(async () => {
  const raiz = join(import.meta.dirname, '../.dados')
  await mkdir(raiz, { recursive: true })
  pasta = await mkdtemp(join(raiz, 'teste-'))
  await iniciar()
})
afterEach(async () => {
  await parar()
  await rm(pasta, { recursive: true, force: true })
})
async function enviar(rota: string, entrada?: unknown, status = 200) {
  const resposta = await fetch(
    base + rota,
    entrada === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entrada),
        },
  )
  expect(resposta.status).toBe(status)
  const dados: unknown = await resposta.json()
  if (status >= 400)
    expect(dados).toMatchObject({ erro: expect.any(String), mensagem: expect.any(String) })
  return dados
}
const transferencia = {
  origem: 'atlas',
  destino: 'nova-rota',
  valorCentavos: 12345,
  descricao: 'Entrega de alimentos',
  idempotencia: 'pedido-1',
}
const ajuste = { conta: 'atlas', tipo: 'credito', valorCentavos: 150, motivo: 'Correção de saldo' }
async function saldo(id = 'atlas') {
  return contaCoreSchema.parse(await enviar('/contas/' + id)).saldo
}
async function extrato(id = 'atlas', filtro = '') {
  return lancamentoCoreSchema.array().parse(await enviar('/contas/' + id + '/lancamentos' + filtro))
}

const abertos = async () =>
  boletoCoreSchema.array().parse(await enviar('/admin/boletos?status=aberto'))

test('compensa uma vez mesmo com pedidos simultâneos e após reiniciar o core', async () => {
  const lista = await abertos()
  expect(lista).toHaveLength(4)
  expect(new Set(lista.map((b) => b.conta))).toEqual(new Set(['atlas', 'nova-rota']))
  const boleto = lista[0]
  const anterior = await saldo(boleto.conta)
  const rota = '/admin/boletos/' + boleto.id + '/compensar'
  const resultado = { ...boleto, status: 'compensado' }
  expect(await Promise.all([enviar(rota, {}), enviar(rota, {})])).toEqual([resultado, resultado])
  await parar()
  await iniciar()
  expect(await enviar(rota, {})).toEqual(resultado)
  expect(await abertos()).toEqual(lista.slice(1))
  expect(await saldo(boleto.conta)).toBe(anterior + boleto.valorCentavos)
  const creditos = (await extrato(boleto.conta)).filter((m) => m.canal === 'Cobrança')
  expect(creditos).toHaveLength(1)
  expect(creditos[0]).toMatchObject({
    valor: boleto.valorCentavos,
    contraparte: boleto.pagador,
    origem: { id: boleto.id },
  })
  await enviar('/admin/semente', {})
  expect(await abertos()).toHaveLength(4)
  expect(await saldo(boleto.conta)).toBe(anterior)
})

test('recusa boleto cancelado, id desconhecido, valor enviado e filtro inválido', async () => {
  const estado = semente()
  const boleto = estado.boletos[0]
  boleto.status = 'cancelado'
  await writeFile(join(pasta, 'core.json'), JSON.stringify(estado))
  await enviar('/admin/boletos/' + boleto.id + '/compensar', {}, 409)
  await enviar('/admin/boletos/inexistente/compensar', {}, 404)
  await enviar('/admin/boletos/' + estado.boletos[1].id + '/compensar', { valorCentavos: 1 }, 400)
  await enviar('/admin/boletos?status=outro', undefined, 400)
  expect(await abertos()).toEqual(estado.boletos.slice(1))
  expect(await enviar('/admin/contas')).toEqual(estado.contas)
})

test('lista as contas administrativas com os saldos atuais em centavos', async () => {
  await enviar('/admin/ajustes', ajuste)
  const contas = contaCoreSchema.array().parse(await enviar('/admin/contas'))
  expect(contas.map(({ id, saldo }) => [id, saldo])).toEqual([
    ['atlas', 24893165],
    ['nova-rota', 108241790],
    ['atelie-verde', 1820460],
  ])
})

test('mantém a soma das três contas e vincula as duas partidas ao comprovante', async () => {
  const ids = ['atlas', 'nova-rota', 'atelie-verde']
  const antes = await Promise.all(ids.map(saldo))
  expect(antes).toEqual([24893015, 108241790, 1820460])
  const { id } = comprovanteCoreSchema.parse(await enviar('/transferencias', transferencia))
  const depois = await Promise.all(ids.map(saldo))
  expect(depois).toEqual([antes[0] - 12345, antes[1] + 12345, antes[2]])
  expect(depois.reduce((a, b) => a + b)).toBe(antes.reduce((a, b) => a + b))
  for (const [indice, conta] of ids.entries()) {
    const itens = await extrato(conta)
    expect(itens.reduce((soma, item) => soma + item.valor, 0)).toBe(depois[indice])
    const partidas = itens.filter((item) => item.origem?.id === id)
    expect(partidas.map((item) => item.valor)).toEqual([[-12345], [12345], []][indice])
  }
})
test('repete o comprovante mesmo em paralelo e após reiniciar, recusando conflito', async () => {
  const respostas = await Promise.all(
    Array.from({ length: 4 }, () => enviar('/transferencias', transferencia)),
  )
  await parar()
  await iniciar()
  const repetida = await enviar('/transferencias', transferencia)
  expect(respostas).toEqual(Array(4).fill(repetida))
  await enviar('/transferencias', { ...transferencia, valorCentavos: 1 }, 409)
  expect(await saldo()).toBe(24893015 - 12345)
})
test('serializa débitos concorrentes e recusa saldo insuficiente sem gravação parcial', async () => {
  const valorCentavos = await saldo()
  const enviarTudo = (idempotencia: string) =>
    fetch(base + '/transferencias', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...transferencia, valorCentavos, idempotencia }),
    })
  const respostas = await Promise.all(['a', 'b'].map(enviarTudo))
  expect(respostas.map((r) => r.status).sort()).toEqual([200, 422])
  expect(await respostas.find((r) => r.status === 422)?.json()).toMatchObject({
    erro: 'saldo_insuficiente',
  })
  expect(await saldo()).toBe(0)
  expect(await saldo('nova-rota')).toBe(108241790 + valorCentavos)
})
test('falha no crédito não deixa débito na origem', async () => {
  await enviar('/admin/ajustes', {
    ...ajuste,
    conta: 'nova-rota',
    valorCentavos: Number.MAX_SAFE_INTEGER - 108241790,
  })
  const antes = await extrato()
  await enviar('/transferencias', transferencia, 422)
  expect(await extrato()).toEqual(antes)
  expect(await saldo()).toBe(24893015)
})
test('recusa conta inexistente, mesma conta, frações e valores fora do intervalo', async () => {
  await enviar('/contas/ausente', undefined, 404)
  await enviar('/contas/ausente/lancamentos', undefined, 404)
  await enviar('/transferencias', { ...transferencia, destino: 'ausente' }, 404)
  await enviar('/transferencias', { ...transferencia, destino: 'atlas' }, 400)
  for (const valorCentavos of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    await enviar('/transferencias', { ...transferencia, valorCentavos }, 400)
  }
  expect(await saldo()).toBe(24893015)
})
test('registra motivo, filtra por datas inclusivas e restaura saldos, extratos e chaves', async () => {
  const inicial = await extrato()
  await enviar('/admin/ajustes', { ...ajuste, motivo: ' ' }, 400)
  const credito = lancamentoCoreSchema.parse(await enviar('/admin/ajustes', ajuste))
  expect(await saldo()).toBe(24893165)
  expect(credito.descricao).toBe(ajuste.motivo)
  await enviar('/admin/ajustes', { ...ajuste, tipo: 'debito' }, 200)
  expect(await saldo()).toBe(24893015)
  const itens = await extrato('atlas', '?de=' + credito.data + '&ate=' + credito.data)
  expect(itens.slice(0, 2).map((item) => item.valor)).toEqual([-150, 150])
  expect(await extrato('atlas', '?ate=2000-01-01')).toEqual([])
  await enviar('/contas/atlas/lancamentos?de=2026-02-30', undefined, 400)
  await enviar('/contas/atlas/lancamentos?de=2026-03-01&ate=2026-02-01', undefined, 400)
  await enviar('/transferencias', transferencia)
  await enviar('/admin/semente', {})
  expect(await extrato()).toEqual(inicial)
  expect(await saldo()).toBe(24893015)
  await enviar('/transferencias', transferencia)
  expect(await saldo()).toBe(24893015 - 12345)
})
