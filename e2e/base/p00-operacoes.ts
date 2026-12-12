// Entrada compilada só para os testes. Usa as ações reais no armazenamento do navegador.
import { aprovar, enfileirar } from '../../src/demo/aprovacoes'
import { lerLancamentos, registrarLancamento, saldoAtual } from '../../src/demo/lancamentos'
import {
  agendarPix,
  cancelarAgendamento,
  registrarDevolucao,
  valorDisponivelDevolucao,
} from '../../src/demo/pix'

const operacoes = {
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
