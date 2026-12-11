import { brandSchema, type BrandConfig } from '@/theme/brand/schema'

/** Marcas prontas (logos em public/brands). A primeira é a padrão. */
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

export const defaultBrand = presetBrands[0]

/**
 * Ponto de partida do editor "Monte seu banco" (pedido do Tide): preto, cinza e branco, sem
 * logo e sem a cor de nenhuma marca, para a primeira cor que o visitante vê ser a dele.
 */
export const neutralBrand: BrandConfig = brandSchema.parse({
  id: 'neutra',
  name: 'Seu banco',
  tagline: '',
  colors: { primary: '#B5B5B5', secondary: '#7A7A7A', base: '#111111', baseEnd: '#2B2B2B' },
  logo: {},
  background: { style: 'gradient' },
  login: { layout: 'split-left' },
  fonts: { brand: 'Montserrat' },
  defaultTheme: 'dark',
})
