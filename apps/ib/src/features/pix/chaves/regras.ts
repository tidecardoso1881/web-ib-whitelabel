import type { DemoAccount } from '@/servicos'
import type { PixChave } from '@ib/contratos/pix'
import {
  CHAVE_LABEL,
  formatChave,
  isValidChave,
  normalizeChave,
  type ChaveTipo,
} from '../lib/chave'

/** Limite do Banco Central para conta de pessoa jurídica (H6.6-a e H6.6-e). */
export const LIMITE_CHAVES_PJ = 20

/** Tipos que uma conta PJ cadastra aqui. CPF não entra: a conta é da empresa. */
export const TIPOS_CADASTRO = ['cnpj', 'email', 'celular', 'aleatoria'] as const
export type TipoCadastro = (typeof TIPOS_CADASTRO)[number]

/** Tipos que podem vir de outro banco. A aleatória não tem portabilidade (é criada por banco). */
export const TIPOS_PORTABILIDADE = ['cnpj', 'email', 'celular'] as const
export type TipoPortabilidade = (typeof TIPOS_PORTABILIDADE)[number]

export const vagasRestantes = (chaves: PixChave[]) => Math.max(0, LIMITE_CHAVES_PJ - chaves.length)

/** Já existe esta chave na conta? Compara pelo valor normalizado (sem máscara, minúsculo). */
export function chaveRepetida(chaves: PixChave[], tipo: ChaveTipo, valor: string) {
  const alvo = normalizeChave(tipo, valor)
  return chaves.some((c) => c.tipo === tipo && normalizeChave(c.tipo, c.valor) === alvo)
}

export type ResultadoChave = { ok: true; valor: string } | { ok: false; erro: string }

const INVALIDA: Record<ChaveTipo, string> = {
  cnpj: 'CNPJ inválido.',
  cpf: 'CPF inválido.',
  email: 'E-mail inválido. Use o formato nome@empresa.com.br.',
  celular: 'Celular inválido. Use DDD e número, como (11) 91234-5678.',
  aleatoria: 'Chave aleatória inválida.',
}

/**
 * Regras de tela para uma chave nova (H6.6-b, H6.6-d): formato válido, CNPJ só o da
 * empresa, sem repetir na conta e dentro do limite. Devolve o valor com máscara para gravar.
 */
export function validarNovaChave(
  chaves: PixChave[],
  account: Pick<DemoAccount, 'cnpj'>,
  tipo: ChaveTipo,
  valor: string,
): ResultadoChave {
  if (vagasRestantes(chaves) === 0)
    return { ok: false, erro: `Você chegou ao limite de ${LIMITE_CHAVES_PJ} chaves desta conta.` }
  const v = valor.trim()
  if (!v) return { ok: false, erro: `Informe o ${CHAVE_LABEL[tipo].toLowerCase()}.` }
  if (!isValidChave(tipo, v)) return { ok: false, erro: INVALIDA[tipo] }
  if (tipo === 'cnpj' && normalizeChave('cnpj', v) !== normalizeChave('cnpj', account.cnpj))
    return { ok: false, erro: 'A chave CNPJ só pode ser o CNPJ da empresa desta conta.' }
  if (chaveRepetida(chaves, tipo, v))
    return { ok: false, erro: 'Esta chave já está cadastrada nesta conta.' }
  const formatada = tipo === 'email' ? v.toLowerCase() : formatChave(tipo, v)
  return { ok: true, valor: formatada }
}

/** Chave aleatória no formato do Banco Central (UUID v4), gerada no navegador. */
export function gerarChaveAleatoria(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // randomUUID só existe em página segura (https ou localhost); o resto do navegador tem este.
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Texto para compartilhar a chave com quem vai pagar. */
export const textoCompartilhar = (c: Pick<PixChave, 'tipo' | 'valor'>, empresa: string) =>
  `Chave Pix de ${empresa} (${CHAVE_LABEL[c.tipo]}): ${c.valor}`
