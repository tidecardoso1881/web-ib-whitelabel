import { Copy, Download, Share2 } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { Badge } from '@/components/feedback/Badge'
import { useToast } from '@/components/feedback/toastContext'
import type { PixCobranca } from '@/demo/pix'
import { PixQrCode } from '../components/PixQrCode'
import {
  baixarQrCode,
  dataHora,
  expiraEm,
  SITUACAO_LABEL,
  SITUACAO_TOM,
  situacaoDaCobranca,
  TIPO_LABEL,
  tipoDaCobranca,
} from './cobranca'
import { useAgora } from './useAgora'

/** Valor da cobrança, ou "Sem valor definido" (quem paga digita). */
export function ValorCobranca({ valor, className }: { valor: number | null; className?: string }) {
  return valor === null ? (
    <span className={className}>Sem valor definido</span>
  ) : (
    <Money value={valor} className={className} />
  )
}

const podeCompartilhar = () => typeof navigator !== 'undefined' && 'share' in navigator

/**
 * Um QR Code de cobrança (H6.5-a/b): imagem, valor, dados, código copia e cola, copiar,
 * baixar e, quando o navegador permite, compartilhar. Usado logo depois de gerar e ao
 * reabrir um QR Code da lista.
 */
export function QrCodeCobranca({
  cobranca,
  chave,
  actions,
}: {
  cobranca: PixCobranca
  /** Chave de quem recebe, como a pessoa lê (ex.: "CNPJ · 12.345.678/0001-90"). */
  chave?: string
  /** Botões extras no fim, ex.: "Gerar outro QR Code". */
  actions?: ReactNode
}) {
  const toast = useToast()
  const codigoId = useId()
  const tipo = tipoDaCobranca(cobranca)
  const agora = useAgora()
  const situacao = situacaoDaCobranca(cobranca, agora)
  const fim = expiraEm(cobranca)

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(cobranca.payload)
      toast({ title: 'Código copiado' })
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Selecione o código e copie com o teclado.',
        tone: 'erro',
      })
    }
  }

  const baixar = async () => {
    try {
      await baixarQrCode(cobranca)
    } catch {
      toast({ title: 'Não foi possível baixar a imagem', tone: 'erro' })
    }
  }

  const compartilhar = async () => {
    try {
      await navigator.share({ title: 'Cobrança Pix', text: cobranca.payload })
    } catch {
      // A pessoa fechou o compartilhar, ou o navegador recusou: nada a avisar.
    }
  }

  const linhas: { label: string; value: ReactNode }[] = [
    { label: 'Tipo', value: TIPO_LABEL[tipo] },
    ...(chave ? [{ label: 'Chave', value: chave }] : []),
    ...(cobranca.descricao ? [{ label: 'Descrição', value: cobranca.descricao }] : []),
    ...(tipo === 'dinamico' ? [{ label: 'Identificador', value: cobranca.txid }] : []),
    { label: 'Gerado em', value: dataHora(cobranca.criadaEm) },
    ...(fim ? [{ label: 'Válido até', value: dataHora(fim) }] : []),
    {
      label: 'Situação',
      value: <Badge tone={SITUACAO_TOM[situacao]}>{SITUACAO_LABEL[situacao]}</Badge>,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start gap-6">
        <PixQrCode
          payload={cobranca.payload}
          label="QR Code da cobrança Pix"
          className="size-48 shrink-0 p-1"
        />
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-detail text-content-secondary">Valor</span>
            <ValorCobranca valor={cobranca.valor} className="text-title font-bold text-content" />
          </div>
          <dl className="flex flex-col divide-y divide-line-subtle">
            {linhas.map((l) => (
              <div key={l.label} className="flex justify-between gap-4 py-2 text-body">
                <dt className="shrink-0 text-content-secondary">{l.label}</dt>
                <dd className="min-w-0 text-right break-words text-content">{l.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={codigoId} className="text-detail text-content-secondary">
          Código copia e cola
        </label>
        <textarea
          id={codigoId}
          readOnly
          rows={3}
          value={cobranca.payload}
          onFocus={(e) => e.currentTarget.select()}
          className="border-line w-full resize-none rounded-md border bg-surface-raised p-3 font-mono text-detail break-all text-content focus-visible:outline-2 focus-visible:outline-line-focus"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button icon={Copy} onClick={copiar}>
          Copiar código
        </Button>
        <Button variant="secondary" icon={Download} onClick={baixar}>
          Baixar imagem
        </Button>
        {podeCompartilhar() && (
          <Button variant="secondary" icon={Share2} onClick={compartilhar}>
            Compartilhar
          </Button>
        )}
        {actions}
      </div>
    </div>
  )
}
