import { ArrowLeft, ChevronRight, Lock } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { Checkbox } from '@/components/controls/Checkbox'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from '@/components/data/DateField'
import { formatDate } from '@/components/data/dates'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { Combobox } from '@/components/fields/Combobox'
import { TextField } from '@/components/fields/TextField'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useRecurso } from '@/config/useRecurso'
import { maskValor, parseValor } from '@/features/pix/pagar/pagar'
import { servicos, type ErroServico } from '@/servicos'
import type { ContaBancaria } from '@/servicos/contratos/contas'
import type { Favorecido } from '@/servicos/contratos/favorecidos'
import type { ResultadoTransferencia } from '@/servicos/contratos/transferencias'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import { DestinoFields } from '../comum/DestinoFields'
import {
  BANCO_PROPRIO,
  bancosTransferencia,
  destinoVazio,
  nomeBanco,
  validarDestino,
  type Destino,
  type DestinoForm,
  type ErrosDestino,
} from '../comum/destino'
import { ResultadoTransferenciaCard } from '../comum/ResultadoTransferenciaCard'
import { transferenciaPath, transferenciasArea, transferenciasPath } from '../comum/rotas'
import { useConfirmarTransferencia } from '../comum/useConfirmarTransferencia'
import { diaIsoTed, erroDeAgendamento, horarioTed } from './dataTed'

const titulo = 'Transferir por TED'
const bancosTed = bancosTransferencia.filter((banco) => banco.value !== BANCO_PROPRIO)
const maxFinalidade = 140
const modos = [
  { value: 'hoje', label: 'Hoje', description: 'Em dias úteis, até as 17h de Brasília.' },
  { value: 'agendar', label: 'Agendar', description: 'Escolha uma data futura em dia útil.' },
]
const classeLink =
  'inline-flex w-fit items-center gap-2 rounded-sm text-label text-content underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus'

interface RevisaoTed {
  id: string
  destino: Destino
  valor: number
  data: string
  dataExibida: string
  finalidade: string
  agendada: boolean
}

interface ErrosTed {
  destino?: ErrosDestino
  valor?: string
  finalidade?: string
  data?: string
}

