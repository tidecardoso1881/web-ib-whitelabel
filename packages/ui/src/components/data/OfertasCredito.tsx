import { ArrowRight, Lock } from 'lucide-react'
import type { OfertaCredito, ProdutoCredito } from '@ib/contratos/credito'
import { Button } from '@ib/ui/actions/Button'
import { useHideValues } from '@ib/ui/data/hideValues'
import { Money } from '@ib/ui/data/Money'

interface OfertasCreditoProps {
  resumo: {
    limiteTotalDisponivel: number
    emUso: number
    contratosAtivos: number
    ofertas: (Pick<OfertaCredito, 'produto' | 'nome' | 'limite' | 'prazos'> & { taxa: string })[]
  }
  contratosLiberados?: boolean
  simulacaoLiberada?: boolean
  onContratos?: () => void
  onSimular?: (produto: ProdutoCredito) => void
}
export function OfertasCredito({
  resumo,
  contratosLiberados = true,
  simulacaoLiberada = true,
  onContratos,
  onSimular,
}: OfertasCreditoProps) {
  const oculto = useHideValues()
  return (
    <>
      <section
        aria-labelledby="credito-resumo"
        className="grid gap-4 rounded-lg bg-surface p-6 shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="credito-resumo" className="text-subtitle text-content">
            Resumo de crédito
          </h2>
          <Button
            variant="secondary"
            size="sm"
            iconEnd={contratosLiberados ? ArrowRight : Lock}
            aria-label={
              contratosLiberados ? undefined : 'Ver contratos (bloqueado na demonstração)'
            }
            onClick={onContratos}
          >
            Ver contratos
          </Button>
        </div>
        <dl className="grid grid-cols-3 gap-4">
          <div className="min-w-0">
            <dt className="text-detail text-content-secondary">Limite total disponível</dt>
            <dd className="text-subtitle break-words text-content">
              <Money value={resumo.limiteTotalDisponivel} />
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-detail text-content-secondary">Em uso</dt>
            <dd className="text-subtitle break-words text-content">
              <Money value={resumo.emUso} />
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-detail text-content-secondary">Contratos ativos</dt>
            <dd className="text-subtitle text-content">
              {oculto ? <span aria-label="Valor oculto">•••</span> : resumo.contratosAtivos}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="credito-ofertas" className="grid gap-4">
        <h2 id="credito-ofertas" className="text-subtitle text-content">
          Ofertas pré-aprovadas
        </h2>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {resumo.ofertas.map((oferta) => (
            <article
              key={oferta.produto}
              aria-labelledby={`oferta-${oferta.produto}`}
              className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-5 shadow-card"
            >
              <h3 id={`oferta-${oferta.produto}`} className="text-subtitle text-content">
                {oferta.nome}
              </h3>
              <dl className="grid gap-3">
                <div>
                  <dt className="text-detail text-content-secondary">Limite pré-aprovado</dt>
                  <dd className="text-title break-words text-content">
                    <Money value={oferta.limite} />
                  </dd>
                </div>
                <div>
                  <dt className="text-detail text-content-secondary">Taxa a partir de</dt>
                  <dd className="text-body text-content">
                    {oculto ? <span aria-label="Valor oculto">•••</span> : oferta.taxa}
                  </dd>
                </div>
                <div>
                  <dt className="text-detail text-content-secondary">Prazo máximo</dt>
                  <dd className="text-body text-content">{Math.max(...oferta.prazos)} meses</dd>
                </div>
              </dl>
              <Button
                variant="secondary"
                size="sm"
                className="mt-auto self-start"
                iconEnd={simulacaoLiberada ? ArrowRight : Lock}
                aria-label={simulacaoLiberada ? undefined : 'Simular (bloqueado na demonstração)'}
                onClick={() => onSimular?.(oferta.produto)}
              >
                Simular
              </Button>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
