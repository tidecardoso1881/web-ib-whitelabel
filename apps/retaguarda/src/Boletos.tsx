import { useEffect, useState } from 'react'
import { Button } from '@ib/ui/actions/Button'
import { DataTable } from '@ib/ui/data/DataTable'
import { columnsFor } from '@ib/ui/data/tableSetup'
import { ListToolbar } from '@ib/ui/data/ListToolbar'
import { Money } from '@ib/ui/data/Money'
import { SearchField } from '@ib/ui/fields/SearchField'
import { Alert } from '@ib/ui/feedback/Alert'
import { Skeleton, SkeletonGroup } from '@ib/ui/feedback/Skeleton'
import { useToast } from '@ib/ui/feedback/toastContext'
import { ConfirmDialog } from '@ib/ui/overlays/ConfirmDialog'
import { compensar, listarBoletos, type BoletoListado } from './admin'

const coluna = columnsFor<BoletoListado>()
const colunas = [
  coluna.accessor('nossoNumero', { header: 'Nosso número' }),
  coluna.accessor('pagador', {
    header: 'Pagador',
    cell: (info) => <span className="whitespace-normal">{info.getValue()}</span>,
  }),
  coluna.accessor('numero', { header: 'Conta' }),
  coluna.accessor('vencimento', {
    header: 'Vencimento',
    cell: (info) => info.getValue().split('-').reverse().join('/'),
  }),
  coluna.accessor('valorCentavos', {
    header: 'Valor',
    cell: (info) => <Money value={info.getValue() / 100} />,
  }),
]

export function Boletos() {
  const toast = useToast()
  const [lista, setLista] = useState<BoletoListado[]>()
  const [versao, setVersao] = useState(0)
  const [erro, setErro] = useState('')
  const [filtro, setFiltro] = useState<string>()
  const [boleto, setBoleto] = useState<BoletoListado>()
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    const controle = new AbortController()
    listarBoletos(controle.signal)
      .then((dados) => {
        if (!controle.signal.aborted) setLista(dados)
      })
      .catch(() => {
        if (!controle.signal.aborted) setErro('Não foi possível carregar os boletos.')
      })
    return () => controle.abort()
  }, [versao])
  function atualizar() {
    setErro('')
    setLista(undefined)
    setVersao((v) => v + 1)
  }
  async function confirmar() {
    if (!boleto || ocupado) return
    setOcupado(true)
    setErro('')
    try {
      const falha = await compensar(boleto.id)
      if (falha) {
        setErro(falha)
        return
      }
      setLista((atual) => atual?.filter((b) => b.id !== boleto.id))
      toast({ title: 'Boleto compensado com sucesso.' })
    } catch {
      setErro(
        'Não foi possível confirmar a compensação. Atualize a lista antes de tentar novamente.',
      )
    } finally {
      setBoleto(undefined)
      setOcupado(false)
    }
  }
  const busca = filtro?.trim().toLocaleLowerCase('pt-BR')
  return (
    <div className="flex flex-col gap-6 max-lg:[&_td]:px-1 max-lg:[&_td]:text-detail max-lg:[&_th]:px-1 max-lg:[&_th]:text-detail max-lg:[&_th_button]:gap-1">
      <h1 className="text-page-title">Boletos em aberto</h1>
      {erro && (
        <Alert
          tone="erro"
          title={erro}
          action={<Button onClick={atualizar}>Tentar de novo</Button>}
        />
      )}
      {!lista && !erro && (
        <SkeletonGroup>
          <Skeleton className="h-48" />
        </SkeletonGroup>
      )}
      {lista && (
        <>
          <ListToolbar
            onDownload={() => {}}
            downloadDisabled
            onReload={atualizar}
            onFilter={() => setFiltro(filtro === undefined ? '' : undefined)}
            activeFilters={busca ? 1 : 0}
          >
            {filtro === undefined ? (
              <span className="text-content-secondary">
                {lista.length} {lista.length === 1 ? 'boleto' : 'boletos'}
              </span>
            ) : (
              <SearchField
                label="Buscar boleto"
                placeholder="Nosso número, pagador ou conta"
                value={filtro}
                maxLength={150}
                onValueChange={setFiltro}
              />
            )}
          </ListToolbar>
          <DataTable
            caption="Boletos em aberto"
            columns={colunas}
            data={
              busca
                ? lista.filter((b) =>
                    [b.nossoNumero, b.pagador, b.numero].some((v) =>
                      v.toLocaleLowerCase('pt-BR').includes(busca),
                    ),
                  )
                : lista
            }
            getRowId={(b) => b.id}
            getRowLabel={(b) => b.nossoNumero}
            pageSize={0}
            emptyText={busca ? 'Nenhum boleto encontrado.' : 'Nenhum boleto em aberto.'}
            rowActions={(b) => (
              <Button
                size="sm"
                aria-label={'Compensar boleto ' + b.nossoNumero}
                onClick={() => setBoleto(b)}
              >
                Compensar
              </Button>
            )}
          />
        </>
      )}
      <ConfirmDialog
        open={!!boleto}
        onOpenChange={(aberto) => {
          if (!aberto && !ocupado) setBoleto(undefined)
        }}
        title="Compensar boleto?"
        confirmLabel="Confirmar compensação"
        cancelLabel="Cancelar"
        loading={ocupado}
        onConfirm={confirmar}
      >
        {boleto && (
          <>
            <p>
              Boleto {boleto.nossoNumero} · {boleto.pagador}
            </p>
            <p>
              A conta {boleto.numero} receberá{' '}
              <strong>
                <Money value={boleto.valorCentavos / 100} />
              </strong>
              .
            </p>
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}
