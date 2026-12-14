import { presetBrands } from '@ib/ui/theme/brands'
import { deriveTokens } from '@ib/tema'

const preset = presetBrands.find(({ id }) => id === 'sinergia-soft')
if (!preset) throw new Error('A marca Sinergia Soft não está cadastrada')

export const sinergiaBrand = preset
export const sinergiaTokens = {
  dark: deriveTokens(sinergiaBrand, 'dark'),
  light: deriveTokens(sinergiaBrand, 'light'),
}
