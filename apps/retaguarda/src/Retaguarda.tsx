import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AjusteCore, ContaCore } from '@ib/contratos/core-contas'
import { SinergiaScope } from '@ib/ui/theme/SinergiaScope'
import { SinergiaThemeControl } from '@ib/ui/theme/SinergiaThemeControl'
import { BrandLogo } from '@ib/ui/brand/BrandLogo'
import { Button } from '@ib/ui/actions/Button'
import { DataTable } from '@ib/ui/data/DataTable'
import { columnsFor } from '@ib/ui/data/tableSetup'
import { ListToolbar } from '@ib/ui/data/ListToolbar'
import { SearchField } from '@ib/ui/fields/SearchField'
import { Money } from '@ib/ui/data/Money'
import { Alert } from '@ib/ui/feedback/Alert'
import { Skeleton, SkeletonGroup } from '@ib/ui/feedback/Skeleton'
import { Toaster } from '@ib/ui/feedback/Toaster'
import { useToast } from '@ib/ui/feedback/toastContext'
import { ConfirmDialog } from '@ib/ui/overlays/ConfirmDialog'
import { AjusteSaldo } from './AjusteSaldo'
import { Tabs } from '@ib/ui/controls/Tabs'
import { Boletos } from './Boletos'
import { aplicar, listarContas } from './admin'

const coluna = columnsFor<ContaCore>()
const colunas = [
  coluna.accessor('agencia', { header: 'Agência' }),
  coluna.accessor('numero', { header: 'Número' }),
  coluna.accessor('titular', {
    header: 'Titular',
    cell: (info) => <span className="whitespace-normal">{info.getValue()}</span>,
  }),
  coluna.accessor('saldo', {
    header: 'Saldo',
    cell: (info) => <Money value={info.getValue() / 100} />,
  }),
]

export function Retaguarda() {
  return (
    <SinergiaScope className="min-h-dvh bg-app">
      <header className="border-b border-line-subtle bg-surface">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-5">
          <BrandLogo className="h-9" />
          <span className="mr-auto border-l border-line-subtle pl-6 text-subtitle">Retaguarda</span>
          <SinergiaThemeControl />
        </div>
      </header>
      <Toaster>
        <main className="mx-auto max-w-6xl px-2 py-8 lg:px-6">
          <Tabs
            label="Retaguarda"
            items={[
              { value: 'contas', label: 'Contas', content: <Contas /> },
              { value: 'boletos', label: 'Boletos', content: <Boletos /> },
            ]}
          />
        </main>
      </Toaster>
    </SinergiaScope>
  )
}

function Contas() {
  const toast = useToast()
  const [contas, setContas] = useState<ContaCore[]>()
  const [versao, setVersao] = useState(0)
  const [erroConsulta, setErroConsulta] = useState(false)
  const [erro, setErro] = useState('')
  const [acao, setAcao] = useState<AjusteCore | 'restaurar'>()
  const [ocupado, setOcupado] = useState(false)
  const [filtro, setFiltro] = useState<string>()
  const restaurar = acao === 'restaurar'
  const selecionada = contas?.find((c) => acao && !restaurar && c.id === acao.conta)
  useEffect(() => {
    const controle = new AbortController()
    listarContas(controle.signal)
      .then((lista) => {
        if (!controle.signal.aborted) setContas(lista)
      })
      .catch(() => {
        if (!controle.signal.aborted) setErroConsulta(true)
      })
    return () => controle.abort()
  }, [versao])
  function atualizar() {
    setErroConsulta(false)
    setContas(undefined)
    setErro('')
    setVersao((v) => v + 1)
  }
  async function confirmar() {
    if (!acao || ocupado) return
    setOcupado(true)
    try {
      const falha = await aplicar(acao)
      if (falha) {
        setErro(falha)
        return
      }
      toast({ title: restaurar ? 'Dados de exemplo restaurados.' : 'Saldo ajustado com sucesso.' })
      setFiltro(undefined)
      atualizar()
    } catch {
      setErro(
        'Não foi possível verificar a operação. Recarregue as contas antes de tentar novamente.',
      )
    } finally {
      setAcao(undefined)
      setOcupado(false)
    }
  }
  const busca = filtro?.trim().toLocaleLowerCase('pt-BR')
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-page-title">Contas</h1>
        <Button variant="secondary" icon={RotateCcw} onClick={() => setAcao('restaurar')}>
          Restaurar dados de exemplo
        </Button>
      </div>
      {erroConsulta ? (
        <Alert
          tone="erro"
          title="Não foi possível carregar as contas."
          action={<Button onClick={atualizar}>Tentar de novo</Button>}
        />
      ) : !contas ? (
        <SkeletonGroup>
          <Skeleton className="h-48" />
        </SkeletonGroup>
      ) : (
        <>
          <ListToolbar
            onDownload={() => {}}
            onReload={atualizar}
            onFilter={() => setFiltro(filtro === undefined ? '' : undefined)}
            activeFilters={busca ? 1 : 0}
            downloadDisabled
          >
            {filtro === undefined ? (
              <span className="text-content-secondary">
                {contas.length} {contas.length === 1 ? 'conta cadastrada' : 'contas cadastradas'}
              </span>
            ) : (
              <SearchField
                label="Buscar conta"
                placeholder="Titular, agência ou número"
                value={filtro}
                maxLength={150}
                onValueChange={setFiltro}
              />
            )}
          </ListToolbar>
          <DataTable
            caption="Contas e saldos"
            data={
              busca
                ? contas.filter((c) =>
                    [c.titular, c.agencia, c.numero].some((v) =>
                      v.toLocaleLowerCase('pt-BR').includes(busca),
                    ),
                  )
                : contas
            }
            columns={colunas}
            getRowId={(c) => c.id}
            getRowLabel={(c) => c.titular}
            pageSize={0}
            emptyText="Nenhuma conta encontrada."
          />
          {contas.length > 0 && (
            <AjusteSaldo
              contas={contas}
              revisar={(ajuste) => {
                setErro('')
                setAcao(ajuste)
              }}
            />
          )}
        </>
      )}
      {erro && <Alert tone="erro" title={erro} onClose={() => setErro('')} />}
      <ConfirmDialog
        open={!!acao}
        onOpenChange={(aberto) => {
          if (!aberto && !ocupado) setAcao(undefined)
        }}
        title={restaurar ? 'Restaurar dados de exemplo?' : 'Confirmar ajuste de saldo?'}
        loading={ocupado}
        onConfirm={confirmar}
        confirmLabel={restaurar ? 'Restaurar dados' : 'Confirmar ajuste'}
        cancelLabel="Cancelar"
      >
        {restaurar ? (
          <p>
            Os saldos, extratos e boletos voltarão ao estado inicial. Os ajustes, transferências e
            compensações serão apagados.
          </p>
        ) : (
          acao && (
            <>
              <p>
                {acao.tipo === 'credito' ? 'Crédito' : 'Débito'} de{' '}
                <strong>
                  <Money value={acao.valorCentavos / 100} />
                </strong>
              </p>
              <p>
                {selecionada?.titular} · Agência {selecionada?.agencia} · Conta{' '}
                {selecionada?.numero}
              </p>
              <p className="max-h-40 overflow-auto wrap-anywhere">
                Motivo do ajuste — {acao.motivo}
              </p>
            </>
          )
        )}
      </ConfirmDialog>
    </div>
  )
}
