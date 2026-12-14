import { Popover } from 'radix-ui'
import { Route } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/actions/Button'
import { panelClass } from '@/components/overlays/overlayStyles'
import { recursoLiberado } from '@/config/useRecurso'
import { useBloqueados } from '@/config/recursosStore'
import { executarTour } from './executarTour'
import { ROTEIROS } from './roteiros'
import type { RoteiroTour } from './tipos'

const ID_BOTAO = 'botao-demonstracao'

/**
 * Botão "Demonstração" do cabeçalho: lista os tours guiados liberados e roda o escolhido.
 * Sem nenhum tour liberado (recurso bloqueado no administrador), o botão some.
 */
export function TourMenu({ disabled = false }: { disabled?: boolean }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const rotaAtual = useRef(pathname)
  const ativo = useRef<{ destroy: () => void } | null>(null)
  const [aberto, setAberto] = useState(false)
  const bloqueados = useBloqueados()
  const liberados = ROTEIROS.filter(
    (roteiro) =>
      recursoLiberado('tours', bloqueados) && recursoLiberado(roteiro.recurso, bloqueados),
  )

  useEffect(() => {
    rotaAtual.current = pathname
  }, [pathname])
  useEffect(() => () => ativo.current?.destroy(), [])

  function comecar(roteiro: RoteiroTour) {
    setAberto(false)
    ativo.current?.destroy()
    ativo.current = executarTour(roteiro, {
      navegar: (rota) => navigate(rota),
      rotaAtual: () => rotaAtual.current,
      aoEncerrar: () => {
        ativo.current = null
        // O foco volta ao botão que abriu a lista.
        requestAnimationFrame(() => document.getElementById(ID_BOTAO)?.focus())
      },
    })
  }

  if (liberados.length === 0) return null

  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Popover.Trigger asChild>
        <Button id={ID_BOTAO} variant="secondary" size="sm" icon={Route} disabled={disabled}>
          Demonstração
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          aria-label="Demonstrações guiadas"
          className={`${panelClass} z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-1 rounded-lg p-2`}
        >
          <p className="px-2 py-1 text-caption text-content-secondary">
            Escolha uma história para ver passo a passo.
          </p>
          <ul className="flex flex-col gap-1">
            {liberados.map((roteiro) => (
              <li key={roteiro.id}>
                <button
                  type="button"
                  onClick={() => comecar(roteiro)}
                  className="flex w-full flex-col gap-1 rounded-md px-3 py-2 text-left hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
                >
                  <span className="text-label font-bold text-content">{roteiro.titulo}</span>
                  <span className="text-detail text-content-secondary">{roteiro.descricao}</span>
                </button>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
