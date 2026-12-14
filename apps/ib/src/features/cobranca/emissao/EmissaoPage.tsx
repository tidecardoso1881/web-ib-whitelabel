import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Button } from '@/components/actions/Button'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { PasswordDialog } from '@/components/security/PasswordDialog'
import { dataIso, diaUtil } from '@/features/cobranca/comum/regrasBoleto'
import { cobrancaPath } from '@/features/cobranca/comum/rotasCobranca'
import { parseValor } from '@/features/pix/pagar/pagar'
import { servicos } from '@/servicos'
import {
  encargosPadrao,
  novoPagadorSchema,
  type Boleto,
  type Cedente,
  type EmitirBoletos,
  type Pagador,
} from '@/servicos/contratos/cobranca'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import { ComprovanteEmissao } from './ComprovanteEmissao'
import { PassoCobranca } from './PassoCobranca'
import { PassoEncargos, type CamposEncargos } from './PassoEncargos'
import { PassoPagador } from './PassoPagador'
import { RevisaoEmissao } from './RevisaoEmissao'
import { StepperEmissao } from './StepperEmissao'
import {
  cobrancaVazia,
  criarEncargos,
  criarTitulos,
  etapasEmissao,
  mensagensEncargos,
  mensagensPagador,
  pagadorVazio,
  pagadoresComSalvos,
  percentual,
  quantidadeRecorrencias,
  validacaoCobranca,
  validarEncargos,
} from './dadosEmissao'

interface FormularioEmissaoProps {
  conta: string
  pagadores: Pagador[]
  cedentes: Cedente[]
}

const inicialEncargos: CamposEncargos = {
  juros: percentual.format(encargosPadrao.juros),
  multa: percentual.format(encargosPadrao.multa),
  desconto: percentual.format(encargosPadrao.desconto),
}

interface DadosEmissao {
  pagadores: Pagador[]
  cedentes: Cedente[]
}

export function EmissaoPage() {
  const conta = useSession()?.accountId ?? ''
  const consulta = useConsulta(
    conta ? ['cobranca', conta] : null,
    async () => {
      const [pagadores, cedentes] = await Promise.all([
        servicos.cobranca.listarPagadores({ conta }),
        servicos.cobranca.listarCedentes({ conta }),
      ])
      return { pagadores, cedentes }
    },
    [conta],
  )

  // A tela fica montada enquanto a consulta se atualiza (por exemplo, depois de "Emitir outro"):
  // o que foi digitado não se perde. Os últimos dados valem só para a mesma conta.
  const [ultimos, setUltimos] = useState<{ conta: string; dados: DadosEmissao }>()
  if (consulta.dados && ultimos?.dados !== consulta.dados) {
    setUltimos({ conta, dados: consulta.dados })
  }
  const dados = consulta.dados ?? (ultimos?.conta === conta ? ultimos.dados : undefined)

  return (
    <AreaLayout
      title="Emitir boleto"
      crumbs={[
        { label: 'Início', to: '/banco' },
        { label: 'Cobrança', to: cobrancaPath },
        { label: 'Emitir boleto' },
      ]}
    >
      <ConsultaEstado
        {...consulta}
        carregando={consulta.carregando && !dados}
        vazio={!conta || dados?.cedentes.length === 0}
        tituloVazio="Nenhum cedente disponível"
      >
        {dados && <FormularioEmissao key={conta} conta={conta} {...dados} />}
      </ConsultaEstado>
    </AreaLayout>
  )
}

