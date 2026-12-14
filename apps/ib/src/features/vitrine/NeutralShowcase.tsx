import { ImageIcon, Nfc } from 'lucide-react'
import { cn } from '@ib/ui/lib/cn'

/** Espaço reservado para o logo do banco do visitante. */
function LogoPlaceholder({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-md border border-dashed px-3 py-1.5 text-detail',
        dark ? 'border-neutral-400 text-neutral-200' : 'border-neutral-400 text-neutral-600',
        className,
      )}
    >
      <ImageIcon aria-hidden className="size-4" />
      Logo do seu banco
    </span>
  )
}

/** Login de exemplo em branco e cinza. */
function NeutralLogin() {
  return (
    <div className="flex aspect-video w-full overflow-hidden rounded-lg border border-neutral-200 bg-neutral-0 shadow-card">
      <div className="relative w-[55%] shrink-0 overflow-hidden bg-neutral-100">
        <span className="absolute -top-10 -right-12 size-44 rounded-full bg-neutral-200" />
        <span className="absolute -bottom-16 -left-10 size-52 rounded-full bg-neutral-200/70" />
        <span className="absolute right-6 bottom-6 left-6 h-1/4 rounded-lg bg-neutral-0/60" />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4">
        <LogoPlaceholder className="scale-90" />
        <span className="h-2 w-4/5 rounded-xs bg-neutral-200" />
        <span className="h-2 w-4/5 rounded-xs bg-neutral-200" />
        <span className="mt-1 h-4 w-4/5 rounded-md bg-neutral-800" />
      </div>
    </div>
  )
}

/** Cartão de exemplo em preto e cinza. */
function NeutralCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex aspect-[1.586] flex-col justify-between rounded-lg bg-linear-to-br from-neutral-800 to-neutral-950 p-4 text-neutral-0 shadow-card',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span className="h-7 w-9 rounded-sm bg-linear-to-br from-neutral-200 to-neutral-400" />
        <LogoPlaceholder dark className="scale-90" />
      </div>
      <div className="flex items-end justify-between text-detail text-neutral-200">
        <span>•••• 4321</span>
        <Nfc aria-hidden className="size-5" />
      </div>
    </div>
  )
}

/**
 * Ilustração da página inicial (pedido do Tide): o banco do visitante em neutros, com
 * "Logo do seu banco" no lugar do logo. A marca do fornecedor fica só no topo da página.
 */
export function NeutralShowcase() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-lg">
      <div className="rotate-[-2deg]">
        <NeutralLogin />
      </div>
      <NeutralCard className="absolute -right-2 -bottom-10 w-1/2 rotate-[6deg] sm:-right-6" />
    </div>
  )
}
