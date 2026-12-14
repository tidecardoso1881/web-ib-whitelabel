import { BANCOS, TIPOS_CONTA } from '@/features/pix/pagar/pagar'
import {
  BANCO_PROPRIO,
  destinoTransferenciaSchema,
  type DestinoTransferencia,
} from '@/servicos/contratos/transferencias'

export { BANCO_PROPRIO }
export const bancosTransferencia = [
  ...BANCOS,
  { value: '748', label: '748 - Cooperativa Campo Claro' },
  { value: BANCO_PROPRIO, label: '999 - Banco da demonstração' },
]
export const tiposConta = TIPOS_CONTA

const destinoSchema = destinoTransferenciaSchema.extend({
  banco: destinoTransferenciaSchema.shape.banco.refine(
    (codigo) => bancosTransferencia.some((banco) => banco.value === codigo),
    'Selecione o banco.',
  ),
})

export type Destino = DestinoTransferencia
export type DestinoForm = Omit<Destino, 'tipoConta'> & { tipoConta: Destino['tipoConta'] | '' }
export type ErrosDestino = Partial<Record<keyof DestinoForm, string>>

export const destinoVazio: DestinoForm = {
  banco: '',
  tipoConta: '',
  agencia: '',
  conta: '',
  nome: '',
  documento: '',
}

const mensagens: Record<keyof DestinoForm, string> = {
  banco: 'Selecione o banco.',
  tipoConta: 'Selecione o tipo de conta.',
  agencia: 'Informe uma agência válida.',
  conta: 'Informe uma conta válida.',
  nome: 'Informe o nome ou a razão social.',
  documento: 'Informe um CPF ou CNPJ válido.',
}

export function validarCampoDestino<K extends keyof DestinoForm>(campo: K, valor: DestinoForm[K]) {
  if (!destinoSchema.shape[campo].safeParse(valor).success) return mensagens[campo]
}

export function validarDestino(destino: DestinoForm) {
  const resultado = destinoSchema.safeParse(destino)
  if (resultado.success) return { dados: resultado.data, erros: {} }

  const erros: ErrosDestino = {}
  for (const campo of Object.keys(mensagens) as (keyof DestinoForm)[]) {
    erros[campo] = validarCampoDestino(campo, destino[campo])
  }
  return { dados: null, erros }
}

export function nomeBanco(codigo: string) {
  return bancosTransferencia.find((banco) => banco.value === codigo)?.label ?? codigo
}
