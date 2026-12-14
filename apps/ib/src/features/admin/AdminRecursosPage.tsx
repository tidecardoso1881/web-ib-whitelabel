import { Button } from '@/components/actions/Button'
import { Switch } from '@/components/controls/Switch'
import { PageHeader } from '@/components/navigation/PageHeader'
import { RECURSOS, type RecursoId } from '@/config/recursos'
import {
  aplicarPerfil,
  restaurarPadrao,
  salvarBloqueados,
  useBloqueados,
} from '@/config/recursosStore'
import { recursoLiberado } from '@/config/useRecurso'
import { cn } from '@/lib/cn'

/**
 * Página do administrador (P00b): liga e desliga cada recurso da demonstração. A escolha vale
 * na hora e fica no navegador. É controle de vitrine, não segurança.
 */
export function AdminRecursosPage() {
  const bloqueados = useBloqueados()
  const liberados = RECURSOS.filter((r) => recursoLiberado(r.id, bloqueados)).length

  function alternar(id: RecursoId, liberar: boolean) {
    salvarBloqueados(liberar ? bloqueados.filter((b) => b !== id) : [...bloqueados, id])
  }

  return (
    <section className="flex flex-1 flex-col gap-6">
      <PageHeader
        title="Recursos da demonstração"
        subtitle="Escolha o que fica liberado para quem visita. O que estiver bloqueado continua no menu, com cadeado."
        crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Recursos da demonstração' }]}
        helpTo={null}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => aplicarPerfil('completo')}>
          Aplicar perfil completo
        </Button>
        <Button variant="secondary" onClick={() => aplicarPerfil('comercial')}>
          Aplicar perfil comercial
        </Button>
        <Button variant="ghost" onClick={restaurarPadrao}>
          Restaurar padrão
        </Button>
        <p role="status" className="ml-auto text-body text-content-secondary">
          {liberados} de {RECURSOS.length} liberados
        </p>
      </div>
      <ul className="flex max-w-2xl flex-col divide-y divide-line-subtle rounded-lg bg-surface px-6 shadow-card">
        {RECURSOS.map((r) => {
          const paiBloqueado = !!r.pai && !recursoLiberado(r.pai, bloqueados)
          return (
            <li key={r.id} className={cn('py-3', r.pai && 'pl-8')}>
              <Switch
                label={r.nome}
                description={
                  paiBloqueado ? 'Bloqueado porque o recurso principal está bloqueado' : undefined
                }
                checked={recursoLiberado(r.id, bloqueados)}
                disabled={paiBloqueado}
                onCheckedChange={(liberar) => alternar(r.id, liberar)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
