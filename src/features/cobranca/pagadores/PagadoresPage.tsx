import { Pencil, Plus, UsersRound } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { IconButton } from '@/components/actions/IconButton'
import { DataTable } from '@/components/data/DataTable'
import { FilterSheet } from '@/components/data/FilterSheet'
import { ListToolbar, TwoLineCell } from '@/components/data/ListToolbar'
import { columnsFor, type DataColumn } from '@/components/data/tableSetup'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { SearchField } from '@/components/fields/SearchField'
import { Select } from '@/components/fields/Select'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { cobrancaPath } from '@/features/cobranca/comum/rotasCobranca'
import { servicos } from '@/servicos'
import type { Pagador } from '@/servicos/contratos/cobranca'
import { useConsulta, useSession } from '@/servicos/react'
import { EditorPagador } from './EditorPagador'
import { GrupoPagadoresSheet } from './GrupoPagadoresSheet'
import { baixarTabelaPagadores, correspondeBusca } from './pagadores'

const titulo = 'Pagadores'
const trilha = [
  { label: 'Início', to: '/banco' },
  { label: 'Cobrança', to: cobrancaPath },
  { label: titulo },
]
const todosGrupos = 'todos'
const valorGrupo = (nome: string) => `grupo:${nome}`
const coluna = columnsFor<Pagador>()
const colunas: DataColumn<Pagador>[] = [
  coluna.accessor('nome', {
    header: 'Pagador',
    cell: ({ row }) => (
      <div className="max-w-52 wrap-anywhere whitespace-normal">
        <TwoLineCell main={row.original.nome} sub={row.original.email} />
      </div>
    ),
  }),
  coluna.accessor('documento', { header: 'CPF ou CNPJ' }),
  coluna.accessor('grupo', {
    header: 'Grupo',
    cell: (item) => (
      <span className="block max-w-36 wrap-anywhere whitespace-normal">{item.getValue()}</span>
    ),
  }),
]
const idDoPagador = ({ id }: Pagador) => id
const nomeDoPagador = ({ nome }: Pagador) => nome

interface SelecaoPagadores {
  ids: string[]
  limpar: () => void
}

export function PagadoresPage() {
  const conta = useSession()?.accountId
  return conta ? (
    <PagadoresDaConta key={conta} conta={conta} />
  ) : (
    <AreaLayout title={titulo} crumbs={trilha}>
      <EmptyState title="Selecione uma conta para ver os pagadores" />
    </AreaLayout>
  )
}

