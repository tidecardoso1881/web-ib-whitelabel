import { createContext, useContext } from 'react'
import type { BrandTokens } from './brand/derive'
import type { BrandConfig, ThemeMode } from './brand/schema'
import type { ThemePreference } from './brand/storage'

export interface BrandContextValue {
  /** Marca atual (já validada). */
  brand: BrandConfig
  /** Marcas prontas para escolher. */
  presets: BrandConfig[]
  /** Troca a marca inteira. */
  setBrand: (brand: BrandConfig) => void
  /** Altera parte da marca atual, ao vivo. */
  updateBrand: (change: (current: BrandConfig) => BrandConfig) => void
  /** Volta para a marca padrão e apaga o que estava salvo. */
  resetBrand: () => void
  /** Preferência de tema escolhida pelo usuário (null = segue a marca). */
  themePreference: ThemePreference | null
  setThemePreference: (pref: ThemePreference) => void
  /** Tema efetivamente aplicado. */
  theme: ThemeMode
  /** Cores calculadas da marca para o tema atual. */
  tokens: BrandTokens
  /** Gera o link compartilhável da marca atual. */
  createShareLink: () => Promise<string>
  /** Aviso quando a marca não pôde ser salva no navegador. */
  storageWarning: string | null
}

export const BrandContext = createContext<BrandContextValue | null>(null)

export function useBrand(): BrandContextValue {
  const ctx = useContext(BrandContext)
  if (!ctx) throw new Error('useBrand precisa estar dentro de <BrandProvider>')
  return ctx
}
