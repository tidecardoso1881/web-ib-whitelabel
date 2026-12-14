import { ArrowRight, ScanBarcode } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/actions/Button'
import { TextField } from '@/components/fields/TextField'
import { useRecurso } from '@/config/useRecurso'
import { formatarLinhaDigitavel } from '@/features/cobranca/comum/linhaDigitavel'
import { servicos } from '@/servicos'
import type { DocumentoPagamento } from '@/servicos/contratos/pagamentos'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import { transferenciasPath } from '../../comum/rotas'
import { somenteDigitos } from '../comum/codigoPagamento'
import { RevisarEPagar } from '../comum/RevisarEPagar'
import { RotuloExemplo } from '../comum/RotuloExemplo'

const LIMITE_DIGITOS = 48
const ERRO_CONVENIO = 'Este código é de conta ou tributo: use a aba Contas e tributos'
const mascarar = (texto: string) =>
  formatarLinhaDigitavel(somenteDigitos(texto).slice(0, LIMITE_DIGITOS))

/** Aba "Boleto" de Pagar (H7.4): lê a linha digitável, mostra o boleto e leva ao pagamento. */
export function BoletoPagamento() {
  const conta = useSession()?.accountId
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string>()
  const [ehConvenio, setEhConvenio] = useState(false)
  const conveniosLiberados = useRecurso('pagar.convenios').liberado
  const [documento, setDocumento] = useState<DocumentoPagamento>()
  const [exemplosAbertos, setExemplosAbertos] = useState(false)
  const [voltou, setVoltou] = useState(false)
  const formulario = useRef<HTMLFormElement>(null)
  const sequencia = useRef(0)
  const consulta = useMutacao(servicos.pagamentos.consultarCodigo)
  const exemplos = useConsulta(
    conta ? 'pagamentos' : null,
    () => servicos.pagamentos.exemplos({ conta: conta ?? '', tipo: 'boleto' }),
    [conta],
  )

  async function ler(valor: string) {
    const codigo = somenteDigitos(valor)
    if (!conta) return
    if (!codigo) {
      setErro('Informe a linha digitável ou o código de barras do boleto.')
      return
    }
    const atual = ++sequencia.current
    try {
      const lido = await consulta.executar({ conta, codigo })
      if (atual !== sequencia.current) return
      // Conta e tributo têm a sua aba (e o seu recurso): aqui só boleto.
      if (lido.tipo !== 'boleto') {
        setEhConvenio(true)
        setErro(ERRO_CONVENIO)
        return
      }
      setEhConvenio(false)
      setErro(undefined)
      setDocumento(lido)
    } catch (causa) {
      if (atual !== sequencia.current) return
      setEhConvenio(false)
      setErro(causa instanceof Error ? causa.message : 'Confira a linha digitável do boleto.')
    }
  }

  function aoSair(evento: React.FocusEvent<HTMLInputElement>) {
    const destino = evento.relatedTarget
    if (destino instanceof Node && formulario.current?.contains(destino)) return
    if (somenteDigitos(texto)) void ler(texto)
  }

  function escolherExemplo(codigo: string) {
    const formatado = mascarar(codigo)
    setTexto(formatado)
    setExemplosAbertos(false)
    void ler(formatado)
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    void ler(texto)
  }

  if (!conta) return null
  if (documento) {
    return (
      <RevisarEPagar
        conta={conta}
        documento={documento}
        origem={{ tipo: 'codigo', codigo: somenteDigitos(documento.linha || texto) }}
        onVoltar={() => {
          sequencia.current++
          setDocumento(undefined)
          setVoltou(true)
        }}
      />
    )
  }

  return (
    <form
      ref={formulario}
      onSubmit={enviar}
      noValidate
      aria-label="Pagar boleto"
      className="flex max-w-3xl flex-col gap-6 rounded-lg bg-surface p-6 shadow-card"
    >
      <TextField
        label="Linha digitável ou código de barras"
        hint="Digite ou cole os 47 números do boleto. Espaços e pontos são aceitos."
        inputMode="numeric"
        autoComplete="off"
        autoFocus={voltou}
        value={texto}
        error={erro}
        onChange={(e) => {
          // Uma leitura antiga ainda em andamento não pode devolver erro para o que está sendo digitado.
          sequencia.current += 1
          setTexto(mascarar(e.target.value))
          setErro(undefined)
          setEhConvenio(false)
        }}
        onBlur={aoSair}
      />
      {ehConvenio && conveniosLiberados && (
        <Link
          to={`${transferenciasPath}/pagar/convenios`}
          className="inline-flex w-fit items-center gap-2 rounded-sm text-label text-brand-primary underline focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          Ir para Contas e tributos <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" iconEnd={ArrowRight} loading={consulta.executando}>
          Continuar
        </Button>
        <Button
          type="button"
          variant="secondary"
          icon={ScanBarcode}
          aria-expanded={exemplosAbertos}
          onClick={() => setExemplosAbertos((aberto) => !aberto)}
        >
          Usar boleto de exemplo
        </Button>
      </div>
      {exemplosAbertos && (
        <ul aria-label="Boletos de exemplo" className="flex flex-col gap-2">
          {(exemplos.dados ?? []).map((exemplo) => (
            <li key={exemplo.codigo}>
              <Button type="button" variant="ghost" onClick={() => escolherExemplo(exemplo.codigo)}>
                <RotuloExemplo rotulo={exemplo.rotulo} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
