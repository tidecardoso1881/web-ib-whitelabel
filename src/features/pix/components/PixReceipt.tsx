import { CircleCheckBig } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { CopyButton } from '@/components/data/CopyButton'
import { Money } from '@/components/data/Money'

export interface PixReceiptLine {
  label: string
  value: ReactNode
}

/**
 * Comprovante do Pix (Pagar, Ler QR Code e Pix agendado): selo de sucesso, valor,
 * linhas de detalhe e o identificador do Pix com copiar. Os botões vêm de quem usa.
 */
export function PixReceipt({
  title = 'Pix enviado',
  valor,
  lines,
  endToEndId,
  actions,
}: {
  title?: string
  valor: number
  lines: PixReceiptLine[]
  endToEndId?: string
  actions?: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex max-w-xl flex-col gap-6 rounded-lg bg-surface p-6 shadow-card"
    >
      {/* Aviso ao leitor de tela, separado do título para o h2 continuar sendo título. */}
      <p role="status" className="sr-only">
        {title}
      </p>
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-surface-raised text-success">
          <CircleCheckBig aria-hidden className="size-6" />
        </span>
        <div className="flex flex-col">
          <h2 id={id} className="text-subtitle text-content">
            {title}
          </h2>
          <Money value={valor} className="text-title font-bold text-content" />
        </div>
      </div>
      <dl className="flex flex-col divide-y divide-line-subtle">
        {lines.map((l) => (
          <div key={l.label} className="flex justify-between gap-4 py-3 text-body">
            <dt className="text-content-secondary">{l.label}</dt>
            <dd className="text-right text-content">{l.value}</dd>
          </div>
        ))}
        {endToEndId && (
          <div className="flex items-center justify-between gap-4 py-3 text-body">
            <dt className="text-content-secondary">Identificador</dt>
            <dd className="flex min-w-0 items-center gap-1 text-content">
              <span className="truncate text-detail">{endToEndId}</span>
              <CopyButton text={endToEndId} label="identificador do Pix" />
            </dd>
          </div>
        )}
      </dl>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </section>
  )
}
