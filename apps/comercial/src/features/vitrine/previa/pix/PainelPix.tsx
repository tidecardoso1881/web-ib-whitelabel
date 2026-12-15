import { useId, type ReactNode } from 'react'

interface PainelPixProps {
  titulo: string
  apoio?: string
  acao?: ReactNode
  children: ReactNode
}

export function PainelPix({ titulo, apoio, acao, children }: PainelPixProps) {
  const id = useId()
  return (
    <section
      className="grid min-w-0 content-start gap-4 rounded-lg bg-surface p-6 text-content shadow-card"
      aria-labelledby={id}
    >
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h2 id={id} className="text-subtitle">
            {titulo}
          </h2>
          {apoio && <p className="mt-1 text-detail text-content-secondary">{apoio}</p>}
        </div>
        {acao}
      </div>
      {children}
    </section>
  )
}
