import { Plus, QrCode } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { IconButton } from '@/components/actions/IconButton'
import { DataTable } from '@/components/data/DataTable'
import { FilterSheet } from '@/components/data/FilterSheet'
import { ListToolbar } from '@/components/data/ListToolbar'
import { Money } from '@/components/data/Money'
import { useHideValues } from '@/components/data/hideValues'
import { columnsFor } from '@/components/data/tableSetup'
import { Alert } from '@/components/feedback/Alert'
import { Badge, type BadgeTone } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { SearchField } from '@/components/fields/SearchField'
import { Select } from '@/components/fields/Select'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { Modal } from '@/components/overlays/Modal'
import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import { cobrancaPath } from '@/features/cobranca/comum/rotasCobranca'
import { servicos } from '@/servicos'
import type { LinkPagamento } from '@/servicos/contratos/linksPagamento'
import { useConsulta, useSession } from '@/servicos/react'
import { CriarLink } from './CriarLink'
import { DadosLink } from './DadosLink'
import { DesativarLink } from './DesativarLink'
import { baixarLinks, rotulosSituacao } from './formatarLinks'

const titulo = 'Link de pagamento'
const trilha = [
  { label: 'Início', to: '/banco' },
  { label: 'Cobrança', to: cobrancaPath },
  { label: titulo },
]

const tons: Record<LinkPagamento['situacao'], BadgeTone> = {
  ativo: 'info',
  pago: 'sucesso',
  expirado: 'atencao',
  desativado: 'neutro',
}

const coluna = columnsFor<LinkPagamento>()
const colunas = coluna.columns([
  coluna.accessor('descricao', {
    header: 'Descrição',
    sortFn: 'text',
    cell: (item) => <span className="block max-w-64 wrap-anywhere">{item.getValue()}</span>,
  }),
  coluna.accessor('valor', {
    header: 'Valor',
    cell: (item) => {
      const valor = item.getValue()
      return valor === undefined ? 'Valor aberto' : <Money value={valor} />
    },
  }),
  coluna.accessor('validade', {
    header: 'Validade',
    sortFn: 'text',
    cell: (item) => dataBoleto(item.getValue()),
  }),
  coluna.accessor('situacao', {
    header: 'Situação',
    sortFn: 'text',
    cell: (item) => <Badge tone={tons[item.getValue()]}>{rotulosSituacao[item.getValue()]}</Badge>,
  }),
])

const opcoesSituacao = [
  { value: 'todas', label: 'Todas' },
  ...Object.entries(rotulosSituacao).map(([value, label]) => ({ value, label })),
]

const linkId = (link: LinkPagamento) => link.id
const linkDescricao = (link: LinkPagamento) => link.descricao

type Janela = { tipo: 'novo' } | { tipo: 'detalhes' | 'desativar'; link: LinkPagamento }

export function LinkPagamentoPage() {
  const conta = useSession()?.accountId

  return (
    <AreaLayout title={titulo} crumbs={trilha}>
      {conta ? (
        <LinksDaConta key={conta} conta={conta} />
      ) : (
        <EmptyState title="Selecione uma conta para ver os links de pagamento" />
      )}
    </AreaLayout>
  )
}

function LinksDaConta({ conta }: { conta: string }) {
  const [janela, setJanela] = useState<Janela>()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todas')
  const [rascunho, setRascunho] = useState('todas')
  const [filtrando, setFiltrando] = useState(false)
  const [desativado, setDesativado] = useState(false)
  const tabela = useRef<HTMLDivElement>(null)
  const ocultar = useHideValues()
  const consulta = useConsulta(
    ['linksPagamento', conta],
    () => servicos.linksPagamento.listar({ conta }),
    [conta],
  )
  const criterio = busca.trim().toLocaleLowerCase('pt-BR')
  const visiveis =
    consulta.dados?.filter(
      (link) =>
        (filtro === 'todas' || link.situacao === filtro) &&
        link.descricao.toLocaleLowerCase('pt-BR').includes(criterio),
    ) ?? []
  const abrirJanela = (proxima: Janela) => {
    setDesativado(false)
    setJanela(proxima)
  }
  const fecharJanela = () => setJanela(undefined)

  return (
    <>
      <div
        ref={tabela}
        className="flex min-w-0 flex-col gap-5 rounded-lg bg-surface p-4 shadow-card lg:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-title text-content">Links da conta</h2>
          <Button icon={Plus} onClick={() => abrirJanela({ tipo: 'novo' })} data-novo-link>
            Novo link
          </Button>
        </div>
        {desativado && <Alert tone="sucesso" title="Link desativado" />}
        <ListToolbar
          activeFilters={filtro === 'todas' ? 0 : 1}
          onDownload={() => baixarLinks(visiveis, ocultar)}
          onReload={consulta.recarregar}
          onFilter={() => {
            setRascunho(filtro)
            setFiltrando(true)
          }}
        >
          <SearchField
            label="Buscar links"
            placeholder="Descrição do link"
            value={busca}
            onValueChange={setBusca}
            maxLength={180}
          />
        </ListToolbar>
        <ConsultaEstado {...consulta} vazio={!visiveis.length} tituloVazio="Nenhum link encontrado">
          <DataTable
            caption="Links de pagamento da conta"
            data={visiveis}
            columns={colunas}
            getRowId={linkId}
            getRowLabel={linkDescricao}
            pageSize={10}
            rowActions={(link) => (
              <div className="flex items-center justify-end gap-2">
                <IconButton
                  icon={QrCode}
                  variant="plain"
                  label={`Ver link e QR Code de ${link.descricao}`}
                  onClick={() => abrirJanela({ tipo: 'detalhes', link })}
                />
                {link.situacao === 'ativo' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => abrirJanela({ tipo: 'desativar', link })}
                  >
                    Desativar
                  </Button>
                )}
              </div>
            )}
          />
        </ConsultaEstado>
      </div>
      <FilterSheet
        open={filtrando}
        onOpenChange={setFiltrando}
        defaultOpen={['situacao']}
        sections={[
          {
            value: 'situacao',
            title: 'Situação',
            content: (
              <Select
                label="Situação do link"
                options={opcoesSituacao}
                value={rascunho}
                onValueChange={setRascunho}
              />
            ),
          },
        ]}
        onClear={() => setRascunho('todas')}
        onApply={() => {
          setFiltro(rascunho)
          setFiltrando(false)
        }}
      />
      {janela?.tipo === 'novo' && <CriarLink conta={conta} onFechar={fecharJanela} />}
      {janela?.tipo === 'detalhes' && (
        <Modal open onOpenChange={fecharJanela} title="Dados do link" size="md">
          <DadosLink link={janela.link} />
        </Modal>
      )}
      {janela?.tipo === 'desativar' && (
        <DesativarLink
          conta={conta}
          link={janela.link}
          onFechar={fecharJanela}
          onDesativado={() => {
            setDesativado(true)
            fecharJanela()
            requestAnimationFrame(() =>
              tabela.current?.querySelector<HTMLElement>('[data-novo-link]')?.focus(),
            )
          }}
        />
      )}
    </>
  )
}
