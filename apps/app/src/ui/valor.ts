import { reais } from '../formatar'

export function valorMonetario(valor: number, oculto: boolean) {
  return oculto ? 'R$ ••••••' : reais(valor)
}
