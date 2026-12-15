import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { ArrowLeft, QrCode, Send } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '@ib/ui/actions/Button'
import { Checkbox } from '@ib/ui/controls/Checkbox'
import { ChipGroup } from '@ib/ui/controls/ChipGroup'
import { RadioGroup } from '@ib/ui/controls/RadioGroup'
import { DateField } from '@ib/ui/data/DateField'
import { Money } from '@ib/ui/data/Money'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { Combobox } from '@ib/ui/fields/Combobox'
import { Select } from '@ib/ui/fields/Select'
import { TextField } from '@ib/ui/fields/TextField'
import type { PixAgendamento, PixContato, PixRecorrencia, PixTransacao } from '@ib/contratos/pix'
import { usePixAuthorize } from '../components/PixAuthorize'
import { PixCard, pixLinkButton } from '../components/PixCard'
import { PixPageHeader } from '../components/PixPageHeader'
import { PixReceipt } from '../components/PixReceipt'
import { LimitesCard } from '../inicio/ResumoCards'
import { CHAVE_LABEL, detectChaveTipo, formatChave } from '../lib/chave'
import { PIX_BASE, PIX_FEATURES, type PagarModo } from '../routes'
import { usePixConta } from '../usePixConta'
import {
  amanha,
  BANCOS,
  contaVazia,
  dataCurta,
  RECORRENCIA_LABEL,
  dataHora,
  destinatarioDaConta,
  destinatarioDoContato,
  isoDate,
  lerChave,
  linhasDoDestino,
  lerCodigo,
  maskAgencia,
  maskConta,
  maskDocumento,
  maskValor,
  MENSAGEM_MAX,
  parseValor,
  TIPOS_CONTA,
  validarConta,
  validarAte,
  validarData,
  validarValor,
  type ContaForm,
  type Destinatario,
  type TipoConta,
} from './pagar'
import { QuemRecebe } from './QuemRecebe'

const MODOS: { value: PagarModo; label: string }[] = [
  { value: 'chave', label: 'Chave Pix' },
  { value: 'agencia', label: 'Agência e conta' },
  { value: 'copia-e-cola', label: 'Copia e cola' },
]

const isModo = (v: string | null): v is PagarModo => MODOS.some((m) => m.value === v)

type Quando = 'agora' | 'agendar'

type Resultado =
  | { tipo: 'enviado'; transacao: PixTransacao; destinatario: Destinatario }
  | { tipo: 'agendado'; agendamento: PixAgendamento; destinatario: Destinatario }

/** Estado inicial vindo do endereço: ?modo, ?contato (H6.2-f) e ?codigo. */
function inicial(params: URLSearchParams, contatos: PixContato[]) {
  const contato = contatos.find((c) => c.id === params.get('contato'))
  const doContato = contato ? destinatarioDoContato(contato) : null
  const codigo = params.get('codigo') ?? ''
  let modo: PagarModo = isModo(params.get('modo')) ? (params.get('modo') as PagarModo) : 'chave'
  let chave = ''
  let conta: ContaForm = contaVazia
  if (doContato?.destino.via === 'chave') {
    modo = 'chave'
    chave = doContato.destino.chave.valor
  } else if (doContato?.destino.via === 'conta' && contato) {
    modo = 'agencia'
    const d = doContato.destino
    conta = {
      banco: d.banco,
      agencia: d.agencia,
      conta: d.conta,
      tipoConta: d.tipoConta,
      nome: contato.nome,
      documento: contato.documento,
    }
  } else if (codigo) {
    modo = 'copia-e-cola'
  }
  return { modo, chave, conta, codigo, contato: doContato, contatoId: contato?.id ?? '' }
}

/**
 * Pagar com Pix (H6.2, Figma "Transferir - PIX" e "Pagar 3 - copia e cola"): quem recebe
 * (chave, agência e conta ou copia e cola), valor, mensagem e quando; depois a revisão,
 * a senha e o token, e o comprovante. Tudo fictício e só no navegador.
 */
