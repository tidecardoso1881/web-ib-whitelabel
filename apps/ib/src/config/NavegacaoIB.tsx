import type { ReactNode } from 'react'
import { NavegacaoContext } from '@ib/ui/navigation/NavegacaoContext'
import { abrirContato } from '@/features/contato/abrirContato'
import {
  isPortalPreview,
  isPreviewPage,
  isPreviewShortcut,
  previewAreas,
} from '@/lib/portalPreview'
import { ehRecursoId } from './recursos'
import { useBloqueados } from './recursosStore'
import { recursoLiberado, rotaLiberada } from './useRecurso'

const previa = isPortalPreview
  ? { areas: previewAreas, incluiPagina: isPreviewPage, incluiAtalho: isPreviewShortcut }
  : undefined

export function NavegacaoIB({ children }: { children: ReactNode }) {
  const bloqueados = useBloqueados()
  return (
    <NavegacaoContext.Provider
      value={{
        rotaLiberada: (rota) => rotaLiberada(rota, bloqueados),
        recursoLiberado: (id) => !ehRecursoId(id) || recursoLiberado(id, bloqueados),
        abrirContato,
        previa,
      }}
    >
      {children}
    </NavegacaoContext.Provider>
  )
}
