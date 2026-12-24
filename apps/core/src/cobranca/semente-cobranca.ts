import type { Estado } from '../estado.ts'

/**
 * Massa fictícia da cobrança (itens COB-M1 e COB-M2 do mapa). O COB-BASE deixa só o gancho: o
 * `semente.ts` já importa e chama esta função, e a massa entra aqui sem editar mais nada comum.
 * Hoje não grava nada. A massa usa contas próprias da cobrança (parceiros `aurora-teste` e
 * `cometa-teste`), grava em `estado.cobranca` e não pode duplicar quando a semente roda duas vezes.
 */
export function aplicarMassaCobranca(_estado: Estado, _agora: Date): void {
  // COB-M1.
}
