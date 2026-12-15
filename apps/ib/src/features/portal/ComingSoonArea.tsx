import { Link, useParams } from 'react-router'
import { Construction } from 'lucide-react'
import { ShortcutStrip } from '@ib/ui/actions/ShortcutStrip'
import { PageHeader } from '@ib/ui/navigation/PageHeader'
import { areaShortcuts } from './areaShortcuts'
import { findArea } from './areas'

/**
 * Área ainda não construída (H3.2): cabeçalho padrão com a trilha, a faixa de atalhos que a
 * área vai ter e o aviso "Em breve", sem erro, com "Quero o meu banco".
 */
export function ComingSoonArea() {
  const { area } = useParams()
  const name = findArea(area)?.label ?? (area === 'notificacoes' ? 'Notificações' : 'Esta área')
  const shortcuts = area ? areaShortcuts[area] : undefined
  return (
    <section className="flex flex-1 flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Início', to: '/banco' }, { label: name }]}
        title={name}
        subtitle="Esta área ainda não faz parte da demonstração."
        helpTo={area === 'ajuda' ? null : undefined}
      />
      {shortcuts && (
        <ShortcutStrip
          label={`Atalhos de ${name}`}
          items={shortcuts}
          storageKey={`ib:atalhos:${area}`}
        />
      )}
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-surface text-brand-primary">
          <Construction aria-hidden className="size-8" />
        </span>
        <p className="max-w-md text-body text-content-secondary">
          Em breve nesta demonstração. Enquanto isso, veja as outras áreas pelo menu ou fale com a
          gente para ter o seu banco.
        </p>
        <Link
          to="/"
          reloadDocument
          className="rounded-md bg-linear-to-l from-brand-action to-brand-gradient-to px-5 py-2.5 text-label font-bold text-on-action focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          Quero o meu banco
        </Link>
      </div>
    </section>
  )
}
