import { Money } from '@/components/data/Money'
import type { Boleto } from '@/servicos/contratos/cobranca'
import { dataBoleto } from './regrasBoleto'
import { StatusBoleto } from './StatusBoleto'

interface BoletoResumoProps {
  boleto: Boleto
}

export function BoletoResumo({ boleto }: BoletoResumoProps) {
  return (
    <dl className="grid grid-cols-2 gap-4 text-detail">
      <div>
        <dt className="text-content-muted">Pagador</dt>
        <dd>{boleto.pagador.nome}</dd>
      </div>
      <div>
        <dt className="text-content-muted">Cedente</dt>
        <dd>{boleto.cedente.nome}</dd>
      </div>
      <div>
        <dt className="text-content-muted">Nosso número</dt>
        <dd>{boleto.nossoNumero}</dd>
      </div>
      <div>
        <dt className="text-content-muted">Vencimento</dt>
        <dd>{dataBoleto(boleto.vencimento)}</dd>
      </div>
      <div>
        <dt className="text-content-muted">Valor</dt>
        <dd>
          <Money value={boleto.valor} />
        </dd>
      </div>
      <div>
        <dt className="text-content-muted">Status</dt>
        <dd>
          <StatusBoleto status={boleto.status} />
        </dd>
      </div>
    </dl>
  )
}
