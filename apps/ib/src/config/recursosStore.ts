import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import {
  PERFIL_PADRAO,
  PERFIS,
  RECURSOS,
  ehPerfilId,
  ehRecursoId,
  type PerfilId,
  type RecursoId,
} from './recursos'

/**
 * Onde ficam os recursos bloqueados. Um módulo só lê e grava (depois do BFF isto vira API).
 * Ordem de decisão: configuração salva pela página de administração → perfil
 * (localStorage `ib:recursos-perfil`, depois VITE_PERFIL_RECURSOS) → `completo`.
 * Isto é controle de vitrine, não segurança: a proteção de verdade vem do BFF.
 */
export const CHAVE_CONFIG = 'ib:recursos-config'
export const CHAVE_PERFIL = 'ib:recursos-perfil'

const configSchema = z.object({ versao: z.literal(1), bloqueados: z.array(z.string()) })

function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave)
  } catch {
    return null
  }
}

function gravar(chave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(chave)
    else localStorage.setItem(chave, valor)
  } catch {
    // sem armazenamento: vale só até recarregar
  }
}

/** Bloqueados da configuração salva; ids desconhecidos são ignorados; inválida vira null. */
function lerConfig(): RecursoId[] | null {
  const bruto = ler(CHAVE_CONFIG)
  if (!bruto) return null
  try {
    const r = configSchema.safeParse(JSON.parse(bruto))
    return r.success ? r.data.bloqueados.filter(ehRecursoId) : null
  } catch {
    return null
  }
}

/** Perfil ativo quando não há configuração salva. */
export function perfilAtivo(): PerfilId {
  const salvo = ler(CHAVE_PERFIL)
  if (ehPerfilId(salvo)) return salvo
  const doBuild = import.meta.env.VITE_PERFIL_RECURSOS
  return ehPerfilId(doBuild) ? doBuild : PERFIL_PADRAO
}

/** Lista efetiva de bloqueados (sem a regra de herança do pai). */
export function lerBloqueados(): readonly RecursoId[] {
  return lerConfig() ?? PERFIS[perfilAtivo()]
}

// useSyncExternalStore pede um valor estável entre leituras iguais.
let versao = 0
const ouvintes = new Set<() => void>()
const avisar = () => {
  versao += 1
  ouvintes.forEach((o) => o())
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  const aoMudarEmOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE_CONFIG || e.key === CHAVE_PERFIL) avisar()
  }
  window.addEventListener('storage', aoMudarEmOutraAba)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener('storage', aoMudarEmOutraAba)
  }
}

/** Reage a qualquer mudança nos recursos bloqueados. */
export function useBloqueados(): readonly RecursoId[] {
  useSyncExternalStore(assinar, () => versao)
  return lerBloqueados()
}

export function salvarBloqueados(bloqueados: readonly RecursoId[]) {
  const unicos = RECURSOS.map((r) => r.id).filter((id) => bloqueados.includes(id))
  gravar(CHAVE_CONFIG, JSON.stringify({ versao: 1, bloqueados: unicos }))
  avisar()
}

export function aplicarPerfil(perfil: PerfilId) {
  salvarBloqueados(PERFIS[perfil])
}

/** Apaga a configuração e o perfil salvos: volta ao padrão do build (tudo liberado). */
export function restaurarPadrao() {
  gravar(CHAVE_CONFIG, null)
  gravar(CHAVE_PERFIL, null)
  avisar()
}
