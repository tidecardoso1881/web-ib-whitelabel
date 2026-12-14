import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { Money } from '@/components/data/Money'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { Select } from '@/components/fields/Select'
import { categoriaCompraSchema, type CategoriaCompra } from '@/servicos/contratos/cartoes'
import { useCompras } from '../comum/hooks'
import { agruparPorDia, textoDaParcela } from './compras'

const CATEGORIAS = categoriaCompraSchema.options
const TODAS = 'todas'

type Periodo = 'atual' | 'anterior'

/** "sexta-feira, 12 de dezembro" a partir de aaaa-mm-dd. */
function nomeDoDia(dia: string) {
  const [y, m, d] = dia.split('-').map(Number)
  return format(new Date(y, m - 1, d), "EEEE, dd 'de' MMMM", { locale: ptBR })
}

/** Compras do cartão agrupadas por dia, com filtro de período (mês atual ou anterior) e de categoria. */
export function ComprasCartao({ cartaoId }: { cartaoId: string }) {
  const [periodo, setPeriodo] = useState<Periodo>('atual')
  const [categoria, setCategoria] = useState<string>(TODAS)
  const filtro: CategoriaCompra | undefined =
    categoria === TODAS ? undefined : (categoria as CategoriaCompra)
  const compras = useCompras(cartaoId, periodo, filtro)
  const filtrando = periodo !== 'atual' || categoria !== TODAS

  const limpar = () => {
    setPeriodo('atual')
    setCategoria(TODAS)
  }

  return (
    <section aria-labelledby="compras-titulo" className="flex flex-col gap-5">
      <h2 id="compras-titulo" className="text-subtitle text-content">
        Compras
      </h2>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <ChipGroup
          label="Período"
          value={periodo}
          onValueChange={(v) => v && setPeriodo(v as Periodo)}
          options={[
            { value: 'atual', label: 'Mês atual' },
            { value: 'anterior', label: 'Mês anterior' },
          ]}
        />
        <Select
          label="Categoria"
          value={categoria}
          onValueChange={setCategoria}
          size="sm"
          className="w-56"
          options={[
            { value: TODAS, label: 'Todas as categorias' },
            ...CATEGORIAS.map((c) => ({ value: c, label: c })),
          ]}
        />
      </div>
      <ConsultaEstado
        carregando={compras.carregando}
        erro={compras.erro}
        recarregar={compras.recarregar}
      >
        {compras.dados && compras.dados.length === 0 ? (
          <EmptyState
            kind={filtrando ? 'sem-resultado' : 'vazio'}
            title={filtrando ? 'Nenhuma compra encontrada' : 'Nenhuma compra neste mês'}
            action={
              filtrando && (
                <Button variant="secondary" onClick={limpar}>
                  Limpar filtros
                </Button>
              )
            }
          >
            {filtrando
              ? 'Mude o período ou a categoria para ver outras compras.'
              : 'Quando o cartão for usado, as compras aparecem aqui.'}
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-6">
            {agruparPorDia(compras.dados ?? []).map((g) => {
              const id = `compras-${g.dia}`
              return (
                <section key={g.dia} aria-labelledby={id} className="flex flex-col gap-1">
                  <header className="flex items-center justify-between gap-4 rounded-md bg-surface-raised px-4 py-2">
                    <h3 id={id} className="text-label font-bold text-content capitalize">
                      {nomeDoDia(g.dia)}
                    </h3>
                    <p className="text-detail text-content-secondary">
                      Total do dia: <Money value={g.total} />
                    </p>
                  </header>
                  <ul className="flex flex-col divide-y divide-line-subtle">
                    {g.compras.map((c) => (
                      <li key={c.id} className="flex items-center gap-4 px-2 py-3">
                        <span className="flex min-w-0 flex-1 flex-col gap-1 leading-tight">
                          <span className="truncate text-body text-content">
                            {c.estabelecimento}
                          </span>
                          <span className="flex flex-wrap items-center gap-2 text-detail text-content-secondary">
                            <Badge>{c.categoria}</Badge>
                            {textoDaParcela(c.parcela)}
                          </span>
                        </span>
                        <Money
                          value={c.valor}
                          className="shrink-0 text-body font-bold text-content"
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
      </ConsultaEstado>
    </section>
  )
}
