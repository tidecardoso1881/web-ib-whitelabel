// Pacotes não acessam apps, aliases de app nem caminhos relativos externos.
// Apps não acessam outros apps. Dependências entre pacotes devem ser declaradas.
// Contratos só usa Zod e código próprio (Vitest nos testes), tema não usa React
// e apenas o core pode importar Supabase.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, posix, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const regras = {
  grupos: ['apps', 'packages'],
  aliasApp: '@/',
  banco: { escopo: '@supabase/', dono: 'apps/core' },
  contratos: { pasta: 'packages/contratos', dependencia: 'zod', dependenciaDeTeste: 'vitest' },
  tema: { pasta: 'packages/tema', proibidos: /^(?:@types\/)?react(?:-dom(?:-.+)?)?$/ },
}

const extensoes = /\.(?:[cm]?[jt]s|[jt]sx)$/
const arquivoDeTeste = /\.(?:test|spec)\.(?:[cm]?[jt]s|[jt]sx)$/
const escapes = {
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
  v: '\v',
  0: '\0',
  '\r': '',
  '\n': '',
  '\r\n': '',
}

function* imports(source) {
  // Consome comentários e textos inteiros para evitar ler imports dentro deles.
  const tokens = Array.from(
    source.matchAll(
      /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|`(?:\\[\s\S]|[^`\\])*`|[\w$]+|[^\s]/g,
    ),
  ).filter(([token]) => !token.startsWith('//') && !token.startsWith('/*'))

  for (const [index, match] of tokens.entries()) {
    const [keyword] = match
    if (keyword !== 'import' && keyword !== 'export') continue
    if (tokens[index - 1]?.[0] === '.') continue

    let next = index + 1
    const token = () => tokens[next]?.[0] ?? ''
    const dinamico = keyword === 'import' && token() === '('
    if (dinamico) next++
    else if (!/^['"]/.test(token())) {
      if (token() === 'type' && !['from', ','].includes(tokens[next + 1]?.[0])) next++
      if (keyword === 'import' && /^[\w$]+$/.test(token())) {
        next++
        if (token() === ',') next++
      }
      if (token() === '{') {
        while (next < tokens.length && token() !== '}') next++
        next++
      } else if (token() === '*') {
        next += tokens[next + 1]?.[0] === 'as' ? 3 : 1
      }
      if (token() !== 'from') continue
      next++
    }

    const literal = token()
    const texto = literal.slice(1, -1)
    if (dinamico && ![')', ','].includes(tokens[next + 1]?.[0])) continue
    if (!/^['"]/.test(literal) && !(dinamico && literal.startsWith('`') && !texto.includes('${'))) {
      continue
    }
    const specifier = texto.replace(
      /\\(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2})|(\r\n|[\s\S]))/gi,
      (_, unicode, hex4, hex2, escape) =>
        escape === undefined
          ? String.fromCodePoint(Number.parseInt(unicode ?? hex4 ?? hex2, 16))
          : (escapes[escape] ?? escape),
    )
    yield { specifier, line: source.slice(0, match.index).split(/\r\n?|\n/).length }
  }
}

const dentroDe = (caminho, pasta) => caminho === pasta || caminho.startsWith(pasta + '/')

