import { Ban, Lock, LockOpen, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useToast } from '@/components/feedback/toastContext'
import { PageHeader } from '@/components/navigation/PageHeader'
import { useAutorizar } from '@/features/conta/comum/useAutorizar'
import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import {
  MOTIVO_LABEL,
  TIPO_LABEL,
  type Cartao,
  type MotivoCancelamento,
} from '@/servicos/contratos/cartoes'
import { CartaoVisual } from '../comum/CartaoVisual'
import { EtapasCartao } from '../comum/EtapasCartao'
import { SituacaoBadge } from '../comum/SituacaoBadge'
import { useCartao, useContaId } from '../comum/hooks'
import { CancelarCartao } from './CancelarCartao'
import { ComprasCartao } from './ComprasCartao'

const linkVoltar =
  'inline-flex h-control-sm items-center gap-2 rounded-md border border-brand-primary px-4 text-detail text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus'

/**
 * Cartão (H10.2 a H10.4): o desenho, o limite e o gasto, as compras do mês agrupadas por dia,
 * e as ações de bloquear, desbloquear e cancelar (com token) e de pedir a segunda via.
 */
export function CartaoPage() {
  const { id = '' } = useParams()
  const cartao = useCartao(id)
  const dados = cartao.dados
  const titulo = dados ? `Cartão final ${dados.final}` : 'Cartão'
  const crumbs = [
    { label: 'Início', to: '/banco' },
    { label: 'Cartões', to: '/banco/cartoes' },
    { label: titulo },
  ]

  if (cartao.erro?.codigo === 'nao-encontrado') {
    return (
      <>
        <PageHeader title="Cartão" crumbs={crumbs} />
        <EmptyState
          kind="sem-resultado"
          title="Não encontramos esse cartão"
          action={
            <Link to="/banco/cartoes" className={linkVoltar}>
              Voltar para Cartões
            </Link>
          }
        >
          Confira o endereço ou volte para a lista de cartões.
        </EmptyState>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={titulo}
        subtitle={dados ? `Portador: ${dados.portador}` : undefined}
        crumbs={crumbs}
      />
      <ConsultaEstado
        carregando={cartao.carregando && !dados}
        erro={cartao.erro}
        recarregar={cartao.recarregar}
      >
        {dados && <Detalhe cartao={dados} />}
      </ConsultaEstado>
    </>
  )
}

function Detalhe({ cartao }: { cartao: Cartao }) {
  const conta = useContaId()
  const toast = useToast()
  const auth = useAutorizar()
  const bloquear = useMutacao(servicos.cartoes.bloquear)
  const cancelar = useMutacao(servicos.cartoes.cancelar)
  const segundaVia = useMutacao(servicos.cartoes.pedirSegundaVia)
  const [cancelando, setCancelando] = useState(false)

  const falhou = (erro: { mensagem?: string }) =>
    toast({ title: 'Não foi possível concluir', description: erro.mensagem, tone: 'erro' })

  const alternarBloqueio = () => {
    const bloquearAgora = cartao.situacao === 'ativo'
    auth.ask(`${bloquearAgora ? 'Bloquear' : 'Desbloquear'} o cartão final ${cartao.final}`, () => {
      bloquear.executar({ conta, id: cartao.id, bloquear: bloquearAgora }).then(
        () =>
          toast({
            title: bloquearAgora ? 'Cartão bloqueado' : 'Cartão desbloqueado',
            description: `O cartão final ${cartao.final} está ${bloquearAgora ? 'bloqueado' : 'ativo'}.`,
          }),
        falhou,
      )
    })
  }

  const cancelarCartao = (motivo: MotivoCancelamento) =>
    auth.ask(`Cancelar o cartão final ${cartao.final}`, () => {
      cancelar.executar({ conta, id: cartao.id, motivo }).then(
        () =>
          toast({
            title: 'Cartão cancelado',
            description: `O cartão final ${cartao.final} foi cancelado.`,
          }),
        falhou,
      )
    })

  const pedirSegundaVia = () =>
    segundaVia.executar({ conta, id: cartao.id }).then(
      () =>
        toast({
          title: 'Segunda via pedida',
          description: 'Acompanhe a entrega nas etapas do cartão.',
        }),
      falhou,
    )

  const ativo = cartao.situacao === 'ativo'
  const bloqueado = cartao.situacao === 'bloqueado'
  const cancelado = cartao.situacao === 'cancelado'
  const aCaminho = cartao.situacao === 'a-caminho'

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-label="Resumo do cartão"
        className="flex flex-wrap items-start gap-8 rounded-lg bg-surface p-6 shadow-card"
      >
        <CartaoVisual cartao={cartao} />
        <div className="flex min-w-64 flex-1 flex-col gap-5">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 lg:grid-cols-4">
            <Dado nome="Situação">
              <SituacaoBadge situacao={cartao.situacao} />
            </Dado>
            <Dado nome="Tipo">{TIPO_LABEL[cartao.tipo]}</Dado>
            <Dado nome="Limite">
              <Money value={cartao.limite} />
            </Dado>
            <Dado nome="Gasto do mês">
              <Money value={cartao.gastoMes} />
            </Dado>
            <Dado nome="Disponível">
              <Money value={Math.max(cartao.limite - cartao.gastoMes, 0)} />
            </Dado>
            {cancelado && cartao.motivoCancelamento && (
              <Dado nome="Motivo do cancelamento">{MOTIVO_LABEL[cartao.motivoCancelamento]}</Dado>
            )}
          </dl>
          <div className="flex flex-wrap gap-3">
            {ativo && (
              <Button variant="secondary" icon={Lock} onClick={alternarBloqueio}>
                Bloquear
              </Button>
            )}
            {bloqueado && (
              <Button variant="secondary" icon={LockOpen} onClick={alternarBloqueio}>
                Desbloquear
              </Button>
            )}
            {(ativo || bloqueado) && (
              <Button variant="ghost" icon={Ban} onClick={() => setCancelando(true)}>
                Cancelar cartão
              </Button>
            )}
            {cancelado && (
              <Button
                icon={Truck}
                loading={segundaVia.executando}
                loadingText="Pedindo"
                onClick={pedirSegundaVia}
              >
                Pedir segunda via
              </Button>
            )}
          </div>
        </div>
      </section>

      {bloqueado && (
        <Alert tone="atencao" title="Compras recusadas">
          Compras estão recusadas. Desbloqueie para voltar a usar.
        </Alert>
      )}
      {cancelado && (
        <Alert tone="info" title="Sem uso">
          Este cartão não funciona mais. Peça uma segunda via para receber um novo.
        </Alert>
      )}

      {aCaminho && cartao.etapa ? (
        <section
          aria-labelledby="entrega-titulo"
          className="flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
        >
          <h2 id="entrega-titulo" className="text-subtitle text-content">
            Entrega do cartão
          </h2>
          <EtapasCartao etapa={cartao.etapa} />
        </section>
      ) : (
        <div className="rounded-lg bg-surface p-6 shadow-card">
          <ComprasCartao cartaoId={cartao.id} />
        </div>
      )}

      <CancelarCartao
        open={cancelando}
        onOpenChange={setCancelando}
        final={cartao.final}
        onConfirmar={cancelarCartao}
      />
      {auth.dialogs}
    </div>
  )
}

function Dado({ nome, children }: { nome: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-detail text-content-secondary">{nome}</dt>
      <dd className="text-body text-content">{children}</dd>
    </div>
  )
}
