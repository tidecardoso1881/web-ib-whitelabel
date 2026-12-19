import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, afterEach, expect, it } from 'vitest'
import { criarCaixa } from './caixa-de-email.mjs'

let pasta: string
let servidor: ReturnType<typeof criarCaixa>
let url: string
async function abrir() {
  servidor = criarCaixa(join(pasta, 'caixa.json'))
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível')
  url = 'http://127.0.0.1:' + endereco.port
}
async function fechar() {
  servidor.close()
  await once(servidor, 'close')
}
beforeEach(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'teste-caixa-'))
  await abrir()
})
afterEach(async () => {
  await fechar()
  await rm(pasta, { recursive: true, force: true })
})

const rota = '/api/mensagens'
const bytes = Buffer.from([0, 255, 35, 89])
const mensagem = {
  para: 'marina@example.com',
  assunto: 'Extrato',
  texto: 'Olá!',
  anexos: [
    {
      nome: 'extrato.bin',
      tipo: 'application/octet-stream',
      conteudoBase64: bytes.toString('base64'),
    },
  ],
}
function enviar(dados: unknown) {
  return fetch(url + rota, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  })
}
it('recebe, lista após reinício, baixa os mesmos bytes e limpa a caixa', async () => {
  const resposta = await enviar(mensagem)
  expect(resposta.status).toBe(201)
  const { id } = await resposta.json()
  await fechar()
  await abrir()
  expect(await (await fetch(url + rota)).json()).toMatchObject([
    { id, para: mensagem.para, assunto: mensagem.assunto, data: expect.any(String) },
  ])
  const anexo = await fetch(url + rota + '/' + id + '/anexos/0')
  expect(anexo.headers.get('content-disposition')).toContain('extrato.bin')
  expect(Buffer.from(await anexo.arrayBuffer())).toEqual(bytes)
  expect((await fetch(url + rota, { method: 'DELETE' })).status).toBe(204)
  expect(await (await fetch(url + rota)).json()).toEqual([])
})
it('recusa o corpo acima de 10 MB', async () => {
  expect((await enviar({ ...mensagem, texto: 'a'.repeat(10 * 1024 * 1024) })).status).toBe(413)
})
it('recusa base64 inválida', async () => {
  expect(
    (await enviar({ ...mensagem, anexos: [{ ...mensagem.anexos[0], conteudoBase64: '*' }] }))
      .status,
  ).toBe(400)
})
it('escapa os campos da mensagem e o nome do anexo', async () => {
  const ataque = '<img onerror="alert(1)">'
  expect(
    (
      await enviar({
        para: ataque,
        assunto: ataque,
        texto: ataque,
        anexos: [{ ...mensagem.anexos[0], nome: ataque }],
      })
    ).status,
  ).toBe(201)
  const pagina = await (await fetch(url)).text()
  expect(pagina).not.toContain(ataque)
  expect(pagina.match(/&lt;img onerror=&quot;alert\(1\)&quot;&gt;/g)).toHaveLength(4)
})
