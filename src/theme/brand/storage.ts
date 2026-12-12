import { parseBrand, type BrandConfig } from './schema'

// v2: o banco passou a nascer neutro; marcas salvas antes disso não valem mais.
const BRAND_KEY = 'ib-brand-v2'
const THEME_KEY = 'ib-theme'
/** CSS pronto da marca, lido pelo script do index.html antes do React (evita piscar). */
export const CSS_CACHE_KEY = 'ib-brand-css-v2'

export type ThemePreference = 'dark' | 'light' | 'system'

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false // navegador sem espaço ou bloqueado
  }
}

export function loadBrand(): BrandConfig | null {
  const raw = safeGet(BRAND_KEY)
  if (!raw) return null
  try {
    return parseBrand(JSON.parse(raw))
  } catch {
    return null
  }
}

/** Salva a marca. Retorna false se não couber (ex.: imagens grandes demais). */
export function saveBrand(brand: BrandConfig, css: string): boolean {
  // A marca e o CSS pronto precisam ficar iguais: se um falhar, nenhum dos dois fica salvo.
  if (safeSet(BRAND_KEY, JSON.stringify(brand)) && safeSet(CSS_CACHE_KEY, css)) return true
  clearBrand()
  return false
}

export function clearBrand() {
  try {
    localStorage.removeItem(BRAND_KEY)
    localStorage.removeItem(CSS_CACHE_KEY)
  } catch {
    /* nada a fazer */
  }
}

export function loadThemePreference(): ThemePreference | null {
  const v = safeGet(THEME_KEY)
  return v === 'dark' || v === 'light' || v === 'system' ? v : null
}

export function saveThemePreference(pref: ThemePreference) {
  safeSet(THEME_KEY, pref)
}
