import { useId } from 'react'
import { useBrand } from '@ib/ui/theme/BrandContext'

interface BrandCardProps {
  /** Texto do produto no cartão. */
  label?: string
  /** Últimos dígitos exibidos. */
  lastDigits?: string
  className?: string
}

/**
 * Cartão de débito/crédito da marca, desenhado em código.
 * Usa o degradê e o logo (versão negativa) da marca atual, então muda junto com ela.
 * Chip e símbolo de aproximação são genéricos (sem bandeira real).
 */
export function BrandCard({ label = 'Débito', lastDigits = '4321', className }: BrandCardProps) {
  const { brand } = useBrand()
  const id = useId()
  const bg = `${id}-bg`
  const chip = `${id}-chip`
  const logo = brand.logo.negative ?? brand.logo.default

  return (
    <svg
      viewBox="0 0 856 540"
      role="img"
      aria-label={`Cartão ${label}${brand.name.trim() ? ` ${brand.name}` : ''}`}
      className={`drop-shadow-xl ${className ?? ''}`}
    >
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ib-brand-gradient-from)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ib-brand-gradient-to)' }} />
        </linearGradient>
        <linearGradient id={chip} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ib-card-chip-from)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ib-card-chip-to)' }} />
        </linearGradient>
      </defs>

      <rect width="856" height="540" rx="40" fill={`url(#${bg})`} />
      <circle cx="760" cy="520" r="300" className="fill-brand-primary" opacity="0.25" />
      <circle cx="820" cy="-40" r="220" className="fill-card-ink" opacity="0.06" />

      {logo ? (
        <image
          href={logo}
          x="436"
          y="48"
          width="372"
          height="110"
          preserveAspectRatio="xMaxYMid meet"
        />
      ) : (
        <g className="fill-card-ink stroke-card-ink" opacity="0.8">
          <rect
            x="456"
            y="64"
            width="352"
            height="76"
            rx="14"
            fill="none"
            strokeWidth="3"
            strokeDasharray="12 8"
          />
          <text x="632" y="114" textAnchor="middle" fontSize="30" stroke="none">
            Logo do seu banco
          </text>
        </g>
      )}

      <rect x="72" y="210" width="112" height="86" rx="14" fill={`url(#${chip})`} />
      <path
        d="M72 253H184M128 210V296M100 210V232M156 210V232M100 274V296M156 274V296"
        className="stroke-brand-gradient-to"
        strokeWidth="3"
        opacity="0.45"
        fill="none"
      />
      <g className="stroke-card-ink" strokeWidth="8" strokeLinecap="round" fill="none">
        <path d="M222 228C236 244 236 262 222 278" />
        <path d="M244 214C266 238 266 268 244 292" />
        <path d="M266 200C296 232 296 274 266 306" />
      </g>

      <text x="72" y="420" className="fill-card-ink font-base" fontSize="40" letterSpacing="6">
        •••• •••• •••• {lastDigits}
      </text>
      <text x="72" y="480" className="fill-card-ink font-brand" fontSize="30" fontWeight="500">
        {label}
      </text>
    </svg>
  )
}