export function checkSource(source, file, workspaces) {
  const pasta = file.split('/').slice(0, 2).join('/')
  const pacote = pasta.startsWith('packages/')
  const { nome, dependencias } = workspaces.find((workspace) => workspace.pasta === pasta)
  const problemas = []

  for (const { specifier, line } of imports(source)) {
    const problema = (rule, mensagem) => problemas.push({ file, line, rule, specifier, mensagem })
    const alias = specifier.startsWith(regras.aliasApp)
    const relativo = /^\.{1,2}(?:\/|$)/.test(specifier)
    const caminho = relativo
      ? posix.join(posix.dirname(file), specifier)
      : alias
        ? posix.join(pasta, 'src', specifier.slice(regras.aliasApp.length))
        : undefined
    const modulo = caminho ? undefined : /^(?:@[^/]+\/)?[^/]+/.exec(specifier)?.[0]
    const destino = workspaces.find((workspace) =>
      caminho ? dentroDe(caminho, workspace.pasta) : modulo && modulo === workspace.nome,
    )
    const destinoApp = (caminho ?? destino?.pasta)?.startsWith('apps/')
    const proprio = caminho ? dentroDe(caminho, pasta) : modulo && modulo === nome

    if (pacote && destinoApp && !alias) {
      problema('pacote-app', 'Pacotes não podem importar de apps.')
    }
    if (pacote && alias) {
      problema('alias-app', 'O alias @/ é reservado ao código dos apps.')
    }
    if (pacote && relativo && !proprio) {
      problema('relativo-externo', 'O caminho relativo sai do próprio pacote.')
    }
    if (!pacote && destinoApp && !proprio) {
      problema('app-app', 'Apps não podem importar de outros apps.')
    }
    if (
      pasta === regras.contratos.pasta &&
      !proprio &&
      modulo !== regras.contratos.dependencia &&
      !(arquivoDeTeste.test(file) && modulo === regras.contratos.dependenciaDeTeste)
    ) {
      problema('contratos-dependencia', 'Contratos só pode importar Zod e código próprio.')
    }
    if (pasta === regras.tema.pasta && regras.tema.proibidos.test(modulo ?? '')) {
      problema('tema-react', 'Tema não pode importar React nem React DOM.')
    }
    if (pasta !== regras.banco.dono && specifier.startsWith(regras.banco.escopo)) {
      problema('supabase-core', 'Somente apps/core pode importar módulos @supabase/.')
    }
    if (
      pacote &&
      destino?.pasta.startsWith('packages/') &&
      !proprio &&
      !Object.hasOwn(dependencias, destino.nome)
    ) {
      problema('dependencia-ausente', 'Declare o pacote importado em dependencies no package.json.')
    }
  }

  return problemas
}

function* arquivos(pasta) {
  if (!existsSync(pasta)) return
  for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, entrada.name)
    if (entrada.isDirectory()) yield* arquivos(caminho)
    else if (entrada.isFile() && extensoes.test(entrada.name)) yield caminho
  }
}

function lerWorkspaces(raiz) {
  const workspaces = []
  for (const grupo of regras.grupos) {
    const diretorio = join(raiz, grupo)
    if (!existsSync(diretorio)) continue
    for (const entrada of readdirSync(diretorio, { withFileTypes: true })) {
      if (!entrada.isDirectory()) continue
      const pasta = grupo + '/' + entrada.name
      const arquivo = join(raiz, pasta, 'package.json')
      const manifesto = existsSync(arquivo) ? JSON.parse(readFileSync(arquivo, 'utf8')) : {}
      const { name: nome, dependencies: dependencias = {} } = manifesto
      workspaces.push({ pasta, nome, dependencias })
    }
  }
  return workspaces
}

export function checkRepo(raiz) {
  const workspaces = lerWorkspaces(raiz)
  return workspaces.flatMap(({ pasta }) =>
    Array.from(arquivos(join(raiz, pasta, 'src'))).flatMap((arquivo) => {
      const file = relative(raiz, arquivo).split(sep).join('/')
      return checkSource(readFileSync(arquivo, 'utf8'), file, workspaces)
    }),
  )
}

const caminhoDoScript = fileURLToPath(import.meta.url)
if (process.argv[1] && resolve(process.argv[1]) === caminhoDoScript) {
  const problemas = checkRepo(fileURLToPath(new URL('..', import.meta.url)))
  for (const { file, line, rule, specifier, mensagem } of problemas) {
    console.error(`${file}:${line}  [${rule}]  ${JSON.stringify(specifier)}  ${mensagem}`)
  }
  if (problemas.length > 0) process.exitCode = 1
  else console.log('check-fronteiras: nenhuma violação encontrada.')
}
