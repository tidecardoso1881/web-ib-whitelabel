import { useState } from 'react'
import { FIGMA_REF_PREFIX, figmaRefs, type FigmaRefId } from './figmaRefs'

/**
 * Recorte do Figma servido só pelo servidor de desenvolvimento, a partir do cache local.
 * Na versão publicada (build) nada é mostrado, e as imagens nunca vão para o Git.
 */
export function FigmaRef({ id }: { id: FigmaRefId }) {
  const [missing, setMissing] = useState(false)
  const ref = figmaRefs[id]
  if (!import.meta.env.DEV) return null

  return (
    <figure className="flex flex-col gap-1.5">
      {missing ? (
        <div className="rounded-md border border-dashed border-line-subtle p-4 text-caption text-content-muted">
          Imagem disponível só no computador com o cache do Figma.
        </div>
      ) : (
        <img
          src={`${FIGMA_REF_PREFIX}${ref.file}`}
          alt={`Referência do Figma: ${ref.caption}`}
          loading="lazy"
          onError={() => setMissing(true)}
          className="w-full rounded-md bg-light object-contain"
        />
      )}
      <figcaption className="text-caption text-content-muted">{ref.caption}</figcaption>
    </figure>
  )
}
