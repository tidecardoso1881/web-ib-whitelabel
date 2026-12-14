import { Clock } from 'lucide-react'
import { useState } from 'react'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { Money } from '@/components/data/Money'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { Button } from '@/components/actions/Button'
import { PageHeader } from '@/components/navigation/PageHeader'
import { cn } from '@/lib/cn'
import { useAutorizar } from '@/features/conta/comum/useAutorizar'
import { servicos } from '@/servicos'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import {
  INICIOS_NOTURNO,
  type ConfiguracaoLimites,
  type LimitePessoa,
  type Limites,
  type PessoaLimiteId,
  type TipoLimiteId,
} from '@/servicos/contratos/limites'
import { AjustarLimiteSheet } from './AjustarLimiteSheet'
import { NOME_PESSOA } from './pessoas'
import { usoDiurno, usoNoturno, type UsoPeriodo } from './periodos'

const TIPOS: TipoLimiteId[] = ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras']

const OPCOES_PESSOA = (Object.keys(NOME_PESSOA) as PessoaLimiteId[]).map((p) => ({
  value: p,
  label: NOME_PESSOA[p],
}))

/** Cor da barra: só reforça o percentual, que também aparece em texto. */
function corDaBarra(percentual: number) {
  if (percentual >= 90) return 'bg-danger'
  if (percentual >= 70) return 'bg-warning'
  return 'bg-success'
}

