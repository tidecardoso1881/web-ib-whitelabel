import { Checkbox } from '@/components/controls/Checkbox'
import { Money } from '@/components/data/Money'
import type { RecebivelCredito, SimulacaoCredito } from '@/servicos/contratos/credito'
import { valorLiquidoAntecipacao } from '../comum/calculoCredito'

interface RecebiveisContratacaoProps {
  simulacao: SimulacaoCredito
  itens: RecebivelCredito[]
  marcados: string[]
  totalSelecionado: number
  onSelecionar: (item: RecebivelCredito, marcado: boolean) => void
}

const dataLocal = (data: string) => new Date(`${data}T12:00:00`).toLocaleDateString('pt-BR')

export function RecebiveisContratacao({
  simulacao,
  itens,
  marcados,
  totalSelecionado,
  onSelecionar,
}: RecebiveisContratacaoProps) {
  return (
    <fieldset className="border-line flex min-w-0 flex-col gap-4 border-t pt-4">
      <legend className="pr-2 text-body font-bold text-content">Recebíveis para antecipar</legend>
      <ul className="grid gap-3">
        {itens.map((item) => (
          <li key={item.id} className="border-line rounded-md border px-3 py-2">
            <Checkbox
              label={item.descricao}
              checked={marcados.includes(item.id)}
              onCheckedChange={(marcado) => onSelecionar(item, marcado)}
              description={
                <>
                  <Money value={item.valor} /> · Vence em {dataLocal(item.vencimento)}
                </>
              }
            />
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-2 gap-4 rounded-md bg-surface-raised p-3 text-body">
        <div>
          <dt className="text-detail text-content-secondary">Total selecionado</dt>
          <dd className="font-bold text-content">
            <Money value={totalSelecionado} />
          </dd>
        </div>
        <div>
          <dt className="text-detail text-content-secondary">Valor líquido</dt>
          <dd className="font-bold text-content">
            {totalSelecionado >= simulacao.valor ? (
              <Money value={valorLiquidoAntecipacao(simulacao.valor, simulacao.iof)} />
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>
      {totalSelecionado < simulacao.valor && (
        <p className="text-detail text-content-secondary">
          Selecione recebíveis que cubram o valor solicitado.
        </p>
      )}
    </fieldset>
  )
}
