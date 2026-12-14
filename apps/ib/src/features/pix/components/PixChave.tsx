import { CopyButton } from '@/components/data/CopyButton'
import { cn } from '@/lib/cn'
import { CHAVE_LABEL, type ChaveTipo } from '../lib/chave'

/** Chave Pix em uma linha: tipo, valor e copiar (Figma "Minhas chaves"). */
export function PixChaveLinha({
  tipo,
  valor,
  copy = true,
  className,
}: {
  tipo: ChaveTipo
  valor: string
  copy?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-3 text-body', className)}>
      <span className="w-20 shrink-0 font-bold text-content">{CHAVE_LABEL[tipo]}</span>
      <span className="min-w-0 truncate text-content-secondary">{valor}</span>
      {copy && <CopyButton text={valor} label={`chave ${CHAVE_LABEL[tipo]}`} />}
    </div>
  )
}
