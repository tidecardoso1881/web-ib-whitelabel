import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Alert } from '@/components/feedback/Alert'
import { Badge } from '@/components/feedback/Badge'
import { PasswordDialog } from '@/components/security/PasswordDialog'
import { servicos } from '@/servicos'
import type { ContratoCredito } from '@/servicos/contratos/credito'
import { useMutacao } from '@/servicos/react'

interface OrdemAssinaturasProps {
  contrato: ContratoCredito
}

export function OrdemAssinaturas({ contrato }: OrdemAssinaturasProps) {
  const [confirmando, setConfirmando] = useState(false)
  const assinatura = useMutacao(servicos.credito.assinar)
  const proximo = contrato.assinantes.find((item) => !item.assinouEm)
  const aguardando = contrato.status === 'aguardando-assinaturas'

  async function assinar(titular: boolean) {
    setConfirmando(false)
    if (assinatura.executando || !aguardando || proximo?.titular !== titular) return
    try {
      await assinatura.executar({
        conta: contrato.simulacao.conta,
        contratoId: contrato.id,
        simular: !titular,
      })
    } catch {
      // A resposta de falha fica com a mutação e é exibida na lista.
    }
  }

  return (
    <section
      aria-labelledby="ordem-assinaturas"
      className="flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-card"
    >
      <h2 id="ordem-assinaturas" className="text-subtitle font-bold text-content">
        Ordem de assinatura
      </h2>
      <p className="text-body text-content-secondary">{contrato.simulacao.nome}</p>
      {aguardando && (
        <p className="text-detail text-content-secondary">
          Na demonstração, você pode simular a assinatura de outro representante quando chegar a vez
          dele.
        </p>
      )}
      <ol className="grid gap-3">
        {contrato.assinantes.map((item, indice) => {
          const podeAssinar = aguardando && proximo?.id === item.id
          return (
            <li
              key={item.id}
              className="border-line flex flex-wrap items-center gap-3 rounded-md border p-3"
            >
              <span className="text-body font-medium text-content">
                {indice + 1}. {item.nome}
                {item.titular && (
                  <span className="text-detail text-content-secondary"> (você)</span>
                )}
              </span>
              <Badge tone={item.assinouEm ? 'sucesso' : 'neutro'}>
                {item.assinouEm ? 'Assinado' : 'Pendente'}
              </Badge>
              {aguardando && !item.assinouEm && (
                <Button
                  size="sm"
                  variant={item.titular ? 'primary' : 'secondary'}
                  disabled={!podeAssinar || confirmando}
                  loading={podeAssinar && assinatura.executando}
                  loadingText="Assinando"
                  onClick={() => (item.titular ? setConfirmando(true) : void assinar(false))}
                  className="ml-auto"
                >
                  {item.titular ? 'Assinar' : 'Simular assinatura'}
                </Button>
              )}
            </li>
          )
        })}
      </ol>
      {assinatura.erro && (
        <Alert tone="erro" title="A assinatura não foi confirmada">
          {assinatura.erro.mensagem}
        </Alert>
      )}
      <PasswordDialog
        open={confirmando}
        onOpenChange={setConfirmando}
        title="Confirmar assinatura de crédito"
        description="Digite sua senha eletrônica para assinar o contrato."
        onConfirm={() => void assinar(true)}
      />
    </section>
  )
}
