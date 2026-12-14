import type { ReactNode } from 'react'
import { LoginImage } from '@ib/ui/brand/LoginImage'
import { cn } from '@ib/ui/lib/cn'
import { useBrand } from '@ib/ui/theme/BrandContext'

/**
 * Moldura das telas de acesso nos 3 layouts da marca. No computador a imagem fica ao lado
 * (ou ao fundo); no tablet em pé vira uma faixa no topo e o formulário fica centralizado.
 */
export function AuthFrame({ children }: { children: ReactNode }) {
  const { brand } = useBrand()
  const layout = brand.login.layout

  if (layout === 'background-card') {
    return (
      <div className="relative grid min-h-dvh place-items-center p-6 font-base text-content">
        <LoginImage className="fixed inset-0 -z-10 size-full" />
        <main className="w-full max-w-md rounded-lg bg-app/90 p-8 shadow-card backdrop-blur-sm sm:p-10">
          {children}
        </main>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex min-h-dvh flex-col bg-app font-base text-content lg:flex-row',
        layout === 'split-right' && 'lg:flex-row-reverse',
      )}
    >
      <LoginImage className="h-40 w-full shrink-0 md:h-52 lg:h-auto lg:w-1/2 xl:w-[55%]" />
      <main className="flex flex-1 items-center justify-center p-8 sm:p-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
