import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Alert } from './Alert'
import { useToast } from './toastContext'
import { Toaster } from './Toaster'

/** Demonstrações interativas do catálogo de Feedback. */

function ToastButtons() {
  const toast = useToast()
  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => toast({ title: 'Régua de comunicação excluída com sucesso.' })}
      >
        Aviso curto
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          toast({
            title: 'Cadastro enviado para análise.',
            description:
              'Você receberá um e-mail com a lista de documentos necessários para a inclusão do representante.',
          })
        }
      >
        Aviso com texto
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          toast({
            tone: 'erro',
            title: 'Não foi possível enviar o PIX.',
            description: 'Tente de novo em alguns minutos.',
          })
        }
      >
        Aviso de erro
      </Button>
    </div>
  )
}

export function ToastDemo() {
  return (
    <Toaster>
      <ToastButtons />
    </Toaster>
  )
}

export function ClosableAlertDemo() {
  const [open, setOpen] = useState(true)
  return open ? (
    <Alert
      tone="atencao"
      title="Seu limite diário de PIX está quase no fim"
      onClose={() => setOpen(false)}
      action={
        <a href="#chips" className="text-detail text-brand-primary underline">
          Ajustar limites
        </a>
      }
      className="w-full"
    >
      Restam R$ 350,00 para hoje. O limite volta amanhã às 6h.
    </Alert>
  ) : (
    <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
      Mostrar o aviso de novo
    </Button>
  )
}
