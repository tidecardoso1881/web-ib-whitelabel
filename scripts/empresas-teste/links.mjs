// Gera um link por empresa de teste que abre o editor já montado (#marca=...).
// Mesmo formato do packages/tema/src/share.ts: JSON compactado (deflate-raw) em base64url.
import { readFileSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'

const base = process.argv[2] ?? 'http://localhost:5173'
const empresas = JSON.parse(readFileSync(new URL('./empresas.json', import.meta.url), 'utf8'))

for (const e of empresas) {
  const dir = `/brands/teste/${e.id}`
  const brand = {
    id: 'personalizada',
    name: e.nome,
    tagline: '',
    colors: { primary: e.primary, secondary: e.secondary, base: e.base, baseEnd: e.baseEnd },
    logo: {
      default: `${dir}/logo.svg`,
      negative: `${dir}/logo-negativo.svg`,
      symbol: `${dir}/simbolo.svg`,
    },
    background: { style: 'gradient' },
    login: { layout: e.layout, image: `${dir}/login.svg` },
    fonts: { brand: e.font },
    defaultTheme: e.theme,
  }
  const code = deflateRawSync(Buffer.from(JSON.stringify(brand))).toString('base64url')
  console.log(`${e.nome}\t${base}/montar#marca=${code}`)
}
