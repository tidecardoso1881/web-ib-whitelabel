import { Sparkles } from 'lucide-react'
import { useContext, useState } from 'react'
import { ToastContext } from '@ib/ui/feedback/toastContext'
import { neutralBrand } from '@ib/ui/theme/brands'
import { useBrand } from '@ib/ui/theme/BrandContext'
import {
  backgroundFor,
  isChromatic,
  suggestPalettes,
  type PaletteSuggestion,
  type BrandConfig,
} from '@ib/tema'
import { extractColors } from '@/theme/brand/extractColors'

/**
 * "Sugerir cores": lê as cores do logo (ou da imagem do login, se o logo for de uma cor só,
 * preto ou cinza) e propõe combinações pela teoria das cores. Um clique aplica.
 */
export function ColorSuggestions({
  set,
}: {
  set: (change: (b: BrandConfig) => BrandConfig) => void
}) {
  const { brand, tokens } = useBrand()
  const toast = useContext(ToastContext)
  const [list, setList] = useState<PaletteSuggestion[] | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const warn = (title: string, description?: string) => {
    if (toast) toast({ title, description })
    else setNote(title)
  }

  const suggest = async () => {
    const { default: normal, negative, symbol } = brand.logo
    const logos = [normal, negative, symbol].filter((s): s is string => !!s)
    if (logos.length === 0) {
      setList(null)
      setNote(null)
      warn(
        'Nenhum logo carregado',
        'Envie o logo em "Importar logo" para receber sugestões de cores.',
      )
      return
    }
    setBusy(true)
    setNote(null)
    try {
      let colors: string[] = []
      for (const src of logos) {
        colors = (await extractColors(src)).filter(isChromatic)
        if (colors.length) break
      }
      let from = 'do seu logo'
      if (colors.length === 0 && brand.login.image) {
        colors = (await extractColors(brand.login.image)).filter(isChromatic)
        from = 'da imagem do login'
      }
      if (colors.length === 0) {
        setList(null)
        warn(
          'Seu logo não tem cores para sugerir',
          'Ele é preto, branco ou cinza. Envie uma imagem do login colorida ou escolha as cores à mão.',
        )
        return
      }
      setList(
        suggestPalettes(
          colors[0],
          brand.colors.base ?? neutralBrand.colors.base ?? tokens['bg-app'],
        ),
      )
      setNote(`Sugestões a partir ${from}.`)
    } catch {
      warn('Não foi possível ler o logo', 'Tente enviar o arquivo de novo.')
    } finally {
      setBusy(false)
    }
  }

  const apply = (s: PaletteSuggestion) =>
    set((b) => ({
      ...b,
      id: 'personalizada',
      colors: { ...b.colors, primary: s.primary, secondary: s.secondary },
      // O fundo acompanha a combinação: início, fim (e pontos da malha) em tons escuros dela.
      background: { ...b.background, colors: backgroundFor(s) },
    }))

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={suggest}
        disabled={busy}
        className="inline-flex w-fit items-center gap-2 rounded-pill border border-brand-primary px-3 py-1.5 text-detail text-brand-primary hover:bg-brand-primary-subtle focus-visible:outline-2 focus-visible:outline-line-focus disabled:opacity-50"
      >
        <Sparkles aria-hidden className="size-4" />
        Sugerir cores
      </button>
      {note && <p className="text-caption text-content-secondary">{note}</p>}
      {list && (
        <ul aria-label="Sugestões de cores" className="grid grid-cols-2 gap-2">
          {list.map((s) => {
            const on = brand.colors.primary === s.primary && brand.colors.secondary === s.secondary
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => apply(s)}
                  className={`flex w-full items-center gap-2 rounded-md border-2 p-2 text-left text-caption text-content focus-visible:outline-2 focus-visible:outline-line-focus ${
                    on
                      ? 'border-brand-primary'
                      : 'border-line-subtle hover:border-content-secondary'
                  }`}
                >
                  <span aria-hidden className="flex shrink-0 overflow-hidden rounded-sm">
                    <span className="size-5" style={{ background: s.primary }} />
                    <span className="size-5" style={{ background: s.secondary }} />
                  </span>
                  {s.name}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
