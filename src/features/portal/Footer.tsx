import { CircleHelp, Mail, Phone } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'
import { ToggleButton } from '@/components/actions/ToggleButton'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { Accordion } from '@/components/controls/Accordion'
import { panelClass } from '@/components/overlays/overlayStyles'
import { cn } from '@/lib/cn'

const FAQ = [
  {
    value: 'pix',
    title: 'Qual é o limite do Pix à noite?',
    content: 'Das 20h às 6h, o limite padrão é R$ 1.000,00 por transação. Ajuste em Limites.',
  },
  {
    value: 'token',
    title: 'Onde vejo o token para aprovar?',
    content: 'No aplicativo do banco, em Token. O código muda a cada 30 segundos.',
  },
  {
    value: 'acesso',
    title: 'Como dou acesso a outra pessoa?',
    content: 'Em Conta e configurações, no cadastro de usuários e alçadas.',
  },
]

/**
 * Rodapé do portal (H3.5), compacto numa faixa fina: logo, pesquisa de 1 a 5, Fale conosco
 * e as dúvidas comuns num balão que abre para cima. Telefones e e-mail são fictícios.
 */
export function Footer() {
  const [rating, setRating] = useState<number | null>(null)
  return (
    <footer className="mt-auto flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-line-subtle px-6 py-3 text-detail">
      <BrandLogo className="h-6 max-w-28 object-contain" />

      <div className="flex items-center gap-2">
        <span id="pesquisa" className="text-content-secondary">
          Avalie o internet banking
        </span>
        <div role="group" aria-labelledby="pesquisa" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <ToggleButton
              key={n}
              size="sm"
              pressed={rating === n}
              onPressedChange={() => setRating(n)}
              aria-label={`Nota ${n}`}
              className="min-w-0 px-2.5"
            >
              {n}
            </ToggleButton>
          ))}
        </div>
        <span role="status" className="text-content-secondary">
          {rating !== null && 'Obrigado pela sua opinião'}
        </span>
      </div>

      <p className="flex items-center gap-2 text-content-secondary">
        <span className="font-bold text-content">Fale conosco</span>
        <Phone aria-hidden className="size-4 text-brand-primary" />
        4000-0000 · 0800 000 0000
        <Mail aria-hidden className="size-4 text-brand-primary" />
        atendimento@exemplo.com.br
      </p>

      <Popover.Root>
        <Popover.Trigger className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 font-bold text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus">
          <CircleHelp aria-hidden className="size-4 text-brand-primary" />
          Ficou com alguma dúvida?
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            align="end"
            sideOffset={8}
            aria-label="Dúvidas comuns"
            className={cn(panelClass, 'w-80 rounded-lg px-3 py-1')}
          >
            <Accordion type="single" size="sm" sections={FAQ} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </footer>
  )
}
