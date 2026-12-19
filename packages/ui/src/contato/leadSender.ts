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

export const EMAIL_COMERCIAL = 'comercial@sinergia.demo'
const ORIGEM_IB_DEMO = 'http://localhost:5403'
const TEXTO_CONFIRMACAO = 'Nosso time fala com você em até 1 dia útil.'
// IDs que o Comercial (editor) e o IB guardam na sessão quando a marca foi salva no CMS.
const CHAVES_MARCA_CMS = ['comercial:marca-cms', 'ib:marca-cms']
const ID_MARCA = /^[a-z0-9-]{10,32}$/

function idDaMarcaSalva(): string | undefined {
  for (const chave of CHAVES_MARCA_CMS) {
    try {
      const id = sessionStorage.getItem(chave)
      if (id && ID_MARCA.test(id)) return id
    } catch {
      // Sem armazenamento: segue sem o link do CMS.
    }
  }
  return undefined
}

/** Texto do e-mail para o time comercial, com todos os campos do formulário. */
export function emailParaOTime(lead: Lead, idMarca = idDaMarcaSalva()) {
  const linhas = [
    `Nome: ${lead.nome}`,
    `Empresa: ${lead.empresa}`,
    `Cargo: ${lead.cargo || '-'}`,
    `E-mail: ${lead.email}`,
    `Telefone: ${lead.telefone || '-'}`,
    `Mensagem: ${lead.mensagem || '-'}`,
  ]
  if (idMarca) linhas.push(`Marca: ${ORIGEM_IB_DEMO}/entrar?marca=${idMarca}`)
  else if (lead.linkMarca) linhas.push(`Marca: ${lead.linkMarca}`)
  return {
    para: EMAIL_COMERCIAL,
    assunto: `Novo pedido: ${lead.empresa || lead.nome}`,
    texto: linhas.join('\n'),
  }
}

export function emailDeConfirmacao(lead: Lead) {
  return { para: lead.email, assunto: 'Recebemos seu pedido', texto: TEXTO_CONFIRMACAO }
}

/**
 * Envio da demonstração com a Caixa de e-mail local: entrega um e-mail ao time e a
 * confirmação ao cliente. O endereço é relativo; o servidor da demo encaminha à caixa.
 */
export const caixaSender: LeadSender = {
  async send(lead) {
    for (const mensagem of [emailParaOTime(lead), emailDeConfirmacao(lead)]) {
      const resposta = await fetch('/api/mensagens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mensagem),
        signal: AbortSignal.timeout(10000),
      })
      if (!resposta.ok) throw new Error('Falha ao entregar na caixa de e-mail')
    }
    try {
      sessionStorage.setItem(CHAVE_LEAD_ENVIADO, JSON.stringify({ ...lead, enviadoEm: Date.now() }))
    } catch {
      // Sem armazenamento: o pedido continua válido.
    }
  },
}

/** Só o build da demonstração (VITE_LEAD_CAIXA, definido em scripts/demo/iniciar.mjs) usa a caixa. */
export function senderPadrao(): LeadSender {
  return import.meta.env.VITE_LEAD_CAIXA === 'true' ? caixaSender : demoSender
}

export function jaEnviouPedido(): boolean {
  try {
    return sessionStorage.getItem(CHAVE_LEAD_ENVIADO) !== null
  } catch {
    return false
  }
}
