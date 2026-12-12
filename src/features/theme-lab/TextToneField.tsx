import { useId } from 'react'
import { useBrand } from '@/theme/BrandContext'
import { AA_TEXT, textContrast } from '@/theme/brand/derive'
import { textTones, type BrandConfig, type TextTone } from '@/theme/brand/schema'

const labels: Record<TextTone, string> = {
  auto: 'Automático',
  light: 'Texto claro',
  dark: 'Texto escuro',
}

/**
 * Cor do texto no tema escuro. "Automático" escolhe o mais legível no fundo. Claro ou
 * escuro só podem ser escolhidos quando ficam legíveis no fundo atual.
 */
export function TextToneField({ set }: { set: (change: (b: BrandConfig) => BrandConfig) => void }) {
  const { brand } = useBrand()
  const name = useId()
  const contrast = textContrast(brand)
  const readable = (t: TextTone) => t === 'auto' || contrast[t] >= AA_TEXT
  const current = brand.textTone
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-label text-content">Cor do texto</legend>
      <div className="flex flex-wrap gap-2">
        {textTones.map((t) => {
          const ok = readable(t)
          return (
            <label
              key={t}
              className={`rounded-pill border px-3 py-1 text-detail ${
                current === t
                  ? 'border-brand-fill bg-brand-fill text-on-brand'
                  : 'border-line-subtle text-content'
              } ${ok ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
            >
              <input
                type="radio"
                name={name}
                value={t}
                checked={current === t}
                disabled={!ok}
                onChange={() => set((b) => ({ ...b, id: 'personalizada', textTone: t }))}
                className="sr-only"
              />
              {labels[t]}
            </label>
          )
        })}
      </div>
      {(!readable('light') || !readable('dark')) && (
        <p className="text-caption text-content-secondary">
          {!readable('light') ? 'Texto claro' : 'Texto escuro'} fica difícil de ler neste fundo, por
          isso está bloqueado.
        </p>
      )}
      {current !== 'auto' && !readable(current) && (
        <p className="text-detail text-warning">
          Com o fundo novo, esta cor de texto ficou difícil de ler. Volte para Automático.
        </p>
      )}
    </fieldset>
  )
}
