import { desenharBarras } from './codigoBarras'

interface CodigoBarrasEmissaoProps {
  codigo: string
}

export function CodigoBarrasEmissao({ codigo }: CodigoBarrasEmissaoProps) {
  const { barras, largura } = desenharBarras(codigo)
  return (
    <svg
      role="img"
      aria-label="Código de barras do boleto"
      viewBox={`0 0 ${largura} 48`}
      shapeRendering="crispEdges"
      className="h-auto w-full max-w-md rounded-md bg-light text-content-on-light"
    >
      {barras.map(({ x, largura: width }) => (
        <rect key={x} x={x} width={width} y={4} height={40} fill="currentColor" />
      ))}
    </svg>
  )
}
