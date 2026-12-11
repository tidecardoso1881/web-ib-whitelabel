import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number | string }

/** Base dos ícones próprios, com a mesma grade (24) e o mesmo traço dos ícones lucide. */
function base({ size = 24, ...props }: IconProps) {
  return {
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    ...props,
  }
}

/**
 * Pix: quatro losangos, como o símbolo usado no menu do Figma. Desenho próprio, preenchido
 * com a cor do texto em volta, para acompanhar a marca e o tema.
 */
export function PixIcon(props: IconProps) {
  const d = 4.4
  const lobes: [number, number][] = [
    [12, 6.6],
    [17.4, 12],
    [12, 17.4],
    [6.6, 12],
  ]
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      {lobes.map(([x, y]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y - d}L${x + d} ${y}L${x} ${y + d}L${x - d} ${y}Z`}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

/** Crédito: mão aberta com um cifrão em cima, como no menu do Figma. */
export function CreditoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 2v7" />
      <path d="M14.5 3.2h-3.3a1.4 1.4 0 0 0 0 2.8h1.6a1.4 1.4 0 0 1 0 2.8H9.3" />
      <path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" />
      <path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" />
      <path d="m2 16 6 6" />
    </svg>
  )
}

/** Multicontas: setas de atualizar com um visto no meio, como no menu do Figma. */
export function MulticontasIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}
