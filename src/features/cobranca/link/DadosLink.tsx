import { useEffect, useRef } from 'react'
import { CopyButton } from '@/components/data/CopyButton'
import { Money } from '@/components/data/Money'
import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import { PixQrCode } from '@/features/pix/components/PixQrCode'
import type { LinkPagamento } from '@/servicos/contratos/linksPagamento'
import { rotulosMeios, rotulosSituacao } from './formatarLinks'

interface DadosLinkProps {
  link: LinkPagamento
  focarAoMontar?: boolean
}

export function DadosLink({ link, focarAoMontar }: DadosLinkProps) {
  const resumo = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (focarAoMontar) resumo.current?.focus()
  }, [focarAoMontar])

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p ref={resumo} tabIndex={-1} className="text-subtitle wrap-anywhere text-content">
        {link.descricao}
      </p>
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-detail text-content-secondary">Valor</dt>
          <dd>{link.valor === undefined ? 'Valor aberto' : <Money value={link.valor} />}</dd>
        </div>
        <div>
          <dt className="text-detail text-content-secondary">Validade</dt>
          <dd>{dataBoleto(link.validade)}</dd>
        </div>
        <div>
          <dt className="text-detail text-content-secondary">Situação</dt>
          <dd>{rotulosSituacao[link.situacao]}</dd>
        </div>
        <div>
          <dt className="text-detail text-content-secondary">Meios de pagamento</dt>
          <dd>{link.meios.map((meio) => rotulosMeios[meio]).join(', ')}</dd>
        </div>
      </dl>
      <div className="border-line flex min-w-0 items-center gap-2 rounded-md border p-2">
        <span className="min-w-0 flex-1 wrap-anywhere select-all">{link.url}</span>
        <CopyButton text={link.url} label="link de pagamento" />
      </div>
      <PixQrCode
        payload={link.url}
        label="QR Code do link de pagamento"
        className="size-44 self-center"
      />
    </div>
  )
}
