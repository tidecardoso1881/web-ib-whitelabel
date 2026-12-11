import { useId } from 'react'

/**
 * Ilustração abstrata nas cores da marca, usada quando não há imagem de login.
 * Muda de cor junto com a marca, sem arquivo de imagem.
 */
export function BrandArt({ className }: { className?: string }) {
  const id = useId()
  const g1 = `${id}-g1`
  const g2 = `${id}-g2`
  return (
    <svg
      viewBox="0 0 600 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={className}
    >
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ib-brand-gradient-from)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ib-brand-gradient-to)' }} />
        </linearGradient>
        <linearGradient id={g2} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ib-brand-primary)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ib-brand-secondary)' }} />
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill={`url(#${g1})`} />
      <circle cx="520" cy="140" r="220" fill={`url(#${g2})`} opacity="0.55" />
      <circle cx="80" cy="700" r="260" className="fill-brand-gradient-to" opacity="0.7" />
      <path
        d="M-40 520C120 420 260 600 420 500S640 360 680 420V820H-40Z"
        className="fill-brand-primary"
        opacity="0.35"
      />
      <path
        d="M-40 600C140 520 280 680 440 600S640 480 680 540V820H-40Z"
        className="fill-app"
        opacity="0.35"
      />
      <g className="fill-content" opacity="0.18">
        <circle cx="140" cy="200" r="6" />
        <circle cx="180" cy="240" r="4" />
        <circle cx="230" cy="180" r="3" />
        <circle cx="420" cy="420" r="5" />
      </g>
    </svg>
  )
}
