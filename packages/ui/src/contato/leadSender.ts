import type { Lead } from '@ib/contratos/lead'

/** Quem entrega o pedido ao time. A tela não sabe se é demonstração ou serviço de verdade. */
export interface LeadSender {
  send(lead: Lead): Promise<void>
}

/** Marca, na sessão, que o visitante já enviou um pedido (H13.3-c). */
export const CHAVE_LEAD_ENVIADO = 'ib:lead-enviado'

/** Este e-mail faz o envio de demonstração falhar, para mostrar o erro (H13.3-b). */
export const EMAIL_QUE_FALHA = 'falha@teste.com'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Envio de demonstração: espera de 600 a 900 ms, guarda o pedido na sessão do navegador
 * e não envia nada para fora. O serviço real (D2, endereço em VITE_LEAD_ENDPOINT) entra
 * depois, trocando só esta implementação.
 */
export const demoSender: LeadSender = {
  async send(lead) {
    await sleep(600 + Math.random() * 300)
    if (lead.email.toLowerCase() === EMAIL_QUE_FALHA) {
      throw new Error('Falha simulada no envio')
    }
    try {
      sessionStorage.setItem(CHAVE_LEAD_ENVIADO, JSON.stringify({ ...lead, enviadoEm: Date.now() }))
    } catch {
      // Sem armazenamento (navegação privada cheia): o pedido continua válido.
    }
  },
}

export function jaEnviouPedido(): boolean {
  try {
    return sessionStorage.getItem(CHAVE_LEAD_ENVIADO) !== null
  } catch {
    return false
  }
}
