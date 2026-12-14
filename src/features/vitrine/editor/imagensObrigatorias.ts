import type { BrandConfig } from '@/theme/brand/schema'

/**
 * Imagens que a pessoa precisa importar no "Monte seu banco" antes de seguir para o login ou para o
 * banco. Fica numa constante só: para tornar outra imagem obrigatória (por exemplo, a imagem do login,
 * `brand.login.image`), basta acrescentar uma linha aqui e trocar o "opcional" da `UploadTile`
 * correspondente (src/features/theme-lab/BrandPanel.tsx) por "obrigatória".
 */
export const IMAGENS_OBRIGATORIAS: readonly {
  id: string
  /** Como a imagem aparece na mensagem ("logo normal"). */
  nome: string
  importada: (marca: BrandConfig) => boolean
}[] = [
  { id: 'logo-normal', nome: 'logo normal', importada: (marca) => Boolean(marca.logo.default) },
  {
    id: 'logo-negativo',
    nome: 'logo negativo',
    importada: (marca) => Boolean(marca.logo.negative),
  },
  { id: 'simbolo', nome: 'símbolo', importada: (marca) => Boolean(marca.logo.symbol) },
]

/** Nomes das imagens obrigatórias que ainda não foram importadas (vazio quando está tudo certo). */
export function imagensFaltando(marca: BrandConfig): string[] {
  return IMAGENS_OBRIGATORIAS.filter((imagem) => !imagem.importada(marca)).map(
    (imagem) => imagem.nome,
  )
}

/** "a", "a e b" ou "a, b e c". */
function lista(nomes: readonly string[]) {
  if (nomes.length <= 1) return nomes.join('')
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`
}

/** Aviso mostrado quando a pessoa tenta seguir sem as imagens. */
export function mensagemImagensFaltando(faltando: readonly string[]) {
  return `Para seguir, importe: ${lista(faltando)}`
}

/** Texto curto abaixo do botão de seguir: "Falta 1 imagem" ou "Faltam 3 imagens". */
export function contagemImagensFaltando(faltando: readonly string[]) {
  return faltando.length === 1 ? 'Falta 1 imagem' : `Faltam ${faltando.length} imagens`
}
