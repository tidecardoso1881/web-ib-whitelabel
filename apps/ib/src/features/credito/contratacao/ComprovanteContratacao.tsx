import { Download } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { useToast } from '@/components/feedback/toastContext'
import { downloadReceiptPdf } from '@/features/comprovante/receiptPdf'
import { findAccount } from '@/servicos'
import type { ContratoCredito } from '@/servicos/contratos/credito'
import { useBrand } from '@/theme/BrandContext'

interface ComprovanteContratacaoProps {
  contrato: ContratoCredito
}

export function ComprovanteContratacao({ contrato }: ComprovanteContratacaoProps) {
  const { brand } = useBrand()
  const toast = useToast()
  const [gerando, setGerando] = useState(false)
  const conta = findAccount(contrato.simulacao.conta)
  const empresa = conta?.razaoSocial ?? 'Conta da demonstração'
  const agenciaConta = conta ? `${conta.agencia} · ${conta.conta}` : contrato.simulacao.conta
  const parcelas = String(contrato.simulacao.prazo)
  const dataLiberacao = new Date(contrato.liberadoEm ?? contrato.criadoEm).toLocaleDateString(
    'pt-BR',
  )
  const dados = [
    { label: 'Empresa', value: empresa },
    { label: 'Agência e conta', value: agenciaConta },
    { label: 'Produto', value: contrato.simulacao.nome },
    { label: 'Parcelas', value: parcelas },
    { label: 'Liberação', value: dataLiberacao },
  ]

  async function baixarPdf() {
    setGerando(true)
    try {
      await downloadReceiptPdf(
        {
          title: 'Comprovante de contratação',
          status: 'Crédito liberado',
          account: { name: empresa, details: agenciaConta },
          rows: dados.slice(2),
          amountLabel: 'Valor liberado',
          amount: contrato.valorLiquido,
          authCode: contrato.lancamentoId ?? contrato.id,
          issuedAt: new Date(),
          fileName: `comprovante-contratacao-${contrato.id.replace(/[^\w-]/g, '-')}`,
        },
        brand,
      )
    } catch {
      toast({ title: 'Não foi possível baixar o PDF', tone: 'erro' })
    } finally {
      setGerando(false)
    }
  }

  return (
    <section
      aria-labelledby="comprovante-contratacao"
      className="flex max-w-3xl flex-col gap-4 rounded-lg bg-surface p-5 shadow-card"
    >
      <h2 id="comprovante-contratacao" className="text-subtitle font-bold text-content">
        Comprovante de contratação
      </h2>
      <dl className="grid grid-cols-2 gap-4">
        {dados.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="text-detail text-content-secondary">{label}</dt>
            <dd className="text-body font-medium break-words text-content">{value}</dd>
          </div>
        ))}
        <div className="col-span-2 rounded-md bg-surface-raised p-3">
          <dt className="text-detail text-content-secondary">Valor liberado</dt>
          <dd className="text-subtitle font-bold text-content">
            <Money value={contrato.valorLiquido} />
          </dd>
        </div>
      </dl>
      <div className="flex">
        <Button icon={Download} loading={gerando} loadingText="Gerando PDF" onClick={baixarPdf}>
          Baixar PDF
        </Button>
      </div>
    </section>
  )
}
