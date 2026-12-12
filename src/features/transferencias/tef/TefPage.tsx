import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { PixCard } from '@/features/pix/components/PixCard'
import { maskValor, parseValor } from '@/features/pix/pagar/pagar'
import { servicos } from '@/servicos'
import type { ContaBancaria } from '@/servicos/contratos/contas'
import type { Favorecido } from '@/servicos/contratos/favorecidos'
import type { ResultadoTransferencia } from '@/servicos/contratos/transferencias'
import { useConsulta, useSession } from '@/servicos/react'
import { DestinoFields } from '../comum/DestinoFields'
import { ResultadoTransferenciaCard } from '../comum/ResultadoTransferenciaCard'
import {
  BANCO_PROPRIO,
  destinoVazio,
  validarCampoDestino,
  type Destino,
  type DestinoForm,
  type ErrosDestino,
} from '../comum/destino'
import { transferenciasArea } from '../comum/rotas'
import { useConfirmarTransferencia } from '../comum/useConfirmarTransferencia'

const titulo = 'Transferir por TEF'
const finalidade = 'Transferência entre contas'
const modos = [
  { value: 'grupo', label: 'Contas do grupo', description: 'Escolha outra conta do seu grupo.' },
  { value: 'manual', label: 'Agência e conta', description: 'Busque o titular no mesmo banco.' },
]
const camposManuais = ['agencia', 'conta'] as const

interface TefFluxoProps {
  origem: ContaBancaria
  demaisContas: ContaBancaria[]
  favorecido?: Favorecido
}

interface Titular {
  destino: Destino
  contaId?: string
}

interface Revisao {
  id: string
  titular: Titular
  valor: number
}

async function buscarFavorecido(conta: string, id: string) {
  let pagina = 1
  while (true) {
    const resposta = await servicos.favorecidos.listar({ conta, pagina, tamanho: 100 })
    const encontrado = resposta.itens.find((item) => item.id === id)
    if (encontrado) return encontrado.banco === BANCO_PROPRIO ? encontrado : undefined
    if (resposta.pagina * resposta.tamanho >= resposta.total) return undefined
    pagina += 1
  }
}

function titularDaConta(conta: ContaBancaria): Titular {
  return {
    contaId: conta.id,
    destino: {
      banco: BANCO_PROPRIO,
      agencia: conta.agencia,
      conta: conta.conta,
      tipoConta: 'corrente',
      nome: conta.razaoSocial,
      documento: conta.cnpj,
    },
  }
}

export function TefPage() {
  const conta = useSession()?.accountId
  const [params] = useSearchParams()
  const favorecidoId = params.get('favorecido')
  const contas = useConsulta(conta ? 'contas' : null, () => servicos.contas.listar(), [conta])
  const favorecidos = useConsulta(
    conta && favorecidoId ? ['favorecidos', favorecidoId] : null,
    () => buscarFavorecido(conta ?? '', favorecidoId ?? ''),
    [conta, favorecidoId],
  )
  const origem = contas.dados?.itens.find(({ id }) => id === conta)
  const erro = contas.erro ?? favorecidos.erro

  return (
    <AreaLayout
      title={titulo}
      subtitle="Transfira entre contas do mesmo banco, a qualquer hora."
      crumbs={[{ label: 'Início', to: '/banco' }, transferenciasArea, { label: titulo }]}
    >
      <ConsultaEstado
        carregando={!erro && (contas.carregando || favorecidos.carregando)}
        erro={erro}
        recarregar={() => {
          contas.recarregar()
          favorecidos.recarregar()
        }}
        vazio={!origem}
        tituloVazio="Conta de origem não encontrada"
      >
        {favorecidoId && !favorecidos.dados && (
          <Alert tone="atencao" title="Favorecido indisponível">
            Escolha uma conta do grupo ou informe outra agência e conta.
          </Alert>
        )}
        {origem && (
          <TefFluxo
            key={`${conta}:${favorecidoId ?? ''}`}
            origem={origem}
            demaisContas={contas.dados?.itens.filter(({ id }) => id !== origem.id) ?? []}
            favorecido={favorecidos.dados}
          />
        )}
      </ConsultaEstado>
    </AreaLayout>
  )
}

