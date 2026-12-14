import { useId, type ReactNode } from 'react'

/** Bloco da tela de segurança: título h2, frase de apoio e conteúdo. */
export function Secao({
  titulo,
  descricao,
  children,
}: {
  titulo: string
  descricao?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-5 rounded-lg bg-surface p-6 shadow-card"
    >
      <header className="flex flex-col gap-1">
        <h2 id={id} className="text-title font-bold text-content">
          {titulo}
        </h2>
        {descricao && <p className="text-detail text-content-secondary">{descricao}</p>}
      </header>
      {children}
    </section>
  )
}
