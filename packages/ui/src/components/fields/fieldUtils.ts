import { cn } from '@ib/ui/lib/cn'
import type { FieldSize } from './Field'
import type { SelectOption } from './Select'

/** Classes da linha de baixo do campo, nos 4 estados do Figma. */
export function lineClasses({
  error,
  filled,
  size = 'md',
}: {
  error?: boolean
  filled?: boolean
  size?: FieldSize
}) {
  return cn(
    'flex w-full items-center gap-2 border-b text-input text-content transition-colors duration-(--ib-duration-fast)',
    size === 'md' ? 'h-control-md' : 'h-control-sm',
    error
      ? 'border-danger'
      : cn(
          filled ? 'border-content' : 'border-line-subtle',
          'focus-within:border-brand-primary hover:border-content',
        ),
  )
}

export const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`

/** Confere tipo e tamanho; devolve a mensagem de erro ou nada. */
export function checkFile(file: File, accept?: string, maxSize?: number): string | undefined {
  if (accept) {
    const allowed = accept.split(',').map((a) => a.trim().toLowerCase())
    const name = file.name.toLowerCase()
    const ok = allowed.some((a) =>
      a.startsWith('.')
        ? name.endsWith(a)
        : a.endsWith('/*')
          ? file.type.startsWith(a.slice(0, -1))
          : file.type === a,
    )
    if (!ok) return `Tipo de arquivo não aceito. Use ${allowed.join(', ')}.`
  }
  if (maxSize && file.size > maxSize) return `Arquivo maior que ${formatSize(maxSize)}.`
  return undefined
}

/** Resumo do que foi escolhido: o nome quando é um, a contagem quando são vários. */
export function summary(options: SelectOption[], value: string[], placeholder: string) {
  if (value.length === 0) return placeholder
  if (value.length === options.length) return 'Todos'
  if (value.length === 1) return options.find((o) => o.value === value[0])?.label ?? placeholder
  return `${value.length} selecionados`
}
