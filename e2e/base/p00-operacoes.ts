// Entrada compilada só para os testes. Usa as ações reais no armazenamento do navegador.
import { servicos } from '../../src/servicos'
import { aprovar, enfileirar } from '../../src/demo/aprovacoes'
import { lerLancamentos, registrarLancamento, saldoAtual } from '../../src/demo/lancamentos'
import {
  agendarPix,
  cancelarAgendamento,
  registrarDevolucao,
  valorDisponivelDevolucao,
} from '../../src/demo/pix'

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
