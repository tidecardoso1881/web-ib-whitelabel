import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { Modal } from '@/components/overlays/Modal'
import { MOTIVO_LABEL, type MotivoCancelamento } from '@/servicos/contratos/cartoes'

const OPCOES = (Object.keys(MOTIVO_LABEL) as MotivoCancelamento[]).map((m) => ({
  value: m,
  label: MOTIVO_LABEL[m],
}))

interface Props {
  open: boolean
  onOpenChange: (aberto: boolean) => void
  final: string
  /** Chamado depois dos dois passos; quem chama pede o token e cancela. */
  onConfirmar: (motivo: MotivoCancelamento) => void
}

/** Cancelamento em dois passos: o motivo e, depois, a confirmação de que não se desfaz. */
export function CancelarCartao({ open, onOpenChange, final, onConfirmar }: Props) {
  const [passo, setPasso] = useState<1 | 2>(1)
  const [motivo, setMotivo] = useState<MotivoCancelamento | ''>('')

  const mudar = (aberto: boolean) => {
    if (!aberto) {
      setPasso(1)
      setMotivo('')
    }
    onOpenChange(aberto)
  }

  return (
    <Modal
      open={open}
      onOpenChange={mudar}
      title={passo === 1 ? 'Cancelar cartão' : 'Tem certeza que deseja cancelar?'}
      description={
        passo === 1
          ? `Por que você quer cancelar o cartão final ${final}?`
          : `O cartão final ${final} deixa de funcionar na hora. Você poderá pedir uma segunda via.`
      }
      footer={
        passo === 1 ? (
          <>
            <Button variant="secondary" onClick={() => mudar(false)}>
              Voltar
            </Button>
            <Button disabled={!motivo} onClick={() => setPasso(2)}>
              Continuar
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setPasso(1)}>
              Não, voltar
            </Button>
            <Button
              onClick={() => {
                if (!motivo) return
                const escolhido = motivo
                mudar(false)
                onConfirmar(escolhido)
              }}
            >
              Sim, cancelar cartão
            </Button>
          </>
        )
      }
    >
      {passo === 1 ? (
        <RadioGroup
          label="Motivo do cancelamento"
          options={OPCOES}
          value={motivo}
          onValueChange={(v) => setMotivo(v as MotivoCancelamento)}
        />
      ) : (
        <p>Motivo: {motivo && MOTIVO_LABEL[motivo]}</p>
      )}
    </Modal>
  )
}
