import type { Estado, LinhaTrilha } from './estado.ts'

// Trilha de auditoria (SDD-00, 9). Em arquivo ela vive no mesmo `core.json` e é gravada junto com a
// mudança (R-16). Nunca recebe senha, token, CPF aberto ou segredo (R-15): quem chama passa só ids,
// códigos e os campos que mudaram.

export interface EntradaTrilha {
  parceiro: string | null
  acao: string
  ator: string
  canal?: string | null
  requisicao: string
  motivo?: string | null
  operacao?: string | null
  antes?: unknown
  depois?: unknown
}

export interface GanchosTrilha {
  /** Chamado antes de cada gravação na trilha; os testes usam para simular falha (T-41). */
  antesDeGravar?: (linha: EntradaTrilha) => void
}

export function gravarTrilha(
  estado: Estado,
  entrada: EntradaTrilha,
  agora: Date,
  ganchos?: GanchosTrilha,
): LinhaTrilha {
  ganchos?.antesDeGravar?.(entrada)
  const linha: LinhaTrilha = {
    seq: estado.trilha.reduce((maior, item) => Math.max(maior, item.seq), 0) + 1,
    quando: agora.toISOString(),
    parceiro: entrada.parceiro,
    acao: entrada.acao,
    ator: entrada.ator,
    canal: entrada.canal ?? null,
    requisicao: entrada.requisicao,
    motivo: entrada.motivo ?? null,
    operacao: entrada.operacao ?? null,
    antes: entrada.antes ?? null,
    depois: entrada.depois ?? null,
  }
  estado.trilha.push(linha)
  return linha
}
