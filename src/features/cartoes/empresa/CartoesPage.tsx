import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { isPortalPreview } from '@/lib/portalPreview'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { SearchField } from '@/components/fields/SearchField'
import { Select } from '@/components/fields/Select'
import { PageHeader } from '@/components/navigation/PageHeader'
import {
  SITUACAO_LABEL,
  TIPO_LABEL,
  situacaoCartaoSchema,
  type Cartao,
  type SituacaoCartao,
} from '@/servicos/contratos/cartoes'
import { EtapasCartao } from '../comum/EtapasCartao'
import { SituacaoBadge } from '../comum/SituacaoBadge'
import { useCartoes, useContaId } from '../comum/hooks'
import { AjustarLimiteSheet } from './AjustarLimiteSheet'
import { ResumoCartoes } from './ResumoCartoes'

const TODAS = 'todas'

const opcoesSituacao = [
  { value: TODAS, label: 'Todas as situações' },
  ...situacaoCartaoSchema.options.map((s) => ({ value: s, label: SITUACAO_LABEL[s] })),
]

const motivoSemLimite: Partial<Record<SituacaoCartao, string>> = {
  'a-caminho': 'o cartão ainda não chegou',
  cancelado: 'o cartão está cancelado',
}

const col = columnsFor<Cartao>()
const colunas = col.columns([
  col.accessor('portador', {
    header: 'Portador',
    sortFn: 'text',
    cell: (c) => (
      <Link
        to={`/banco/cartoes/cartao/${c.row.original.id}`}
        aria-label={`Ver cartão final ${c.row.original.final}, ${c.getValue()}`}
        className="rounded-sm font-bold text-brand-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
      >
        {c.getValue()}
      </Link>
    ),
  }),
  col.accessor('final', {
    header: 'Cartão',
    sortFn: 'text',
    cell: (c) => (
      <span className="tabular-nums">
        •••• {c.getValue()}
        <span className="block text-caption text-content-secondary">
          {TIPO_LABEL[c.row.original.tipo]}
        </span>
      </span>
    ),
  }),
  col.accessor('situacao', {
    header: 'Situação',
    sortFn: 'text',
    cell: (c) => <SituacaoBadge situacao={c.getValue()} />,
  }),
  col.accessor('gastoMes', {
    header: 'Gasto no mês',
    sortFn: 'basic',
    cell: (c) => <Money value={c.getValue()} />,
  }),
  col.accessor('limite', {
    header: 'Limite',
    sortFn: 'basic',
    cell: (c) => <Money value={c.getValue()} />,
  }),
])

/**
 * Cartões da empresa (visão master, H10.1 e H10.5): resumo de limite e fatura, cartões a
 * caminho com as etapas da entrega e a lista com busca, filtro e ajuste de limite.
 */
export function CartoesPage() {
  const conta = useContaId()
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState(TODAS)
  const [ajustando, setAjustando] = useState<Cartao | null>(null)

  // A consulta sem filtro alimenta o resumo e o bloco "A caminho"; a outra, a lista.
  const geral = useCartoes()
  const lista = useCartoes({
    busca: busca.trim() || undefined,
    situacao: situacao === TODAS ? undefined : (situacao as SituacaoCartao),
  })

  const filtrando = busca.trim() !== '' || situacao !== TODAS
  const limpar = () => {
    setBusca('')
    setSituacao(TODAS)
  }
  const aCaminho = (geral.dados?.cartoes ?? []).filter((c) => c.situacao === 'a-caminho' && c.etapa)
  const cartoes = lista.dados?.cartoes ?? []

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Cartões"
        subtitle="Limites, gastos e situação dos cartões da empresa."
        crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Cartões' }]}
      />

      <ConsultaEstado
        carregando={geral.carregando}
        erro={geral.erro}
        recarregar={() => {
          // As duas consultas (resumo e lista) falham juntas; uma tentativa recarrega as duas.
          geral.recarregar()
          lista.recarregar()
        }}
      >
        {geral.dados && <ResumoCartoes resumo={geral.dados.resumo} />}
      </ConsultaEstado>

      {aCaminho.length > 0 && (
        <section aria-labelledby="cartao-a-caminho" className="flex flex-col gap-4">
          <h2 id="cartao-a-caminho" className="text-subtitle font-bold text-content">
            Cartão a caminho
          </h2>
          <ul className="flex flex-col gap-4">
            {aCaminho.map((c) => (
              <li
                key={c.id}
                className="flex flex-col gap-3 rounded-lg border border-line-subtle bg-surface p-5"
              >
                <p className="text-body text-content">
                  <span className="font-bold">{c.portador}</span>, cartão{' '}
                  {TIPO_LABEL[c.tipo].toLowerCase()} final {c.final}
                </p>
                {c.etapa && <EtapasCartao etapa={c.etapa} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!geral.erro && (
        <section aria-labelledby="lista-cartoes" className="flex flex-col gap-4">
          <h2 id="lista-cartoes" className="text-subtitle font-bold text-content">
            Todos os cartões
          </h2>
          <div className="flex flex-wrap items-end gap-4">
            <SearchField
              label="Buscar cartão pelo portador"
              placeholder="Buscar pelo portador"
              value={busca}
              onValueChange={setBusca}
              className="w-full max-w-sm"
            />
            <Select
              label="Situação"
              size="sm"
              options={opcoesSituacao}
              value={situacao}
              onValueChange={setSituacao}
              className="w-52"
            />
          </div>

          <ConsultaEstado
            carregando={lista.carregando}
            erro={lista.erro}
            recarregar={lista.recarregar}
          >
            {cartoes.length === 0 ? (
              <EmptyState
                kind={filtrando ? 'sem-resultado' : 'vazio'}
                title={filtrando ? 'Nenhum cartão encontrado' : 'Nenhum cartão ainda'}
                action={
                  filtrando && (
                    <Button variant="secondary" onClick={limpar}>
                      Limpar filtros
                    </Button>
                  )
                }
              >
                {filtrando ? 'Mude a busca ou a situação.' : 'Os cartões da empresa aparecem aqui.'}
              </EmptyState>
            ) : (
              <DataTable
                caption="Cartões da empresa"
                data={cartoes}
                columns={colunas}
                getRowId={(c) => c.id}
                getRowLabel={(c) => `cartão final ${c.final}`}
                pageSize={10}
                rowActions={(c) => {
                  const motivo = motivoSemLimite[c.situacao]
                  return (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={SlidersHorizontal}
                      disabled={!!motivo || isPortalPreview}
                      title={motivo ? `Indisponível: ${motivo}.` : undefined}
                      aria-label={`Ajustar limite${motivo ? ' (indisponível)' : ''} do cartão final ${c.final}, ${c.portador}`}
                      onClick={() => setAjustando(c)}
                    >
                      <span className="max-lg:sr-only">Ajustar limite</span>
                    </Button>
                  )
                }}
              />
            )}
          </ConsultaEstado>
        </section>
      )}

      {ajustando && (
        <AjustarLimiteSheet
          key={ajustando.id}
          conta={conta}
          cartao={ajustando}
          onFechar={() => setAjustando(null)}
        />
      )}
    </div>
  )
}
