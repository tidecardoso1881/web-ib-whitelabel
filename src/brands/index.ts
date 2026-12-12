import { brandSchema, type BrandConfig } from '@/theme/brand/schema'

/** Marcas prontas (logos em public/brands), usadas na página de teste /tema. */
export const presetBrands: BrandConfig[] = [
  brandSchema.parse({
    id: 'sinergia-soft',
    name: 'Sinergia Soft',
    tagline: 'Tecnologia e Inovação',
    colors: { primary: '#3CC8C1', secondary: '#7FA7FF', base: '#0B1220', baseEnd: '#0D3B40' },
    logo: {
      default: '/brands/sinergia-soft/logo.svg',
      negative: '/brands/sinergia-soft/logo-negativo.svg',
      symbol: '/brands/sinergia-soft/symbol.svg',
    },
    background: { style: 'gradient' },
    login: { layout: 'split-left' },
    fonts: { brand: 'Montserrat' },
    defaultTheme: 'dark',
  }),
  brandSchema.parse({
    id: 'aurora',
    name: 'Banco Aurora',
    tagline: 'Seu dia começa aqui',
    colors: { primary: '#F28C28', secondary: '#E0457B', base: '#1A1020', baseEnd: '#3A1A2E' },
    logo: {
      default: '/brands/aurora/logo.svg',
      negative: '/brands/aurora/logo-negativo.svg',
      symbol: '/brands/aurora/symbol.svg',
    },
    background: { style: 'gradient' },
    login: { layout: 'background-card' },
    fonts: { brand: 'Montserrat' },
    defaultTheme: 'light',
  }),
]

/**
 * Marca inicial do internet banking (pedido do Tide): o banco nasce em preto, cinza e branco,
 * sem logo, e só muda com o que o visitante escolhe. A ferramenta que o customiza usa as cores
 * da Sinergia Soft (classe .ib-tool em theme.css).
 */
export const neutralBrand: BrandConfig = brandSchema.parse({
  id: 'neutra',
  // Sem nome: no IB o nome do banco nunca aparece em texto, só o logo.
  name: '',
  tagline: '',
  colors: { primary: '#B5B5B5', secondary: '#7A7A7A', base: '#111111', baseEnd: '#2B2B2B' },
  logo: {},
  background: { style: 'gradient' },
  login: { layout: 'split-left' },
  fonts: { brand: 'Montserrat' },
  defaultTheme: 'dark',
})

export const defaultBrand = neutralBrand
