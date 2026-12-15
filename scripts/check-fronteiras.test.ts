import { describe, expect, it } from 'vitest'
// @ts-expect-error script em JavaScript puro, sem tipos
import { checkSource } from './check-fronteiras.mjs'

const workspaces = [
  { pasta: 'apps/cms', nome: '@ib/cms', dependencias: {} },
  { pasta: 'apps/ib', nome: '@ib/ib', dependencias: {} },
  { pasta: 'apps/core', nome: '@ib/core', dependencias: {} },
  { pasta: 'apps/comercial', nome: 'comercial', dependencias: {} },
  { pasta: 'packages/contratos', nome: '@ib/contratos', dependencias: { zod: '^4' } },
  { pasta: 'packages/tema', nome: '@ib/tema', dependencias: {} },
  { pasta: 'packages/ui', nome: '@ib/ui', dependencias: { '@ib/tema': '0.0.0' } },
]

describe('check-fronteiras', () => {
  it.each([
    ['apps/cms', "import { createClient } from '@supabase/supabase-js'", 'supabase-core'],
    ['apps/cms', "import '@ib/ib'", 'app-app'],
    ['packages/tema', "import '@/config'", 'alias-app'],
    ['packages/ui', "import { a } from '@ib/ib/config'", 'pacote-app'],
    ['packages/ui', "export * as config from '../../../apps/ib/src/config'", 'pacote-app'],
    ['packages/ui', "import { a } from '../../../scripts/local'", 'relativo-externo'],
    ['packages/ui', "import { a } from '../../tema/src'", 'relativo-externo'],
    ['apps/ib', "import { a } from '../../comercial/src'", 'app-app'],
    ['apps/ib', "import { a } from 'comercial/config'", 'app-app'],
    ['apps/ib', "import { a } from '@ib/core'", 'app-app'],
    ['packages/contratos', "import { a } from 'node:fs'", 'contratos-dependencia'],
    ['packages/contratos', "import { it } from 'vitest'", 'contratos-dependencia'],
    ['packages/tema', "export type { a } from 'react'", 'tema-react'],
    ['packages/tema', "export type * from '@types/react-dom/client'", 'tema-react'],
    ['packages/tema', "import from from 'react-dom/server'", 'tema-react'],
    ['packages/tema', "const x = import('react/jsx-runtime')", 'tema-react'],
    ['packages/tema', 'const x = import(`react-dom/client`)', 'tema-react'],
    ['apps/ib', "import('@supabase/supabase-js', { with: {} })", 'supabase-core'],
    ['packages/ui', "export { a } from '@supabase/postgrest-js'", 'supabase-core'],
    ['packages/tema', "import type { a } from '@ib/contratos/comum'", 'dependencia-ausente'],
    ['packages/tema', String.raw`import '\x40/config'`, 'alias-app'],
  ])('barra %s com %s', (workspace, source, rule) => {
    const file = `${workspace}/src/modulo.ts`
    expect(checkSource(source, file, workspaces)).toContainEqual(
      expect.objectContaining({ file, line: 1, rule }),
    )
  })

  it.each([
    ['apps/ib/src/modulo.tsx', "import { a } from '@/config'"],
    ['apps/ib/src/modulo.ts', "import { a } from '@ib/tema'"],
    ['apps/ib/src/modulo.ts', "import { a } from '@ib/ib/config'"],
    ['apps/ib/src/modulo.ts', "import { a } from 'comercial-sdk'"],
    ['apps/core/src/modulo.mts', "import { a } from '@supabase/supabase-js'"],
    ['packages/ui/src/modulo.ts', "export * from '@ib/tema/subcaminho'"],
    ['packages/tema/src/modulo.ts', "import('./interno')"],
    ['packages/tema/src/modulo.ts', "import 'react-icons'"],
    ['packages/contratos/src/modulo.ts', "import { a } from 'zod/v4'"],
    ['packages/contratos/src/modulo.ts', "export { a } from '@ib/contratos/comum'"],
    ['packages/contratos/src/modulo.ts', "export { a } from './comum'"],
    ['packages/contratos/src/modulo.test.ts', "import { it } from 'vitest'"],
  ])('permite %s com %s', (file, source) => {
    expect(checkSource(source, file, workspaces)).toEqual([])
  })

  it('informa a linha do import multilinha e ignora comentários, textos e métodos', () => {
    const file = 'packages/tema/src/modulo.tsx'
    const source = [
      "// import '@/comentario'",
      "/* export * from 'react-dom' */",
      `const texto = "import '@/texto'"`,
      "obj.import('@/metodo')",
      'import /* comentário */ tipo, {',
      '  type ReactNode,',
      "} from 'react'",
    ].join('\r\n')

    expect(checkSource(source, file, workspaces)).toEqual([
      expect.objectContaining({ file, line: 5, rule: 'tema-react', specifier: 'react' }),
    ])
  })
})
