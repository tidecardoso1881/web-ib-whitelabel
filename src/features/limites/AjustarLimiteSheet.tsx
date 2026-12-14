import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { TextField } from '@/components/fields/TextField'
import { DetailItem, Sheet } from '@/components/overlays/Sheet'
import type { PessoaLimiteId, TipoLimiteId } from '@/servicos/contratos/limites'
import { NOME_PESSOA } from './pessoas'
import { lerDinheiro, mascararDinheiro, textoDoValor } from './valor'

interface Props {
  tipo: TipoLimiteId
  pessoa: PessoaLimiteId
  /** Limite diurno de hoje. */
  atual: number
  /** Máximo do pacote para o tipo. */
  maximo: number
  onClose: () => void
  onConfirmar: (valor: number) => void
}

/** Painel com o novo valor do limite. A confirmação com token fica a cargo da tela. */
export function AjustarLimiteSheet({ tipo, pessoa, atual, maximo, onClose, onConfirmar }: Props) {
  const [texto, setTexto] = useState(textoDoValor(atual))
  const [tentou, setTentou] = useState(false)
  const valor = lerDinheiro(texto)
  const erro = tentou && valor <= 0 ? 'Informe um valor maior que zero.' : undefined
  const acima = valor > maximo

  return (
    <Sheet
      open
      onOpenChange={(aberto) => !aberto && onClose()}
      title={`Ajustar limite de ${tipo}`}
      description={`Informe o novo limite diurno de ${tipo} para ${NOME_PESSOA[pessoa].toLowerCase()}.`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              setTentou(true)
              if (valor > 0) onConfirmar(valor)
            }}
          >
            Continuar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <dl className="grid grid-cols-1 gap-4">
          <DetailItem label="Pessoa">{NOME_PESSOA[pessoa]}</DetailItem>
          <DetailItem label="Limite diurno atual">
            <Money value={atual} />
          </DetailItem>
          <DetailItem label="Máximo do pacote">
            <Money value={maximo} />
          </DetailItem>
        </dl>
        <TextField
          label="Novo limite diurno"
          prefix="R$"
          inputMode="numeric"
          autoComplete="off"
          value={texto}
          onChange={(e) => setTexto(mascararDinheiro(e.target.value))}
          error={erro}
          hint="O limite noturno acompanha: 20% do diurno."
        />
        {acima && (
          <Alert tone="info" title="Acima do máximo do pacote">
            O pedido vai para análise e o limite atual não muda até a resposta.
          </Alert>
        )}
      </div>
    </Sheet>
  )
}
