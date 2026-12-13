import { driver, type Driver } from 'driver.js'
import 'driver.js/dist/driver.css'
import './tours.css'
import type { PassoTour, RoteiroTour } from './tipos'

const seletorDe = (passo: PassoTour) => (passo.alvo ? `[data-tour="${passo.alvo}"]` : undefined)

/** Espera o elemento do passo aparecer (a tela nova pode demorar a montar). Devolve se achou. */
async function esperarElemento(seletor: string, limiteMs = 6000) {
  const inicio = Date.now()
  while (Date.now() - inicio < limiteMs) {
    if (document.querySelector(seletor)) return true
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  return false
}

interface OpcoesTour {
  /** Muda de rota quando o passo seguinte acontece em outra tela. */
  navegar: (rota: string) => void
  /** Rota atual, lida na hora (não um valor guardado). */
  rotaAtual: () => string
  /** Chamado quando o tour termina ou é fechado. */
  aoEncerrar: () => void
}

/**
 * Roda um tour guiado com o driver.js. Cada passo pode estar em uma rota diferente: o tour
 * navega, espera o elemento (`data-tour`) aparecer e só então mostra o passo. "Fechar" e Esc saem
 * a qualquer momento.
 */
export function executarTour(roteiro: RoteiroTour, opcoes: OpcoesTour): { destroy: () => void } {
  const { passos } = roteiro
  let instancia: Driver
  // Sinal de cancelamento: a espera por uma tela nova não pode reabrir um tour já fechado.
  let encerrado = false
  let transicao = 0

  async function irPara(indice: number) {
    const minha = ++transicao
    const passo = passos[indice]
    if (opcoes.rotaAtual() !== passo.rota) opcoes.navegar(passo.rota)
    const seletor = seletorDe(passo)
    if (seletor) await esperarElemento(seletor)
    if (encerrado || minha !== transicao) return
    instancia.drive(indice)
  }

  instancia = driver({
    showProgress: true,
    progressText: '{{current}} de {{total}}',
    nextBtnText: 'Avançar',
    prevBtnText: 'Voltar',
    doneBtnText: 'Concluir',
    popoverClass: 'tour-popover',
    allowClose: true,
    overlayClickBehavior: () => undefined,
    steps: passos.map((passo) => ({
      element: seletorDe(passo),
      popover: {
        title: passo.titulo,
        description: passo.texto,
        side: passo.lado,
        align: 'start',
      },
    })),
    onPopoverRender: (popover) => {
      popover.wrapper.setAttribute('role', 'dialog')
      popover.closeButton.setAttribute('aria-label', 'Fechar')
      popover.closeButton.setAttribute('title', 'Fechar')
    },
    onNextClick: () => {
      const atual = instancia.getActiveIndex() ?? 0
      if (atual >= passos.length - 1) instancia.destroy()
      else void irPara(atual + 1)
    },
    onPrevClick: () => {
      const atual = instancia.getActiveIndex() ?? 0
      if (atual > 0) void irPara(atual - 1)
    },
    onDestroyed: () => {
      encerrado = true
      opcoes.aoEncerrar()
    },
  })

  void irPara(0)
  return {
    destroy: () => {
      // Cancela também uma transição ainda esperando a tela nova, antes de o driver abrir o passo.
      const jaEncerrado = encerrado
      encerrado = true
      if (instancia.isActive()) instancia.destroy()
      else if (!jaEncerrado) opcoes.aoEncerrar()
    },
  }
}
