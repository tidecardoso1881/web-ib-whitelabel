import { FileSpreadsheet, FileText } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { useHideValues } from '@/components/data/hideValues'
import { Alert } from '@/components/feedback/Alert'
import { Modal } from '@/components/overlays/Modal'
import type { FiltrosLancamentos } from '@/servicos/contratos/lancamentos'
import { consultarPaginasExtrato } from '../filtros/consultarExtrato'
import { baixarExtratoCsv, periodoDoExtrato } from './arquivosExtrato'
import { baixarExtratoPdf } from './extratoPdf'

interface ExtratoExportarProps {
  filtros: FiltrosLancamentos
  open: boolean
  onOpenChange: (open: boolean) => void
}

type FormatoExtrato = 'PDF' | 'CSV'
const baixar = { PDF: baixarExtratoPdf, CSV: baixarExtratoCsv }

export function ExtratoExportar({ filtros, open, onOpenChange }: ExtratoExportarProps) {
  const ocultarValores = useHideValues()
  const [gerando, setGerando] = useState<FormatoExtrato | null>(null)
  const [resultado, setResultado] = useState<'pronto' | 'erro' | null>(null)
  const { conta, de, ate } = filtros

  async function exportar(formato: FormatoExtrato) {
    if (gerando || !de || !ate) return
    setGerando(formato)
    setResultado(null)
    try {
      const { itens } = await consultarPaginasExtrato({ ...filtros, incluirFuturosAposFim: false })
      await baixar[formato]({ conta, de, ate, itens, ocultarValores })
      setResultado('pronto')
    } catch {
      setResultado('erro')
    } finally {
      setGerando(null)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(aberto) => {
        if (!aberto) setResultado(null)
        onOpenChange(aberto)
      }}
      title="Exportar extrato"
      description="O arquivo inclui as movimentações do período com os filtros aplicados."
      footer={
        <>
          <Button
            variant="secondary"
            icon={FileSpreadsheet}
            disabled={!de || !ate || gerando === 'PDF'}
            loading={gerando === 'CSV'}
            loadingText="Gerando CSV"
            onClick={() => void exportar('CSV')}
          >
            Baixar CSV
          </Button>
          <Button
            icon={FileText}
            disabled={!de || !ate || gerando === 'CSV'}
            loading={gerando === 'PDF'}
            loadingText="Gerando PDF"
            onClick={() => void exportar('PDF')}
          >
            Baixar PDF
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {de && ate && <p className="text-label">{periodoDoExtrato({ de, ate })}</p>}
        {ocultarValores && (
          <p className="text-detail text-content-secondary">Os valores ficam ocultos no arquivo.</p>
        )}
        {resultado === 'pronto' && <Alert tone="sucesso" title="Arquivo gerado" />}
        {resultado === 'erro' && (
          <Alert tone="erro" title="Não foi possível exportar">
            Tente baixar o arquivo de novo.
          </Alert>
        )}
      </div>
    </Modal>
  )
}
