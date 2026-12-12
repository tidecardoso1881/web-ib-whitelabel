import { Mail, Phone } from 'lucide-react'
import { useState } from 'react'
import { ToggleButton } from '@/components/actions/ToggleButton'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { Accordion } from '@/components/controls/Accordion'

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
    title: 'Como dou acesso a outra pessoa da empresa?',
    content: 'Em Conta e configurações, no cadastro de usuários e alçadas.',
  },
]

/**
 * Rodapé do portal (H3.5): logo da marca, pesquisa de satisfação de 1 a 5, Fale conosco
 * e as dúvidas mais comuns. Telefones e e-mail são fictícios.
 */
export function Footer() {
  const [rating, setRating] = useState<number | null>(null)
  return (
    <footer className="mt-auto grid gap-8 border-t border-line-subtle px-6 py-8 lg:grid-cols-3">
      <section aria-labelledby="pesquisa" className="flex flex-col gap-3">
        <BrandLogo className="h-8 max-w-36 object-contain" />
        <h2 id="pesquisa" className="text-label text-content">
          Como você avalia o internet banking?
        </h2>
        <div role="group" aria-label="Nota de 1 a 5" className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <ToggleButton
              key={n}
              size="sm"
              pressed={rating === n}
              onPressedChange={() => setRating(n)}
              aria-label={`Nota ${n}`}
            >
              {n}
            </ToggleButton>
          ))}
        </div>
        <p role="status" className="text-detail text-content-secondary">
          {rating !== null && 'Obrigado pela sua opinião'}
        </p>
      </section>

      <section aria-labelledby="fale-conosco" className="flex flex-col gap-3">
        <h2 id="fale-conosco" className="text-label text-content">
          Fale conosco
        </h2>
        <p className="flex items-center gap-2 text-detail text-content-secondary">
          <Phone aria-hidden className="size-4 text-brand-primary" />
          Capitais: 4000-0000 · Demais regiões: 0800 000 0000
        </p>
        <p className="flex items-center gap-2 text-detail text-content-secondary">
          <Mail aria-hidden className="size-4 text-brand-primary" />
          atendimento@exemplo.com.br
        </p>
        <p className="text-caption text-content-secondary">
          Segunda a sexta, das 8h às 20h. Contatos fictícios desta demonstração.
        </p>
      </section>

      <section aria-labelledby="duvidas" className="flex flex-col gap-1">
        <h2 id="duvidas" className="text-label text-content">
          Ficou com alguma dúvida?
        </h2>
        <Accordion type="single" sections={FAQ} />
      </section>
    </footer>
  )
}
