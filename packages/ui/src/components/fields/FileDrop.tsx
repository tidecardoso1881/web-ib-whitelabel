import { FileText, Upload, X } from 'lucide-react'
import { useId, useState, type DragEvent } from 'react'
import { cn } from '@ib/ui/lib/cn'
import { checkFile, formatSize } from './fieldUtils'

export interface FileDropProps {
  label: string
  /** Tipos aceitos, como no input de arquivo (ex.: ".rem,.txt"). */
  accept?: string
  /** Texto de ajuda (ex.: "Arquivos CNAB 240 ou 400, até 5 MB"). */
  hint?: string
  /** Tamanho máximo em bytes. */
  maxSize?: number
  file: File | null
  onFileChange: (file: File | null) => void
  error?: string
  disabled?: boolean
  className?: string
}

/**
 * Área para enviar um arquivo: arrastar e soltar ou clicar para escolher.
 * Mostra o arquivo escolhido com tamanho e botão de remover.
 */
export function FileDrop({
  label,
  accept,
  hint,
  maxSize,
  file,
  onFileChange,
  error,
  disabled,
  className,
}: FileDropProps) {
  const id = useId()
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState<string>()
  const message = error ?? localError

  const take = (f: File | undefined) => {
    if (!f) return
    const problem = checkFile(f, accept, maxSize)
    setLocalError(problem)
    onFileChange(problem ? null : f)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    if (!disabled) take(e.dataTransfer.files[0])
  }

  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', disabled && 'opacity-50', className)}>
      <span id={`${id}-nome`} className="text-subtitle text-content">
        {label}
      </span>
      {file ? (
        <div className="flex items-center gap-3 rounded-md bg-surface px-4 py-3">
          <FileText aria-hidden className="size-6 shrink-0 text-brand-primary" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-detail text-content">{file.name}</span>
            <span className="text-caption text-content-muted">{formatSize(file.size)}</span>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onFileChange(null)}
            aria-label={`Remover ${file.name}`}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault()
            if (!disabled) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center justify-center gap-2 rounded-md border border-dashed px-6 py-8 text-center transition-colors duration-(--ib-duration-fast) has-focus-visible:outline-2 has-focus-visible:outline-line-focus',
            disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:border-brand-primary',
            dragging
              ? 'border-brand-primary bg-brand-primary-subtle'
              : message
                ? 'border-danger'
                : 'border-line-subtle',
          )}
        >
          <Upload aria-hidden className="size-6 text-brand-primary" />
          <span className="text-body text-content">
            Arraste o arquivo aqui ou{' '}
            <span className="text-brand-primary underline">escolha no computador</span>
          </span>
          {hint && <span className="text-caption text-content-muted">{hint}</span>}
          <input
            id={id}
            type="file"
            accept={accept}
            disabled={disabled}
            aria-labelledby={`${id}-nome`}
            aria-describedby={message ? `${id}-erro` : undefined}
            aria-invalid={message ? true : undefined}
            onChange={(e) => {
              take(e.target.files?.[0])
              e.target.value = ''
            }}
            className="sr-only"
          />
        </label>
      )}
      {message && (
        <p id={`${id}-erro`} role="alert" className="text-caption text-content-danger">
          {message}
        </p>
      )}
    </div>
  )
}
