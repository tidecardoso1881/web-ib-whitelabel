import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { defaultBrand, presetBrands } from '@ib/ui/theme/brands'
import { BrandContext, type BrandContextValue } from './BrandContext'
import {
  brandCss,
  deriveTokens,
  parseBrand,
  type BrandConfig,
  type ThemeMode,
  SHARE_KEY,
  decodeBrand,
  encodeBrand,
  readShareCode,
} from '@ib/tema'
import {
  clearBrand,
  loadBrand,
  loadThemePreference,
  saveBrand,
  saveThemePreference,
  type ThemePreference,
} from './brand/storage'

const STYLE_ID = 'ib-brand'
const SAVE_DELAY_MS = 300
/** Páginas da vitrine que aceitam marca vinda de link (o portal, não). */
const SHARE_ROUTES = ['/tema', '/montar', '/entrar']
const acceptsSharedBrand = (path: string) =>
  path === '/' || SHARE_ROUTES.some((r) => path === r || path.startsWith(`${r}/`))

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

export function BrandProvider({
  children,
  initialBrand,
  persist = true,
}: {
  children: ReactNode
  initialBrand?: BrandConfig
  persist?: boolean
}) {
  const [brand, setBrandState] = useState<BrandConfig>(
    () => initialBrand ?? loadBrand() ?? defaultBrand,
  )
  const [themePreference, setThemePref] = useState<ThemePreference | null>(loadThemePreference)
  const [system, setSystem] = useState<ThemeMode>(systemTheme)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  // Marca mais recente, para edições assíncronas (ex.: envio de imagem) não usarem uma versão antiga.
  const brandRef = useRef(brand)
  const saveTimer = useRef<number | undefined>(undefined)

  const theme: ThemeMode =
    themePreference === 'system' ? system : (themePreference ?? brand.defaultTheme)

  /** Valida e aplica uma nova marca na hora; salva no navegador logo depois. Inválida = ignorada. */
  const commit = useCallback(
    (candidate: unknown) => {
      const next = parseBrand(candidate)
      if (!next) return
      brandRef.current = next
      setBrandState(next)
      if (!persist) return
      window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => {
        saveTimer.current = undefined
        setStorageWarning(
          saveBrand(next, brandCss(next))
            ? null
            : 'Não foi possível salvar a marca neste navegador. Tente imagens menores.',
        )
      }, SAVE_DELAY_MS)
    },
    [persist],
  )

  const updateBrand = useCallback(
    (change: (current: BrandConfig) => BrandConfig) => commit(change(brandRef.current)),
    [commit],
  )

  // Ao sair (fechar a aba ou desmontar), grava na hora o que ainda estava esperando.
  useEffect(() => {
    if (!persist) return
    const flush = () => {
      if (saveTimer.current === undefined) return
      window.clearTimeout(saveTimer.current)
      saveTimer.current = undefined
      saveBrand(brandRef.current, brandCss(brandRef.current))
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [persist])

  // Marca vinda de link compartilhado (#marca=...) tem prioridade.
  useEffect(() => {
    if (initialBrand || !persist || !acceptsSharedBrand(window.location.pathname)) return
    const code = readShareCode(window.location.hash)
    if (!code) return
    void decodeBrand(code).then((shared) => {
      if (shared) commit(shared)
      const url = new URL(window.location.href)
      url.hash = ''
      window.history.replaceState(window.history.state, '', url)
    })
  }, [commit, initialBrand, persist])

  // Acompanha a preferência de tema do sistema.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)')
    if (!mq) return
    const onChange = () => setSystem(mq.matches ? 'light' : 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Aplica a marca e o tema na página antes de qualquer efeito de layout das telas. Telas que
  // leem o estilo no próprio efeito de layout (ex.: abas e diálogos do Radix) forçam o cálculo de
  // estilos; se a marca ainda não estivesse na página, esse cálculo usaria as cores padrão e, ao
  // chegar a marca, todo texto com `transition-colors` animaria do padrão para o tema (piscando e
  // com contraste baixo por ~130 ms). O efeito de inserção roda antes de todos os de layout.
  useInsertionEffect(() => {
    writeStyle(brandCss(brand))
  }, [brand])

  useInsertionEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useLayoutEffect(() => {
    document.title = brand.name ? `${brand.name} · Internet Banking` : 'Internet Banking'
    setFavicon(brand.logo.symbol ?? brand.logo.default)
  }, [brand])

  const setThemePreference = useCallback(
    (pref: ThemePreference) => {
      if (persist) saveThemePreference(pref)
      setThemePref(pref)
    },
    [persist],
  )

  const resetBrand = useCallback(() => {
    window.clearTimeout(saveTimer.current)
    if (persist) clearBrand()
    setStorageWarning(null)
    brandRef.current = defaultBrand
    setBrandState(defaultBrand)
  }, [persist])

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
      updateBrand,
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
      updateBrand,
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
