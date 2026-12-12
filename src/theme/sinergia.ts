import { presetBrands } from '@/brands'
import { deriveTokens } from './brand/derive'

const preset = presetBrands.find(({ id }) => id === 'sinergia-soft')
if (!preset) throw new Error('A marca Sinergia Soft não está cadastrada')

export const sinergiaBrand = preset
export const sinergiaTokens = {
  dark: deriveTokens(sinergiaBrand, 'dark'),
  light: deriveTokens(sinergiaBrand, 'light'),
}
