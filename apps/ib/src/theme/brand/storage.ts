import { createBrandStorage } from '@ib/tema'

// A lógica (chaves, validação, marca e CSS salvos juntos) está em @ib/tema, que não conhece o
// navegador. Aqui só se diz onde guardar: no localStorage.
export { CSS_CACHE_KEY, type ThemePreference } from '@ib/tema'

export const { loadBrand, saveBrand, clearBrand, loadThemePreference, saveThemePreference } =
  createBrandStorage(() => localStorage)
