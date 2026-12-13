import { differenceInCalendarDays, parseISO } from 'date-fns'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { DateField } from '@/components/data/DateField'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { BoletoResumo } from '@/features/cobranca/comum/BoletoResumo'
import { dataBoleto, dataIso, diaUtil } from '@/features/cobranca/comum/regrasBoleto'
import { boletoPath, cobrancaPath, gestaoPath } from '@/features/cobranca/comum/rotasCobranca'
import { maskValor, parseValor } from '@/features/pix/pagar/pagar'
import { servicos } from '@/servicos'
import { schemasCobranca } from '@/servicos/contratos/cobranca'
import type {
  AcaoBoleto,
  Boleto,
  Cedente,
  ResultadoAcaoBoleto,
} from '@/servicos/contratos/cobranca'
import { identificadorSchema } from '@/servicos/contratos/comum'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'

const instrucoes = [
  { value: 'protestar', label: 'Protestar' },
  { value: 'negativar', label: 'Negativar' },
  { value: 'abater', label: 'Conceder abatimento' },
  { value: 'prorrogar', label: 'Alterar vencimento' },
]

const linkClass =
  'text-label text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus'
const boletoAberto = ({ status }: Boleto) => status !== 'pago' && status !== 'cancelado'

interface FormularioInstrucaoProps {
  boletos: Boleto[]
  cedentes: Cedente[]
  trocarCedente: boolean
  conta: string
  usuario: string
}

