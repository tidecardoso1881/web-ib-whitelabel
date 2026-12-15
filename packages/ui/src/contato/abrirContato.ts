/** Nome do evento que pede ao ContatoLauncher para abrir o painel "Quero o meu banco". */
export const EVENTO_ABRIR_CONTATO = 'ib:abrir-contato'

/** Abre o painel de contato de qualquer tela (ex.: a tela de recurso bloqueado). */
export function abrirContato() {
  window.dispatchEvent(new CustomEvent(EVENTO_ABRIR_CONTATO))
}
