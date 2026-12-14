import { describe, expect, it } from 'vitest'
import { brandSchema } from './schema'
import { createBrandStorage, CSS_CACHE_KEY, type KeyValueStorage } from './storage'

const brand = brandSchema.parse({ name: 'Teste', colors: { primary: '#3CC8C1' } })

/** Armazenamento na memória, como o que o aplicativo de celular entregaria. */
function memoria(limite = Infinity) {
  const dados = new Map<string, string>()
  const storage: KeyValueStorage = {
    getItem: (key) => dados.get(key) ?? null,
    setItem: (key, value) => {
      if (dados.size >= limite && !dados.has(key)) throw new Error('sem espaço')
      dados.set(key, value)
    },
    removeItem: (key) => void dados.delete(key),
  }
  return { dados, storage }
}

describe('createBrandStorage', () => {
  it('salva e lê a marca e a preferência de tema no armazenamento recebido', () => {
    const { dados, storage } = memoria()
    const salvo = createBrandStorage(() => storage)
    expect(salvo.loadBrand()).toBeNull()
    expect(salvo.loadThemePreference()).toBeNull()

    expect(salvo.saveBrand(brand, ':root{}')).toBe(true)
    salvo.saveThemePreference('light')

    expect(salvo.loadBrand()).toEqual(brand)
    expect(salvo.loadThemePreference()).toBe('light')
    expect(dados.get(CSS_CACHE_KEY)).toBe(':root{}')
  })

  it('ignora marca e preferência salvas com formato inválido', () => {
    const { dados, storage } = memoria()
    const salvo = createBrandStorage(() => storage)
    dados.set('ib-brand-v2', '{"name":')
    dados.set('ib-theme', 'sepia')
    expect(salvo.loadBrand()).toBeNull()
    expect(salvo.loadThemePreference()).toBeNull()
  })

  it('se a marca e o CSS não couberem juntos, nenhum dos dois fica salvo', () => {
    const { dados, storage } = memoria(1)
    const salvo = createBrandStorage(() => storage)
    expect(salvo.saveBrand(brand, ':root{}')).toBe(false)
    expect(dados.size).toBe(0)
  })

  it('armazenamento bloqueado não derruba: lê vazio e não salva', () => {
    const salvo = createBrandStorage(() => {
      throw new Error('bloqueado')
    })
    expect(salvo.loadBrand()).toBeNull()
    expect(salvo.loadThemePreference()).toBeNull()
    expect(salvo.saveBrand(brand, ':root{}')).toBe(false)
    expect(() => salvo.saveThemePreference('dark')).not.toThrow()
    expect(() => salvo.clearBrand()).not.toThrow()
  })
})
