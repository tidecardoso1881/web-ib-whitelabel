import { useState, type Ref } from 'react'
import { Download, Mail, Plus } from 'lucide-react'
import { Button } from '@/components/actions/Button'
import { CopyButton } from '@/components/data/CopyButton'
import { useHideValues } from '@/components/data/hideValues'
import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/fields/Select'
import { BoletoResumo } from '@/features/cobranca/comum/BoletoResumo'
import { formatarLinhaDigitavel } from '@/features/cobranca/comum/linhaDigitavel'
import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import { downloadReceiptPdf } from '@/features/comprovante/receiptPdf'
import { servicos } from '@/servicos'
import type { Boleto } from '@/servicos/contratos/cobranca'
import { useMutacao } from '@/servicos/react'
import { useBrand } from '@/theme/BrandContext'
import { CodigoBarrasEmissao } from './CodigoBarrasEmissao'

interface ComprovanteEmissaoProps {
  conta: string
  boletos: Boleto[]
  onNovo: () => void
  tituloRef: Ref<HTMLHeadingElement>
}

export function ComprovanteEmissao({ conta, boletos, onNovo, tituloRef }: ComprovanteEmissaoProps) {
  const [boletoId, setBoletoId] = useState(boletos[0]?.id ?? '')
  const [emailEnviado, setEmailEnviado] = useState<string>()
  const [gerando, setGerando] = useState(false)
  const [erroPdf, setErroPdf] = useState(false)
  const { brand } = useBrand()
  const ocultar = useHideValues()
  const envio = useMutacao(servicos.cobranca.acaoEmLote)
  const boleto = boletos.find((item) => item.id === boletoId)
  if (!boleto) return null
  const linha = formatarLinhaDigitavel(boleto.linhaDigitavel)

  async function baixar(item: Boleto) {
    setGerando(true)
    setErroPdf(false)
    try {
      await downloadReceiptPdf(
        {
          title: 'Comprovante de emissão',
          status: 'Emissão simulada',
          account: { name: item.cedente.nome, details: 'Cobrança por boleto' },
          amount: item.valor,
          amountLabel: 'Valor do boleto',
          rows: [
            { label: 'Pagador', value: item.pagador.nome },
            { label: 'Nosso número', value: item.nossoNumero },
            { label: 'Vencimento', value: dataBoleto(item.vencimento) },
            { label: 'Descrição', value: item.descricao },
            { label: 'Linha digitável', value: formatarLinhaDigitavel(item.linhaDigitavel) },
          ],
          authCode: item.nossoNumero,
          issuedAt: new Date(item.emitidoEm),
          fileName: `boleto-${item.nossoNumero}`,
        },
        brand,
      )
    } catch {
      setErroPdf(true)
    } finally {
      setGerando(false)
    }
  }

  async function enviar(item: Boleto) {
    try {
      await envio.executar({ conta, ids: [item.id], acao: { tipo: 'enviar-email' } })
      setEmailEnviado(item.id)
    } catch {
      // A mutação mostra a falha ao lado do comprovante.
    }
  }

  return (
    <article className="grid w-full max-w-3xl gap-5 rounded-lg bg-surface p-5 shadow-card lg:p-6">
      <header className="grid gap-1">
        <h2 ref={tituloRef} tabIndex={-1} className="text-title text-content">
          Comprovante de emissão
        </h2>
        <p role="status" className="text-detail text-content-secondary">
          {boletos.length === 1
            ? 'Boleto emitido com sucesso.'
            : `${boletos.length} boletos emitidos com sucesso.`}{' '}
          Boleto de demonstração.
        </p>
      </header>
      {boletos.length > 1 && (
        <Select
          label="Boleto do comprovante"
          value={boletoId}
          onValueChange={setBoletoId}
          options={boletos.map((item, indice) => ({
            value: item.id,
            label: `Boleto ${indice + 1} · ${dataBoleto(item.vencimento)}`,
          }))}
        />
      )}
      <BoletoResumo boleto={boleto} />
      {!ocultar && (
        <div className="grid gap-2 rounded-md border border-line-subtle p-4">
          <h3 className="text-detail text-content-secondary">Linha digitável</h3>
          <div className="flex items-start gap-2">
            <p className="min-w-0 font-mono text-detail wrap-break-word">{linha}</p>
            <CopyButton text={boleto.linhaDigitavel} label="linha digitável" />
          </div>
          <CodigoBarrasEmissao codigo={boleto.codigoBarras} />
        </div>
      )}
      {erroPdf && <Alert tone="erro" title="Não foi possível gerar o PDF." />}
      {envio.erro && (
        <Alert tone="erro" title="Não foi possível simular o envio.">
          {envio.erro.mensagem}
        </Alert>
      )}
      {emailEnviado === boleto.id && <Alert tone="sucesso" title="Envio por e-mail simulado." />}
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          size="sm"
          icon={Download}
          loading={gerando}
          onClick={() => void baixar(boleto)}
        >
          Baixar PDF
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={Mail}
          loading={envio.executando}
          onClick={() => void enviar(boleto)}
        >
          Enviar por e-mail
        </Button>
        <Button size="sm" icon={Plus} onClick={onNovo}>
          Emitir outro
        </Button>
      </div>
    </article>
  )
}
