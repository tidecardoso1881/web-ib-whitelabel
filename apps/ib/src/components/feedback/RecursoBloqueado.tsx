import { Lock } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/actions/Button'
import { PageHeader, type Crumb } from '@/components/navigation/PageHeader'
import { recursoPorId, type RecursoId } from '@/config/recursos'
import { abrirContato } from '@/features/contato/abrirContato'

/**
 * Tela de um recurso fora da demonstração: a trilha e o título ficam nítidos, a página de
 * verdade aparece desfocada por baixo (sem foco nem clique) e um cartão convida a falar com
 * a gente. Foco inicial no título do cartão.
 */
export function RecursoBloqueado({
  id,
  children,
  modoCatalogo = false,
}: {
  id: RecursoId
  children?: ReactNode
  /** Só para o catálogo: sem foco no título e sem trilha (já há uma na página). */
  modoCatalogo?: boolean
}) {
  const navigate = useNavigate()
  const titulo = useRef<HTMLHeadingElement>(null)
  const recurso = recursoPorId(id)
  const pai = recurso.pai ? recursoPorId(recurso.pai) : undefined
  const crumbs: Crumb[] = [
    { label: 'Início', to: '/banco' },
    ...(pai ? [{ label: pai.nome, to: pai.rota }] : []),
    { label: recurso.nome },
  ]

  useEffect(() => {
    if (!modoCatalogo) titulo.current?.focus({ preventScroll: true })
  }, [id, modoCatalogo])

  return (
    <section className="flex flex-1 flex-col gap-6">
      <PageHeader title={recurso.nome} crumbs={modoCatalogo ? undefined : crumbs} helpTo={null} />
      <div className="relative flex min-h-96 flex-1 flex-col">
        {/* A página de verdade, só para dar contexto: sem foco, sem clique, sem leitor de tela. */}
        <div
          inert
          aria-hidden="true"
          data-recurso-bloqueado
          className="pointer-events-none flex flex-1 flex-col blur-xs select-none [&>section>header:first-child]:hidden"
        >
          {children}
        </div>
        <div className="absolute inset-x-0 top-0 flex justify-center px-4 pt-10">
          <div
            role="region"
            aria-labelledby={`bloqueado-${id}`}
            className="flex w-full max-w-lg flex-col items-center gap-5 rounded-lg bg-surface p-8 text-center shadow-md"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-surface-raised text-brand-primary">
              <Lock aria-hidden className="size-7" />
            </span>
            <div className="flex flex-col gap-2">
              <h2
                id={`bloqueado-${id}`}
                ref={titulo}
                tabIndex={-1}
                className="text-title text-content outline-none"
              >
                Disponível na versão completa
              </h2>
              <p className="text-body text-content-secondary">
                Este recurso faz parte do Internet Banking completo. Fale com a gente para ver tudo
                funcionando no seu banco.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary" onClick={abrirContato}>
                Quero o meu banco
              </Button>
              <Button variant="secondary" onClick={() => navigate('/banco')}>
                Voltar ao início
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
