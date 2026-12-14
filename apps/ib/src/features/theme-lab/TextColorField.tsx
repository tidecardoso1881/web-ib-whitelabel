import { useBrand } from '@/theme/BrandContext'
import { darkBackgrounds } from '@/theme/brand/derive'
import { isWhite, textSuggestions } from '@/theme/brand/palette'
import type { BrandConfig } from '@/theme/brand/schema'

/**
 * Cor do texto no tema escuro: uma paleta de cores claras, começando pelo branco. Só
 * aparecem as que ficam legíveis no fundo atual. (No tema claro o texto usa a secundária.)
 */
export function TextColorField({
  set,
}: {
  set: (change: (b: BrandConfig) => BrandConfig) => void
}) {
  const { brand } = useBrand()
  const { primary } = brand.colors
  const options = textSuggestions(
    primary,
    brand.colors.secondary ?? primary,
    darkBackgrounds(brand),
  )
  const current = brand.colors.text ?? options[0]
  const pick = (c: string) =>
    set((b) => ({
      ...b,
      id: 'personalizada',
      colors: { ...b.colors, text: isWhite(c) ? undefined : c },
    }))

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-label text-content">Cor do texto</span>
      {options.length > 0 ? (
        <div role="group" aria-label="Cor do texto" className="flex flex-wrap gap-2">
          {options.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-label={i === 0 ? 'Texto branco' : `Texto ${c}`}
              aria-pressed={current === c}
              title={c}
              onClick={() => pick(c)}
              className={`grid size-8 place-items-center rounded-md border-2 text-detail font-bold focus-visible:outline-2 focus-visible:outline-line-focus ${
                current === c ? 'border-brand-primary' : 'border-line-subtle'
              }`}
              style={{ background: darkBackgrounds(brand)[0], color: c }}
            >
              Aa
            </button>
          ))}
        </div>
      ) : (
        <p className="text-detail text-warning">
          O fundo está claro demais para texto claro. Escolha um fundo mais escuro.
        </p>
      )}
    </div>
  )
}
