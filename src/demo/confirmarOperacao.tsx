import { useEffect, useRef, useState } from 'react'
import { PasswordDialog } from '@/components/security/PasswordDialog'

export interface ConfirmacaoOperacao {
  titulo: string
  resumo?: string
}

interface Solicitacao extends ConfirmacaoOperacao {
  resolver: (confirmada: boolean) => void
}

export function useConfirmarOperacao() {
  const atual = useRef<Solicitacao | null>(null)
  const [pedido, setPedido] = useState<Solicitacao | null>(null)

  useEffect(
    () => () => {
      atual.current?.resolver(false)
      atual.current = null
    },
    [],
  )

  function confirmarOperacao(dados: ConfirmacaoOperacao): Promise<boolean> {
    if (atual.current) return Promise.resolve(false)
    return new Promise((resolver) => {
      const solicitacao = { ...dados, resolver }
      atual.current = solicitacao
      setPedido(solicitacao)
    })
  }

  function responder(confirmada: boolean) {
    const solicitacao = atual.current
    atual.current = null
    setPedido(null)
    solicitacao?.resolver(confirmada)
  }

  const dialogo = pedido && (
    <PasswordDialog
      open
      title={pedido.titulo}
      description={[pedido.resumo, 'Digite a sua senha eletrônica para confirmar.']
        .filter(Boolean)
        .join(' ')}
      onConfirm={() => responder(true)}
      onOpenChange={(open) => {
        if (!open) responder(false)
      }}
    />
  )

  return { confirmarOperacao, dialogo, confirmando: pedido !== null }
}
