import { z } from 'zod'

/** Cor só no formato #RRGGBB. Qualquer outra coisa é recusada (evita injeção de CSS). */
export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use uma cor no formato #RRGGBB')

const MAX_IMAGE_CHARS = 1_400_000 // ~1 MB em base64

/**
 * Imagem aceita: arquivo do próprio site (caminho que começa com "/", sem "//")
 * ou imagem enviada pelo visitante (data URL de PNG, JPG, WEBP ou SVG).
 * Endereços de outros sites são recusados.
 */
export const imageSource = z
  .string()
  .max(MAX_IMAGE_CHARS, 'Imagem muito grande (máximo 1 MB)')
  .refine(
    (v) =>
      /^\/(?!\/)[\w\-./]+$/.test(v) ||
      /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v),
    'Imagem inválida',
  )

export const loginLayouts = ['split-left', 'split-right', 'background-card'] as const
export const backgroundStyles = ['gradient', 'solid', 'image'] as const
/** Tipos de degradê do fundo (pedido do Tide). Diamante e malha são montados com camadas. */
export const gradientTypes = ['linear', 'radial', 'conic', 'diamond', 'mesh', 'repeating'] as const
export const brandFonts = ['Montserrat', 'Roboto'] as const
export const themeModes = ['dark', 'light'] as const

export const textTones = ['auto', 'light', 'dark'] as const
export type TextTone = (typeof textTones)[number]

export const brandSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]{1,40}$/)
    .default('personalizada'),
  // Sem trim aqui: o painel valida a cada tecla e precisa aceitar espaços e campo vazio.
  name: z.string().max(40),
  tagline: z.string().max(60).default(''),
  colors: z.object({
    primary: hexColor,
    secondary: hexColor.optional(),
    /** Início do fundo no tema escuro */
    base: hexColor.optional(),
    /** Fim do degradê de fundo no tema escuro */
    baseEnd: hexColor.optional(),
  }),
  logo: z
    .object({
      default: imageSource.optional(),
      negative: imageSource.optional(),
      symbol: imageSource.optional(),
    })
    .default({}),
  background: z
    .object({
      style: z.enum(backgroundStyles).default('gradient'),
      image: imageSource.optional(),
      gradient: z.enum(gradientTypes).default('linear'),
      /** Direção do degradê em graus (linear, cônico e repetido). */
      angle: z.number().int().min(0).max(359).default(135),
      /** Limites do degradê linear, em % da régua: onde a transição começa e termina. */
      stops: z
        .tuple([z.number().int().min(0).max(100), z.number().int().min(0).max(100)])
        .default([0, 100]),
      /**
       * Cores do fundo: sólida usa a 1ª; degradê usa início e fim; malha usa até 4 pontos.
       * Sem cores, o fundo usa as cores do tema.
       */
      colors: z.array(hexColor).min(1).max(4).optional(),
    })
    .default({ style: 'gradient', gradient: 'linear', angle: 135, stops: [0, 100] }),
  login: z
    .object({
      layout: z.enum(loginLayouts).default('split-left'),
      image: imageSource.optional(),
      /** Opacidade do cartão branco no layout "imagem de fundo e cartão", em %. */
      cardOpacity: z.number().int().min(40).max(100).default(100),
    })
    .default({ layout: 'split-left', cardOpacity: 100 }),
  fonts: z
    .object({
      brand: z.enum(brandFonts).default('Montserrat'),
    })
    .default({ brand: 'Montserrat' }),
  defaultTheme: z.enum(themeModes).default('dark'),
  /** Cor do texto no tema escuro: automático (o mais legível no fundo), claro ou escuro. */
  textTone: z.enum(textTones).default('auto'),
})

export type BrandConfig = z.infer<typeof brandSchema>
export type BrandInput = z.input<typeof brandSchema>
export type GradientType = (typeof gradientTypes)[number]
export type LoginLayout = (typeof loginLayouts)[number]
export type ThemeMode = (typeof themeModes)[number]
export type BackgroundStyle = (typeof backgroundStyles)[number]

/** Valida uma configuração vinda de fora (link, arquivo, navegador). Retorna null se inválida. */
export function parseBrand(input: unknown): BrandConfig | null {
  const result = brandSchema.safeParse(input)
  return result.success ? result.data : null
}
