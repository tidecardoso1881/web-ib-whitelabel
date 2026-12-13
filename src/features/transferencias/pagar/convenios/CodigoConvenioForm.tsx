import { ArrowRight } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { TextField } from '@/components/fields/TextField'
import { servicos } from '@/servicos'
import type { DocumentoPagamento, EntradaPagamento } from '@/servicos/contratos/pagamentos'
import { useConsulta, useMutacao } from '@/servicos/react'
import { somenteDigitos } from '../comum/codigoPagamento'
import { mascararConvenio, validarConvenio } from './codigos'

interface CodigoConvenioFormProps {
  conta: string
  onRevisar: (revisao: {
    documento: DocumentoPagamento
    origem: EntradaPagamento['origem']
  }) => void
}

export function CodigoConvenioForm({ conta, onRevisar }: CodigoConvenioFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const focarCampo = () => formRef.current?.querySelector<HTMLElement>('input')?.focus()
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState<string>()
  const [exemplosAbertos, setExemplosAbertos] = useState(false)
  const consultar = useMutacao(servicos.pagamentos.consultarCodigo)
  const exemplos = useConsulta(
    exemplosAbertos ? ['pagamentos', `exemplos:${conta}:convenio`] : null,
    () => servicos.pagamentos.exemplos({ conta, tipo: 'convenio' }),
    [conta, exemplosAbertos],
  )

  const continuar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const problema = validarConvenio(codigo)
    setErro(problema)
    if (problema) {
      focarCampo()
      return
    }
    const digitos = somenteDigitos(codigo)
    try {
      const documento = await consultar.executar({ conta, codigo: digitos })
      onRevisar({ documento, origem: { tipo: 'codigo', codigo: digitos } })
    } catch {
      // A mutação guarda o erro e ele aparece abaixo.
    }
  }

  return (
    <form
      noValidate
      ref={formRef}
      onSubmit={(event) => void continuar(event)}
      className="flex max-w-3xl min-w-0 flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
    >
      <TextField
        label="Código de barras do convênio"
        value={codigo}
        inputMode="numeric"
        autoComplete="off"
        placeholder="000000000000 000000000000 000000000000 000000000000"
        hint="48 números, começando com 8, impressos na conta ou no tributo."
        error={erro}
        onChange={(event) => {
          setCodigo(mascararConvenio(event.target.value))
          setErro(undefined)
        }}
        onBlur={() => setErro(codigo ? validarConvenio(codigo) : undefined)}
      />
      <div className="flex flex-wrap gap-3">
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={exemplosAbertos}
          onClick={() => setExemplosAbertos((aberto) => !aberto)}
        >
          Usar convênio de exemplo
        </Button>
      </div>
      {exemplosAbertos && (
        <div className="flex flex-col gap-2">
          {exemplos.carregando && <p className="text-detail text-content-secondary">Carregando…</p>}
          {exemplos.erro && <Alert tone="erro" title="Não foi possível carregar os exemplos" />}
          <ul className="flex flex-col gap-2" aria-label="Convênios de exemplo">
            {(exemplos.dados ?? []).map((exemplo) => (
              <li key={exemplo.codigo}>
                <Button
                  variant="secondary"
                  size="sm"
                  className="max-w-full text-left whitespace-normal"
                  onClick={() => {
                    setCodigo(mascararConvenio(exemplo.codigo))
                    setErro(undefined)
                    setExemplosAbertos(false)
                    focarCampo()
                  }}
                >
                  <RotuloExemplo rotulo={exemplo.rotulo} />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {consultar.erro && (
        <Alert tone="erro" title="Não foi possível ler o código">
          {consultar.erro.mensagem}
        </Alert>
      )}
      <div>
        <Button type="submit" iconEnd={ArrowRight} loading={consultar.executando}>
          Continuar
        </Button>
      </div>
    </form>
  )
}

/** Mostra o valor do rótulo ("... · R$ 1.126,40") com `Money`, para "Ocultar valores" valer aqui. */
function RotuloExemplo({ rotulo }: { rotulo: string }) {
  const partes = /^(.*) · R\$ ([\d.]+,\d{2})$/.exec(rotulo)
  if (!partes) return rotulo
  const valor = Number(partes[2].replaceAll('.', '').replace(',', '.'))
  return (
    <>
      {partes[1]} · <Money value={valor} />
    </>
  )
}
