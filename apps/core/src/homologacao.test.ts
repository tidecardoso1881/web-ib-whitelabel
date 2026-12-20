import pg from 'pg'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { urlDoBancoDeTeste } from './banco-teste.ts'
import {
  CONFIRMACAO_HML,
  REFERENCIA_HML,
  exigirOkDeMigracao,
  prepararUsuarios,
  tabelasSemRls,
  urlDeHomologacao,
} from './homologacao.ts'
import { aplicarMigracoes, lerMigracoes } from './migracoes.ts'
import { enderecoDeEscuta } from './servidor.ts'

const url = urlDoBancoDeTeste()

describe('trava do banco de homologação', () => {
  const ok = {
    HML_CONFIRMA: CONFIRMACAO_HML,
    X: 'postgres://u:p@db.' + REFERENCIA_HML + '.supabase.co/x',
  }

  test('aceita só o projeto de homologação, com a confirmação', () => {
    expect(urlDeHomologacao(ok, 'X')).toContain(REFERENCIA_HML)
    expect(() => urlDeHomologacao({ ...ok, HML_CONFIRMA: undefined }, 'X')).toThrow('HML_CONFIRMA')
    expect(() => urlDeHomologacao({}, 'X')).toThrow('Defina X')
  })

  test('recusa outro banco sem vazar a URL na mensagem', () => {
    const outra = 'postgres://dono:segredo123@db.outroprojeto.supabase.co/postgres'
    const erro = (() => {
      try {
        urlDeHomologacao({ HML_CONFIRMA: CONFIRMACAO_HML, X: outra }, 'X')
      } catch (e) {
        return String(e)
      }
      return ''
    })()
    expect(erro).toContain('não aponta')
    expect(erro).not.toContain('segredo123')
  })

  test('migração e usuários só com o ok do Tide', () => {
    expect(() => exigirOkDeMigracao({})).toThrow('ok do Tide')
    expect(() => exigirOkDeMigracao({ HML_OK_MIGRACAO: 'sim' })).not.toThrow()
  })
})

describe('Core na internet só com autenticação', () => {
  test('padrão é a máquina local', () => {
    expect(enderecoDeEscuta({})).toBe('127.0.0.1')
  })

  test('0.0.0.0 exige CORE_AUTENTICACAO=exigir e os dois tokens', () => {
    const base = { CORE_HOST: '0.0.0.0' }
    expect(() => enderecoDeEscuta(base)).toThrow('CORE_AUTENTICACAO=exigir')
    expect(() => enderecoDeEscuta({ ...base, CORE_AUTENTICACAO: 'exigir' })).toThrow('CORE_TOKEN')
    expect(
      enderecoDeEscuta({
        ...base,
        CORE_AUTENTICACAO: 'exigir',
        CORE_TOKEN_BFF: 'a',
        CORE_TOKEN_RETAGUARDA: 'b',
      }),
    ).toBe('0.0.0.0')
  })
})

describe('RLS explícita em toda migração (leitura do arquivo)', () => {
  test('cada CREATE TABLE tem o ENABLE ROW LEVEL SECURITY da mesma tabela', async () => {
    const faltando: string[] = []
    for (const migracao of await lerMigracoes()) {
      const criadas = [
        ...migracao.sql.matchAll(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?([\w.]+)/gi),
      ].map((m) => m[1]!.toLowerCase())
      const ligadas = [
        ...migracao.sql.matchAll(
          /ALTER TABLE\s+(?:ONLY\s+)?([\w.]+)\s+ENABLE ROW LEVEL SECURITY/gi,
        ),
      ].map((m) => m[1]!.toLowerCase())
      for (const tabela of criadas)
        if (!ligadas.includes(tabela)) faltando.push(migracao.nome + ': ' + tabela)
    }
    expect(faltando).toEqual([])
  })
})

describe.skipIf(!url)('[PG] RLS e papéis da homologação', () => {
  let dono: pg.Pool
  beforeAll(async () => {
    dono = new pg.Pool({ connectionString: url, max: 2 })
    await dono.query('DROP SCHEMA IF EXISTS core CASCADE')
    await aplicarMigracoes(dono)
  })
  afterAll(async () => {
    await dono.query('DROP TABLE IF EXISTS public.tabela_sem_rls_teste')
    await dono.end()
  })

  test('critério e: com as migrações do repositório nenhuma tabela de public/core fica sem RLS', async () => {
    expect(await tabelasSemRls(dono)).toEqual([])
  })

  test('critério e: tabela nova sem ENABLE ROW LEVEL SECURITY reprova o teste', async () => {
    await dono.query('CREATE TABLE public.tabela_sem_rls_teste (id int)')
    expect(await tabelasSemRls(dono)).toEqual(['public.tabela_sem_rls_teste'])
    await dono.query('ALTER TABLE public.tabela_sem_rls_teste ENABLE ROW LEVEL SECURITY')
    expect(await tabelasSemRls(dono)).toEqual([])
    await dono.query('DROP TABLE public.tabela_sem_rls_teste')
  })

  test('critério c: o papel do QA lê e não consegue escrever', async () => {
    const papel = 'hml_qa_teste'
    const senha = 'senha-de-teste-bem-longa'
    await prepararUsuarios(dono, { coreApp: senha, qa: senha }, papel)
    await prepararUsuarios(dono, { coreApp: senha, qa: senha }, papel) // idempotente
    const c = await dono.connect()
    try {
      await c.query(`SET ROLE ${pg.escapeIdentifier(papel)}`)
      const lidas = await c.query('SELECT count(*)::int AS n FROM core.migracao_aplicada')
      expect(lidas.rows[0].n).toBeGreaterThan(0)
      await expect(
        c.query(`INSERT INTO core.migracao_aplicada (nome, resumo) VALUES ('x', 'y')`),
      ).rejects.toThrow()
      await expect(c.query(`UPDATE core.parceiro SET nome = 'x'`)).rejects.toThrow()
      await expect(c.query(`DELETE FROM core.migracao_aplicada`)).rejects.toThrow()
      await expect(c.query('CREATE TABLE public.x_qa (id int)')).rejects.toThrow()
      await c.query('RESET ROLE')
    } finally {
      c.release()
      const q = pg.escapeIdentifier(papel)
      await dono.query(`DROP OWNED BY ${q}`)
      await dono.query(`DROP ROLE ${q}`)
      await dono.query(`ALTER ROLE core_app NOLOGIN`)
    }
  })
})