function FormularioEmissao({ conta, pagadores: daConsulta, cedentes }: FormularioEmissaoProps) {
  // Pagadores salvos por esta tela: já valem para a próxima emissão, sem esperar a consulta recarregar.
  const [salvos, setSalvos] = useState<Pagador[]>([])
  const pagadores = useMemo(() => pagadoresComSalvos(daConsulta, salvos), [daConsulta, salvos])
  const [etapa, setEtapa] = useState(0)
  const [novo, setNovo] = useState(pagadores.length === 0)
  const [salvar, setSalvar] = useState(false)
  const [pagadorId, setPagadorId] = useState('')
  const [pagador, setPagador] = useState(pagadorVazio)
  const [cobranca, setCobranca] = useState(cobrancaVazia)
  const [encargos, setEncargos] = useState(inicialEncargos)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [emitidos, setEmitidos] = useState<Boleto[]>([])
  const [solicitacaoId, setSolicitacaoId] = useState(() => crypto.randomUUID())
  const [confirmando, setConfirmando] = useState(false)
  const envio = useMutacao(servicos.cobranca.emitir)
  const formRef = useRef<HTMLFormElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const vencimento = cobranca.vencimento ? dataIso(cobranca.vencimento) : ''
  const valor = parseValor(cobranca.valor)
  const quantidade =
    cobranca.tipo === 'parcelado'
      ? cobranca.parcelas
      : cobranca.tipo === 'recorrente' && cobranca.vencimento && cobranca.fim
        ? quantidadeRecorrencias(cobranca.vencimento, cobranca.fim)
        : 1
  const entrada = criarEncargos(
    encargos.juros,
    encargos.multa,
    encargos.desconto,
    encargos.descontoAte,
  )
  const dadosCobranca = {
    cedenteId: cobranca.cedenteId,
    tipo: cobranca.tipo,
    valor,
    vencimento,
    descricao: cobranca.descricao.trim(),
  }
  const titulos =
    vencimento >= dataIso() &&
    diaUtil(vencimento) &&
    quantidade > 0 &&
    valor >= 1 &&
    (cobranca.tipo !== 'parcelado' || Math.round(valor * 100) >= quantidade * 100)
      ? criarTitulos(dadosCobranca, quantidade, entrada)
      : []
  const primeiro = titulos[0]
  const selecionado = pagadores.find((item) => item.id === pagadorId)
  const cedente = cedentes.find((item) => item.id === cobranca.cedenteId)
  const dadosPagador = novo ? pagador : selecionado

  // O foco vai para o título da etapa (ou do comprovante) assim que a tela troca, na mesma hora.
  // Adiar o foco para o próximo quadro tirava o foco do campo que a pessoa já tinha começado a
  // preencher (por exemplo, a busca de pagador logo depois de "Emitir outro"), e isso fechava a
  // lista de sugestões com o texto ainda digitado.
  const tela = `${etapa}:${emitidos.length > 0}`
  const telaAnterior = useRef(tela)
  useEffect(() => {
    if (telaAnterior.current === tela) return
    telaAnterior.current = tela
    tituloRef.current?.focus()
  }, [tela])

  function irPara(proxima: number) {
    setErros({})
    setEtapa(proxima)
  }

  function mostrarErros(campos: Record<string, string>) {
    setErros(campos)
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    )
  }

  function reiniciar() {
    setEmitidos([])
    setNovo(pagadores.length === 0)
    setSalvar(false)
    setPagadorId('')
    setPagador(pagadorVazio)
    setCobranca(cobrancaVazia)
    setEncargos(inicialEncargos)
    setSolicitacaoId(crypto.randomUUID())
    irPara(0)
  }

  function avancarPagador() {
    if (novo) {
      const validado = novoPagadorSchema.safeParse(pagador)
      if (!validado.success) {
        mostrarErros(
          Object.fromEntries(
            Object.entries(mensagensPagador).filter(([campo]) =>
              validado.error.issues.some((issue) => issue.path[0] === campo),
            ),
          ),
        )
        return
      }
      setPagador(validado.data)
    } else if (!selecionado) {
      mostrarErros({ pagadorId: 'Escolha um pagador cadastrado.' })
      return
    }
    irPara(1)
  }

  function avancarCobranca() {
    const validado = validacaoCobranca.safeParse(dadosCobranca)
    const campos: Record<string, string> = {}
    if (!validado.success) {
      for (const issue of validado.error.issues) {
        const campo = String(issue.path[0])
        campos[campo] ??= issue.message
      }
    }
    if (cobranca.tipo === 'parcelado' && cobranca.parcelas * 100 > Math.round(valor * 100)) {
      campos.valor ??= 'Informe pelo menos R$ 1,00 por parcela.'
    }
    if (cobranca.tipo === 'recorrente' && quantidade < 2) {
      campos.fim = 'Escolha uma data que permita de 2 a 120 cobranças mensais.'
    }
    if (Object.keys(campos).length > 0) mostrarErros(campos)
    else irPara(2)
  }

  function avancarEncargos() {
    const falhas = validarEncargos(entrada, vencimento)
    if (falhas.length > 0) {
      mostrarErros(
        Object.fromEntries(
          Object.entries(mensagensEncargos).filter(([campo]) =>
            falhas.some((issue) => issue.path.at(-1) === campo),
          ),
        ),
      )
    } else irPara(3)
  }

  async function emitir() {
    if (!primeiro || !dadosPagador || envio.executando) return
    setConfirmando(false)
    const entrada: EmitirBoletos = {
      conta,
      solicitacaoId,
      boletos: titulos,
      pagador: novo
        ? { tipo: 'novo', dados: pagador, salvar }
        : { tipo: 'cadastrado', id: pagadorId },
    }
    try {
      const boletos = await envio.executar(entrada)
      // O boleto traz o pagador como o serviço o guardou (mesmo id). Só entra na lista o que foi
      // salvo agora: sem "Salvar pagador" ou com documento já cadastrado, nada muda no cadastro.
      const salvoAgora = novo && salvar ? boletos[0]?.pagador : undefined
      if (salvoAgora) {
        setSalvos((atuais) =>
          atuais.some(({ id }) => id === salvoAgora.id) ? atuais : [...atuais, salvoAgora],
        )
      }
      setEmitidos(boletos)
    } catch {
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[type="submit"]')?.focus(),
      )
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    switch (etapa) {
      case 0:
        avancarPagador()
        break
      case 1:
        avancarCobranca()
        break
      case 2:
        avancarEncargos()
        break
      case 3:
        if (!envio.executando && primeiro && dadosPagador) setConfirmando(true)
        break
    }
  }

  return emitidos.length > 0 ? (
    <ComprovanteEmissao conta={conta} boletos={emitidos} onNovo={reiniciar} tituloRef={tituloRef} />
  ) : (
    <div className="grid w-full max-w-3xl gap-5">
      <div data-tour="cobranca-emissao-etapas">
        <StepperEmissao etapa={etapa} />
      </div>
      <form
        data-tour="cobranca-emissao-form"
        ref={formRef}
        onSubmit={enviar}
        noValidate
        className="grid gap-5 rounded-lg bg-surface p-5 shadow-card lg:p-6"
      >
        <h2 ref={tituloRef} tabIndex={-1} className="text-title">
          {etapasEmissao[etapa]}
        </h2>
        {etapa === 0 && (
          <PassoPagador
            pagadores={pagadores}
            pagadorId={pagadorId}
            onPagador={setPagadorId}
            novo={novo}
            onModo={(modo) => {
              setNovo(modo)
              setErros({})
            }}
            dados={pagador}
            onDado={(campo, value) => setPagador((dados) => ({ ...dados, [campo]: value }))}
            salvar={salvar}
            onSalvar={setSalvar}
            erros={erros}
          />
        )}
        {etapa === 1 && (
          <PassoCobranca
            cedentes={cedentes}
            campos={cobranca}
            onCampos={(dados) => setCobranca((atual) => ({ ...atual, ...dados }))}
            erros={erros}
            previa={titulos}
          />
        )}
        {etapa === 2 && (
          <PassoEncargos
            campos={encargos}
            onCampos={(dados) => setEncargos((atuais) => ({ ...atuais, ...dados }))}
            erros={erros}
            vencimento={cobranca.vencimento}
          />
        )}
        {etapa === 3 && primeiro && dadosPagador && (
          <RevisaoEmissao
            pagador={dadosPagador}
            salvar={novo && salvar}
            cedente={cedente}
            primeiro={primeiro}
            titulos={titulos}
          />
        )}
        {etapa === 3 && envio.erro && (
          <Alert tone="erro" title="Não foi possível emitir o boleto.">
            {envio.erro.mensagem}
          </Alert>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          {etapa > 0 && (
            <Button
              variant="secondary"
              icon={ArrowLeft}
              disabled={envio.executando || confirmando}
              onClick={() => irPara(etapa - 1)}
            >
              Voltar
            </Button>
          )}
          {etapa === 3 ? (
            <Button type="submit" icon={Check} loading={envio.executando} disabled={confirmando}>
              Confirmar emissão
            </Button>
          ) : (
            <Button type="submit" iconEnd={ArrowRight}>
              Continuar
            </Button>
          )}
        </div>
      </form>
      <PasswordDialog
        open={confirmando}
        title="Confirme a emissão"
        description="Digite sua senha eletrônica no teclado virtual para emitir a cobrança."
        onOpenChange={(aberto) => {
          setConfirmando(aberto)
          if (!aberto) {
            requestAnimationFrame(() =>
              formRef.current?.querySelector<HTMLElement>('[type="submit"]')?.focus(),
            )
          }
        }}
        onConfirm={() => void emitir()}
      />
    </div>
  )
}
