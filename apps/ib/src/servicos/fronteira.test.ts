import { readdir, readFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const src = dirname(dirname(fileURLToPath(import.meta.url)))
const contratos = resolve(src, '../../../packages/contratos/src')
const demo = resolve(src, 'demo')
const features = resolve(src, 'features')

// As exceções são a Home legada e o Pix até a migração integral dos seus widgets e fluxos.
const excecoes = ['home', 'pix'].map((area) => resolve(features, area) + sep)

const imports = /\b(?:from\s*|import\s*(?:\(\s*)?|require\s*\(\s*)['"]([^'"]+)['"]/g

async function arquivos(pasta: string) {
  return (await readdir(pasta, { recursive: true }))
    .filter((arquivo) => /\.tsx?$/.test(arquivo))
    .map((arquivo) => resolve(pasta, arquivo))
}

async function dependencias(arquivo: string) {
  return Array.from((await readFile(arquivo, 'utf8')).matchAll(imports), (m) => m[1])
}

function caminhoDe(origem: string, importacao: string) {
  if (importacao.startsWith('@/')) return resolve(src, importacao.slice(2))
  if (importacao.startsWith('.')) return resolve(dirname(origem), importacao)
  return importacao
}

describe('Fronteira da camada de serviços', () => {
  it('P00c-e impede imports diretos dos dados da demo fora das áreas legadas', async () => {
    const fontes = (await arquivos(features)).filter(
      (arquivo) => !excecoes.some((excecao) => arquivo.startsWith(excecao)),
    )
    const resultados = await Promise.all(
      fontes.map(async (arquivo) =>
        (await dependencias(arquivo))
          .filter((importacao) => {
            const caminho = caminhoDe(arquivo, importacao)
            return caminho === demo || caminho.startsWith(demo + sep)
          })
          .map((importacao) => ({ arquivo, importacao })),
      ),
    )
    expect(resultados.flat()).toEqual([])
  })

  it('P00c-e permite só Zod e módulos internos nos contratos e mantém simulados sem React', async () => {
    const fontes = (
      await Promise.all([arquivos(contratos), arquivos(resolve(src, 'servicos/simulado'))])
    ).flat()
    const producao = fontes.filter((arquivo) => !arquivo.endsWith('.test.ts'))
    const resultados = await Promise.all(
      producao.map(async (arquivo) =>
        (await dependencias(arquivo))
          .filter((importacao) => {
            const caminho = caminhoDe(arquivo, importacao)
            if (arquivo.startsWith(contratos + sep)) {
              return (
                importacao !== 'zod' &&
                !(importacao.startsWith('./') && caminho.startsWith(contratos + sep))
              )
            }
            return (
              /^(?:react|react-dom)(?:\/|$)/.test(importacao) ||
              caminho === resolve(src, 'servicos', 'react')
            )
          })
          .map((importacao) => ({ arquivo, importacao })),
      ),
    )
    expect(resultados.flat()).toEqual([])
  })
})