function FormularioInstrucao({
  boletos,
  cedentes,
  trocarCedente,
  conta,
  usuario,
}: FormularioInstrucaoProps) {
  const [tipo, setTipo] = useState(trocarCedente ? 'trocar-cedente' : '')
  const [cedenteId, setCedenteId] = useState('')
  const [valor, setValor] = useState('')
  const [vencimento, setVencimento] = useState<Date>()
  const [erro, setErro] = useState('')
  const [hoje] = useState(() => new Date())
  const [confirmacao, setConfirmacao] = useState<{ acao: AcaoBoleto; id: string }>()
  const [resultado, setResultado] = useState<ResultadoAcaoBoleto>()
  const formulario = useRef<HTMLFormElement>(null)
  const mutacao = useMutacao(servicos.cobranca.acaoEmLote)
  const primeiro = boletos[0]
  const disponivel =
    boletos.every(boletoAberto) && (trocarCedente || primeiro.vencimento < dataIso(hoje))
  const protestoDisponivel =
    primeiro.status === 'vencido' &&
    differenceInCalendarDays(hoje, parseISO(primeiro.vencimento)) >= 5
  const opcoes = instrucoes.map((item) => ({
    ...item,
    disabled:
      item.value === 'protestar'
        ? !protestoDisponivel
        : item.value === 'negativar' && primeiro.status === 'negativado',
  }))
  const titulo = trocarCedente ? 'Trocar cedente' : 'Instruções de cobrança'
  const rotulo = opcoes.find((opcao) => opcao.value === tipo)?.label ?? titulo
  const cedenteNovo = cedentes.find((cedente) => cedente.id === cedenteId)
  const mostrarResultado =
    resultado &&
    (resultado.aprovacaoId
      ? 'Instrução enviada para Aprovações'
      : trocarCedente
        ? resultado.alterados === 1
          ? 'Cedente alterado em 1 boleto'
          : `Cedente alterado em ${resultado.alterados} boletos`
        : 'Instrução aplicada')

  function revisar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const novaData = vencimento ? dataIso(vencimento) : ''
    const abatimento = parseValor(valor)
    let mensagem = ''
    if (!tipo) mensagem = 'Escolha uma instrução.'
    if (trocarCedente && !cedenteNovo) mensagem = 'Escolha o novo cedente.'
    if (
      tipo === 'abater' &&
      (!Number.isFinite(abatimento) ||
        abatimento < 1 ||
        Math.round((primeiro.valor - abatimento) * 100) < 100)
    ) {
      mensagem = 'Informe um abatimento de pelo menos R$ 1,00 e deixe R$ 1,00 em aberto.'
    }
    if (
      tipo === 'prorrogar' &&
      (!novaData || !diaUtil(novaData) || novaData < dataIso() || novaData <= primeiro.vencimento)
    ) {
      mensagem = 'Escolha um dia útil após o vencimento atual e a partir de hoje.'
    }
    const pedido = schemasCobranca.acaoSchema.safeParse({
      tipo,
      cedenteId,
      valor: abatimento,
      vencimento: novaData,
    })
    if (mensagem || !pedido.success) {
      setErro(mensagem || 'Confira os dados da instrução.')
      const form = formulario.current
      requestAnimationFrame(() =>
        form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }
    setErro('')
    setConfirmacao({ acao: pedido.data, id: crypto.randomUUID() })
  }

  async function confirmar() {
    if (!confirmacao || mutacao.executando) return
    try {
      const retorno = await mutacao.executar({
        conta,
        ids: boletos.map((boleto) => boleto.id),
        acao: confirmacao.acao,
        instrucao: { usuario, solicitacaoId: confirmacao.id },
      })
      setResultado(retorno)
      setConfirmacao(undefined)
    } catch {
      // A mensagem da mutação mantém a confirmação aberta para nova tentativa.
    }
  }

  if (!resultado && !disponivel) {
    return (
      <EmptyState title="Boletos indisponíveis para esta ação">
        {trocarCedente ? 'Selecione boletos em aberto.' : 'Escolha um boleto vencido em aberto.'}
      </EmptyState>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-6 rounded-lg bg-surface p-5 shadow-card">
      <ul aria-label="Boletos selecionados" className="grid gap-4 xl:grid-cols-2">
        {(resultado?.boletos ?? boletos).map((boleto) => (
          <li
            key={boleto.id}
            className="min-w-0 rounded-md border border-line-subtle p-4 wrap-anywhere"
          >
            <BoletoResumo boleto={boleto} />
          </li>
        ))}
      </ul>
      {mostrarResultado ? (
        <Alert tone="sucesso" title={mostrarResultado} />
      ) : (
        <form ref={formulario} onSubmit={revisar} className="flex max-w-xl flex-col gap-4">
          {trocarCedente ? (
            <Select
              label="Novo cedente"
              value={cedenteId}
              onValueChange={(id) => {
                setCedenteId(id)
                setErro('')
              }}
              options={cedentes.map(({ id, nome }) => ({
                value: id,
                label: nome,
                disabled: boletos.every(({ cedente }) => cedente.id === id),
              }))}
              error={erro}
            />
          ) : (
            <Select
              label="Instrução"
              value={tipo}
              onValueChange={(valor) => {
                setTipo(valor)
                setErro('')
              }}
              options={opcoes}
              error={tipo !== 'abater' && tipo !== 'prorrogar' ? erro : undefined}
              hint={
                protestoDisponivel
                  ? undefined
                  : 'Protesto disponível após 5 dias de atraso em boletos vencidos.'
              }
            />
          )}
          {tipo === 'abater' && (
            <TextField
              label="Valor do abatimento"
              prefix="R$"
              inputMode="decimal"
              maxLength={15}
              value={valor}
              onChange={(event) => {
                setValor(maskValor(event.currentTarget.value))
                setErro('')
              }}
              error={erro}
            />
          )}
          {tipo === 'prorrogar' && (
            <DateField
              label="Novo vencimento"
              value={vencimento}
              onChange={(data) => {
                setVencimento(data)
                setErro('')
              }}
              min={hoje}
              error={erro}
            />
          )}
          <Button type="submit" className="self-start px-5">
            Revisar
          </Button>
        </form>
      )}
      <ConfirmDialog
        open={!!confirmacao}
        onOpenChange={(open) => {
          if (!open && !mutacao.executando) setConfirmacao(undefined)
        }}
        title={trocarCedente ? 'Confirmar troca de cedente' : `Confirmar instrução: ${rotulo}`}
        confirmLabel="Confirmar"
        onConfirm={() => void confirmar()}
        loading={mutacao.executando}
      >
        <p>
          {boletos.length === 1
            ? '1 boleto selecionado.'
            : `${boletos.length} boletos selecionados.`}
        </p>
        {confirmacao?.acao.tipo === 'trocar-cedente' && <p>Novo cedente: {cedenteNovo?.nome}</p>}
        {confirmacao?.acao.tipo === 'abater' && (
          <p>
            Abatimento de <Money value={confirmacao.acao.valor} />
          </p>
        )}
        {confirmacao?.acao.tipo === 'prorrogar' && (
          <p>Novo vencimento: {dataBoleto(confirmacao.acao.vencimento)}</p>
        )}
        {mutacao.erro && <Alert tone="erro" title={mutacao.erro.mensagem} />}
      </ConfirmDialog>
    </div>
  )
}

export function InstrucoesPage() {
  const [query] = useSearchParams()
  const selecao = query.get('boletos') ?? ''
  const trocarCedente = query.get('acao') === 'trocar-cedente'
  const ids = [...new Set(selecao.split(','))]
  const chave =
    ids.length <= 120 &&
    (trocarCedente || ids.length === 1) &&
    ids.every((id) => id === id.trim() && identificadorSchema.safeParse(id).success)
  const sessao = useSession()
  const conta = sessao?.accountId ?? ''
  const usuario = sessao?.userId ?? ''
  const consulta = useConsulta(
    chave && conta ? ['cobranca', conta] : null,
    () =>
      Promise.all([
        Promise.all(ids.map((id) => servicos.cobranca.obterBoleto({ conta, id }))),
        trocarCedente ? servicos.cobranca.listarCedentes({ conta }) : Promise.resolve([]),
      ]),
    [conta, selecao, trocarCedente],
  )
  const titulo = trocarCedente ? 'Trocar cedente' : 'Instruções de cobrança'
  const [boletos = [], cedentes = []] = consulta.dados ?? []

  return (
    <AreaLayout
      title={titulo}
      crumbs={[
        { label: 'Início', to: '/banco' },
        { label: 'Cobrança', to: cobrancaPath },
        { label: 'Gestão de boletos', to: gestaoPath },
        { label: titulo },
      ]}
    >
      <Link to={chave && !trocarCedente ? boletoPath(ids[0]) : gestaoPath} className={linkClass}>
        {chave && !trocarCedente ? 'Voltar para o boleto' : 'Voltar para gestão'}
      </Link>
      <ConsultaEstado
        {...consulta}
        vazio={!chave || !usuario}
        tituloVazio="Nenhum boleto selecionado"
        mensagemVazia="Selecione os boletos na gestão."
      >
        {boletos.length > 0 && (
          <FormularioInstrucao
            key={JSON.stringify([conta, selecao, trocarCedente])}
            conta={conta}
            usuario={usuario}
            boletos={boletos}
            cedentes={cedentes}
            trocarCedente={trocarCedente}
          />
        )}
      </ConsultaEstado>
    </AreaLayout>
  )
}