export function PagarPage() {
  const { account, dados, consulta } = usePixConta()
  if (!dados && (consulta.carregando || consulta.erro)) return <ConsultaEstado {...consulta} />
  if (!account || !dados)
    return <EmptyState kind="erro" title="Não foi possível abrir o Pix desta conta." />
  return (
    <PagarFluxo
      accountId={account.id}
      saldo={account.saldo}
      limite={dados.limites.pj.disponivel}
      contatos={dados.contatos}
      limitesCard={<LimitesCard dados={dados} />}
    />
  )
}

function PagarFluxo({
  accountId,
  saldo,
  limite,
  contatos,
  limitesCard,
}: {
  accountId: string
  saldo: number
  limite: number
  contatos: PixContato[]
  limitesCard: ReactNode
}) {
  const [params, setParams] = useSearchParams()
  const [inicio] = useState(() => inicial(params, contatos))

  const [modo, setModo] = useState<PagarModo>(inicio.modo)
  const [contatoId, setContatoId] = useState(inicio.contatoId)
  /** Destinatário do contato escolhido: vale enquanto a chave digitada for a dele. */
  const [doContato, setDoContato] = useState<Destinatario | null>(inicio.contato)

  const [chave, setChave] = useState(inicio.chave)
  const [chaveTocada, setChaveTocada] = useState(false)
  const [conta, setConta] = useState<ContaForm>(inicio.conta)
  const [contaErros, setContaErros] = useState<Partial<Record<keyof ContaForm, string>>>({})
  const [codigo, setCodigo] = useState(inicio.codigo)

  const [valorTexto, setValorTexto] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [quando, setQuando] = useState<Quando>('agora')
  const [data, setData] = useState<Date | undefined>()
  const [recorrente, setRecorrente] = useState(false)
  const [repetir, setRepetir] = useState<Exclude<PixRecorrencia, 'unica'>>('mensal')
  const [ate, setAte] = useState<Date | undefined>()
  const [erros, setErros] = useState<{
    destino?: string
    valor?: string
    data?: string
    ate?: string
  }>({})

  const [etapa, setEtapa] = useState<'dados' | 'revisar' | 'feito'>('dados')
  const [revisao, setRevisao] = useState<{ destinatario: Destinatario; valor: number } | null>(null)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const auth = usePixAuthorize()

  const destChave = useMemo(() => {
    if (
      doContato?.destino.via === 'chave' &&
      formatChave(doContato.destino.chave.tipo, chave) === doContato.destino.chave.valor
    )
      return doContato
    return lerChave(chave, contatos)
  }, [chave, contatos, doContato])
  const destCodigo = useMemo(() => (codigo.trim() ? lerCodigo(codigo) : null), [codigo])

  const chaveErro =
    erros.destino && modo === 'chave'
      ? erros.destino
      : chaveTocada && chave.trim() && !destChave
        ? 'Chave Pix inválida'
        : undefined
  const codigoErro =
    erros.destino && modo === 'copia-e-cola'
      ? erros.destino
      : codigo.trim() && !destCodigo
        ? 'Código Pix inválido'
        : undefined
  const valorFixo =
    modo === 'copia-e-cola' && destCodigo?.destino.via === 'codigo'
      ? destCodigo.destino.codigo.valor
      : null

  const escolherContato = (id: string) => {
    setContatoId(id)
    const c = contatos.find((x) => x.id === id)
    const d = c ? destinatarioDoContato(c) : null
    if (!c || !d) {
      setDoContato(null)
      return
    }
    setDoContato(d)
    setErros({})
    if (d.destino.via === 'chave') {
      setModo('chave')
      setChave(d.destino.chave.valor)
    } else if (d.destino.via === 'conta') {
      setModo('agencia')
      setConta({
        banco: d.destino.banco,
        agencia: d.destino.agencia,
        conta: d.destino.conta,
        tipoConta: d.destino.tipoConta,
        nome: c.nome,
        documento: c.documento,
      })
      setContaErros({})
    }
  }

  const setCampo = <K extends keyof ContaForm>(k: K, v: ContaForm[K]) => {
    setConta((f) => ({ ...f, [k]: v }))
    setContaErros((e) => ({ ...e, [k]: undefined }))
  }

  const continuar = (e: FormEvent) => {
    e.preventDefault()
    const novos: typeof erros = {}
    let destinatario: Destinatario | null = null
    if (modo === 'chave') {
      setChaveTocada(true)
      destinatario = destChave
      if (!destinatario) novos.destino = chave.trim() ? 'Chave Pix inválida' : 'Digite a chave Pix.'
    } else if (modo === 'copia-e-cola') {
      destinatario = destCodigo
      if (!destinatario)
        novos.destino = codigo.trim() ? 'Código Pix inválido' : 'Cole o código Pix copia e cola.'
    } else {
      // Contato da agenda: o documento já vem mascarado e não é redigitado.
      const dc = doContato?.destino
      const vemDoContato =
        dc?.via === 'conta' &&
        conta.documento === doContato?.documento &&
        conta.nome.trim() === doContato.nome &&
        conta.banco === dc.banco &&
        conta.agencia === dc.agencia &&
        conta.conta === dc.conta
      const errosConta = validarConta(conta, { documentoDoContato: vemDoContato })
      setContaErros(errosConta)
      if (Object.keys(errosConta).length === 0) {
        destinatario = destinatarioDaConta(conta)
        if (vemDoContato && doContato)
          destinatario = { ...destinatario, contatoId: doContato.contatoId }
      }
    }
    const valor = valorFixo ?? parseValor(valorTexto)
    novos.valor = validarValor(valor, { saldo, limite, agora: quando === 'agora' })
    if (quando === 'agendar') novos.data = validarData(data)
    if (quando === 'agendar' && recorrente) novos.ate = validarAte(ate, data)
    setErros(novos)
    if (!destinatario || novos.destino || novos.valor || novos.data || novos.ate) return
    setRevisao({ destinatario, valor })
    setEtapa('revisar')
  }

  const pagamento = useMutacao(servicos.pix.pagar)
  const agenda = useMutacao(servicos.pix.agendar)
  const enviar = async () => {
    if (!revisao) return
    const { destinatario, valor } = revisao
    const descricao = mensagem.trim() || undefined
    try {
      if (quando === 'agora') {
        const d = destinatario.destino
        const destino =
          d.via === 'conta'
            ? {
                via: d.via,
                nome: destinatario.nome,
                documento: conta.documento,
                bancario: { banco: d.banco, agencia: d.agencia, conta: d.conta, tipo: d.tipoConta },
              }
            : d
        const transacao = await pagamento.executar({ conta: accountId, destino, valor, descricao })
        setResultado({ tipo: 'enviado', transacao, destinatario })
      } else if (data) {
        const agendamento = await agenda.executar({
          conta: accountId,
          agendamento: {
            contatoNome: destinatario.nome,
            chave: chaveDoDestino(destinatario),
            bancario:
              destinatario.destino.via === 'conta'
                ? {
                    banco: destinatario.destino.banco,
                    agencia: destinatario.destino.agencia,
                    conta: destinatario.destino.conta,
                    tipo: destinatario.destino.tipoConta,
                  }
                : null,
            documento: destinatario.documento || undefined,
            valor,
            data: isoDate(data),
            recorrencia: recorrente ? repetir : 'unica',
            ate: recorrente && ate ? isoDate(ate) : undefined,
            descricao,
          },
        })
        setResultado({ tipo: 'agendado', agendamento, destinatario })
      } else return
      setEtapa('feito')
    } catch (erro) {
      setErros({ valor: erro instanceof Error ? erro.message : 'Não foi possível enviar o Pix.' })
      setEtapa('dados')
    }
  }

  const recomecar = () => {
    setModo('chave')
    setContatoId('')
    setDoContato(null)
    setChave('')
    setChaveTocada(false)
    setConta(contaVazia)
    setContaErros({})
    setCodigo('')
    setValorTexto('')
    setMensagem('')
    setQuando('agora')
    setData(undefined)
    setRecorrente(false)
    setRepetir('mensal')
    setAte(undefined)
    setErros({})
    setRevisao(null)
    setResultado(null)
    setEtapa('dados')
    setParams({}, { replace: true })
  }

  const titulo = PIX_FEATURES.pagar.title

  if (etapa === 'feito' && resultado) {
    const { destinatario } = resultado
    const linhas = linhasDoDestino(destinatario)
    if (resultado.tipo === 'enviado') {
      const t = resultado.transacao
      linhas.push({ label: 'Data e hora', value: dataHora(t.data) })
      if (t.descricao) linhas.push({ label: 'Mensagem', value: t.descricao })
    } else {
      const a = resultado.agendamento
      linhas.push({
        label: a.recorrencia === 'unica' ? 'Data do envio' : 'Primeiro envio',
        value: dataCurta(new Date(`${a.data}T12:00:00`)),
      })
      if (a.recorrencia !== 'unica') {
        linhas.push({ label: 'Repetição', value: RECORRENCIA_LABEL[a.recorrencia] })
        linhas.push({
          label: 'Até',
          value: a.ate ? dataCurta(new Date(`${a.ate}T12:00:00`)) : 'Até eu cancelar',
        })
      }
      if (a.descricao) linhas.push({ label: 'Mensagem', value: a.descricao })
    }
    return (
      <>
        <PixPageHeader title={titulo} />
        <PixReceipt
          title={resultado.tipo === 'enviado' ? 'Pix enviado' : 'Pix agendado'}
          valor={
            resultado.tipo === 'enviado' ? resultado.transacao.valor : resultado.agendamento.valor
          }
          lines={linhas}
          endToEndId={resultado.tipo === 'enviado' ? resultado.transacao.endToEndId : undefined}
          actions={
            <>
              <Button icon={Send} onClick={recomecar}>
                Fazer outro Pix
              </Button>
              {resultado.tipo === 'agendado' && (
                <Link to={PIX_FEATURES.agendado.path} className={pixLinkButton}>
                  Ver Pix agendados
                </Link>
              )}
              <Link to={PIX_BASE} className={pixLinkButton}>
                Voltar para o Pix
              </Link>
            </>
          }
        />
      </>
    )
  }

  if (etapa === 'revisar' && revisao) {
    const linhas = linhasDoDestino(revisao.destinatario)
    linhas.push({
      label: 'Quando',
      value: quando === 'agora' ? 'Agora' : data ? `Agendado para ${dataCurta(data)}` : '',
    })
    if (quando === 'agendar' && recorrente) {
      linhas.push({
        label: 'Repetição',
        value: `${RECORRENCIA_LABEL[repetir]}, ${ate ? `até ${dataCurta(ate)}` : 'até eu cancelar'}`,
      })
    }
    if (mensagem.trim()) linhas.push({ label: 'Mensagem', value: mensagem.trim() })
    return (
      <>
        <PixPageHeader title={titulo} />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <PixCard title="Confira o Pix" description="Revise os dados antes de confirmar.">
            <div className="flex flex-col gap-1">
              <span className="text-detail text-content-secondary">Valor</span>
              <Money value={revisao.valor} className="text-title font-bold text-content" />
            </div>
            <dl className="flex flex-col divide-y divide-line-subtle">
              {linhas.map((l) => (
                <div key={l.label} className="flex justify-between gap-4 py-3 text-body">
                  <dt className="text-content-secondary">{l.label}</dt>
                  <dd className="min-w-0 text-right break-words text-content">{l.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" icon={ArrowLeft} onClick={() => setEtapa('dados')}>
                Voltar e corrigir
              </Button>
              <Button
                onClick={() => auth.ask(enviar)}
                loading={auth.busy || pagamento.executando || agenda.executando}
                loadingText="Confirmando"
              >
                {quando === 'agora'
                  ? 'Confirmar Pix'
                  : recorrente
                    ? 'Confirmar recorrência'
                    : 'Confirmar agendamento'}
              </Button>
            </div>
          </PixCard>
          <div className="flex min-w-0 flex-col gap-6">{limitesCard}</div>
        </div>
        {auth.dialogs}
      </>
    )
  }

  const opcoesContato = [...contatos]
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((c) => ({ value: c.id, label: c.nome }))

  return (
    <>
      <PixPageHeader
        title={titulo}
        description="Envie por chave Pix, por agência e conta ou colando o código."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <form noValidate onSubmit={continuar} className="flex min-w-0 flex-col gap-6">
          <div data-tour="pix-pagar-destino">
            <PixCard title="Para quem">
              <Combobox
                label="Favorecido (opcional)"
                hint="Busque um contato para preencher os dados"
                placeholder="Buscar pelo nome"
                emptyText="Nenhum favorecido encontrado"
                options={opcoesContato}
                value={contatoId}
                onValueChange={escolherContato}
              />
              <ChipGroup
                label="Como enviar"
                options={MODOS}
                value={modo}
                onValueChange={(v) => {
                  setModo(v as PagarModo)
                  setErros({})
                }}
              />

              {modo === 'chave' && (
                <TextField
                  label="Chave Pix"
                  autoComplete="off"
                  spellCheck={false}
                  value={chave}
                  onChange={(e) => {
                    setChave(e.target.value)
                    setErros((x) => ({ ...x, destino: undefined }))
                  }}
                  onBlur={() => setChaveTocada(true)}
                  error={chaveErro}
                  hint={
                    destChave?.destino.via === 'chave'
                      ? `Chave do tipo ${CHAVE_LABEL[destChave.destino.chave.tipo]}`
                      : 'CPF, CNPJ, e-mail, celular ou chave aleatória'
                  }
                />
              )}

              {modo === 'agencia' && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Select
                    label="Banco"
                    placeholder="Escolha o banco"
                    options={BANCOS}
                    value={conta.banco}
                    onValueChange={(v) => setCampo('banco', v)}
                    error={contaErros.banco}
                  />
                  <Select
                    label="Tipo de conta"
                    options={TIPOS_CONTA}
                    value={conta.tipoConta}
                    onValueChange={(v) => setCampo('tipoConta', v as TipoConta)}
                    error={contaErros.tipoConta}
                  />
                  <TextField
                    label="Agência"
                    inputMode="numeric"
                    placeholder="0000"
                    value={conta.agencia}
                    onChange={(e) => setCampo('agencia', maskAgencia(e.target.value))}
                    error={contaErros.agencia}
                  />
                  <TextField
                    label="Conta com dígito"
                    inputMode="numeric"
                    placeholder="00000-0"
                    value={conta.conta}
                    onChange={(e) => setCampo('conta', maskConta(e.target.value))}
                    error={contaErros.conta}
                  />
                  <TextField
                    label="Nome ou razão social"
                    autoComplete="off"
                    value={conta.nome}
                    onChange={(e) => setCampo('nome', e.target.value.slice(0, 120))}
                    error={contaErros.nome}
                  />
                  <TextField
                    label="CPF ou CNPJ"
                    inputMode="numeric"
                    autoComplete="off"
                    value={conta.documento}
                    onChange={(e) => setCampo('documento', maskDocumento(e.target.value))}
                    error={contaErros.documento}
                  />
                </div>
              )}

              {modo === 'copia-e-cola' && (
                <TextField
                  label="Código Pix copia e cola"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={512}
                  value={codigo}
                  onChange={(e) => {
                    setCodigo(e.target.value)
                    setErros((x) => ({ ...x, destino: undefined }))
                  }}
                  error={codigoErro}
                  hint="Cole aqui o código que você recebeu"
                />
              )}

              {modo === 'chave' && destChave && <QuemRecebe destinatario={destChave} />}
              {modo === 'copia-e-cola' && destCodigo && <QuemRecebe destinatario={destCodigo} />}
            </PixCard>
          </div>

          <div data-tour="pix-pagar-valor">
            <PixCard title="Valor e data">
              {valorFixo != null ? (
                <div className="flex flex-col gap-1">
                  <span className="text-detail text-content-secondary">Valor a pagar</span>
                  <Money value={valorFixo} className="text-title font-bold text-content" />
                  <span className="text-caption text-content-secondary">
                    O valor vem do código e não pode ser mudado.
                  </span>
                </div>
              ) : (
                <TextField
                  label="Valor"
                  prefix="R$"
                  inputMode="numeric"
                  placeholder="0,00"
                  value={valorTexto}
                  onChange={(e) => {
                    setValorTexto(maskValor(e.target.value))
                    setErros((x) => ({ ...x, valor: undefined }))
                  }}
                  error={erros.valor}
                />
              )}
              {valorFixo != null && erros.valor && (
                <p role="alert" className="text-detail text-danger">
                  {erros.valor}
                </p>
              )}
              <TextField
                label="Mensagem (opcional)"
                autoComplete="off"
                maxLength={MENSAGEM_MAX}
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                hint={`${mensagem.length} de ${MENSAGEM_MAX} caracteres`}
              />
              <RadioGroup
                label="Quando enviar"
                orientation="horizontal"
                options={[
                  { value: 'agora', label: 'Agora' },
                  { value: 'agendar', label: 'Agendar para outra data' },
                ]}
                value={quando}
                onValueChange={(v) => {
                  setQuando(v as Quando)
                  setErros((x) => ({ ...x, data: undefined, valor: undefined }))
                }}
              />
              {quando === 'agendar' && (
                <DateField
                  label="Data do envio"
                  value={data}
                  min={amanha()}
                  onChange={(d) => {
                    setData(d)
                    setErros((x) => ({ ...x, data: undefined }))
                  }}
                  error={erros.data}
                />
              )}
              {quando === 'agendar' && (
                <Checkbox
                  label="Criar Pix recorrente"
                  description="Repete o envio toda semana ou todo mês, a partir da data escolhida."
                  checked={recorrente}
                  onCheckedChange={(v) => {
                    setRecorrente(v)
                    setErros((x) => ({ ...x, ate: undefined }))
                  }}
                />
              )}
              {quando === 'agendar' && recorrente && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Select
                    label="Repetir"
                    options={[
                      { value: 'semanal', label: RECORRENCIA_LABEL.semanal },
                      { value: 'mensal', label: RECORRENCIA_LABEL.mensal },
                    ]}
                    value={repetir}
                    onValueChange={(v) => setRepetir(v as 'semanal' | 'mensal')}
                  />
                  <DateField
                    label="Até (opcional)"
                    hint="Vazio: repete até você cancelar"
                    value={ate}
                    min={data ?? amanha()}
                    onChange={(d) => {
                      setAte(d)
                      setErros((x) => ({ ...x, ate: undefined }))
                    }}
                    error={erros.ate}
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                <Button type="submit">Continuar</Button>
              </div>
            </PixCard>
          </div>
        </form>

        <div className="flex min-w-0 flex-col gap-6">
          <PixCard
            title="Pagar com QR Code"
            description="Tem uma imagem do QR Code? Leia pelo computador, sem digitar nada."
          >
            <Link to={PIX_FEATURES['ler-qr'].path} className={pixLinkButton}>
              <QrCode aria-hidden className="size-4" />
              Ler QR Code
            </Link>
          </PixCard>
          {limitesCard}
        </div>
      </div>
    </>
  )
}

/** Chave que vai no agendamento (Pix agendado mostra "para quem" e a chave). */
function chaveDoDestino(d: Destinatario) {
  const dest = d.destino
  if (dest.via === 'chave') return dest.chave
  if (dest.via === 'codigo' && dest.codigo.chave) {
    const tipo = detectChaveTipo(dest.codigo.chave)
    return tipo ? { tipo, valor: formatChave(tipo, dest.codigo.chave) } : null
  }
  return null
}
