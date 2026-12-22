import { access, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { repositorioDoAmbiente } from './repositorio-ambiente.ts'

// Critério c do cartão P69: sem CORE_ARMAZENAMENTO o core usa o arquivo, como antes.

test('sem CORE_ARMAZENAMENTO usa o arquivo e não toca em variável de banco', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'core-ambiente-'))
  try {
    const repo = repositorioDoAmbiente(
      // A URL é inventada: se o core tentasse usá-la, a saúde falharia por falta de servidor.
      { CORE_DATABASE_URL: 'postgres://nao-existe.invalido/banco' },
      { pasta },
    )
    await repo.saude()
    await access(join(pasta, 'core.json'))
    const explicito = repositorioDoAmbiente({ CORE_ARMAZENAMENTO: 'arquivo' }, { pasta })
    expect(await explicito.doParceiro('demo').situacao()).toEqual({
      situacao: 'ativo',
      configurado: true,
    })
  } finally {
    await rm(pasta, { recursive: true, force: true })
  }
})

test('postgres exige a URL e um pool válido; valor desconhecido é recusado', () => {
  expect(() => repositorioDoAmbiente({ CORE_ARMAZENAMENTO: 'postgres' })).toThrow(
    'CORE_DATABASE_URL',
  )
  expect(() =>
    repositorioDoAmbiente({
      CORE_ARMAZENAMENTO: 'postgres',
      CORE_DATABASE_URL: 'postgres://u@localhost/x',
      CORE_DB_POOL: '0',
    }),
  ).toThrow('CORE_DB_POOL')
  expect(() => repositorioDoAmbiente({ CORE_ARMAZENAMENTO: 'sqlite' })).toThrow(
    'CORE_ARMAZENAMENTO',
  )
})

test('postgres com URL monta o repositório sem abrir conexão', () => {
  const repo = repositorioDoAmbiente({
    CORE_ARMAZENAMENTO: 'postgres',
    CORE_DATABASE_URL: 'postgres://u@localhost:1/x',
  })
  expect(typeof repo.doParceiro).toBe('function')
})