async function listarFavorecidosTed(conta: string) {
  const tamanho = 100
  const primeira = await servicos.favorecidos.listar({ conta, tamanho })
  const paginas = await Promise.all(
    Array.from({ length: Math.ceil(primeira.total / tamanho) - 1 }, (_, i) =>
      servicos.favorecidos.listar({ conta, tamanho, pagina: i + 2 }),
    ),
  )
  return [primeira, ...paginas]
    .flatMap(({ itens }) => itens)
    .filter((item) => item.banco !== BANCO_PROPRIO)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

export function TedPage() {
  const [params] = useSearchParams()
  const favorecidoId = params.get('favorecido')
  const conta = useSession()?.accountId ?? ''
  const origem = useConsulta(
    conta ? ['contas', conta] : null,
    () => servicos.contas.obter({ conta }),
    [conta],
  )
  const favorecidos = useConsulta(
    conta ? ['favorecidos', conta] : null,
    () => listarFavorecidosTed(conta),
    [conta],
  )
  const inicial = favorecidos.dados?.find((item) => item.id === favorecidoId)

  return (
    <AreaLayout
      title={titulo}
      subtitle="Envie dinheiro para uma conta em outro banco."
      crumbs={[{ label: 'Início', to: '/banco' }, transferenciasArea, { label: titulo }]}
    >
      <ConsultaEstado
        carregando={origem.carregando || (!!favorecidoId && favorecidos.carregando)}
        erro={origem.erro ?? (favorecidoId ? favorecidos.erro : null)}
        recarregar={() => {
          origem.recarregar()
          if (favorecidoId) favorecidos.recarregar()
        }}
        vazio={!origem.dados}
        tituloVazio="Selecione uma conta para transferir"
      >
        {origem.dados && (
          <TedFluxo
            key={`${origem.dados.id}:${favorecidoId ?? ''}`}
            origem={origem.dados}
            inicial={inicial}
            favorecidoNaoEncontrado={!!favorecidoId && !inicial}
            favorecidos={favorecidos}
          />
        )}
      </ConsultaEstado>
    </AreaLayout>
  )
}

interface TedFluxoProps {
  origem: ContaBancaria
  inicial?: Favorecido
  favorecidoNaoEncontrado: boolean
  favorecidos: {
    dados?: Favorecido[]
    carregando: boolean
    erro: ErroServico | null
    recarregar: () => void
  }
}

function TedFluxo({ origem, inicial, favorecidoNaoEncontrado, favorecidos }: TedFluxoProps) {
  const [mostrarFavor, setMostrarFavor] = useState(!!inicial)
  const [favId, setFavId] = useState(inicial?.id ?? '')
  const [destino, setDestino] = useState<DestinoForm>(inicial ?? destinoVazio)
  const [valor, setValor] = useState('')
  const [finalidade, setFinalidade] = useState('')
  const [agendar, setAgendar] = useState(false)
  const [data, setData] = useState<Date>()
  const [erros, setErros] = useState<ErrosTed>({})
  const [tentativas, setTentativas] = useState(0)
  const [revisao, setRevisao] = useState<RevisaoTed>()
  const [avisoAdiamento, setAvisoAdiamento] = useState(false)
  const [resultado, setResultado] = useState<ResultadoTransferencia>()
  const [salvo, setSalvo] = useState(false)
  const [relogio, setRelogio] = useState(() => new Date())
  const formRef = useRef<HTMLFormElement>(null)
  const tituloEtapa = useRef<HTMLHeadingElement>(null)
  const conclusaoRef = useRef<HTMLDivElement>(null)
  const confirmacao = useConfirmarTransferencia()
  const salvar = useMutacao(servicos.favorecidos.salvar)
  const { liberado: favorecidosLiberados } = useRecurso('transferencias.favorecidos')
  const { adiada, foraDoHorario, primeiraData } = horarioTed(relogio)

  useEffect(() => {
    const intervalo = window.setInterval(() => setRelogio(new Date()), 60_000)
    return () => window.clearInterval(intervalo)
  }, [])

  useEffect(() => {
    if (tentativas > 0)
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativas])

  useEffect(() => {
    if (resultado) conclusaoRef.current?.focus()
    else if (revisao) tituloEtapa.current?.focus()
  }, [revisao, resultado])

  const escolherFavorecido = (id: string) => {
    setFavId(id)
    const escolhido = favorecidos.dados?.find((item) => item.id === id)
    if (escolhido) {
      setDestino(escolhido)
      setErros((atuais) => ({ ...atuais, destino: undefined }))
    }
  }

  const continuar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const agora = new Date()
    const horario = horarioTed(agora)
    const novoDestino = validarDestino(destino)
    const valorOperacao = parseValor(valor)
    const novosErros: ErrosTed = {
      destino: novoDestino.erros,
      valor: valorOperacao > 0 ? undefined : 'Informe um valor maior que zero.',
      finalidade: finalidade.trim() ? undefined : 'Informe a finalidade da transferência.',
      data: agendar ? erroDeAgendamento(data, horario.hoje) : undefined,
    }
    setErros(novosErros)
    if (!novoDestino.dados || novosErros.valor || novosErros.finalidade || novosErros.data) {
      setTentativas((n) => n + 1)
      return
    }

    const programada = agendar ? data : horario.adiada ? horario.primeiraData : undefined
    setAvisoAdiamento(false)
    setRevisao({
      id: crypto.randomUUID(),
      destino: novoDestino.dados,
      valor: valorOperacao,
      finalidade: finalidade.trim(),
      data: programada ? diaIsoTed(programada) : agora.toISOString(),
      dataExibida: formatDate(programada ?? horario.hoje),
      agendada: !!programada,
    })
  }

  const confirmar = async () => {
    if (!revisao) return
    const manterRevisao = () => {
      const horario = horarioTed(new Date())
      if (revisao.agendada || !horario.adiada) return true
      setRevisao({
        ...revisao,
        agendada: true,
        data: diaIsoTed(horario.primeiraData),
        dataExibida: formatDate(horario.primeiraData),
      })
      setAvisoAdiamento(true)
      return false
    }
    if (!manterRevisao()) return
    const { id, destino, valor, data, finalidade, agendada } = revisao
    const feito = await confirmacao.confirmar(
      {
        id,
        destino,
        valor,
        data,
        finalidade,
        agendada,
        conta: origem.id,
        canal: 'TED',
      },
      manterRevisao,
    )
    if (feito) setResultado(feito)
  }

  const salvarFavorecido = async (marcado: boolean) => {
    if (!marcado || !revisao || salvo || salvar.executando) return
    const { destino: dados, id } = revisao
    const existente = favorecidos.dados?.find(
      (item) =>
        item.banco === dados.banco &&
        item.agencia === dados.agencia &&
        item.conta === dados.conta &&
        item.tipoConta === dados.tipoConta,
    )
    try {
      if (!existente) {
        await salvar.executar({ conta: origem.id, favorecido: { ...dados, id: `ted-${id}` } })
      }
      setSalvo(true)
    } catch {
      // A mutação mantém o erro visível e permite tentar de novo.
    }
  }

  if (revisao && resultado) {
    return (
      <div ref={conclusaoRef} tabIndex={-1} className="flex flex-col gap-4">
        <ResultadoTransferenciaCard canal="TED" resultado={resultado}>
          <Checkbox
            label="Salvar como favorecido"
            checked={salvo}
            disabled={salvo || salvar.executando}
            onCheckedChange={(marcado) => void salvarFavorecido(marcado)}
          />
          {salvo && (
            <Alert tone="sucesso" title="Favorecido salvo">
              <Link to={transferenciaPath('favorecidos')} className={classeLink}>
                {!favorecidosLiberados && <Lock aria-hidden className="size-4" />}
                Ver favorecidos
                {!favorecidosLiberados && <span className="sr-only"> (bloqueado)</span>}
              </Link>
            </Alert>
          )}
          {salvar.erro && <Alert tone="erro" title="Não foi possível salvar o favorecido" />}
        </ResultadoTransferenciaCard>
        <Link to={transferenciasPath} className={classeLink}>
          Voltar para Transferências e pagamentos
        </Link>
      </div>
    )
  }

  if (revisao) {
    return (
      <TedSecao
        titulo="Confira os dados da TED"
        descricao="Revise a transferência antes de confirmar com o token."
        tituloRef={tituloEtapa}
      >
        <ResumoTed origem={origem} revisao={revisao} />
        {avisoAdiamento && (
          <Alert tone="atencao" title="A TED passou para o próximo dia útil">
            Confira a nova data e confirme de novo.
          </Alert>
        )}
        {confirmacao.erro && (
          <Alert tone="erro" title="Não foi possível concluir a TED">
            {confirmacao.erro.mensagem}
          </Alert>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            icon={ArrowLeft}
            variant="secondary"
            disabled={confirmacao.executando}
            onClick={() => setRevisao(undefined)}
          >
            Voltar e corrigir
          </Button>
          <Button loading={confirmacao.executando} onClick={() => void confirmar()}>
            Confirmar TED
          </Button>
        </div>
        {confirmacao.dialogo}
      </TedSecao>
    )
  }

  return (
    <form noValidate ref={formRef} className="flex min-w-0 flex-col gap-6" onSubmit={continuar}>
      <TedSecao titulo="Destino" descricao="Informe a conta que vai receber a transferência.">
        {favorecidoNaoEncontrado && <Alert title="Favorecido não encontrado" />}
        <Button
          variant="ghost"
          size="sm"
          iconEnd={ChevronRight}
          className="w-fit max-w-full text-left whitespace-normal"
          aria-expanded={mostrarFavor}
          onClick={() => setMostrarFavor((aberto) => !aberto)}
        >
          {mostrarFavor ? 'Recolher favorecidos' : 'Selecionar um favorecido cadastrado'}
        </Button>
        {mostrarFavor && (
          <ConsultaEstado
            {...favorecidos}
            vazio={favorecidos.dados?.length === 0}
            tituloVazio="Nenhum favorecido de outro banco cadastrado"
          >
            <Combobox
              label="Favorecido"
              value={favId}
              onValueChange={escolherFavorecido}
              options={(favorecidos.dados ?? []).map(({ id, nome }) => ({
                value: id,
                label: nome,
              }))}
              placeholder="Busque pelo nome"
            />
          </ConsultaEstado>
        )}
        <DestinoFields
          value={destino}
          onChange={(novo) => {
            setDestino(novo)
            setErros((atuais) => ({ ...atuais, destino: undefined }))
          }}
          bancos={bancosTed}
          errors={erros.destino}
        />
      </TedSecao>
      <TedSecao titulo="Valor e data">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField
            label="Valor"
            value={valor}
            onChange={(event) => {
              setValor(maskValor(event.target.value))
              setErros((atuais) => ({ ...atuais, valor: undefined }))
            }}
            placeholder="0,00"
            prefix="R$"
            inputMode="numeric"
            error={erros.valor}
          />
          <TextField
            label="Finalidade"
            value={finalidade}
            maxLength={maxFinalidade}
            onChange={(event) => {
              setFinalidade(event.target.value)
              setErros((atuais) => ({ ...atuais, finalidade: undefined }))
            }}
            placeholder="Ex.: pagamento a fornecedor"
            hint={`A finalidade aparece no comprovante. ${finalidade.length}/${maxFinalidade}`}
            error={erros.finalidade}
          />
        </div>
        <RadioGroup
          label="Quando transferir?"
          value={agendar ? 'agendar' : 'hoje'}
          onValueChange={(modo) => {
            setAgendar(modo === 'agendar')
            setErros((atuais) => ({ ...atuais, data: undefined }))
          }}
          options={modos}
        />
        {agendar ? (
          <DateField
            label="Data da transferência"
            value={data}
            min={primeiraData}
            onChange={(dia) => {
              setData(dia)
              setErros((atuais) => ({ ...atuais, data: undefined }))
            }}
            error={erros.data}
          />
        ) : (
          adiada && (
            <Alert title="A TED será agendada para o próximo dia útil">
              {foraDoHorario ? 'O horário das 17h já passou.' : 'Hoje não é dia útil.'} A
              transferência fica para {formatDate(primeiraData)}.
            </Alert>
          )
        )}
      </TedSecao>
      <div>
        <Button type="submit">Continuar</Button>
      </div>
    </form>
  )
}

interface TedSecaoProps {
  titulo: string
  descricao?: string
  tituloRef?: Ref<HTMLHeadingElement>
  children: ReactNode
}

function TedSecao({ titulo, descricao, tituloRef, children }: TedSecaoProps) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
    >
      <header className="flex flex-col gap-1">
        <h2 id={id} ref={tituloRef} tabIndex={tituloRef ? -1 : undefined} className="text-subtitle">
          {titulo}
        </h2>
        {descricao && <p className="text-detail text-content-secondary">{descricao}</p>}
      </header>
      {children}
    </section>
  )
}

function ResumoTed({ origem, revisao }: { origem: ContaBancaria; revisao: RevisaoTed }) {
  const { destino } = revisao
  const linhas: [string, ReactNode][] = [
    ['Origem', `${origem.razaoSocial} · Agência ${origem.agencia} · Conta ${origem.conta}`],
    [
      'Destino',
      `${destino.nome} · ${nomeBanco(destino.banco)} · Agência ${destino.agencia} · Conta ${destino.conta}`,
    ],
    ['Valor', <Money key="valor" value={revisao.valor} className="font-bold" />],
    ['Data', revisao.dataExibida],
    ['Finalidade', revisao.finalidade],
  ]
  return (
    <dl className="divide-y divide-line-subtle">
      {linhas.map(([rotulo, valor]) => (
        <div
          key={rotulo}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,3fr)] gap-4 py-3 text-body"
        >
          <dt className="text-content-secondary">{rotulo}</dt>
          <dd className="min-w-0 text-right wrap-anywhere text-content">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
