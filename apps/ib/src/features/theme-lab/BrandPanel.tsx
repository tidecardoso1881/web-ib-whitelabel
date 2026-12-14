import { X } from 'lucide-react'
import { useId, useState, type ChangeEvent, type ReactNode } from 'react'
import { useBrand } from '@/theme/BrandContext'
import { brandFonts, imageSource, loginLayouts, type BrandConfig } from '@/theme/brand/schema'
import { AA_TEXT, deriveTokens, wcagContrast } from '@/theme/brand/derive'
import { isSafeSvgDataUrl } from './svgSafety'
import { BackgroundEditor, GradientTypePicker } from './BackgroundEditor'
import { ColorSuggestions } from './ColorSuggestions'
import { TextColorField } from './TextColorField'
import { themeLabels, layoutLabels } from './labels'

const MAX_UPLOAD_BYTES = 1_000_000
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']

/** Lê uma imagem enviada pelo visitante, com tipo e tamanho validados. */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ACCEPTED.includes(file.type)) return reject(new Error('Use PNG, JPG, WEBP ou SVG.'))
    if (file.size > MAX_UPLOAD_BYTES) return reject(new Error('A imagem deve ter até 1 MB.'))
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result)
      if (!imageSource.safeParse(result).success) reject(new Error('Imagem inválida.'))
      else if (!isSafeSvgDataUrl(result))
        reject(new Error('Este SVG tem código embutido. Exporte o logo de novo ou use PNG.'))
      else resolve(result)
    }
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.readAsDataURL(file)
  })
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-label text-content">{label}</span>
      {children}
    </label>
  )
}

function Group({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <fieldset id={id} className="flex flex-col gap-3 border-t border-line-subtle pt-4">
      <legend className="pr-2 text-subtitle text-brand-primary">{title}</legend>
      {children}
    </fieldset>
  )
}

const inputClass =
  'h-control-sm rounded-md border border-line-subtle bg-surface px-3 text-detail text-content'
const buttonClass =
  'h-control-sm rounded-md border border-brand-primary px-4 text-button text-brand-primary hover:bg-brand-primary-subtle'

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <Field label={label}>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-control-sm w-12 cursor-pointer rounded-md border border-line-subtle bg-transparent"
        />
        <code className="text-detail text-content-secondary">{value}</code>
      </span>
    </Field>
  )
}

function Choice<T extends string>({
  options,
  labels,
  value,
  onChange,
}: {
  options: readonly T[]
  labels: Record<T, string>
  value: T
  onChange: (v: T) => void
}) {
  const name = useId()
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <label
          key={opt}
          className={`cursor-pointer rounded-pill border px-3 py-1 text-detail ${
            value === opt
              ? 'border-brand-fill bg-brand-fill text-on-brand'
              : 'border-line-subtle text-content'
          }`}
        >
          <input
            type="radio"
            name={name}
            value={opt}
            checked={value === opt}
            onChange={() => onChange(opt)}
            className="sr-only"
          />
          {labels[opt]}
        </label>
      ))}
    </div>
  )
}

/**
 * Quadrado de envio: mostra a miniatura do arquivo enviado ou um X quando ainda não há
 * arquivo. Clicar no quadrado envia ou troca o arquivo.
 */
function UploadTile({
  label,
  hint,
  src,
  surface,
  wide = false,
  onChange,
}: {
  label: string
  hint: string
  src?: string
  surface: 'light' | 'dark'
  /** Retângulo (imagem) em vez de quadrado (logo). */
  wide?: boolean
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <label className="group flex cursor-pointer flex-col items-center gap-1 text-center">
      <input
        type="file"
        accept={ACCEPTED.join(',')}
        aria-label={`${src ? 'Trocar' : 'Enviar'} ${wide ? label.toLowerCase() : `logo ${label.toLowerCase()}`}`}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        className={`grid w-full place-items-center overflow-hidden rounded-md border-2 ${wide ? 'aspect-video' : 'aspect-square p-2'} peer-focus-visible:outline-2 peer-focus-visible:outline-line-focus ${
          src
            ? `border-brand-primary ${surface === 'dark' ? 'bg-overlay' : 'bg-light'}`
            : 'border-dashed border-line-subtle text-content-secondary group-hover:border-brand-primary'
        }`}
      >
        {src ? (
          <img
            src={src}
            alt=""
            className={wide ? 'size-full object-cover' : 'max-h-full max-w-full object-contain'}
          />
        ) : (
          <X aria-hidden className="size-8" />
        )}
      </span>
      <span className="text-caption font-bold text-content">{label}</span>
      <span className="text-caption text-content-secondary">
        {src ? 'Enviado' : 'Sem arquivo'} · {hint}
      </span>
    </label>
  )
}

