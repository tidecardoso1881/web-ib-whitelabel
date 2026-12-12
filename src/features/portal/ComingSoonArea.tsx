import { Link, useParams } from 'react-router'
import { Construction } from 'lucide-react'
import { findArea } from './areas'

/** Área ainda não construída (H3.2): avisa sem erro e oferece "Quero o meu banco". */
export function ComingSoonArea() {
  const { area } = useParams()
  const name = findArea(area)?.label ?? (area === 'notificacoes' ? 'Notificações' : 'Esta área')
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface text-brand-primary">
        <Construction aria-hidden className="size-8" />
      </span>
      <h1 className="text-page-title text-content">{name}</h1>
      <p className="max-w-md text-body text-content-secondary">
        Em breve nesta demonstração. Enquanto isso, veja as outras áreas pelo menu ou fale com a
        gente para ter o seu banco.
      </p>
      <Link
        to="/"
        className="rounded-md bg-linear-to-l from-brand-action to-brand-gradient-to px-5 py-2.5 text-label font-bold text-on-action focus-visible:outline-2 focus-visible:outline-line-focus"
      >
        Quero o meu banco
      </Link>
    </section>
  )
}
