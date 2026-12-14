import { expect, test } from 'vitest'
import type { Lancamento } from '@/servicos'
import { agruparLancamentos } from './agruparLancamentos'

function lancamento(
  id: string,
  data: string,
  status: Lancamento['status'] = 'efetivado',
): Lancamento {
  return {
    id,
    data,
    status,
    tipo: 'Pix enviado',
    canal: 'Pix',
    contraparte: 'Casa Cedro',
    valor: -50,
  }
}

test('ordena os grupos diários e separa agendamentos de efetivados', () => {
  const ontem = lancamento('ontem', '2026-12-11')
  const hoje = lancamento('hoje', '2026-12-12')
  const futuro = lancamento('futuro', '2026-12-16', 'futuro')
  const cancelado = lancamento('cancelado', '2026-12-18', 'cancelado')

  expect(agruparLancamentos([ontem, futuro, hoje, cancelado])).toEqual({
    dias: [
      ['2026-12-12', [hoje]],
      ['2026-12-11', [ontem]],
    ],
    futuros: [futuro],
  })
})
