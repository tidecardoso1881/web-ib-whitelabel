import { QrCode } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { Modal } from '@/components/overlays/Modal'
import type { PixCobranca } from '@/demo/pix'
import { PixCard } from '../components/PixCard'
import {
  dataCurta,
  rotuloCobranca,
  SITUACAO_LABEL,
  SITUACAO_TOM,
  situacaoDaCobranca,
  TIPO_LABEL,
  tipoDaCobranca,
  ultimasCobrancas,
} from './cobranca'
import { useAgora } from './useAgora'
import { QrCodeCobranca, ValorCobranca } from './QrCodeCobranca'

const col = columnsFor<PixCobranca>()
const columns = col.columns([
  col.accessor('valor', {
    header: 'Valor',
    enableSorting: false,
    cell: (c) => <ValorCobranca valor={c.getValue()} className="whitespace-nowrap" />,
  }),
  col.accessor('descricao', {
    header: 'Descrição',
    enableSorting: false,
    cell: (c) => c.getValue() || '—',
  }),
  col.display({
    id: 'tipo',
    header: 'Tipo',
    cell: (c) => TIPO_LABEL[tipoDaCobranca(c.row.original)],
  }),
  col.accessor('criadaEm', {
    header: 'Data',
    enableSorting: false,
    cell: (c) => <span className="whitespace-nowrap">{dataCurta(c.getValue())}</span>,
  }),
  col.display({
    id: 'situacao',
    header: 'Situação',
    cell: (c) => {
      const s = situacaoDaCobranca(c.row.original)
      return <Badge tone={SITUACAO_TOM[s]}>{SITUACAO_LABEL[s]}</Badge>
    },
  }),
])

/** Últimos QR Codes (H6.5-d): valor, descrição, tipo, data e situação, e abrir de novo. */
export function UltimosQrCodes({ cobrancas }: { cobrancas: PixCobranca[] }) {
  // O relógio refaz a lista a cada minuto, e a coluna Situação recalcula a validade.
  const agora = useAgora()
  const lista = useMemo(
    () => ultimasCobrancas(cobrancas).map((c) => ({ ...c })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cobrancas, agora],
  )
  const [abertaId, setAbertaId] = useState<string | null>(null)
  // Guarda a última aberta para a janela não ficar vazia enquanto fecha.
  const [mostrada, setMostrada] = useState<PixCobranca | null>(null)
  const aberta = lista.find((c) => c.id === abertaId) ?? null

  return (
    <PixCard title="Últimos QR Codes" description="Os 10 QR Codes mais recentes desta conta.">
      <DataTable
        caption="Últimos QR Codes"
        data={lista}
        columns={columns}
        getRowId={(c) => c.id}
        getRowLabel={rotuloCobranca}
        pageSize={5}
        emptyText="Você ainda não gerou QR Code."
        rowActions={(c) => (
          <Button
            size="sm"
            variant="ghost"
            icon={QrCode}
            onClick={() => {
              setAbertaId(c.id)
              setMostrada(c)
            }}
            aria-label={`Abrir ${rotuloCobranca(c)}`}
          >
            Abrir
          </Button>
        )}
      />
      <Modal
        open={!!aberta}
        onOpenChange={(o) => !o && setAbertaId(null)}
        title="QR Code da cobrança"
        size="lg"
      >
        {(aberta ?? mostrada) && <QrCodeCobranca cobranca={(aberta ?? mostrada)!} />}
      </Modal>
    </PixCard>
  )
}
