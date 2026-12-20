import { randomUUID } from 'node:crypto'
import { readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'
import { html, json, pagina, servidorPagina } from './paginas.mjs'

const limite = 10 * 1024 * 1024
const mensagem = z.object({
  para: z.string().min(1),
  assunto: z.string().min(1),
  texto: z.string(),
  anexos: z
    .array(
      z.object({
        nome: z
          .string()
          .min(1)
          .max(255)
          .regex(/^[^/\\]+$/)
          .refine((nome) => nome.isWellFormed() && !/\p{Cc}/u.test(nome)),
        tipo: z.string().regex(/^[\w.+-]+\/[\w.+-]+$/),
        conteudoBase64: z.base64(),
      }),
    )
    .default([]),
})
const registro = mensagem.extend({ id: z.uuid(), data: z.iso.datetime() })
const caixa = pagina('caixa.html')
const entidades = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
function escapar(texto) {
  return texto.replace(/[&<>"']/g, (c) => entidades[c])
}
function exibir({ id, data, para, assunto, texto, anexos }) {
  const links = anexos.map(
    ({ nome }, i) =>
      `<li><a download href="/api/mensagens/${id}/anexos/${i}">Baixar ${escapar(nome)}</a></li>`,
  )
  return `<details><summary><strong>${escapar(assunto)}</strong><span>Para ${escapar(para)}</span><time>${new Date(data).toLocaleString('pt-BR')}</time></summary><p>${escapar(texto)}</p><ul>${links.join('')}</ul></details>`
}
function carregar(arquivo) {
  try {
    return registro.array().parse(JSON.parse(readFileSync(arquivo, 'utf8')))
  } catch (erro) {
    if (erro.code === 'ENOENT') return []
    throw new Error('Não foi possível ler a caixa de e-mail salva.')
  }
}

export function criarCaixa(arquivo = join(tmpdir(), 'ib-demo-mensagens.json')) {
  let mensagens = carregar(arquivo)
  function salvar(lista) {
    const temporario = arquivo + '.' + randomUUID()
    try {
      writeFileSync(temporario, JSON.stringify(lista), { flag: 'wx', mode: 0o600 })
      renameSync(temporario, arquivo)
      mensagens = lista
    } finally {
      rmSync(temporario, { force: true })
    }
  }
  return servidorPagina(async (req, res, rota) => {
    if (req.method === 'HEAD' && rota === '/') return res.end()
    if (req.method === 'GET' && rota === '/') {
      return html(
        res,
        caixa.replace(
          '<!-- mensagens -->',
          () => mensagens.map(exibir).join('') || '<p>A caixa está vazia.</p>',
        ),
      )
    }
    const anexo = /^\/api\/mensagens\/([\da-f-]+)\/anexos\/(\d+)$/.exec(rota)
    if (req.method === 'GET' && anexo) {
      const item = mensagens.find((m) => m.id === anexo[1])?.anexos[Number(anexo[2])]
      if (!item) return res.writeHead(404).end()
      res.setHeader(
        'Content-Disposition',
        "attachment; filename*=UTF-8''" + encodeURIComponent(item.nome).replaceAll("'", '%27'),
      )
      res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'")
      return res
        .writeHead(200, { 'Content-Type': item.tipo })
        .end(Buffer.from(item.conteudoBase64, 'base64'))
    }
    if (rota !== '/api/mensagens') return res.writeHead(404).end()
    if (req.method === 'GET')
      return json(
        res,
        mensagens.map(({ data, id, para, assunto, anexos }) => ({
          data,
          id,
          para,
          assunto,
          anexos: anexos.map(({ nome, tipo }) => ({ nome, tipo })),
        })),
      )
    if (req.method === 'DELETE') {
      salvar([])
      return res.writeHead(204).end()
    }
    if (req.method !== 'POST') return res.writeHead(405).end()
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return res.writeHead(415).end()
    let tamanho = 0
    const partes = []
    for await (const parte of req.iterator({ destroyOnReturn: false })) {
      tamanho += parte.length
      if (tamanho > limite) {
        req.resume()
        return json(res, { erro: 'A mensagem excede 10 MB.' }, 413)
      }
      partes.push(parte)
    }
    let dados
    try {
      dados = mensagem.parse(
        JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes))),
      )
    } catch {
      return json(res, { erro: 'Mensagem inválida.' }, 400)
    }
    const id = randomUUID()
    salvar([{ ...dados, id, data: new Date().toISOString() }, ...mensagens])
    return json(res, { id }, 201)
  })
}
