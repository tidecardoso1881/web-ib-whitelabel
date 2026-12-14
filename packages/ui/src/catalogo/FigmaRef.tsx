import { Maximize2 } from 'lucide-react'
import { useState } from 'react'
import { FIGMA_REF_PREFIX, figmaRefs, type FigmaRefId } from './figmaRefs'

/**
 * Miniatura de um recorte do Figma, servida só pelo servidor de desenvolvimento a partir do
 * cache local. Clicar abre a imagem inteira em outra aba. No build publicado não aparece nada,
 * e as imagens nunca vão para o Git.
 */
export function FigmaRef({ id }: { id: FigmaRefId }) {
  const [missing, setMissing] = useState(false)
  const ref = figmaRefs[id]
  if (!import.meta.env.DEV) return null
  const src = `${FIGMA_REF_PREFIX}${ref.file}`

  return (
    <figure className="flex w-56 shrink-0 flex-col gap-1.5">
      {missing ? (
        <div className="flex h-32 items-center rounded-md border border-dashed border-line-subtle p-3 text-caption text-content-muted">
          Disponível só no computador com o cache do Figma.
        </div>
      ) : (
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="group relative block h-32 overflow-hidden rounded-md border border-line-subtle bg-app"
        >
          <img
            src={src}
            alt={`Referência do Figma: ${ref.caption}`}
            loading="lazy"
            onError={() => setMissing(true)}
            className="size-full object-contain p-1"
          />
          <span className="absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-sm bg-app px-1.5 py-0.5 text-caption text-content opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Maximize2 aria-hidden className="size-3" /> Ampliar
          </span>
        </a>
      )}
      <figcaption className="text-caption text-content-muted">{ref.caption}</figcaption>
    </figure>
  )
}