function PagadoresDaConta({ conta }: { conta: string }) {
  const [busca, setBusca] = useState('')
  const [grupo, setGrupo] = useState(todosGrupos)
  const [rascunhoGrupo, setRascunhoGrupo] = useState(todosGrupos)
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [cadastro, setCadastro] = useState<'novo' | Pagador>()
  const [grupoAberto, setGrupoAberto] = useState<'novo' | SelecaoPagadores>()
  const [mensagem, setMensagem] = useState('')
  const buscaRef = useRef<HTMLDivElement>(null)

  const consulta = useConsulta(
    'cobranca',
    async () => {
      const [pagadores, grupos] = await Promise.all([
        servicos.cobranca.listarPagadores({ conta }),
        servicos.cobranca.listarGruposPagadores({ conta }),
      ])
      return { pagadores, grupos }
    },
    [conta],
  )

  const { pagadores = [], grupos = [] } = consulta.dados ?? {}
  const visiveis = pagadores.filter(
    (pagador) =>
      (grupo === todosGrupos || valorGrupo(pagador.grupo) === grupo) &&
      correspondeBusca(pagador, busca),
  )
  const opcoesGrupo = Array.from(new Set([...grupos, ...pagadores.map((pagador) => pagador.grupo)]))
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .map((nome) => ({ value: valorGrupo(nome), label: nome }))

  function mostrarCadastro(pagador: 'novo' | Pagador) {
    setMensagem('')
    setCadastro(pagador)
  }

  function aposSalvar(pagador: Pagador) {
    setCadastro(undefined)
    setMensagem(cadastro === 'novo' ? 'Pagador cadastrado' : 'Pagador atualizado')
    if (
      !correspondeBusca(pagador, busca) ||
      (grupo !== todosGrupos && valorGrupo(pagador.grupo) !== grupo)
    ) {
      setBusca('')
      setGrupo(todosGrupos)
      requestAnimationFrame(() => buscaRef.current?.querySelector('input')?.focus())
    }
  }

  function aposSalvarGrupo() {
    setGrupoAberto(undefined)
    if (grupoAberto === 'novo') {
      setMensagem('Grupo criado')
    } else if (grupoAberto) {
      grupoAberto.limpar()
      setMensagem(
        grupoAberto.ids.length === 1
          ? 'Pagador adicionado ao grupo'
          : 'Pagadores adicionados ao grupo',
      )
      requestAnimationFrame(() => buscaRef.current?.querySelector('input')?.focus())
    }
  }

  return (
    <AreaLayout
      title={titulo}
      crumbs={trilha}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={UsersRound}
            onClick={() => {
              setMensagem('')
              setGrupoAberto('novo')
            }}
          >
            Novo grupo
          </Button>
          <Button icon={Plus} onClick={() => mostrarCadastro('novo')}>
            Novo pagador
          </Button>
        </div>
      }
    >
      {mensagem && <Alert tone="sucesso" title={mensagem} />}
      <div className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-4 shadow-card lg:p-6">
        <ListToolbar
          activeFilters={grupo === todosGrupos ? 0 : 1}
          onDownload={() => baixarTabelaPagadores(visiveis)}
          onReload={consulta.recarregar}
          onFilter={() => {
            setRascunhoGrupo(grupo)
            setFiltrosAbertos(true)
          }}
        >
          <div ref={buscaRef}>
            <SearchField
              label="Buscar pagadores"
              placeholder="Nome ou documento"
              maxLength={100}
              value={busca}
              onValueChange={setBusca}
            />
          </div>
        </ListToolbar>
        <ConsultaEstado
          {...consulta}
          vazio={visiveis.length === 0}
          tituloVazio={pagadores.length ? 'Nenhum pagador encontrado' : 'Nenhum pagador cadastrado'}
        >
          <DataTable
            key={JSON.stringify([busca, grupo])}
            caption={titulo}
            data={visiveis}
            columns={colunas}
            getRowId={idDoPagador}
            getRowLabel={nomeDoPagador}
            selectable={grupos.length > 0}
            rowActions={(pagador) => (
              <IconButton
                variant="plain"
                icon={Pencil}
                label={`Editar ${pagador.nome}`}
                onClick={() => mostrarCadastro(pagador)}
              />
            )}
            bulkActions={(selecionados, limpar) => (
              <Button
                variant="secondary"
                icon={UsersRound}
                onClick={() => {
                  setMensagem('')
                  setGrupoAberto({ ids: selecionados.map(idDoPagador), limpar })
                }}
              >
                Adicionar ao grupo
              </Button>
            )}
          />
        </ConsultaEstado>
      </div>
      <FilterSheet
        open={filtrosAbertos}
        onOpenChange={setFiltrosAbertos}
        defaultOpen={['grupo']}
        sections={[
          {
            value: 'grupo',
            title: 'Grupo',
            content: (
              <Select
                label="Grupo"
                options={[{ value: todosGrupos, label: 'Todos os grupos' }, ...opcoesGrupo]}
                value={rascunhoGrupo}
                onValueChange={setRascunhoGrupo}
              />
            ),
          },
        ]}
        onClear={() => setRascunhoGrupo(todosGrupos)}
        onApply={() => {
          setGrupo(rascunhoGrupo)
          setFiltrosAbertos(false)
        }}
      />
      {cadastro && (
        <EditorPagador
          conta={conta}
          pagador={cadastro === 'novo' ? undefined : cadastro}
          onClose={() => setCadastro(undefined)}
          onSave={aposSalvar}
        />
      )}
      {grupoAberto && (
        <GrupoPagadoresSheet
          conta={conta}
          grupos={grupos}
          ids={grupoAberto === 'novo' ? undefined : grupoAberto.ids}
          onClose={() => setGrupoAberto(undefined)}
          onSave={aposSalvarGrupo}
        />
      )}
    </AreaLayout>
  )
}