function TefFluxo({ origem, demaisContas, favorecido }: TefFluxoProps) {
  const [modo, setModo] = useState(favorecido ? 'manual' : 'grupo')
  const [grupo, setGrupo] = useState('')
  const [manual, setManual] = useState<DestinoForm>(
    favorecido ?? { ...destinoVazio, banco: BANCO_PROPRIO },
  )
  const [usarFavorecido, setUsarFavorecido] = useState(Boolean(favorecido))
  const [busca, setBusca] = useState<{ agencia: string; numero: string }>()
  const [valor, setValor] = useState('')
  const [erros, setErros] = useState<ErrosDestino>({})
  const [erroGrupo, setErroGrupo] = useState('')
  const [erroValor, setErroValor] = useState('')
  const [revisao, setRevisao] = useState<Revisao>()
  const [resultado, setResultado] = useState<ResultadoTransferencia>()
  const tituloRevisao = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const valorNumerico = parseValor(valor)
  const consulta = useConsulta(
    busca ? ['transferencias', origem.id] : null,
    () =>
      servicos.transferencias.consultarTitular({
        conta: origem.id,
        agencia: busca?.agencia ?? '',
        numero: busca?.numero ?? '',
      }),
    [origem.id, busca],
  )
  const confirmarTransferencia = useConfirmarTransferencia()
  const contaGrupo = demaisContas.find(({ id }) => id === grupo)
  const contaFavorecida = demaisContas.find(
    (conta) => conta.agencia === favorecido?.agencia && conta.conta === favorecido?.conta,
  )
  const proprio = origem.agencia === manual.agencia.trim() && origem.conta === manual.conta.trim()
  let titular: Titular | undefined
  if (modo === 'grupo' && contaGrupo) titular = titularDaConta(contaGrupo)
  if (modo === 'manual' && !proprio) {
    if (usarFavorecido && favorecido) {
      titular = contaFavorecida ? titularDaConta(contaFavorecida) : { destino: favorecido }
    } else {
      titular = consulta.dados
    }
  }

  useEffect(() => {
    if (revisao) tituloRevisao.current?.focus()
  }, [revisao])

  function focarErro() {
    requestAnimationFrame(() =>
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    )
  }

  function localizarTitular() {
    const agencia = manual.agencia.trim()
    const numero = manual.conta.trim()
    const validacao = {
      agencia: validarCampoDestino('agencia', agencia),
      conta: proprio
        ? 'Escolha uma conta diferente da origem.'
        : validarCampoDestino('conta', numero),
    }
    setErros(validacao)
    if (validacao.agencia || validacao.conta) {
      focarErro()
      return
    }
    setBusca({ agencia, numero })
  }

  function continuar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErroValor(valorNumerico > 0 ? '' : 'Informe um valor maior que zero.')
    if (!titular) {
      if (modo === 'manual') {
        localizarTitular()
      } else {
        setErroGrupo('Selecione uma conta do grupo.')
        focarErro()
      }
      return
    }
    if (valorNumerico <= 0) {
      focarErro()
      return
    }
    setRevisao({ id: crypto.randomUUID(), titular, valor: valorNumerico })
  }

  async function confirmar(revisaoAtual: Revisao) {
    const resposta = await confirmarTransferencia.confirmar({
      id: revisaoAtual.id,
      conta: origem.id,
      canal: 'TEF',
      destino: revisaoAtual.titular.destino,
      destinoContaId: revisaoAtual.titular.contaId,
      valor: revisaoAtual.valor,
      data: new Date().toISOString(),
      finalidade,
      agendada: false,
    })
    if (resposta) setResultado(resposta)
  }

  if (resultado) return <ResultadoTransferenciaCard resultado={resultado} canal="TEF" />

  if (revisao) {
    const destino = revisao.titular.destino
    const linhas = [
      ['Origem', origem.razaoSocial],
      ['Destino', destino.nome],
      ['Agência e conta', `${destino.agencia} / ${destino.conta}`],
      ['Quando', 'Agora'],
    ]
    return (
      <section
        aria-labelledby="tef-revisao"
        className="flex max-w-3xl flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
      >
        <h2
          id="tef-revisao"
          ref={tituloRevisao}
          tabIndex={-1}
          className="text-subtitle text-content"
        >
          Confira a TEF
        </h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {linhas.map(([rotulo, texto]) => (
            <div key={rotulo}>
              <dt className="text-detail text-content-secondary">{rotulo}</dt>
              <dd className="text-body break-words text-content">{texto}</dd>
            </div>
          ))}
          <div>
            <dt className="text-detail text-content-secondary">Valor</dt>
            <dd>
              <Money value={revisao.valor} className="text-subtitle text-content" />
            </dd>
          </div>
        </dl>
        {confirmarTransferencia.erro && (
          <Alert title="Não foi possível concluir a TEF" tone="erro">
            {confirmarTransferencia.erro.mensagem}
          </Alert>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={confirmarTransferencia.executando}
            onClick={() => setRevisao(undefined)}
          >
            Voltar e corrigir
          </Button>
          <Button
            loading={confirmarTransferencia.executando}
            onClick={() => void confirmar(revisao)}
          >
            Confirmar TEF
          </Button>
        </div>
        {confirmarTransferencia.dialogo}
      </section>
    )
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={continuar}
      className="flex max-w-3xl min-w-0 flex-col gap-6"
    >
      <PixCard title="Quem recebe">
        <RadioGroup
          label="Como quer escolher a conta de destino?"
          options={modos}
          value={modo}
          onValueChange={(opcao) => {
            setModo(opcao)
            setErroGrupo('')
            setErros({})
          }}
        />
        {modo === 'grupo' ? (
          <Select
            label="Conta do grupo"
            placeholder="Selecione a conta"
            options={demaisContas.map((conta) => ({
              value: conta.id,
              label: `${conta.razaoSocial} · ${conta.agencia} / ${conta.conta}`,
            }))}
            value={grupo}
            onValueChange={(id) => {
              setGrupo(id)
              setErroGrupo('')
            }}
            error={erroGrupo}
          />
        ) : (
          <>
            <DestinoFields
              value={manual}
              campos={camposManuais}
              errors={erros}
              onChange={(destino) => {
                setManual(destino)
                setBusca(undefined)
                setUsarFavorecido(false)
                setErros({})
              }}
            />
            {!usarFavorecido && (
              <div>
                <Button
                  variant="secondary"
                  onClick={localizarTitular}
                  loading={consulta.carregando}
                >
                  Buscar titular
                </Button>
              </div>
            )}
            <ConsultaEstado
              {...consulta}
              erro={consulta.erro?.codigo === 'nao-encontrado' ? null : consulta.erro}
              vazio={consulta.erro?.codigo === 'nao-encontrado'}
              tituloVazio="Titular não encontrado"
              mensagemVazia="Confira a agência e a conta com dígito."
            />
          </>
        )}
        {titular && (
          <dl className="rounded-md bg-surface-raised p-4" aria-live="polite">
            <dt className="text-detail text-content-secondary">Titular da conta</dt>
            <dd className="text-body font-bold text-content">{titular.destino.nome}</dd>
          </dl>
        )}
      </PixCard>
      <PixCard title="Valor">
        <TextField
          label="Valor da transferência"
          prefix="R$"
          inputMode="numeric"
          placeholder="0,00"
          value={valor}
          error={erroValor}
          onChange={(event) => {
            setValor(maskValor(event.target.value))
            setErroValor('')
          }}
        />
        <div>
          <Button type="submit" disabled={consulta.carregando}>
            Continuar
          </Button>
        </div>
      </PixCard>
    </form>
  )
}
