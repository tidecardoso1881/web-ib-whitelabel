import { useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Alert } from '@/components/feedback/Alert'
import { Sheet } from '@/components/overlays/Sheet'
import { DestinoFields } from '@/features/transferencias/comum/DestinoFields'
import {
  destinoVazio,
  validarDestino,
  type DestinoForm,
  type ErrosDestino,
} from '@/features/transferencias/comum/destino'
import { servicos } from '@/servicos'
import type { Favorecido } from '@/servicos/contratos/favorecidos'
import { useMutacao } from '@/servicos/react'

export interface EdicaoFavorecido {
  id: string
  atual?: Favorecido
}

interface EditorFavorecidoProps {
  conta: string
  edicao: EdicaoFavorecido
  onClose: () => void
  onSave: (favor: Favorecido) => void
}

export function EditorFavorecido({ conta, edicao, onClose, onSave }: EditorFavorecidoProps) {
  const formId = useId()
  const form = useRef<HTMLFormElement>(null)
  const salvando = useRef(false)
  const [destino, setDestino] = useState<DestinoForm>(edicao.atual ?? destinoVazio)
  const [erros, setErros] = useState<ErrosDestino>({})
  const salvar = useMutacao(servicos.favorecidos.salvar)

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (salvando.current) return
    const validacao = validarDestino(destino)
    setErros(validacao.erros)
    if (!validacao.dados) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }

    salvando.current = true
    try {
      const favorecido = await salvar.executar({
        conta,
        favorecido: { ...edicao.atual, ...validacao.dados, id: edicao.id },
      })
      onSave(favorecido)
    } catch {
      // A mutação informa o erro no formulário.
    } finally {
      salvando.current = false
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(aberto) => {
        if (!aberto && !salvando.current) onClose()
      }}
      title={edicao.atual ? 'Editar favorecido' : 'Novo favorecido'}
      description="Preencha os dados da conta que receberá as transferências."
      footer={
        <>
          <Button variant="secondary" disabled={salvar.executando} onClick={onClose}>
            Cancelar
          </Button>
          <Button form={formId} type="submit" loading={salvar.executando}>
            Salvar favorecido
          </Button>
        </>
      }
    >
      <form
        id={formId}
        ref={form}
        noValidate
        onSubmit={(event) => void enviar(event)}
        className="flex flex-col gap-6"
      >
        <p className="text-body text-content-secondary">
          Você poderá usar estes dados ao fazer uma transferência.
        </p>
        <DestinoFields
          value={destino}
          onChange={(atualizado) => {
            setDestino(atualizado)
            setErros({})
          }}
          errors={erros}
          disabled={salvar.executando}
        />
        {salvar.erro && (
          <Alert tone="erro" title="Não foi possível salvar o favorecido">
            {salvar.erro.mensagem}
          </Alert>
        )}
      </form>
    </Sheet>
  )
}
