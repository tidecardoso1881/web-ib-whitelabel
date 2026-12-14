import { parseISO } from 'date-fns'
import { Download, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { isPortalPreview } from '@/lib/portalPreview'
import { Tabs } from '@/components/controls/Tabs'
import { formatDate } from '@/components/data/dates'
import { ListToolbar } from '@/components/data/ListToolbar'
import { Money } from '@/components/data/Money'
import { TextField } from '@/components/fields/TextField'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { servicos, type Lancamento } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'
import { ExtratoConsolidado } from './consolidado/ExtratoConsolidado'
import { ExtratoExportar } from './exportar/ExtratoExportar'
import { consultarPaginasExtrato, saldosDoExtrato } from './filtros/consultarExtrato'
import { ExtratoFiltros } from './filtros/ExtratoFiltros'
import {
  filtrosDoServico,
  gravarFiltrosExtrato,
  lerFiltrosExtrato,
  periodosExtrato,
  tiposExtrato,
  type FiltrosExtrato,
} from './filtros/filtrosExtrato'
import { ExtratoLista } from './lista/ExtratoLista'

export function ExtratoPage() {
  const conta = useSession()?.accountId ?? ''
  const [params, setParams] = useSearchParams()
  const [hoje] = useState(() => new Date())
  const [filtroAberto, setFiltroAberto] = useState(false)
  const [exportarAberto, setExportarAberto] = useState(false)
  const [consolidado, setConsolidado] = useState(false)
  const filtros = useMemo(() => lerFiltrosExtrato(params, hoje), [params, hoje])
  const [busca, setBusca] = useState({ aplicada: filtros.q, digitada: filtros.q })
  if (busca.aplicada !== filtros.q) setBusca({ aplicada: filtros.q, digitada: filtros.q })
  const assinatura = params.toString()
  const pedido = conta ? filtrosDoServico(conta, filtros) : null
  const pedidoContagens = pedido && { ...pedido, movimento: undefined, tamanho: 1 }
  const chaveContagens = JSON.stringify(pedidoContagens)
  const [paginacao, setPaginacao] = useState<{
    chave: string
    paginas: number
    anterior?: { itens: Lancamento[]; total: number }
  }>({ chave: '', paginas: 1 })
  const chave = `${conta}:${assinatura}`
  const paginas = paginacao.chave === chave ? paginacao.paginas : 1
  const de = filtros.de ?? ''
  const ate = filtros.ate ?? ''

  const saldo = useConsulta(
    conta ? 'lancamentos' : null,
    () => servicos.lancamentos.saldo({ conta }),
    [conta],
  )
  const saldosPorDia = useConsulta(
    conta ? 'lancamentos' : null,
    async () => {
      const [efetivados, atual] = await Promise.all([
        consultarPaginasExtrato({ conta, de, status: 'efetivado' }),
        servicos.lancamentos.saldo({ conta }),
      ])
      return saldosDoExtrato(atual.saldo, efetivados.itens)
    },
    [conta, de],
  )
  const contagens = useConsulta(
    pedidoContagens ? 'lancamentos' : null,
    async () =>
      pedidoContagens &&
      Promise.all(
        tiposExtrato.map(async ({ value }) => {
          const { total } = await servicos.lancamentos.listar({
            ...pedidoContagens,
            movimento: value,
          })
          return total
        }),
      ),
    [chaveContagens],
  )
  const consulta = useConsulta(
    pedido ? 'lancamentos' : null,
    async () => pedido && consultarPaginasExtrato(pedido, consolidado ? Infinity : paginas),
    [chave, paginas, consolidado],
  )
  const dados =
    consulta.dados ?? (!consolidado && paginacao.chave === chave ? paginacao.anterior : undefined)

  const recarregar = () => {
    saldo.recarregar()
    saldosPorDia.recarregar()
    contagens.recarregar()
    consulta.recarregar()
  }

  const aplicar = (novos: FiltrosExtrato) => {
    setPaginacao({ chave: '', paginas: 1 })
    setFiltroAberto(false)
    const destino = gravarFiltrosExtrato(novos, hoje)
    if (destino.toString() !== assinatura) setParams(destino, { flushSync: true })
  }
  const limpar = () => {
    setBusca({ aplicada: filtros.q, digitada: '' })
    aplicar(lerFiltrosExtrato(new URLSearchParams(), hoje))
  }
  const ativos = [
    params.has('de'),
    filtros.canais.length > 0,
    !!(filtros.min || filtros.max),
  ].filter(Boolean).length
  const periodo =
    filtros.periodo === 'personalizado'
      ? 'Período personalizado'
      : periodosExtrato.find(({ value }) => value === filtros.periodo)?.label
  const conteudo = (
    <ConsultaEstado
      carregando={(consulta.carregando && !dados) || saldosPorDia.carregando}
      erro={consulta.erro ?? saldosPorDia.erro ?? contagens.erro}
      recarregar={recarregar}
    >
      {dados?.total === 0 && (
        <EmptyState
          kind="sem-resultado"
          title="Nenhum resultado"
          action={
            <Button variant="secondary" onClick={limpar}>
              Limpar filtros
            </Button>
          }
        />
      )}
      {dados &&
        dados.total > 0 &&
        saldosPorDia.dados &&
        (consolidado ? (
          <ExtratoConsolidado
            itens={dados.itens}
            saldosPorDia={saldosPorDia.dados}
            de={de}
            ate={ate}
          />
        ) : (
          <ExtratoLista
            itens={dados.itens}
            saldosPorDia={saldosPorDia.dados}
            total={dados.total}
            onCarregarMais={() => setPaginacao({ chave, paginas: paginas + 1, anterior: dados })}
            carregandoMais={consulta.carregando}
            detalhePath={(id) =>
              `comprovante/${encodeURIComponent(id)}${assinatura ? `?${assinatura}` : ''}`
            }
          />
        ))}
    </ConsultaEstado>
  )

  return (
    <AreaLayout
      title="Extrato"
      crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Extrato' }]}
      actions={
        <Button
          data-tour="extrato-exportar"
          variant="secondary"
          icon={Download}
          disabled={!pedido || isPortalPreview}
          onClick={() => setExportarAberto(true)}
        >
          Exportar
        </Button>
      }
    >
      <section
        aria-label="Saldo atual e período"
        data-tour="extrato-saldo"
        className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-surface p-5 shadow-card"
      >
        <div className="flex flex-col gap-1">
          <span className="text-detail text-content-secondary">Saldo atual</span>
          <ConsultaEstado {...saldo}>
            {saldo.dados && (
              <Money value={saldo.dados.saldo} className="text-title font-bold text-content" />
            )}
          </ConsultaEstado>
        </div>
        <div className="flex flex-col gap-1 text-detail text-content-secondary">
          <span className="text-label text-content">{periodo}</span>
          {de && ate && (
            <span>
              {formatDate(parseISO(de))} a {formatDate(parseISO(ate))}
            </span>
          )}
        </div>
      </section>

      <section
        aria-label="Movimentações"
        className="flex min-w-0 flex-col gap-5 rounded-lg bg-surface p-5 shadow-card"
      >
        <div data-tour="extrato-filtros">
          <ListToolbar
            onDownload={() => setExportarAberto(true)}
            downloadDisabled={isPortalPreview}
            onReload={recarregar}
            onFilter={() => setFiltroAberto(true)}
            activeFilters={ativos}
          >
            <form
              role="search"
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const q = busca.digitada.trim()
                setBusca({ ...busca, digitada: q })
                aplicar({ ...filtros, q })
              }}
            >
              <TextField
                name="q"
                label="Buscar por nome ou descrição"
                maxLength={500}
                value={busca.digitada}
                onChange={(e) => setBusca({ ...busca, digitada: e.target.value })}
              />
              <Button type="submit" variant="ghost" icon={Search}>
                Buscar
              </Button>
            </form>
          </ListToolbar>
        </div>

        <div
          role="group"
          aria-label="Visualização do extrato"
          data-tour="extrato-visualizacao"
          className="flex flex-wrap gap-2"
        >
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={!consolidado}
            onClick={() => setConsolidado(false)}
          >
            Lista
          </Button>
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={consolidado}
            onClick={() => setConsolidado(true)}
          >
            Consolidado
          </Button>
        </div>

        <div data-tour="extrato-lista">
          <Tabs
            label="Tipo de movimentação"
            value={filtros.tipo}
            items={tiposExtrato.map(({ value, label }, i) => ({
              value,
              label,
              count: contagens.dados?.[i],
              content: value === filtros.tipo ? conteudo : null,
            }))}
            onValueChange={(value) => {
              const tipo = tiposExtrato.find((item) => item.value === value)?.value
              if (tipo) aplicar({ ...filtros, tipo })
            }}
          />
        </div>
      </section>

      <ExtratoFiltros
        open={filtroAberto}
        filtros={filtros}
        hoje={hoje}
        onClose={() => setFiltroAberto(false)}
        onApply={aplicar}
        onClear={limpar}
      />
      {pedido && (
        <ExtratoExportar filtros={pedido} open={exportarAberto} onOpenChange={setExportarAberto} />
      )}
    </AreaLayout>
  )
}
