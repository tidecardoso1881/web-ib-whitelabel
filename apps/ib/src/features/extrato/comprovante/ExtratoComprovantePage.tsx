import { Download, Lock, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { CopyButton } from '@/components/data/CopyButton'
import { useHideValues } from '@/components/data/hideValues'
import { Money } from '@/components/data/Money'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useRecurso } from '@/config/useRecurso'
import { downloadReceiptPdf } from '@/features/comprovante/receiptPdf'
import { PIX_FEATURES } from '@/features/pix/routes'
import { servicos } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'
import { useBrand } from '@/theme/BrandContext'
import { dadosComprovante, resumoComprovante } from './dadosComprovante'

const tituloPorStatus = {
  efetivado: 'Comprovante',
  futuro: 'Detalhe do agendamento',
  cancelado: 'Detalhe da movimentação',
} as const

interface ExtratoComprovantePageProps {
  extratoPath: string
}

export function ExtratoComprovantePage({ extratoPath }: ExtratoComprovantePageProps) {
  const { id = '' } = useParams()
  const { search } = useLocation()
  const conta = useSession()?.accountId ?? ''
  const { brand } = useBrand()
  const toast = useToast()
  const ocultarValor = useHideValues()
  const { liberado: pixAgendadoLiberado } = useRecurso('pix.agendado')
  const [gerandoPdf, setGerandoPdf] = useState(false)
  const consulta = useConsulta(
    conta && id ? ['lancamentos', id] : null,
    () => servicos.lancamentos.obter({ conta, id }),
    [conta, id],
  )
  const lancamento = consulta.dados
  const efetivado = lancamento?.status === 'efetivado'
  const futuro = lancamento?.status === 'futuro'
  const titulo = tituloPorStatus[lancamento?.status ?? 'efetivado']
  const dados = lancamento && dadosComprovante(conta, lancamento)

  async function baixarPdf() {
    if (!lancamento || !dados || !efetivado) return
    setGerandoPdf(true)
    try {
      await downloadReceiptPdf(
        {
          title: 'Comprovante',
          status: dados.status,
          account: { name: 'Conta da demonstração', details: `Identificação: ${conta}` },
          rows: dados.linhas,
          amountLabel: dados.valorLabel,
          amount: dados.valor,
          authCode: dados.authCode,
          issuedAt: new Date(),
          fileName: `comprovante-${lancamento.id.replace(/[^\w-]/g, '-')}`,
        },
        brand,
      )
    } catch {
      toast({ title: 'Não foi possível baixar o PDF', tone: 'erro' })
    } finally {
      setGerandoPdf(false)
    }
  }

  async function compartilhar() {
    if (!lancamento || !efetivado) return
    try {
      await navigator.clipboard.writeText(resumoComprovante(conta, lancamento, ocultarValor))
      toast({ title: 'Copiado' })
    } catch {
      toast({ title: 'Não foi possível copiar o resumo', tone: 'erro' })
    }
  }

  return (
    <AreaLayout
      title={titulo}
      crumbs={[
        { label: 'Início', to: '/banco' },
        { label: 'Extrato', to: `${extratoPath}${search}` },
        { label: titulo },
      ]}
      actions={
        efetivado && (
          <>
            <Button variant="secondary" icon={Share2} onClick={compartilhar}>
              Compartilhar
            </Button>
            <Button
              data-tour="extrato-comprovante-baixar"
              icon={Download}
              loading={gerandoPdf}
              loadingText="Gerando PDF"
              onClick={baixarPdf}
            >
              Baixar PDF
            </Button>
          </>
        )
      }
    >
      <ConsultaEstado
        carregando={consulta.carregando}
        erro={consulta.erro?.codigo === 'nao-encontrado' ? null : consulta.erro}
        recarregar={consulta.recarregar}
        vazio={!dados}
        tituloVazio="Movimentação não encontrada"
        mensagemVazia="Volte ao Extrato e escolha uma movimentação."
      >
        {dados && (
          <article
            data-tour="extrato-comprovante-dados"
            className="flex max-w-3xl flex-col gap-6 rounded-lg bg-surface p-6 shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-label text-content">Conta da demonstração</p>
              <Badge tone={efetivado ? 'sucesso' : 'neutro'}>{dados.status}</Badge>
            </div>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
              {dados.linhas.map(({ label, value }) => (
                <div key={label} className="flex min-w-0 flex-col gap-1">
                  <dt className="text-detail text-content-secondary">{label}</dt>
                  <dd className="text-body break-words text-content">{value}</dd>
                </div>
              ))}
              {efetivado && (
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <dt className="text-detail text-content-secondary">Código de autenticação</dt>
                  <dd className="flex items-center gap-2 text-body text-content">
                    {dados.authCode}
                    <CopyButton text={dados.authCode} label="código de autenticação" />
                  </dd>
                </div>
              )}
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-raised px-5 py-4">
              <span className="text-body">{efetivado ? dados.valorLabel : 'Valor previsto'}</span>
              <Money value={dados.valor} className="text-subtitle font-bold" />
            </div>
            {efetivado && (
              <p className="text-detail text-content-secondary">Comprovante de demonstração.</p>
            )}
            {futuro && lancamento?.canal === 'Pix' && (
              <p className="text-detail text-content-secondary">
                Para cancelar o envio, acesse{' '}
                <Link
                  to={PIX_FEATURES.agendado.path}
                  className="inline-flex items-center gap-1 rounded-sm text-brand-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-line-focus"
                >
                  Pix agendado
                  {!pixAgendadoLiberado && (
                    <>
                      <Lock aria-hidden className="size-4" />
                      <span className="sr-only"> (bloqueado na demonstração)</span>
                    </>
                  )}
                </Link>
                .
              </p>
            )}
          </article>
        )}
      </ConsultaEstado>
    </AreaLayout>
  )
}
