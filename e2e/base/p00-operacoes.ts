// Entrada compilada só para os testes. Usa as ações reais no armazenamento do navegador.
import { servicos } from '@/servicos'
import { aprovar, enfileirar } from '@/demo/aprovacoes'
import { lerLancamentos, registrarLancamento, saldoAtual } from '@/demo/lancamentos'
import {
  agendarPix,
  cancelarAgendamento,
  registrarDevolucao,
  valorDisponivelDevolucao,
} from '@/demo/pix'

const operacoes = {
  servicos,
  aprovar,
  enfileirar,
  lerLancamentos,
  registrarLancamento,
  saldoAtual,
  agendarPix,
  cancelarAgendamento,
  registrarDevolucao,
  valorDisponivelDevolucao,
}

export type Operacoes = typeof operacoes

window.p00 = operacoes
