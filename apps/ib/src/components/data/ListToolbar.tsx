import { Download, Funnel, RefreshCw, Settings } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import type { ReactNode } from 'react'
import { Button } from '@/components/actions/Button'
import { menuItemClass, menuPanelClass } from '@/components/overlays/overlayStyles'

/**
 * Barra padrão de toda lista PJ: à esquerda o que for da tela (ex.: abas ou total); à direita,
 * sempre no mesmo lugar, Configurações (baixar a tabela), Recarregar e Filtrar.
 */
export function ListToolbar({
  children,
  onDownload,
  onReload,
  onFilter,
  activeFilters = 0,
  downloadDisabled = false,
}: {
  children?: ReactNode
  onDownload: () => void
  onReload: () => void
  onFilter: () => void
  /** Quantos filtros estão valendo; aparece no botão. */
  activeFilters?: number
  downloadDisabled?: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="mr-auto min-w-0">{children}</div>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button variant="ghost" size="sm" icon={Settings}>
            Configurações
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6} className={menuPanelClass}>
            <DropdownMenu.Item
              className={menuItemClass}
              onSelect={onDownload}
              disabled={downloadDisabled}
            >
              <Download aria-hidden className="size-4" />
              Baixar tabela
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <Button variant="ghost" size="sm" icon={RefreshCw} onClick={onReload}>
        Recarregar
      </Button>
      <Button variant="secondary" size="sm" icon={Funnel} onClick={onFilter}>
        {activeFilters > 0 ? `Filtrar (${activeFilters})` : 'Filtrar'}
      </Button>
    </div>
  )
}

/** Célula em duas linhas: o principal em cima e o complemento cinza embaixo. */
export function TwoLineCell({ main, sub }: { main: ReactNode; sub?: ReactNode }) {
  return (
    <span className="flex flex-col leading-tight">
      <span className="text-content">{main}</span>
      {sub && <span className="text-detail text-content-secondary">{sub}</span>}
    </span>
  )
}
