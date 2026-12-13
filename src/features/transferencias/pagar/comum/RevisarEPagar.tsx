import { addDays, format, isValid, parseISO, startOfDay } from 'date-fns'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/actions/Button'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from '@/components/data/DateField'
import { formatDate } from '@/components/data/dates'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import type { DocumentoPagamento, EntradaPagamento } from '@/servicos/contratos/pagamentos'
import { comprovanteTransferenciaPath } from '../../comum/rotas'
import { useConfirmarPagamento } from './useConfirmarPagamento'

interface RevisarEPagarProps {
  conta: string
  documento: DocumentoPagamento
  origem: EntradaPagamento['origem']
  /** Volta para a entrada do código ou do formulário, para corrigir. */
  onVoltar: () => void
  /** Chamado depois de um pagamento registrado ou enviado para aprovação. */
  onConcluir?: () => void
}

const rotuloTipo = { boleto: 'Boleto', convenio: 'Convênio', darf: 'DARF' } as const
const dia = (data: Date) => format(data, 'yyyy-MM-dd')

/**
 * Confere o documento lido, deixa escolher entre pagar hoje e agendar até o vencimento,
 * pede o token e mostra o resultado. Usado pelas duas abas de Pagar (boleto e contas/tributos).
 */
export function RevisarEPagar({
  conta,
  documento,
  origem,
  onVoltar,
  onConcluir,
}: RevisarEPagarProps) {
  const confirmacao = useConfirmarPagamento()
  const [id] = useState(() => crypto.randomUUID())
  const [agendar, setAgendar] = useState(false)
  const [amanha] = useState(() => addDays(startOfDay(new Date()), 1))
  const vencimento = parseISO(documento.vencimento)
  const [data, setData] = useState<Date | undefined>(undefined)
  const [erroData, setErroData] = useState<string>()
  const [resultado, setResultado] = useState<Awaited<ReturnType<typeof confirmacao.confirmar>>>()
  const podeAgendar = !documento.vencido && vencimento >= amanha
  const modos = [
    { value: 'hoje', label: 'Pagar hoje', description: 'O valor sai da conta agora.' },
    {
      value: 'agendar',
      label: 'Agendar',
      description: podeAgendar
        ? `Escolha uma data até o vencimento, ${formatDate(vencimento)}.`
        : undefined,
      disabled: !podeAgendar,
    },
  ]

  async function confirmar() {
    if (agendar && (!data || !isValid(data) || data < amanha || data > vencimento)) {
      setErroData(`Escolha uma data entre ${formatDate(amanha)} e ${formatDate(vencimento)}.`)
      return
    }
    setErroData(undefined)
    const retorno = await confirmacao.confirmar({
      conta,
      id,
      origem,
      data: dia(agendar && data ? data : new Date()),
      agendada: agendar,
    })
    if (retorno) {
      setResultado(retorno)
      onConcluir?.()
    }
  }

  if (resultado?.tipo === 'aprovacao') {
    return (
      <Alert tone="info" title="Enviado para aprovação">
        O pagamento passa de R$ 50.000,00 ou do seu limite. Acompanhe a solicitação em Aprovações.
      </Alert>
    )
  }
  if (resultado?.tipo === 'registrada') {
    const agendado = resultado.lancamento.status === 'futuro'
    return (
      <section className="flex max-w-3xl flex-col gap-4 rounded-lg bg-surface p-6 shadow-card">
        <Alert tone="sucesso" title={agendado ? 'Pagamento agendado' : 'Pagamento realizado'}>
          <Money value={Math.abs(resultado.lancamento.valor)} />
        </Alert>
        <Link
          to={comprovanteTransferenciaPath(resultado.lancamento.id)}
          className="inline-flex w-fit items-center gap-2 rounded-sm text-label text-brand-primary underline focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          Ver comprovante <ArrowRight aria-hidden className="size-4" />
        </Link>
      </section>
    )
  }

  const linhas: [string, React.ReactNode][] = [
    [rotuloTipo[documento.tipo], documento.beneficiario],
    ['Documento do beneficiário', documento.documento],
    ...(documento.categoria ? ([['Categoria', documento.categoria]] as [string, string][]) : []),
    ['Vencimento', formatDate(parseISO(documento.vencimento))],
    ['Valor', <Money key="valor" value={documento.valor} />],
    ...(documento.vencido
      ? ([
          ['Multa', <Money key="multa" value={documento.multa} />],
          ['Juros', <Money key="juros" value={documento.juros} />],
        ] as [string, React.ReactNode][])
      : []),
    ['Total a pagar', <Money key="total" value={documento.total} />],
  ]

  return (
    <section
      aria-label="Revisão do pagamento"
      className="flex max-w-3xl flex-col gap-6 rounded-lg bg-surface p-6 shadow-card"
    >
      {documento.vencido && (
        <Alert tone="atencao" title={`Vencido há ${documento.diasAtraso} dia(s)`}>
          Multa e juros já estão no total. Só dá para pagar hoje.
        </Alert>
      )}
      <dl className="grid gap-3 sm:grid-cols-2">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex flex-col gap-1">
            <dt className="text-label text-content-secondary">{rotulo}</dt>
            <dd className="text-body text-content">{valor}</dd>
          </div>
        ))}
      </dl>
      <RadioGroup
        label="Quando pagar?"
        value={agendar ? 'agendar' : 'hoje'}
        onValueChange={(modo) => {
          setAgendar(modo === 'agendar')
          setErroData(undefined)
        }}
        options={modos}
      />
      {!podeAgendar && !documento.vencido && (
        <p className="text-detail text-content-secondary">Vence hoje: só dá para pagar hoje.</p>
      )}
      {agendar && (
        <DateField
          label="Data do pagamento"
          value={data}
          min={amanha}
          max={vencimento}
          onChange={(valor) => {
            setData(valor)
            setErroData(undefined)
          }}
          error={erroData}
        />
      )}
      {confirmacao.erro && (
        <Alert tone="erro" title="Não foi possível concluir o pagamento">
          {confirmacao.erro.mensagem}
        </Alert>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          icon={ArrowLeft}
          variant="secondary"
          disabled={confirmacao.executando}
          onClick={onVoltar}
        >
          Voltar e corrigir
        </Button>
        <Button loading={confirmacao.executando} onClick={() => void confirmar()}>
          Confirmar pagamento
        </Button>
      </div>
      {confirmacao.dialogo}
    </section>
  )
}
