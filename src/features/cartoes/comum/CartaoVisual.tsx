import { Lock } from 'lucide-react'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { SITUACAO_LABEL, TIPO_LABEL, type Cartao } from '@/servicos/contratos/cartoes'
import { cn } from '@/lib/cn'

/**
 * Desenho do cartão: retângulo na cor da marca do visitante, com o logo, o número mascarado
 * (só o final aparece), o portador e "Crédito empresarial". Sem marca de bandeira real.
 */
export function CartaoVisual({
  cartao,
  className,
}: {
  cartao: Pick<Cartao, 'portador' | 'final' | 'tipo' | 'situacao'>
  className?: string
}) {
  const apagado = cartao.situacao === 'bloqueado' || cartao.situacao === 'cancelado'
  return (
    <div
      role="img"
      aria-label={`Cartão ${TIPO_LABEL[cartao.tipo].toLowerCase()} final ${cartao.final} de ${cartao.portador}, ${SITUACAO_LABEL[cartao.situacao].toLowerCase()}`}
      className={cn(
        'relative flex aspect-[1.586] w-full max-w-sm flex-col justify-between overflow-hidden rounded-xl bg-linear-to-br from-brand-fill to-brand-strong p-5 text-on-brand shadow-md',
        apagado && 'opacity-60 grayscale',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <BrandLogo surface="dark" className="h-7 max-w-28 object-contain" />
        <span className="text-caption font-bold tracking-wide uppercase">
          {TIPO_LABEL[cartao.tipo]}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span aria-hidden className="text-subtitle tracking-widest tabular-nums">
          •••• •••• •••• {cartao.final}
        </span>
        <span className="truncate text-detail font-bold">{cartao.portador}</span>
        <span className="text-caption">Crédito empresarial</span>
      </div>
      {cartao.situacao === 'bloqueado' && (
        <span aria-hidden className="absolute right-4 bottom-4">
          <Lock className="size-6" />
        </span>
      )}
    </div>
  )
}
