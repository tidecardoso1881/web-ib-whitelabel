import { parseBrand, type BrandConfig } from './schema'

// v2: o banco passou a nascer neutro; marcas salvas antes disso não valem mais.
const BRAND_KEY = 'ib-brand-v2'
const THEME_KEY = 'ib-theme'
/** CSS pronto da marca, lido pelo script do index.html antes do React (evita piscar). */
export const CSS_CACHE_KEY = 'ib-brand-css-v2'

export type ThemePreference = 'dark' | 'light' | 'system'

/**
 * O pedaço do Web Storage que o pacote usa. No navegador, o `localStorage` serve como está;
 * no aplicativo de celular, um adaptador com estes três métodos.
 */
export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/**
 * Salva e lê a marca e o tema no armazenamento que o app entregar.
 *
 * `getStorage` é chamado a cada uso, dentro do try: só ler `localStorage` já lança num
 * navegador com o armazenamento bloqueado, e isso não pode derrubar a página.
 */
export function createBrandStorage(getStorage: () => KeyValueStorage) {
  function safeGet(key: string): string | null {
    try {
      return getStorage().getItem(key)
    } catch {
      return null
    }
  }

  function safeSet(key: string, value: string): boolean {
    try {
      getStorage().setItem(key, value)
      return true
    } catch {
      return false // sem espaço ou bloqueado
    }
  }

  function loadBrand(): BrandConfig | null {
    const raw = safeGet(BRAND_KEY)
    if (!raw) return null
    try {
      return parseBrand(JSON.parse(raw))
    } catch {
      return null
    }
  }

  function clearBrand() {
    try {
      const storage = getStorage()
      storage.removeItem(BRAND_KEY)
      storage.removeItem(CSS_CACHE_KEY)
    } catch {
      /* nada a fazer */
    }
  }

  /** Salva a marca. Retorna false se não couber (ex.: imagens grandes demais). */
  function saveBrand(brand: BrandConfig, css: string): boolean {
    // A marca e o CSS pronto precisam ficar iguais: se um falhar, nenhum dos dois fica salvo.
    if (safeSet(BRAND_KEY, JSON.stringify(brand)) && safeSet(CSS_CACHE_KEY, css)) return true
    clearBrand()
    return false
  }

  function loadThemePreference(): ThemePreference | null {
    const v = safeGet(THEME_KEY)
    return v === 'dark' || v === 'light' || v === 'system' ? v : null
  }

  function saveThemePreference(pref: ThemePreference) {
    safeSet(THEME_KEY, pref)
  }

  return { loadBrand, saveBrand, clearBrand, loadThemePreference, saveThemePreference }
}
