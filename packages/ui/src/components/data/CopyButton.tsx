import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@ib/ui/lib/cn'

/**
 * Botão de copiar dentro da célula (Figma "Lista com copiar na célula"): copia o texto,
 * troca o ícone por um visto e avisa o leitor de tela por dois segundos.
 */
export function CopyButton({
  text,
  label,
  className,
}: {
  text: string
  /** O que está sendo copiado, ex.: "nosso número 00123". */
  label: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])
  const Icon = copied ? Check : Copy
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
        } catch {
          setCopied(false)
        }
      }}
      aria-label={`Copiar ${label}`}
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-content-secondary hover:bg-surface-raised hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus',
        copied && 'text-success',
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      <span role="status" className="sr-only">
        {copied ? 'Copiado' : ''}
      </span>
    </button>
  )
}
