import { BrandArt } from '@/components/brand/BrandArt'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { useBrand } from '@/theme/BrandContext'
import type { LoginLayout } from '@/theme/brand/schema'

function LoginImage({ className }: { className?: string }) {
  const { brand } = useBrand()
  return brand.login.image ? (
    <img src={brand.login.image} alt="" className={`object-cover ${className ?? ''}`} />
  ) : (
    <BrandArt className={className} />
  )
}

/** Formulário de login simplificado (só caixas), para ver a marca no lugar. */
function FakeForm() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <BrandLogo className="mb-1 h-6 max-w-28 object-contain" />
      <span className="h-2 w-4/5 rounded-xs bg-line-subtle" />
      <span className="h-2 w-4/5 rounded-xs bg-line-subtle" />
      <span className="mt-1 h-3 w-4/5 rounded-md bg-brand-fill" />
    </div>
  )
}

/** Miniatura de um dos 3 layouts de login aprovados. */
export function LoginPreview({ layout, active }: { layout: LoginLayout; active: boolean }) {
  const frame = `relative aspect-video w-full overflow-hidden rounded-lg border-2 ${
    active ? 'border-brand-primary' : 'border-line-subtle'
  }`

  if (layout === 'background-card') {
    return (
      <div className={frame}>
        <LoginImage className="absolute inset-0 size-full" />
        <div className="absolute inset-x-1/4 inset-y-[18%] flex items-center rounded-lg bg-app/90 p-3 shadow-card">
          <FakeForm />
        </div>
      </div>
    )
  }

  const image = <LoginImage className="h-full w-[55%] shrink-0" />
  const form = (
    <div className="flex flex-1 items-center bg-app p-3">
      <FakeForm />
    </div>
  )
  return (
    <div className={`${frame} flex`}>
      {layout === 'split-left' ? (
        <>
          {image}
          {form}
        </>
      ) : (
        <>
          {form}
          {image}
        </>
      )}
    </div>
  )
}
