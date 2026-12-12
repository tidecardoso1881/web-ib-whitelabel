import { useEffect, useState } from 'react'
import { Sheet } from '@/components/overlays/Sheet'
import { useBrand } from '@/theme/BrandContext'
import { ContactButton } from './ContactButton'
import { ContactForm } from './ContactForm'
import { ContatoConfirmacao } from './ContatoConfirmacao'
import { jaEnviouPedido } from './leadSender'
import { linkDaMarca } from './linkMarca'

type Passo = 'formulario' | 'enviado' | 'jaEnviado'

/**
 * Botão "Quero o meu banco" + painel lateral com o formulário (E13). O PortalLayout e o
 * editor só montam este componente; o resto fica aqui.
 */
export function ContatoLauncher() {
  const { createShareLink } = useBrand()
  const [aberto, setAberto] = useState(false)
  const [passo, setPasso] = useState<Passo>('formulario')
  const [linkMarca, setLinkMarca] = useState<string>()

  // O link é refeito a cada abertura, para levar a marca como está agora.
  useEffect(() => {
    if (!aberto) return
    let atual = true
    createShareLink().then(
      (link) => atual && setLinkMarca(linkDaMarca(link)),
      () => atual && setLinkMarca(undefined),
    )
    return () => {
      atual = false
    }
  }, [aberto, createShareLink])

  function abrir() {
    setPasso(jaEnviouPedido() ? 'jaEnviado' : 'formulario')
    setAberto(true)
  }

  return (
    <>
      <ContactButton onClick={abrir} />
      <Sheet
        open={aberto}
        onOpenChange={setAberto}
        size="sm"
        title="Quero o meu banco"
        description="Deixe seu contato para o time falar com você sobre esta demonstração."
      >
        {passo === 'formulario' ? (
          <ContactForm linkMarca={linkMarca} onEnviado={() => setPasso('enviado')} />
        ) : (
          <ContatoConfirmacao
            jaEnviado={passo === 'jaEnviado'}
            onOutraMensagem={() => setPasso('formulario')}
            onFechar={() => setAberto(false)}
          />
        )}
      </Sheet>
    </>
  )
}
