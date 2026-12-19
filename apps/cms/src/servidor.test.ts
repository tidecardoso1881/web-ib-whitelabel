import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { marcaSalvaSchema } from '@ib/contratos/marcas'
import { repositorioLocal } from './repositorio.ts'
import { criarServidor } from './servidor.ts'

const marca = { name: 'Lago', colors: { primary: '#125489' } }
let pasta: string
let servidor: ReturnType<typeof criarServidor>
let url: string

beforeEach(async () => {
  pasta = await mkdtemp(join(import.meta.dirname, '../.teste-'))
  servidor = criarServidor(repositorioLocal(pasta))
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Sem porta')
  url = 'http://127.0.0.1:' + endereco.port + '/api/cms/marcas'
})

afterEach(async () => {
  servidor.close()
  await once(servidor, 'close')
  await rm(pasta, { recursive: true, force: true })
})

function enviar(body: string, id = '', tipo = 'application/json') {
  return fetch(url + id, { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': tipo }, body })
}

async function criar() {
  const resposta = await enviar(JSON.stringify({ marca }))
  expect(resposta.status).toBe(201)
  expect(resposta.headers.has('access-control-allow-origin')).toBe(false)
  return marcaSalvaSchema.parse(await resposta.json())
}

it('cria, consulta e atualiza mantendo a identidade e a data de criação', async () => {
  const inicial = await criar()
  const caminho = '/' + inicial.id
  const consulta = await fetch(url + caminho)
  expect(consulta.status).toBe(200)
  expect(await consulta.json()).toEqual(inicial)
  const resposta = await enviar(JSON.stringify({ marca: { ...marca, name: 'Sol' } }), caminho)
  expect(resposta.status).toBe(200)
  const atual = marcaSalvaSchema.parse(await resposta.json())
  expect(atual).toMatchObject({
    id: inicial.id,
    criadaEm: inicial.criadaEm,
    marca: { name: 'Sol' },
  })
  expect(atual.atualizadaEm >= inicial.atualizadaEm).toBe(true)
  expect(await repositorioLocal(pasta).buscar(inicial.id)).toEqual(atual)
})

it('preserva marcas criadas em paralelo', async () => {
  const registros = await Promise.all([criar(), criar(), criar()])
  expect(new Set(registros.map((r) => r.id)).size).toBe(3)
  for (const r of registros) expect(await repositorioLocal(pasta).buscar(r.id)).toEqual(r)
})

async function erro(resposta: Response, status: number) {
  expect(resposta.status).toBe(status)
  expect(await resposta.json()).toEqual({ erro: expect.any(String), mensagem: expect.any(String) })
}

it('retorna 404 na consulta e na atualização sem cadastro', async () => {
  const caminho = '/inexistente'
  await erro(await fetch(url + caminho), 404)
  await erro(await enviar(JSON.stringify({ marca }), caminho), 404)
})

it('recusa JSON inválido, contrato inválido, tipo incorreto e corpo acima de 8 MB', async () => {
  await erro(await enviar('{'), 400)
  await erro(await enviar('{"marca":{"name":"Sol"}}'), 400)
  await erro(await enviar('{}', '', 'text/plain'), 415)
  await erro(await enviar(' '.repeat(8 * 1024 * 1024 + 1)), 413)
})

function comImagem(image: string) {
  return enviar(JSON.stringify({ marca: { ...marca, login: { image } } }))
}

it('aceita 2 MB, recusa um byte a mais e rejeita tipo proibido ou falso', async () => {
  const png = Buffer.alloc(2 * 1024 * 1024 + 1)
  png.write('89504e470d0a1a0a', 'hex')
  const prefixo = 'data:image/png;base64,'
  const resposta = await comImagem(prefixo + png.subarray(0, -1).toString('base64'))
  expect(resposta.status).toBe(201)
  await resposta.arrayBuffer()
  await erro(await comImagem(prefixo + png.toString('base64')), 413)
  await erro(await comImagem('data:image/gif;base64,R0lG'), 415)
  await erro(await comImagem(prefixo + 'R0lG'), 415)
})

const svg = (conteudo: string) =>
  'data:image/svg+xml;base64,' + Buffer.from('<svg>' + conteudo + '</svg>').toString('base64')
it.each([
  '<script/>',
  '<foreignObject/>',
  '<path onload="x"/>',
  '<use href="javascript:x"/>',
  '<use href="logo.svg"/>',
  '<path fill="url(https://example.org/x)"/>',
  '<style>@import "x";</style>',
])('rejeita SVG com %s', async (trecho) => {
  await erro(await comImagem(svg(trecho)), 400)
})

it('permite referências internas do SVG', async () => {
  expect((await comImagem(svg('<path id="a"/><use href="#a"/>'))).status).toBe(201)
})
