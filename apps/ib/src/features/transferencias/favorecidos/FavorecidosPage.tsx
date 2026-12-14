import { ArrowRight, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/actions/Button'
import { IconButton } from '@/components/actions/IconButton'
import { DataTable } from '@/components/data/DataTable'
import { FilterSheet } from '@/components/data/FilterSheet'
import { ListToolbar } from '@/components/data/ListToolbar'
import { columnsFor, type DataColumn } from '@/components/data/tableSetup'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { SearchField } from '@/components/fields/SearchField'
import { Select } from '@/components/fields/Select'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { useRecurso } from '@/config/useRecurso'
import { BANCO_PROPRIO, nomeBanco } from '@/features/transferencias/comum/destino'
import { transferenciaPath, transferenciasArea } from '@/features/transferencias/comum/rotas'
import { servicos } from '@/servicos'
import type { Favorecido } from '@/servicos/contratos/favorecidos'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import { EditorFavorecido, type EdicaoFavorecido } from './EditorFavorecido'
import { consultarFavorecidos, correspondeBusca, csvFavorecidos } from './favorecidos'

const titulo = 'Favorecidos'
const trilha = [{ label: 'Início', to: '/banco' }, transferenciasArea, { label: titulo }]
const coluna = columnsFor<Favorecido>()
const colunas: DataColumn<Favorecido>[] = [
  coluna.accessor('nome', {
    header: 'Nome',
    cell: (item) => (
      <span className="block max-w-52 wrap-anywhere whitespace-normal">{item.getValue()}</span>
    ),
  }),
  coluna.accessor('documento', { header: 'Documento' }),
  coluna.accessor((item) => nomeBanco(item.banco), {
    id: 'banco',
    header: 'Banco',
    cell: (item) => <span className="block max-w-36 whitespace-normal">{item.getValue()}</span>,
  }),
  coluna.accessor((item) => `${item.agencia} / ${item.conta}`, {
    id: 'agencia-conta',
    header: 'Agência / conta',
  }),
]
const identificarFavorecido = ({ id }: Favorecido) => id
const nomeFavorecido = ({ nome }: Favorecido) => nome
const todosBancos = 'todos'
const listaVazia: Favorecido[] = []

export function FavorecidosPage() {
  const conta = useSession()?.accountId
  if (conta) return <FavorecidosDaConta key={conta} conta={conta} />

  return (
    <AreaLayout title={titulo} crumbs={trilha}>
      <ConsultaEstado
        carregando={false}
        erro={null}
        recarregar={() => {}}
        vazio
        tituloVazio="Selecione uma conta para ver os favorecidos"
      />
    </AreaLayout>
  )
}

function FavorecidosDaConta({ conta }: { conta: string }) {
  const navigate = useNavigate()
  const ted = useRecurso('transferencias.ted')
  const tef = useRecurso('transferencias.tef')
  const acaoNova = useRef<HTMLSpanElement>(null)
  const excluindo = useRef(false)
  const removido = useRef<string>(undefined)
  const [busca, setBusca] = useState('')
  const [banco, setBanco] = useState(todosBancos)
  const [rascunhoBanco, setRascunhoBanco] = useState(todosBancos)
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [edicao, setEdicao] = useState<EdicaoFavorecido>()
  const [exclusao, setExclusao] = useState<Favorecido>()
  const [mensagem, setMensagem] = useState('')
  const [erroExclusao, setErroExclusao] = useState<string>()
  const consulta = useConsulta('favorecidos', () => consultarFavorecidos(conta), [conta])
  const remover = useMutacao(servicos.favorecidos.remover)
  const todos = consulta.dados ?? listaVazia
  const bancos = [
    { value: todosBancos, label: 'Todos os bancos' },
    ...[...new Set(todos.map((item) => item.banco))].sort().map((codigo) => ({
      value: codigo,
      label: nomeBanco(codigo),
    })),
  ]
  const filtrados = useMemo(
    () =>
      todos.filter(
        (item) => (banco === todosBancos || banco === item.banco) && correspondeBusca(item, busca),
      ),
    [todos, banco, busca],
  )
  useEffect(() => {
    if (removido.current && !todos.some(({ id }) => id === removido.current)) {
      removido.current = undefined
      acaoNova.current?.querySelector('button')?.focus()
    }
  }, [todos])

  function baixarTabela() {
    const arquivo = new Blob(['\uFEFF', csvFavorecidos(filtrados)], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = 'favorecidos.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  function aposSalvar(favorecido: Favorecido) {
    setEdicao(undefined)
    setMensagem(edicao?.atual ? 'Favorecido atualizado' : 'Favorecido cadastrado')
    if (!correspondeBusca(favorecido, busca)) setBusca('')
    if (banco !== todosBancos && favorecido.banco !== banco) setBanco(todosBancos)
  }

  async function confirmarExclusao() {
    if (!exclusao || excluindo.current) return
    excluindo.current = true
    setErroExclusao(undefined)
    try {
      removido.current = exclusao.id
      await remover.executar({ conta, id: exclusao.id })
      setExclusao(undefined)
      setMensagem('Favorecido excluído')
    } catch {
      removido.current = undefined
      setErroExclusao('Tente excluir o favorecido novamente.')
    } finally {
      excluindo.current = false
    }
  }

  return (
    <AreaLayout
      title={titulo}
      crumbs={trilha}
      actions={
        <span ref={acaoNova}>
          <Button
            icon={Plus}
            onClick={() => {
              setMensagem('')
              setEdicao({ id: `fav-${crypto.randomUUID()}` })
            }}
          >
            Novo favorecido
          </Button>
        </span>
      }
    >
      {mensagem && <Alert tone="sucesso" title={mensagem} />}
      <div className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-4 shadow-card lg:p-6">
        <ListToolbar
          activeFilters={banco === todosBancos ? 0 : 1}
          onDownload={baixarTabela}
          onReload={consulta.recarregar}
          onFilter={() => {
            setRascunhoBanco(banco)
            setFiltrosAbertos(true)
          }}
        >
          <SearchField
            label="Buscar favorecidos"
            placeholder="Nome ou documento"
            value={busca}
            onValueChange={setBusca}
            maxLength={120}
          />
        </ListToolbar>
        <ConsultaEstado
          {...consulta}
          vazio={!filtrados.length}
          tituloVazio={
            todos.length ? 'Nenhum favorecido encontrado' : 'Nenhum favorecido cadastrado'
          }
        >
          <DataTable
            key={`${busca}-${banco}`}
            caption={titulo}
            columns={colunas}
            data={filtrados}
            getRowId={identificarFavorecido}
            getRowLabel={nomeFavorecido}
            rowActions={(item) => {
              const mesmoBanco = item.banco === BANCO_PROPRIO
              const liberado = mesmoBanco ? tef.liberado : ted.liberado
              const destino = transferenciaPath(mesmoBanco ? 'tef' : 'ted', item.id)
              return (
                <>
                  <IconButton
                    variant="plain"
                    icon={liberado ? ArrowRight : Lock}
                    label={`Transferir para ${item.nome}${liberado ? '' : ' (bloqueado)'}`}
                    onClick={() => void navigate(destino)}
                  />
                  <IconButton
                    variant="plain"
                    icon={Pencil}
                    label={`Editar ${item.nome}`}
                    onClick={() => {
                      setMensagem('')
                      setEdicao({ id: item.id, atual: item })
                    }}
                  />
                  <IconButton
                    variant="plain"
                    icon={Trash2}
                    label={`Excluir ${item.nome}`}
                    onClick={() => {
                      setMensagem('')
                      setErroExclusao(undefined)
                      setExclusao(item)
                    }}
                  />
                </>
              )
            }}
          />
        </ConsultaEstado>
      </div>
      <FilterSheet
        open={filtrosAbertos}
        onOpenChange={setFiltrosAbertos}
        defaultOpen={['banco']}
        sections={[
          {
            value: 'banco',
            title: 'Banco',
            content: (
              <Select
                label="Banco"
                options={bancos}
                value={rascunhoBanco}
                onValueChange={setRascunhoBanco}
              />
            ),
          },
        ]}
        onClear={() => setRascunhoBanco(todosBancos)}
        onApply={() => {
          setBanco(rascunhoBanco)
          setFiltrosAbertos(false)
        }}
      />
      {edicao && (
        <EditorFavorecido
          key={edicao.id}
          conta={conta}
          edicao={edicao}
          onClose={() => setEdicao(undefined)}
          onSave={aposSalvar}
        />
      )}
      <ConfirmDialog
        open={!!exclusao}
        onOpenChange={(aberto) => {
          if (!aberto && !excluindo.current) setExclusao(undefined)
        }}
        title="Excluir favorecido?"
        confirmLabel="Sim, excluir"
        loading={remover.executando}
        onConfirm={() => void confirmarExclusao()}
      >
        <p>Deseja excluir {exclusao?.nome} da lista de favorecidos?</p>
        {erroExclusao && <Alert tone="erro" title={erroExclusao} />}
      </ConfirmDialog>
    </AreaLayout>
  )
}
