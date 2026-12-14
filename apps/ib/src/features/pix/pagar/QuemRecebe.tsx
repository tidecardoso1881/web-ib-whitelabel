import { useId } from 'react'
import { Money } from '@/components/data/Money'
import { CHAVE_LABEL } from '../lib/chave'
import { linhasDoDestino, type Destinatario } from './pagar'

/** Prévia de quem recebe, logo que a chave, a conta ou o código é reconhecido. */
export function QuemRecebe({ destinatario }: { destinatario: Destinatario }) {
  const id = useId()
  const dest = destinatario.destino
  const valorCodigo = dest.via === 'codigo' ? dest.codigo.valor : undefined
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-2 rounded-md border border-line-subtle bg-surface-raised p-4"
    >
      <h3 id={id} className="text-label text-content-secondary">
        Quem recebe
        {dest.via === 'chave' && (
          <span className="ml-2 rounded-full border border-line-subtle px-2 py-0.5 text-caption text-content">
            Chave {CHAVE_LABEL[dest.chave.tipo]}
          </span>
        )}
      </h3>
      <dl className="flex flex-col divide-y divide-line-subtle">
        {linhasDoDestino(destinatario).map((l) => (
          <div key={l.label} className="flex justify-between gap-4 py-2 text-body">
            <dt className="text-content-secondary">{l.label}</dt>
            <dd className="min-w-0 text-right break-words text-content">{l.value}</dd>
          </div>
        ))}
        {dest.via === 'codigo' && (
          <div className="flex justify-between gap-4 py-2 text-body">
            <dt className="text-content-secondary">Valor do código</dt>
            <dd className="text-right text-content">
              {valorCodigo != null ? (
                <Money value={valorCodigo} className="font-bold" />
              ) : (
                'Sem valor definido'
              )}
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}
