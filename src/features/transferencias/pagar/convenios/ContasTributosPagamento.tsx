import { useEffect, useRef, useState } from 'react'
import { RadioGroup } from '@/components/controls/RadioGroup'
import type { DocumentoPagamento, EntradaPagamento } from '@/servicos/contratos/pagamentos'
import { useSession } from '@/servicos/react'
import { RevisarEPagar } from '../comum/RevisarEPagar'
import { CodigoConvenioForm } from './CodigoConvenioForm'
import { DarfForm } from './DarfForm'

type Modo = 'codigo' | 'darf'

interface Revisao {
  documento: DocumentoPagamento
  origem: EntradaPagamento['origem']
}

const modos = [
  {
    value: 'codigo',
    label: 'Pagar com código de barras',
    description: 'Contas de consumo e tributos com código de 48 números.',
  },
  {
    value: 'darf',
    label: 'Preencher DARF',
    description: 'Para o DARF sem código de barras.',
  },
]

/** Aba "Contas e tributos" de Pagar (H7.5): convênio por código de barras ou DARF preenchido. */
export function ContasTributosPagamento() {
  const conta = useSession()?.accountId ?? ''
  const [modo, setModo] = useState<Modo>('codigo')
  const [revisao, setRevisao] = useState<Revisao>()
  const revisaoRef = useRef<HTMLDivElement>(null)
  const formularioRef = useRef<HTMLDivElement>(null)
  const voltou = useRef(false)

  useEffect(() => {
    if (revisao) revisaoRef.current?.focus()
    else if (voltou.current) {
      voltou.current = false
      formularioRef.current?.querySelector<HTMLElement>('input')?.focus()
    }
  }, [revisao])

  if (!conta) return null

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {revisao && (
        <div ref={revisaoRef} tabIndex={-1} className="outline-none">
          <RevisarEPagar
            conta={conta}
            documento={revisao.documento}
            origem={revisao.origem}
            onVoltar={() => {
              voltou.current = true
              setRevisao(undefined)
            }}
          />
        </div>
      )}
      <div hidden={!!revisao} ref={formularioRef} className="flex min-w-0 flex-col gap-6">
        <RadioGroup
          label="Como você quer pagar?"
          value={modo}
          onValueChange={(valor) => setModo(valor as Modo)}
          options={modos}
        />
        {modo === 'codigo' ? (
          <CodigoConvenioForm conta={conta} onRevisar={setRevisao} />
        ) : (
          <DarfForm conta={conta} onRevisar={setRevisao} />
        )}
      </div>
    </div>
  )
}
