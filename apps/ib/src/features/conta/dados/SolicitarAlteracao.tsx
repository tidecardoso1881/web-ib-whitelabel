import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Alert } from '@/components/feedback/Alert'
import { Modal } from '@/components/overlays/Modal'
import { cn } from '@/lib/cn'
import { solicitarAlteracaoSchema } from '@/servicos/contratos/usuario'

const FORM_ID = 'solicitar-alteracao-form'
const MIN = 10
const MAX = 500

const campoMotivo = solicitarAlteracaoSchema.shape.motivo

interface SolicitarAlteracaoProps {
  onOpenChange: (aberto: boolean) => void
  /** Envia o pedido e devolve o protocolo; rejeita com a mensagem do erro. */
  onEnviar: (motivo: string) => Promise<string>
}

/** Janela "Solicitar alteração": motivo de 10 a 500 caracteres; ao enviar, mostra o protocolo. */
export function SolicitarAlteracao({ onOpenChange, onEnviar }: SolicitarAlteracaoProps) {
  const campoRef = useRef<HTMLTextAreaElement>(null)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const [falha, setFalha] = useState<string>()
  const [protocolo, setProtocolo] = useState<string>()

  useEffect(() => {
    if (tentativa > 0) campoRef.current?.focus()
  }, [tentativa])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setFalha(undefined)
    if (!campoMotivo.safeParse(motivo).success) {
      setErro(`Conte o motivo em ${MIN} a ${MAX} caracteres.`)
      setTentativa((n) => n + 1)
      return
    }
    setEnviando(true)
    onEnviar(motivo.trim()).then(
      (p) => {
        setEnviando(false)
        setProtocolo(p)
      },
      (causa: unknown) => {
        setEnviando(false)
        setFalha(causa instanceof Error ? causa.message : 'Tente de novo em instantes.')
      },
    )
  }

  if (protocolo) {
    return (
      <Modal
        open
        onOpenChange={onOpenChange}
        title="Solicitação enviada"
        footer={<Button onClick={() => onOpenChange(false)}>Concluir</Button>}
      >
        <Alert tone="sucesso" title="Recebemos o seu pedido">
          Protocolo <strong className="text-content">{protocolo}</strong>. Ele está em análise e
          aparece na lista desta tela.
        </Alert>
      </Modal>
    )
  }

  const ids = { erro: 'solicitar-motivo-erro', ajuda: 'solicitar-motivo-ajuda' }
  return (
    <Modal
      open
      onOpenChange={onOpenChange}
      title="Solicitar alteração"
      description="Conte o que precisa mudar nos dados cadastrais. Nossa equipe analisa o pedido."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={enviando} loadingText="Enviando">
            Enviar solicitação
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={enviar} className="flex flex-col gap-4">
        {falha && (
          <Alert tone="erro" title="Não foi possível enviar">
            {falha}
          </Alert>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="solicitar-motivo" className="text-subtitle text-content-secondary">
            Motivo da alteração
          </label>
          <textarea
            id="solicitar-motivo"
            ref={campoRef}
            name="motivo"
            rows={5}
            maxLength={MAX}
            value={motivo}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? `${ids.erro} ${ids.ajuda}` : ids.ajuda}
            onChange={(e) => {
              setMotivo(e.target.value)
              if (erro) setErro(undefined)
            }}
            className={cn(
              'resize-none rounded-md border bg-transparent px-3 py-2 text-input text-content outline-none placeholder:text-content-muted focus-visible:outline-2 focus-visible:outline-line-focus',
              erro ? 'border-danger' : 'border-line-subtle',
            )}
          />
          {erro && (
            <p id={ids.erro} className="text-detail text-danger">
              {erro}
            </p>
          )}
          <p id={ids.ajuda} className="text-detail text-content-secondary">
            {motivo.length} de {MAX} caracteres
          </p>
        </div>
      </form>
    </Modal>
  )
}
