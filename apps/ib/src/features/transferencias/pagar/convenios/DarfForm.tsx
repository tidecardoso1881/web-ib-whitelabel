import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Alert } from '@/components/feedback/Alert'
import { TextField } from '@/components/fields/TextField'
import { isValidCnpj, maskCnpj } from '@/features/pix/lib/chave'
import { maskValor, parseValor } from '@/features/pix/pagar/pagar'
import { servicos } from '@/servicos'
import type { DocumentoPagamento, EntradaPagamento } from '@/servicos/contratos/pagamentos'
import { useMutacao } from '@/servicos/react'
import { somenteDigitos } from '../comum/codigoPagamento'
import { periodoIso } from './codigos'

interface Erros {
  receita?: string
  periodo?: string
  cnpj?: string
  valor?: string
}

/** mm/aaaa */
const maskPeriodo = (texto: string) =>
  somenteDigitos(texto)
    .slice(0, 6)
    .replace(/^(\d{2})(\d)/, '$1/$2')

interface DarfFormProps {
  conta: string
  onRevisar: (revisao: {
    documento: DocumentoPagamento
    origem: EntradaPagamento['origem']
  }) => void
}

export function DarfForm({ conta, onRevisar }: DarfFormProps) {
  const [receita, setReceita] = useState('')
  const [periodo, setPeriodo] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [valor, setValor] = useState('')
  const [erros, setErros] = useState<Erros>({})
  const [tentativas, setTentativas] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)
  const calcular = useMutacao(servicos.pagamentos.calcularDarf)

  useEffect(() => {
    if (tentativas > 0) {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
  }, [tentativas])

  const erroReceita = () =>
    /^\d{4}$/.test(receita) ? undefined : 'Informe o código da receita com 4 números.'
  const erroPeriodo = () =>
    periodoIso(periodo) ? undefined : 'Informe o período de apuração no formato mm/aaaa.'
  const erroCnpj = () => (isValidCnpj(cnpj) ? undefined : 'Confira o CNPJ.')
  const erroValor = () =>
    parseValor(valor) > 0 ? undefined : 'Informe um valor principal maior que zero.'

  const continuar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const novos: Erros = {
      receita: erroReceita(),
      periodo: erroPeriodo(),
      cnpj: erroCnpj(),
      valor: erroValor(),
    }
    setErros(novos)
    if (Object.values(novos).some(Boolean)) {
      setTentativas((n) => n + 1)
      return
    }
    const darf = {
      receita,
      periodo: periodoIso(periodo) ?? '',
      cnpj,
      principal: parseValor(valor),
    }
    try {
      const documento = await calcular.executar({ conta, darf })
      onRevisar({ documento, origem: { tipo: 'darf', darf } })
    } catch {
      // A mutação guarda o erro e ele aparece abaixo.
    }
  }

  const limpar = (campo: keyof Erros) => setErros((atuais) => ({ ...atuais, [campo]: undefined }))
  const validar = (campo: keyof Erros, preenchido: boolean, erro: string | undefined) =>
    setErros((atuais) => ({ ...atuais, [campo]: preenchido ? erro : undefined }))

  return (
    <form
      noValidate
      ref={formRef}
      onSubmit={(event) => void continuar(event)}
      className="flex max-w-3xl min-w-0 flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextField
          label="Código da receita"
          value={receita}
          inputMode="numeric"
          autoComplete="off"
          placeholder="0000"
          hint="4 números, como 6106."
          error={erros.receita}
          onChange={(event) => {
            setReceita(somenteDigitos(event.target.value).slice(0, 4))
            limpar('receita')
          }}
          onBlur={() => validar('receita', !!receita, erroReceita())}
        />
        <TextField
          label="Período de apuração"
          value={periodo}
          inputMode="numeric"
          autoComplete="off"
          placeholder="mm/aaaa"
          hint="Mês e ano a que o tributo se refere."
          error={erros.periodo}
          onChange={(event) => {
            setPeriodo(maskPeriodo(event.target.value))
            limpar('periodo')
          }}
          onBlur={() => validar('periodo', !!periodo, erroPeriodo())}
        />
        <TextField
          label="CNPJ"
          value={cnpj}
          inputMode="numeric"
          autoComplete="off"
          placeholder="00.000.000/0000-00"
          error={erros.cnpj}
          onChange={(event) => {
            setCnpj(maskCnpj(event.target.value))
            limpar('cnpj')
          }}
          onBlur={() => validar('cnpj', !!cnpj, erroCnpj())}
        />
        <TextField
          label="Valor principal"
          value={valor}
          inputMode="numeric"
          prefix="R$"
          placeholder="0,00"
          hint="Multa e juros entram na próxima etapa, se houver atraso."
          error={erros.valor}
          onChange={(event) => {
            setValor(maskValor(event.target.value))
            limpar('valor')
          }}
        />
      </div>
      {calcular.erro && (
        <Alert tone="erro" title="Não foi possível calcular o DARF">
          {calcular.erro.mensagem}
        </Alert>
      )}
      <div>
        <Button type="submit" iconEnd={ArrowRight} loading={calcular.executando}>
          Continuar
        </Button>
      </div>
    </form>
  )
}
