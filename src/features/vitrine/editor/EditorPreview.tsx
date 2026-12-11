import { Bell, Eye, House, QrCode, ArrowLeftRight, FileText } from 'lucide-react'
import { BrandCard } from '@/components/brand/BrandCard'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { LoginPreview } from '@/features/theme-lab/LoginPreview'
import { layoutLabels } from '@/features/theme-lab/labels'
import { useBrand } from '@/theme/BrandContext'

const menu = [House, QrCode, ArrowLeftRight, FileText]

/** Miniatura do portal com a marca: topo, menu, saldo e cartão. Só para ver, não clica. */
function PortalPreview() {
  const { brand } = useBrand()
  return (
    <div className="ib-brand flex overflow-hidden rounded-lg border border-line-subtle bg-app text-content shadow-card">
      <div className="hidden flex-col items-center gap-4 bg-surface px-3 py-4 sm:flex">
        {menu.map((Icon, i) => (
          <Icon
            key={i}
            aria-hidden
            className={`size-5 ${i === 0 ? 'text-brand-primary' : 'text-content-secondary'}`}
          />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-3 border-b border-line-subtle pb-3">
          <BrandLogo className="h-7 max-w-32 object-contain" />
          <div className="flex items-center gap-3 text-content-secondary">
            <span className="hidden text-detail sm:inline">Saldo R$ 248.930,15</span>
            <Eye aria-hidden className="size-4" />
            <Bell aria-hidden className="size-4" />
          </div>
        </div>
        <p className="text-subtitle text-content">
          Olá! Bem-vindo ao{' '}
          <span className="font-brand text-brand-primary">{brand.name || 'seu banco'}</span>
        </p>
        <div className="grid gap-3 md:grid-cols-[1fr_1.2fr]">
          <div className="flex flex-col gap-2 rounded-lg bg-surface p-3">
            <span className="text-detail text-content-secondary">Entradas e saídas</span>
            <div className="flex h-16 items-end gap-1.5">
              {[40, 70, 55, 90, 35, 75, 60].map((h, i) => (
                <span
                  key={i}
                  className={`flex-1 rounded-t-xs ${i % 2 ? 'bg-brand-secondary' : 'bg-brand-fill'}`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            <span className="mt-1 h-control-sm rounded-md bg-brand-fill" />
          </div>
          <BrandCard className="w-full" />
        </div>
      </div>
    </div>
  )
}

/** Pré-visualização ao vivo do editor (H1.2 a H1.4). */
export function EditorPreview() {
  const { brand } = useBrand()
  return (
    <section aria-label="Pré-visualização" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-subtitle text-content">Portal</h2>
        <PortalPreview />
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="text-subtitle text-content">
          Login{' '}
          <span className="text-detail text-content-secondary">
            · {layoutLabels[brand.login.layout]}
          </span>
        </h2>
        <div className="ib-brand">
          <LoginPreview layout={brand.login.layout} active />
        </div>
      </div>
    </section>
  )
}
