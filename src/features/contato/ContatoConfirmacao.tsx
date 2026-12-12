import { CircleCheck } from 'lucide-react'
import { Button } from '@/components/actions/Button'

/** Tela do painel depois do envio (H13.3-a) ou quando o pedido já tinha sido enviado (H13.3-c). */
export function ContatoConfirmacao({
  jaEnviado,
  onOutraMensagem,
  onFechar,
}: {
  /** true: o visitante reabriu o botão depois de enviar. */
  jaEnviado: boolean
  onOutraMensagem: () => void
  onFechar: () => void
}) {
  return (
    <div className="flex flex-col items-start gap-6 pt-6">
      <CircleCheck aria-hidden className="size-12 text-success" />
      <div className="flex flex-col gap-2">
        <h3 className="text-section-title text-content">
          {jaEnviado ? 'Seu pedido já foi enviado' : 'Recebemos seu pedido'}
        </h3>
        <p className="text-body text-content-secondary">
          {jaEnviado
            ? 'Nosso time já tem os seus dados. Se quiser, mande outra mensagem.'
            : 'Nosso time fala com você em até 1 dia útil.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={onFechar}>
          Fechar
        </Button>
        <Button variant="secondary" onClick={onOutraMensagem}>
          Enviar outra mensagem
        </Button>
      </div>
    </div>
  )
}