function Periodo({ titulo, faixa, uso }: { titulo: string; faixa?: string; uso: UsoPeriodo }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-detail font-bold text-brand-primary">{titulo}</h4>
        {faixa && <span className="text-caption text-content-secondary">{faixa}</span>}
      </div>
      <dl className="flex flex-col gap-1.5 text-detail">
        {[
          ['Total', uso.total],
          ['Usado', uso.usado],
          ['Disponível', uso.disponivel],
        ].map(([rotulo, valor]) => (
          <div
            key={rotulo as string}
            className="flex min-h-7 items-center justify-between gap-3 rounded-sm bg-surface-raised px-3 py-1"
          >
            <dt>{rotulo as string}</dt>
            <dd>
              <Money value={valor as number} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center gap-3">
        <div aria-hidden className="h-2 flex-1 overflow-hidden rounded-pill bg-surface-raised">
          <div
            className={cn('h-full rounded-pill', corDaBarra(uso.percentual))}
            style={{ width: `${uso.percentual}%` }}
          />
        </div>
        <span className="text-caption whitespace-nowrap text-content-secondary">
          {uso.percentual}% usado
        </span>
      </div>
    </div>
  )
}

interface CartaoProps {
  tipo: TipoLimiteId
  limite: LimitePessoa
  maximo: number
  pedido?: ConfiguracaoLimites['pedidos'][number]
  horarios: Limites['horarios']
  onAjustar: () => void
}

function CartaoTipo({ tipo, limite, maximo, pedido, horarios, onAjustar }: CartaoProps) {
  const faixa = (rotulo: string) => horarios.find((h) => h.rotulo === rotulo)?.faixa
  return (
    <section
      aria-label={tipo}
      className="flex flex-col gap-4 rounded-md border border-line-subtle bg-surface p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="mr-auto text-subtitle text-content">{tipo}</h3>
        {pedido && (
          <Badge tone="atencao" icon={Clock}>
            Em análise
          </Badge>
        )}
        <Button
          variant="secondary"
          size="sm"
          aria-label={`Ajustar limite de ${tipo}`}
          onClick={onAjustar}
        >
          Ajustar
        </Button>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <Periodo titulo="Diurno" faixa={faixa('Diurno')} uso={usoDiurno(limite)} />
        <Periodo titulo="Noturno" faixa={faixa('Noturno')} uso={usoNoturno(limite)} />
      </div>
      <p className="text-detail text-content-secondary">
        Máximo do pacote: <Money value={maximo} />
      </p>
      {pedido && (
        <p className="text-detail text-content">
          Pedido de aumento em análise: <Money value={pedido.valor} />
        </p>
      )}
    </section>
  )
}

export function LimitesPage() {
  const conta = useSession()?.accountId
  const toast = useToast()
  const auth = useAutorizar()
  const [pessoa, setPessoa] = useState<PessoaLimiteId>('pj')
  const [ajustando, setAjustando] = useState<TipoLimiteId | null>(null)

  const limites = useConsulta(
    conta ? ['limites', conta] : null,
    () => servicos.limites.listar({ conta: conta ?? '' }),
    [conta],
  )
  const configuracao = useConsulta(
    conta ? ['limites', conta] : null,
    () => servicos.limites.configuracao({ conta: conta ?? '' }),
    [conta],
  )
  const pedir = useMutacao(servicos.limites.solicitarAumento)
  const mudarInicio = useMutacao(servicos.limites.definirInicioNoturno)

  const dados = limites.dados
  const config = configuracao.dados

  const solicitar = (tipo: TipoLimiteId, valor: number) => {
    setAjustando(null)
    auth.ask(`Ajustar o limite de ${tipo}`, () => {
      pedir
        .executar({ conta: conta ?? '', tipo, pessoa, valor })
        .then((r) =>
          r.resultado === 'aplicado'
            ? toast({ title: `Limite de ${tipo} atualizado` })
            : toast({
                title: 'Pedido de aumento enviado para análise',
                description: `O limite de ${tipo} continua o mesmo até a resposta.`,
              }),
        )
        .catch((e: { mensagem?: string }) =>
          toast({
            title: 'Não foi possível ajustar o limite',
            description: e.mensagem,
            tone: 'erro',
          }),
        )
    })
  }

  const trocarInicio = (inicio: string) => {
    const hora = Number(inicio) as (typeof INICIOS_NOTURNO)[number]
    mudarInicio
      .executar({ conta: conta ?? '', inicio: hora })
      .then(() => toast({ title: `Noturno passa a começar às ${hora}h` }))
      .catch((e: { mensagem?: string }) =>
        toast({
          title: 'Não foi possível mudar o horário',
          description: e.mensagem,
          tone: 'erro',
        }),
      )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Limites"
        subtitle="Veja o uso por tipo e horário e ajuste o que a conta pode movimentar."
        crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Limites' }]}
      />
      <ConsultaEstado
        carregando={limites.carregando || configuracao.carregando}
        erro={limites.erro ?? configuracao.erro}
        recarregar={() => {
          limites.recarregar()
          configuracao.recarregar()
        }}
        vazio={!dados || !config}
        tituloVazio="Nenhum limite encontrado"
      >
        {dados && config && (
          <>
            <ChipGroup
              label="Pessoa"
              options={OPCOES_PESSOA}
              value={pessoa}
              onValueChange={(v) => setPessoa(v as PessoaLimiteId)}
            />
            <section aria-labelledby="limites-tipos" className="flex flex-col gap-4">
              <h2 id="limites-tipos" className="text-subtitle text-content">
                Limites por tipo
              </h2>
              <p className="text-detail text-content-secondary">
                Período diurno: {dados.periodo}. O noturno é 20% do limite diurno do tipo.
              </p>
              <div className="grid gap-4 xl:grid-cols-2">
                {TIPOS.map((tipo) => (
                  <CartaoTipo
                    key={tipo}
                    tipo={tipo}
                    limite={dados.tipos[tipo][pessoa]}
                    maximo={config.maximos[tipo][pessoa]}
                    pedido={config.pedidos.find((p) => p.tipo === tipo && p.pessoa === pessoa)}
                    horarios={dados.horarios}
                    onAjustar={() => setAjustando(tipo)}
                  />
                ))}
              </div>
            </section>
            <section
              aria-labelledby="limites-horarios"
              className="flex flex-col gap-4 rounded-md border border-line-subtle bg-surface p-5"
            >
              <h2 id="limites-horarios" className="text-subtitle text-content">
                Horários
              </h2>
              <ul className="flex flex-col gap-2">
                {dados.horarios.map((h) => (
                  <li
                    key={h.rotulo}
                    className="flex min-h-7 items-center justify-between gap-3 rounded-sm bg-surface-raised px-3 py-1 text-detail"
                  >
                    <span className="font-bold">{h.rotulo}</span>
                    <span>{h.faixa}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-2">
                <p className="text-detail text-content-secondary">Início do noturno</p>
                <ChipGroup
                  label="Início do noturno"
                  options={INICIOS_NOTURNO.map((h) => ({ value: String(h), label: `${h}h` }))}
                  value={String(config.inicioNoturno)}
                  onValueChange={trocarInicio}
                />
              </div>
            </section>
            {ajustando && (
              <AjustarLimiteSheet
                key={`${ajustando}-${pessoa}`}
                tipo={ajustando}
                pessoa={pessoa}
                atual={dados.tipos[ajustando][pessoa].total}
                maximo={config.maximos[ajustando][pessoa]}
                onClose={() => setAjustando(null)}
                onConfirmar={(valor) => solicitar(ajustando, valor)}
              />
            )}
          </>
        )}
      </ConsultaEstado>
      {auth.dialogs}
    </div>
  )
}