interface BrandPanelProps {
  /**
   * Mostra marca pronta, nome e slogan (página de teste /tema). No editor da vitrine fica
   * desligado: o visitante monta a própria marca, e nome e slogan ficam para depois.
   */
  showIdentity?: boolean
  /** Mostra a escolha da fonte dos títulos (no editor fica tudo em Roboto; escolha no backlog). */
  showFont?: boolean
  /** Mostra o botão Compartilhar (no editor, fica para o fim da jornada; backlog). */
  showShare?: boolean
  /** Mostra o grupo Login (no editor, o layout é escolhido acima da prévia). */
  showLogin?: boolean
  /** Marca de "Voltar ao padrão". Sem ela, volta à marca padrão do site. */
  resetTo?: BrandConfig
}

/** Painel para editar a marca ao vivo em "Monte seu banco". */
export function BrandPanel({
  showIdentity = true,
  showLogin = true,
  showFont = true,
  showShare = true,
  resetTo,
}: BrandPanelProps = {}) {
  const {
    brand,
    presets,
    setBrand,
    updateBrand,
    resetBrand,
    themePreference,
    setThemePreference,
    theme,
    createShareLink,
    storageWarning,
    tokens,
  } = useBrand()
  const [message, setMessage] = useState<string | null>(null)
  const lowContrast =
    wcagContrast(brand.colors.primary, deriveTokens(brand, theme)['bg-app']) < AA_TEXT
  const hasUploads = [
    brand.logo.default,
    brand.logo.negative,
    brand.logo.symbol,
    brand.background.image,
    brand.login.image,
  ].some((v) => v?.startsWith('data:'))

  const set = (change: (b: BrandConfig) => BrandConfig) => updateBrand((b) => change(b))

  const upload =
    (apply: (b: BrandConfig, src: string) => BrandConfig) =>
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      e.target.value = ''
      if (!file) return
      try {
        const src = await readImage(file)
        updateBrand((b) => apply(b, src))
        setMessage(null)
      } catch (err) {
        setMessage(err instanceof Error ? err.message : 'Falha ao enviar a imagem.')
      }
    }

  const copyLink = async () => {
    let link: string
    try {
      link = await createShareLink()
    } catch {
      setMessage(
        'Este navegador não consegue gerar o link. Use Chrome, Edge ou Firefox atualizados.',
      )
      return
    }
    try {
      await navigator.clipboard.writeText(link)
      setMessage(
        hasUploads
          ? 'Link copiado. As imagens que você enviou não cabem no link: quem abrir verá o nome no lugar do logo.'
          : 'Link copiado.',
      )
    } catch {
      setMessage(link)
    }
  }

  return (
    <aside
      aria-label="Personalizar marca"
      className="flex flex-col gap-5 rounded-lg bg-surface p-5 shadow-card"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-title text-content">Personalizar</h2>
        <button
          type="button"
          className={buttonClass}
          onClick={resetTo ? () => setBrand(resetTo) : resetBrand}
        >
          {resetTo ? 'Resetar' : 'Voltar ao padrão'}
        </button>
      </div>

      {showIdentity && (
        <Group title="Marca">
          <Field label="Marca pronta">
            <select
              className={inputClass}
              value={presets.some((p) => p.id === brand.id) ? brand.id : ''}
              onChange={(e) => {
                const preset = presets.find((p) => p.id === e.target.value)
                if (preset) setBrand(preset)
              }}
            >
              <option value="" disabled>
                Personalizada
              </option>
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nome">
            <input
              className={inputClass}
              maxLength={40}
              value={brand.name}
              onChange={(e) => set((b) => ({ ...b, id: 'personalizada', name: e.target.value }))}
            />
          </Field>
          <Field label="Slogan">
            <input
              className={inputClass}
              maxLength={60}
              value={brand.tagline}
              onChange={(e) => set((b) => ({ ...b, id: 'personalizada', tagline: e.target.value }))}
            />
          </Field>
        </Group>
      )}

      <Group title="Tema">
        <Choice
          options={['dark', 'light'] as const}
          labels={themeLabels}
          value={
            themePreference === 'light' || themePreference === 'dark' ? themePreference : theme
          }
          onChange={setThemePreference}
        />
      </Group>

      <Group title="Importar logo" id="importar-logo">
        <div className="grid grid-cols-3 gap-2">
          <UploadTile
            label="Normal"
            hint="fundo claro"
            src={brand.logo.default}
            surface="light"
            onChange={upload((b, src) => ({
              ...b,
              id: 'personalizada',
              logo: { ...b.logo, default: src },
            }))}
          />
          <UploadTile
            label="Negativo"
            hint="fundo escuro"
            src={brand.logo.negative}
            surface="dark"
            onChange={upload((b, src) => ({
              ...b,
              id: 'personalizada',
              logo: { ...b.logo, negative: src },
            }))}
          />
          <UploadTile
            label="Símbolo"
            hint="menu e aba"
            src={brand.logo.symbol}
            surface="light"
            onChange={upload((b, src) => ({
              ...b,
              id: 'personalizada',
              logo: { ...b.logo, symbol: src },
            }))}
          />
        </div>
        {(brand.logo.default || brand.logo.negative || brand.logo.symbol) && (
          <button
            type="button"
            className={buttonClass}
            onClick={() => set((b) => ({ ...b, id: 'personalizada', logo: {} }))}
          >
            Remover os logos
          </button>
        )}
      </Group>

      <Group title="Importar imagem" id="importar-imagem">
        <UploadTile
          label="Imagem do login"
          hint="obrigatória"
          src={brand.login.image}
          surface="light"
          wide
          onChange={upload((b, src) => ({
            ...b,
            id: 'personalizada',
            login: { ...b.login, image: src },
          }))}
        />
        {brand.login.image && (
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              set((b) => ({
                ...b,
                id: 'personalizada',
                login: { layout: b.login.layout, cardOpacity: b.login.cardOpacity },
              }))
            }
          >
            Remover a imagem
          </button>
        )}
      </Group>

      <Group title="Cores">
        <ColorSuggestions set={set} />
        <ColorField
          label="Cor principal"
          value={brand.colors.primary}
          onChange={(v) =>
            set((b) => ({ ...b, id: 'personalizada', colors: { ...b.colors, primary: v } }))
          }
        />
        {lowContrast && (
          <p className="text-detail text-content-secondary">
            Esta cor some um pouco sobre o fundo. Por isso, nos textos e links ela aparece num tom
            ajustado; nos botões, fica igual.
          </p>
        )}
        <ColorField
          label="Cor secundária"
          value={brand.colors.secondary ?? brand.colors.primary}
          onChange={(v) =>
            set((b) => ({ ...b, id: 'personalizada', colors: { ...b.colors, secondary: v } }))
          }
        />
        {theme === 'dark' && <TextColorField set={set} />}
      </Group>

      <Group title="Fundo">
        {theme === 'light' ? (
          <p className="text-detail text-content-secondary">
            No tema claro o fundo é sempre branco e a cor secundária vai para os textos. Troque para
            o tema escuro para escolher o fundo.
          </p>
        ) : (
          <>
            <Choice
              options={['gradient', 'solid'] as const}
              labels={{ gradient: 'Degradê', solid: 'Cor sólida' }}
              value={brand.background.style === 'solid' ? 'solid' : 'gradient'}
              onChange={(style) =>
                set((b) => ({ ...b, id: 'personalizada', background: { ...b.background, style } }))
              }
            />
            {brand.background.style !== 'solid' && (
              <GradientTypePicker
                value={brand.background.gradient}
                colors={[
                  brand.colors.primary,
                  tokens['bg-app'],
                  brand.colors.secondary ?? brand.colors.primary,
                  tokens['bg-app-end'],
                ]}
                onChange={(gradient) =>
                  set((b) => ({
                    ...b,
                    id: 'personalizada',
                    background: { ...b.background, style: 'gradient', gradient },
                  }))
                }
              />
            )}
            <BackgroundEditor set={set} />
          </>
        )}
      </Group>

      {showFont && (
        <Group title="Fonte dos títulos">
          <Choice
            options={brandFonts}
            labels={{ Montserrat: 'Montserrat', Roboto: 'Roboto' }}
            value={brand.fonts.brand}
            onChange={(font) => set((b) => ({ ...b, id: 'personalizada', fonts: { brand: font } }))}
          />
        </Group>
      )}

      {showLogin && (
        <Group title="Login">
          <Choice
            options={loginLayouts}
            labels={layoutLabels}
            value={brand.login.layout}
            onChange={(layout) =>
              set((b) => ({ ...b, id: 'personalizada', login: { ...b.login, layout } }))
            }
          />
          {brand.login.layout === 'background-card' && (
            <Field label={`Transparência do cartão: ${100 - brand.login.cardOpacity}%`}>
              <input
                type="range"
                min={0}
                max={60}
                value={100 - brand.login.cardOpacity}
                onChange={(e) =>
                  set((b) => ({
                    ...b,
                    id: 'personalizada',
                    login: { ...b.login, cardOpacity: 100 - Number(e.target.value) },
                  }))
                }
                className="accent-brand-primary"
              />
            </Field>
          )}
        </Group>
      )}

      {showShare && (
        <div className="flex flex-wrap gap-2 border-t border-line-subtle pt-4">
          <button type="button" className={buttonClass} onClick={copyLink}>
            Compartilhar
          </button>
        </div>
      )}

      {(message ?? storageWarning) && (
        <p role="status" className="text-detail break-all text-content-secondary">
          {message ?? storageWarning}
        </p>
      )}
    </aside>
  )
}
