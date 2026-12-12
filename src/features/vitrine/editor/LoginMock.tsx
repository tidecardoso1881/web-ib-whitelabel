import { Check, Delete, Globe, Mail, Phone } from 'lucide-react'
import { BrandArt } from '@/components/brand/BrandArt'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { useBrand } from '@/theme/BrandContext'
import type { LoginLayout } from '@/theme/brand/schema'

/** Pares do teclado virtual, fixos na prévia (no banco eles mudam a cada abertura). */
const PAIRS = ['0 ou 5', '1 ou 6', '2 ou 7', '3 ou 8', '4 ou 9']

/** Contato fictício do banco, só para ocupar o lugar. */
const CONTACT = [
  { Icon: Phone, text: '(11) 4000-0000' },
  { Icon: Mail, text: 'contato@seubanco.com.br' },
  { Icon: Globe, text: 'seubanco.com.br' },
]

function Photo({ className }: { className?: string }) {
  const { brand } = useBrand()
  return brand.login.image ? (
    <img src={brand.login.image} alt="" className={`object-cover ${className ?? ''}`} />
  ) : (
    <BrandArt className={className} />
  )
}

function Contact() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-light">
      {CONTACT.map(({ Icon, text }) => (
        <li key={text} className="flex items-center gap-1.5">
          <Icon aria-hidden className="size-3.5" />
          {text}
        </li>
      ))}
    </ul>
  )
}

/** Formulário do login (Figma v5): CPF, senha pelo teclado virtual e Entrar. Só para ver. */
function Form() {
  const box =
    'flex h-9 items-center rounded-md bg-light-subtle px-3 text-detail text-content-secondary'
  const key =
    'flex h-8 items-center justify-center rounded-md border border-content text-detail text-content'
  return (
    <div className="flex w-full max-w-72 flex-col gap-3">
      <p className="font-brand text-title font-bold text-content">Acesse sua conta</p>
      <div className="flex flex-col gap-1.5">
        <span className="text-detail text-brand-primary">CPF</span>
        <span className={box}>Digite</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-detail text-brand-primary">Senha de acesso</span>
        <span className={box}>Use o teclado virtual</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {PAIRS.map((p) => (
          <span key={p} className={key}>
            {p}
          </span>
        ))}
        <span className={key}>
          <Delete aria-hidden className="size-4" />
        </span>
      </div>
      <span className={`${key} mt-1 h-9 gap-2`}>
        <Check aria-hidden className="size-4" />
        Entrar
      </span>
    </div>
  )
}

/** Painel da imagem com o logo em cima e o contato embaixo. */
function ImagePanel({ side, bare }: { side: 'left' | 'right'; bare?: boolean }) {
  // Corte em diagonal com uma faixa na cor da marca, do lado do formulário.
  const cut =
    side === 'left'
      ? 'polygon(0 0, 100% 0, 92% 100%, 0 100%)'
      : 'polygon(0 0, 100% 0, 100% 100%, 8% 100%)'
  const stripe =
    side === 'left'
      ? 'polygon(0 0, 100% 0, 94.5% 100%, 0 100%)'
      : 'polygon(0 0, 100% 0, 100% 100%, 5.5% 100%)'
  return (
    <div className="relative w-[58%] shrink-0">
      <div className="absolute inset-0 bg-brand-fill" style={{ clipPath: cut }} />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: stripe }}>
        <Photo className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-linear-to-t from-overlay via-transparent to-overlay/40" />
        <div
          className={`absolute inset-0 flex flex-col justify-between p-5 ${side === 'right' ? 'items-end pl-12' : 'pr-12'}`}
        >
          {!bare && (
            <BrandLogo surface="dark" className="h-8 max-w-36 object-contain text-light!" />
          )}
          {!bare && <Contact />}
        </div>
      </div>
    </div>
  )
}

/**
 * Prévia da tela de login no layout do Figma v5, menor que a tela de verdade.
 * Três visões: imagem à esquerda, à direita, ou de fundo com o formulário num cartão.
 */
export function LoginMock({
  layout,
  onlyBackground = false,
}: {
  layout: LoginLayout
  onlyBackground?: boolean
}) {
  const { brand } = useBrand()
  const cardOpacity = brand.login.cardOpacity
  const frame =
    'relative flex min-h-96 w-full overflow-hidden rounded-lg border border-line-subtle bg-light shadow-card'

  if (layout === 'background-card') {
    return (
      <div role="img" aria-label="Prévia da tela de login" className={frame}>
        <Photo className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-overlay/50" />
        <div className="relative flex w-full items-center justify-between gap-6 p-6">
          <div
            className={`flex h-full flex-col justify-between ${onlyBackground ? 'invisible' : ''}`}
          >
            <BrandLogo surface="dark" className="h-8 max-w-36 object-contain text-light!" />
            <Contact />
          </div>
          <div className="relative flex shrink-0 justify-center overflow-hidden rounded-lg p-6 shadow-card">
            {/* Cartão branco com a transparência escolhida (o formulário fica opaco). */}
            <div className="absolute inset-0 bg-light" style={{ opacity: cardOpacity / 100 }} />
            <div className="relative">
              {onlyBackground ? <div className="h-80 w-72" /> : <Form />}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const form = (
    <div className="flex flex-1 items-center justify-center bg-light p-6">
      {!onlyBackground && <Form />}
    </div>
  )
  return (
    <div role="img" aria-label="Prévia da tela de login" className={frame}>
      {layout === 'split-left' ? (
        <>
          <ImagePanel side="left" bare={onlyBackground} />
          {form}
        </>
      ) : (
        <>
          {form}
          <ImagePanel side="right" bare={onlyBackground} />
        </>
      )}
    </div>
  )
}
