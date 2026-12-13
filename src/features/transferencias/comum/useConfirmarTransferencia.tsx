import { useEffect, useRef, useState } from 'react'
import { TokenDialog } from '@/components/security/TokenDialog'
import { PIX_TOKEN_RECUSADO } from '@/features/pix/components/PixAuthorize'
import { servicos } from '@/servicos'
import type { EntradaTransferencia } from '@/servicos/contratos/transferencias'
import { useMutacao } from '@/servicos/react'

export function useConfirmarTransferencia() {
  const mutacao = useMutacao(servicos.transferencias.confirmar)
  const resolver = useRef<((autorizada: boolean) => void) | null>(null)
  const acionador = useRef<HTMLElement | null>(null)
  const emCurso = useRef(false)
  const [aberto, setAberto] = useState(false)
  const [erroToken, setErroToken] = useState<string>()

  useEffect(() => () => resolver.current?.(false), [])

  function responder(autorizada: boolean) {
    const resposta = resolver.current
    if (!resposta) return

    resolver.current = null
    setAberto(false)
    requestAnimationFrame(() => acionador.current?.focus())
    resposta(autorizada)
  }

  async function confirmar(entrada: EntradaTransferencia, revisarAntesDeEnviar?: () => boolean) {
    if (emCurso.current) return
    emCurso.current = true
    try {
      const autorizada = await new Promise<boolean>((resolve) => {
        resolver.current = resolve
        acionador.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null
        setErroToken(undefined)
        setAberto(true)
      })
      if (autorizada && (revisarAntesDeEnviar?.() ?? true)) return await mutacao.executar(entrada)
    } catch {
      // A tela mostra o erro retornado pela mutação.
    } finally {
      emCurso.current = false
    }
  }

  const dialogo = (
    <TokenDialog
      open={aberto}
      title="Confirme com o token"
      error={erroToken}
      onOpenChange={(open) => {
        if (!open) responder(false)
      }}
      onConfirm={(codigo) => {
        if (codigo === PIX_TOKEN_RECUSADO) {
          setErroToken('Token inválido ou expirado. Gere um novo código no aplicativo.')
          return
        }
        responder(true)
      }}
    />
  )

  return { confirmar, dialogo, executando: aberto || mutacao.executando, erro: mutacao.erro }
}
