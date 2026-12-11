import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { defaultBrand, presetBrands } from '@/brands'
import { BrandContext, type BrandContextValue } from './BrandContext'
import { brandCss, deriveTokens } from './brand/derive'
import { parseBrand, type BrandConfig, type ThemeMode } from './brand/schema'
import { SHARE_KEY, decodeBrand, encodeBrand, readShareCode } from './brand/share'
import {
  clearBrand,
  loadBrand,
  loadThemePreference,
  saveBrand,
  saveThemePreference,
  type ThemePreference,
} from './brand/storage'

const STYLE_ID = 'ib-brand'

function systemTheme(): ThemeMode {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function writeStyle(css: string) {
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = STYLE_ID
    document.head.appendChild(el)
  }
  el.textContent = css
}

function setFavicon(href?: string) {
  if (!href) return
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.href = href
}

export function BrandProvider({ children }: { children: ReactNode }) {
  const [brand, setBrandState] = useState<BrandConfig>(() => loadBrand() ?? defaultBrand)
  const [themePreference, setThemePref] = useState<ThemePreference | null>(loadThemePreference)
  const [system, setSystem] = useState<ThemeMode>(systemTheme)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  const theme: ThemeMode =
    themePreference === 'system' ? system : (themePreference ?? brand.defaultTheme)

  /** Valida, salva no navegador e aplica uma nova marca. Inválida = ignorada. */
  const commit = useCallback((candidate: unknown) => {
    const next = parseBrand(candidate)
    if (!next) return
    setStorageWarning(
      saveBrand(next, brandCss(next))
        ? null
        : 'Não foi possível salvar a marca neste navegador. Tente imagens menores.',
    )
    setBrandState(next)
  }, [])

  // Marca vinda de link compartilhado (#marca=...) tem prioridade.
  useEffect(() => {
    const code = readShareCode(window.location.hash)
    if (!code) return
    void decodeBrand(code).then((shared) => {
      if (shared) commit(shared)
      const url = new URL(window.location.href)
      url.hash = ''
      window.history.replaceState(null, '', url)
    })
  }, [commit])

  // Acompanha a preferência de tema do sistema.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)')
    if (!mq) return
    const onChange = () => setSystem(mq.matches ? 'light' : 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Aplica a marca na página (antes de pintar, para não piscar).
  useLayoutEffect(() => {
    writeStyle(brandCss(brand))
    document.title = `${brand.name} · Internet Banking`
    setFavicon(brand.logo.symbol ?? brand.logo.default)
  }, [brand])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const setThemePreference = useCallback((pref: ThemePreference) => {
    saveThemePreference(pref)
    setThemePref(pref)
  }, [])

  const resetBrand = useCallback(() => {
    clearBrand()
    setStorageWarning(null)
    setBrandState(defaultBrand)
  }, [])

  const createShareLink = useCallback(async () => {
    const url = new URL(window.location.href)
    url.hash = `${SHARE_KEY}=${await encodeBrand(brand)}`
    return url.toString()
  }, [brand])

  const value = useMemo<BrandContextValue>(
    () => ({
      brand,
      presets: presetBrands,
      // Toda alteração passa pela validação; se for inválida, a marca atual continua.
      setBrand: commit,
      updateBrand: (change) => commit(change(brand)),
      resetBrand,
      themePreference,
      setThemePreference,
      theme,
      tokens: deriveTokens(brand, theme),
      createShareLink,
      storageWarning,
    }),
    [
      brand,
      commit,
      resetBrand,
      themePreference,
      setThemePreference,
      theme,
      createShareLink,
      storageWarning,
    ],
  )

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>
}
