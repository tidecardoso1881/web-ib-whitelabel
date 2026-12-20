import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { urlDoBancoDeTeste } from './banco-teste.ts'

describe('J-12: os testes [PG] dependem só do banco descartável', () => {
  test('J-12: CI=true sem CORE_TESTE_DATABASE_URL falha com mensagem clara, não pula', () => {
    expect(() => urlDoBancoDeTeste({ CI: 'true' })).toThrow(/CORE_TESTE_DATABASE_URL ausente no CI/)
    expect(() => urlDoBancoDeTeste({ CI: 'true', CORE_TESTE_DATABASE_URL: '  ' })).toThrow(
      /ausente no CI/,
    )
  })

  test('J-12: fora do CI, sem a URL, os testes [PG] pulam; com a URL ela é usada', () => {
    expect(urlDoBancoDeTeste({})).toBeUndefined()
    expect(urlDoBancoDeTeste({ CI: 'true', CORE_TESTE_DATABASE_URL: 'postgres://x' })).toBe(
      'postgres://x',
    )
  })

  test('J-12: nenhum teste do Core lê a URL do banco real do Core', async () => {
    const proibida = ['CORE', 'DATABASE', 'URL'].join('_')
    const arquivos = (await readdir(import.meta.dirname)).filter((nome) => /\.test\.ts$/.test(nome))
    const lidos = await Promise.all(
      arquivos
        .filter((nome) => nome !== 'repositorio-ambiente.test.ts') // testa a seleção do ambiente, com URL falsa
        .map(async (nome) => [nome, await readFile(join(import.meta.dirname, nome), 'utf8')]),
    )
    const usam = lidos.filter(([, texto]) => texto?.includes(proibida)).map(([nome]) => nome)
    expect(usam).toEqual([])
  })
})
