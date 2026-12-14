import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { TextField } from '@/components/fields/TextField'
import { useToast } from '@/components/feedback/toastContext'
import { Sheet, DetailItem } from '@/components/overlays/Sheet'
import { useAutorizar } from '@/features/conta/comum/useAutorizar'
import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import type { Cartao } from '@/servicos/contratos/cartoes'
import { maskValor, parseValor, valorParaCampo } from './valor'

/**
 * Painel "Ajustar limite": mostra o limite atual, pede o novo (com máscara de dinheiro) e
 * confirma com senha eletrônica e token. O erro do serviço (soma acima do limite da empresa
 * ou abaixo do gasto do mês) aparece no campo.
 */
export function AjustarLimiteSheet({
  conta,
  cartao,
  onFechar,
}: {
  conta: string
  cartao: Cartao
  onFechar: () => void
}) {
  const toast = useToast()
  const auth = useAutorizar()
  const ajustar = useMutacao(servicos.cartoes.ajustarLimite)
  const [campo, setCampo] = useState(valorParaCampo(cartao.limite))
  const [erro, setErro] = useState<string>()

  // Mostrado o erro, o foco volta ao campo.
  useEffect(() => {
    if (erro) document.querySelector<HTMLElement>('#form-limite [aria-invalid="true"]')?.focus()
  }, [erro])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (campo === '') {
      setErro('Informe o novo limite.')
      return
    }
    setErro(undefined)
    const limite = parseValor(campo)
    auth.ask(`novo limite do cartão final ${cartao.final}`, () => {
      ajustar
        .executar({ conta, id: cartao.id, limite })
        .then(() => {
          toast({
            title: 'Limite atualizado',
            description: `Cartão final ${cartao.final}, de ${cartao.portador}.`,
          })
          onFechar()
        })
        .catch((e: { codigo?: string; mensagem?: string }) => {
          if (e.codigo === 'limite' || e.codigo === 'validacao') setErro(e.mensagem)
          else
            toast({
              title: 'Não foi possível ajustar o limite',
              description: e.mensagem,
              tone: 'erro',
            })
        })
    })
  }

  return (
    <>
      <Sheet
        open
        onOpenChange={(aberto) => !aberto && onFechar()}
        title="Ajustar limite"
        size="sm"
        description={`Defina o novo limite do cartão final ${cartao.final}, de ${cartao.portador}.`}
        footer={
          <>
            <Button variant="secondary" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" form="form-limite" loading={ajustar.executando}>
              Confirmar novo limite
            </Button>
          </>
        }
      >
        <form id="form-limite" noValidate onSubmit={enviar} className="flex flex-col gap-6">
          <dl className="flex flex-col gap-4">
            <DetailItem label="Cartão">
              •••• {cartao.final}, {cartao.portador}
            </DetailItem>
            <DetailItem label="Limite atual">
              <Money value={cartao.limite} />
            </DetailItem>
            <DetailItem label="Gasto no mês">
              <Money value={cartao.gastoMes} />
            </DetailItem>
          </dl>
          <TextField
            label="Novo limite"
            hint="A soma dos limites não passa do limite total da empresa."
            inputMode="numeric"
            autoComplete="off"
            prefix="R$"
            placeholder="0,00"
            value={campo}
            error={erro}
            onChange={(e) => {
              setCampo(maskValor(e.target.value))
              setErro(undefined)
            }}
          />
        </form>
      </Sheet>
      {auth.dialogs}
    </>
  )
}
