import type { RecursoId } from '@/config/recursos'

export type LadoPasso = 'top' | 'bottom' | 'left' | 'right'

export interface PassoTour {
  /** Rota onde o passo acontece (sem query), por exemplo `/banco/pix/pagar`. */
  rota: string
  /** Valor do atributo `data-tour="..."` do elemento destacado. Sem alvo, o passo fica no centro da tela. */
  alvo?: string
  titulo: string
  texto: string
  lado?: LadoPasso
}

export type IdTour = 'pix' | 'cobranca' | 'extrato'

export interface RoteiroTour {
  id: IdTour
  /** Recurso bloqueável do tour: bloqueado, o tour some da lista. */
  recurso: Extract<RecursoId, 'tours.pix' | 'tours.cobranca' | 'tours.extrato'>
  /** Nome na lista de tours. */
  titulo: string
  /** Uma frase sobre a história que o tour conta. */
  descricao: string
  passos: readonly PassoTour[]
}
