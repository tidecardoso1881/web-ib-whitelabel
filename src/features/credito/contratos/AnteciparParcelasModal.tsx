import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { Modal } from '@/components/overlays/Modal'
import type { ContratoCredito } from '@/servicos/contratos/credito'
import { anteciparParcelas } from '../comum/calculoCredito'

interface AnteciparParcelasModalProps {
  contrato: ContratoCredito
  aberto: boolean
  onAlterarAbertura: (aberto: boolean) => void
}

export function AnteciparParcelasModal({
  contrato,
  aberto,
  onAlterarAbertura,
}: AnteciparParcelasModalProps) {
  const { parcelas, taxaMensal } = contrato.simulacao
  const restantes = parcelas.slice(contrato.parcelasPagas)
  const { total, valorPresente, desconto } = anteciparParcelas(restantes, taxaMensal, new Date())
  const valores = [
    { rotulo: 'Total das parcelas restantes', valor: total },
    { rotulo: 'Desconto estimado', valor: desconto },
    { rotulo: 'Total com desconto', valor: valorPresente },
  ]

  return (
    <Modal
      open={aberto}
      onOpenChange={onAlterarAbertura}
      title="Antecipar parcelas"
      description="Confira o desconto estimado para antecipar todas as parcelas restantes."
      footer={
        <Button variant="secondary" onClick={() => onAlterarAbertura(false)}>
          Voltar ao contrato
        </Button>
      }
    >
      <dl className="flex flex-col gap-2">
        {valores.map(({ rotulo, valor }) => (
          <div
            key={rotulo}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle py-2"
          >
            <dt>{rotulo}</dt>
            <dd className="font-semibold">
              <Money value={valor} />
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
