import { Download } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { CopyButton } from '@/components/data/CopyButton'
import { Money } from '@/components/data/Money'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { PageHeader } from '@/components/navigation/PageHeader'
import { servicos } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'
import { useBrand } from '@/theme/BrandContext'
import { downloadReceiptPdf } from './receiptPdf'

/** Código de autenticação fictício e estável para o comprovante. */
const authCode = (accountId: string, id: string) =>
  `E${(accountId + id)
    .split('')
    .reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381)
    .toString(16)
    .toUpperCase()
    .padStart(8, '0')}${id.toUpperCase().padStart(6, '0')}`

/**
 * Detalhe de uma transação, em página (benchmark): conta de origem, status, grade de
 * "rótulo e valor", copiar o código, faixa do total e baixar o comprovante.
 */
export function TransactionDetail() {
  const { id = '' } = useParams()
  const session = useSession()
  const { brand } = useBrand()
  const [busy, setBusy] = useState(false)
  const conta = session?.accountId
  const contaConsulta = useConsulta(
    conta ? ['contas', conta] : null,
    () => servicos.contas.obter({ conta: conta ?? '' }),
    [conta],
  )
  const movimento = useConsulta(
    conta && id ? ['lancamentos', id] : null,
    () => servicos.lancamentos.obter({ conta: conta ?? '', id }),
    [conta, id],
  )
  const account = contaConsulta.dados
  const mov = movimento.dados
  const crumbs = [
    { label: 'Início', to: '/banco' },
    { label: 'Extrato', to: '/banco/extrato' },
    { label: 'Comprovante' },
  ]

  if (!account || !mov) {
    const erro = contaConsulta.erro ?? movimento.erro
    const carregando = contaConsulta.carregando || movimento.carregando
    return (
      <section className="flex flex-col gap-6">
        <PageHeader crumbs={crumbs} title="Comprovante" helpTo="/banco/ajuda" />
        <ConsultaEstado
          carregando={carregando && !erro}
          erro={erro?.codigo === 'nao-encontrado' ? null : erro}
          recarregar={() => {
            contaConsulta.recarregar()
            movimento.recarregar()
          }}
          vazio
          tituloVazio="Comprovante não encontrado"
          mensagemVazia="Volte ao Extrato e escolha uma movimentação."
        />
      </section>
    )
  }

  const saida = mov.valor < 0
  const code = authCode(account.id, mov.id)
  const data = new Date(
    mov.data.length === 10 ? `${mov.data}T00:00:00` : mov.data,
  ).toLocaleDateString('pt-BR')
  const status = { efetivado: 'Concluída', futuro: 'Agendada', cancelado: 'Cancelada' }[mov.status]
  const rows: [string, string][] = [
    ['Tipo', mov.tipo],
    ['Data', data],
    [saida ? 'Para' : 'De', mov.contraparte],
    [saida ? 'De' : 'Para', account.razaoSocial],
    ['Canal', mov.canal],
    ['Situação', status],
  ]

  return (
    <section className="flex flex-col gap-6">
      <PageHeader
        crumbs={crumbs}
        title="Comprovante"
        helpTo="/banco/ajuda"
        subtitle="Os dados da transação, prontos para conferir com quem recebeu ou pagou."
        actions={
          <Button
            data-tour="comprovante-baixar"
            icon={Download}
            loading={busy}
            loadingText="Gerando PDF"
            onClick={async () => {
              setBusy(true)
              try {
                await downloadReceiptPdf(
                  {
                    title: 'Comprovante',
                    status,
                    account: {
                      name: account.razaoSocial,
                      details: `CNPJ ${account.cnpj} · Agência ${account.agencia} · Conta ${account.conta}`,
                    },
                    rows: rows.map(([label, value]) => ({ label, value: String(value) })),
                    amountLabel: saida ? 'Valor enviado' : 'Valor recebido',
                    amount: Math.abs(mov.valor),
                    authCode: code,
                    issuedAt: new Date(),
                    fileName: `comprovante-${mov.id}`,
                  },
                  brand,
                )
              } finally {
                setBusy(false)
              }
            }}
          >
            Baixar comprovante
          </Button>
        }
      />
      <article
        data-tour="comprovante-dados"
        className="flex max-w-3xl flex-col gap-6 rounded-lg bg-surface p-6 shadow-card"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-detail text-content-secondary">
            <p className="text-label text-content">{account.razaoSocial}</p>
            <p>
              CNPJ {account.cnpj} · Agência {account.agencia} · Conta {account.conta}
            </p>
          </div>
          <Badge tone={mov.status === 'efetivado' ? 'sucesso' : 'neutro'}>{status}</Badge>
        </header>
        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-detail text-brand-primary">{label}</dt>
              <dd className="text-body text-content">{value}</dd>
            </div>
          ))}
          <div className="flex flex-col gap-1 sm:col-span-2">
            <dt className="text-detail text-brand-primary">Código de autenticação</dt>
            <dd className="flex items-center gap-2 text-body break-all text-content">
              {code}
              <CopyButton text={code} label="código de autenticação" />
            </dd>
          </div>
        </dl>
        <div className="flex items-center justify-between rounded-md bg-surface-raised px-5 py-4">
          <span className="text-body">{saida ? 'Valor enviado' : 'Valor recebido'}</span>
          <Money value={Math.abs(mov.valor)} className="text-subtitle font-bold" />
        </div>
      </article>
    </section>
  )
}
