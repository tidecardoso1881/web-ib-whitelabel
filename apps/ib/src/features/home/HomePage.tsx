import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { LayoutDashboard, Plus, RotateCcw } from 'lucide-react'
import { format, isToday, isYesterday, subDays } from 'date-fns'
import { useEffect, useState } from 'react'
import { useBlocker } from 'react-router'
import { Button } from '@ib/ui/actions/Button'
import { PageHeader } from '@ib/ui/navigation/PageHeader'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { Skeleton, SkeletonGroup } from '@ib/ui/feedback/Skeleton'
import { useToast } from '@ib/ui/feedback/toastContext'
import { ConfirmDialog } from '@ib/ui/overlays/ConfirmDialog'
import { Sheet } from '@ib/ui/overlays/Sheet'
import { cn } from '@ib/ui/lib/cn'
import { isPortalPreview } from '@/lib/portalPreview'
import { assinar, demoUser, servicos } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'
import { useBrand } from '@ib/ui/theme/BrandContext'
import { brandKeyOf, layoutKey, move, WIDGET_IDS, type WidgetId } from './layout'
import { useHomeLayout } from './useHomeLayout'
import { WidgetCard } from './WidgetCard'
import { WIDGETS } from './widgets/registry'

const title = (id: string | number) => WIDGETS[id as WidgetId]?.title ?? String(id)

async function consultarExtrato(conta: string) {
  const agora = new Date()
  const dia = (dias: number) => format(subDays(agora, dias), 'yyyy-MM-dd')
  const periodo = (dias: number, tamanho = 1) =>
    servicos.lancamentos.listar({
      conta,
      de: dia(dias - 1),
      ate: dia(0),
      status: 'efetivado',
      tamanho,
    })
  const [semana, quinzena, mes, futuros] = await Promise.all([
    periodo(7, 100),
    periodo(15),
    periodo(30),
    servicos.lancamentos.listar({ conta, status: 'futuro', tamanho: 100 }),
  ])
  return { semana, quinzena, mes, futuros }
}

export interface Movimento {
  id: string
  dia: 'hoje' | 'ontem'
  canal: 'Pix' | 'TED' | 'TEF' | 'Pagamentos'
  tipo: string
  contraparte: string
  valor: number
  acao?: 'comprovante' | 'devolver'
}

export type DadosConta = NonNullable<ReturnType<typeof useDadosHome>['dados']>

function useDadosHome(conta: string | null | undefined) {
  const widgets = useConsulta(
    conta ? ['home', conta] : null,
    () => servicos.home.widgets({ conta: conta ?? '' }),
    [conta],
  )
  const atualizarWidgets = widgets.recarregar
  useEffect(() => assinar('pix', atualizarWidgets), [atualizarWidgets])
  const extrato = useConsulta(
    conta ? ['lancamentos', conta] : null,
    () => consultarExtrato(conta ?? ''),
    [conta],
  )
  const aprovacoes = useConsulta(
    conta ? ['aprovacoes', conta] : null,
    () => servicos.aprovacoes.listar({ conta: conta ?? '', tamanho: 1 }),
    [conta],
  )
  const limites = useConsulta(
    conta ? ['limites', conta] : null,
    () => servicos.limites.listar({ conta: conta ?? '' }),
    [conta],
  )
  const usuario = useSession()?.userId ?? ''
  // O card Multicontas mostra os mesmos totais da tela Multicontas (mesmo serviço).
  const multicontas = useConsulta(
    usuario ? ['multicontas', usuario] : null,
    () => servicos.multicontas.consolidado({ usuario }),
    [usuario],
  )
  const falha = [widgets, extrato, aprovacoes, limites, multicontas].find(
    (consulta) => consulta.erro,
  )
  const estado = {
    erro: falha?.erro ?? null,
    recarregar: () => {
      widgets.recarregar()
      extrato.recarregar()
      aprovacoes.recarregar()
      limites.recarregar()
      multicontas.recarregar()
    },
    carregando:
      !falha &&
      !!conta &&
      (widgets.carregando ||
        extrato.carregando ||
        aprovacoes.carregando ||
        limites.carregando ||
        multicontas.carregando),
  }
  if (
    !conta ||
    !widgets.dados ||
    !extrato.dados ||
    !aprovacoes.dados ||
    !limites.dados ||
    !multicontas.dados
  )
    return { ...estado, dados: null }

  const { devolviveis, ...complementos } = widgets.dados
  const movimentos = extrato.dados.semana.itens.flatMap((l): Movimento[] => {
    const data = new Date(l.data.length === 10 ? `${l.data}T00:00:00` : l.data)
    const hoje = isToday(data)
    if (!hoje && !isYesterday(data)) return []
    const canal =
      l.canal === 'Pix' || l.canal === 'TED' || l.canal === 'TEF' ? l.canal : 'Pagamentos'
    const devolvivel = canal === 'Pix' && l.valor > 0 && devolviveis.includes(l.id)
    return [
      {
        id: l.id,
        dia: hoje ? 'hoje' : 'ontem',
        canal,
        tipo: l.tipo,
        contraparte: l.contraparte,
        valor: l.valor,
        acao: devolvivel ? 'devolver' : 'comprovante',
      },
    ]
  })

  const grupos = [
    { tipo: 'Transferências e pagamentos', pendentes: 0 },
    { tipo: 'Instrução de cobrança', pendentes: 0 },
    { tipo: 'Troca de cedente', pendentes: 0 },
    { tipo: 'Crédito', pendentes: 0 },
  ]
  for (const [tipo, quantidade] of Object.entries(aprovacoes.dados.pendentesPorTipo)) {
    const grupo = grupos.find((g) => g.tipo === tipo) ?? grupos[0]
    grupo.pendentes += quantidade
  }
  const { semana, quinzena, mes, futuros } = extrato.dados
  return {
    ...estado,
    dados: {
      ...complementos,
      extrato: { '7': semana, '15': quinzena, '30': mes, futuros },
      movimentos,
      movimentosFuturos: futuros.itens,
      aprovacoes: grupos.filter((g) => g.pendentes > 0),
      limites: limites.dados,
      multicontas: {
        ...complementos.multicontas,
        saldoTotal: multicontas.dados.saldoTotal,
        contas: multicontas.dados.quantidadeContas,
        agendadas: multicontas.dados.quantidadeAgendada,
        valorAgendado: multicontas.dados.totalAgendado,
      },
    },
  }
}

/**
 * Home (E4): painel de cards que cada usuário organiza. "Organizar tela" liga os controles
 * de mover, tamanho, largura e tirar; Salvar guarda a arrumação por marca e por usuário.
 */
export function HomePage() {
  const session = useSession()
  const { brand } = useBrand()
  const toast = useToast()
  const { dados, ...consulta } = useDadosHome(session?.accountId)
  const home = useHomeLayout(layoutKey(brandKeyOf(brand), session?.userId ?? 'anonimo'))
  const { layout, editing } = home
  const [gallery, setGallery] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const blocker = useBlocker(home.dirty)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = layout.items.map((i) => i.id)
  const pos = (id: string | number) => `${ids.indexOf(id as WidgetId) + 1} de ${ids.length}`
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Card ${title(active.id)} pego. Posição ${pos(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `Card ${title(active.id)} sobre a posição ${pos(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Card ${title(active.id)} solto na posição ${pos(over.id)}.`
        : `Card ${title(active.id)} solto.`,
    onDragCancel: ({ active }) => `Mover cancelado. O card ${title(active.id)} voltou ao lugar.`,
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    home.update((l) => ({
      ...l,
      items: move(l.items, ids.indexOf(active.id as WidgetId), ids.indexOf(over.id as WidgetId)),
    }))
  }
  const outside = WIDGET_IDS.filter((id) => !ids.includes(id))

  const save = () => {
    home.save()
    toast({ title: 'Home salva' })
  }

  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        crumbs={[{ label: 'Início' }]}
        helpTo="/banco/ajuda"
        title={`Olá, ${demoUser.nome.split(' ')[0]}! Que bom ter você de volta.`}
        subtitle={
          editing
            ? 'Arraste pela alça para mover, use os 3 tracinhos para a altura e o lápis para a largura. O X tira o card; ele volta pela galeria.'
            : 'O resumo da sua empresa. Organize os cards do seu jeito.'
        }
        actions={
          <>
            {editing ? (
              <>
                <Button variant="secondary" size="sm" icon={Plus} onClick={() => setGallery(true)}>
                  Adicionar widget
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={RotateCcw}
                  onClick={() => setConfirmReset(true)}
                >
                  Resetar
                </Button>
                <Button variant="secondary" size="sm" onClick={home.cancel}>
                  Cancelar
                </Button>
                <Button size="sm" onClick={save}>
                  Salvar
                </Button>
              </>
            ) : isPortalPreview ? null : (
              <Button variant="secondary" size="sm" icon={LayoutDashboard} onClick={home.start}>
                Organizar tela
              </Button>
            )}
          </>
        }
      />

      {layout.items.length === 0 ? (
        <EmptyState title="Sua Home está vazia">
          {editing
            ? 'Use "Adicionar widget" para colocar cards.'
            : 'Clique em "Organizar tela" para colocar cards.'}
        </EmptyState>
      ) : consulta.erro || (!consulta.carregando && !dados) ? (
        <ConsultaEstado {...consulta} vazio tituloVazio="Dados da conta indisponíveis" />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable:
                'Para mover o card, aperte Espaço. Use as setas para escolher o lugar e Espaço de novo para soltar, ou Esc para cancelar.',
            },
          }}
        >
          <SortableContext items={ids} strategy={rectSortingStrategy}>
            <Grid loading={!dados} editing={editing}>
              {layout.items.map((item) => {
                const { Component } = WIDGETS[item.id]
                return (
                  <WidgetCard
                    key={item.id}
                    item={item}
                    editing={editing}
                    dados={dados ?? undefined}
                    onChange={(next) =>
                      home.update((l) => ({
                        ...l,
                        items: l.items.map((i) => (i.id === next.id ? next : i)),
                      }))
                    }
                    onRemove={() =>
                      home.update((l) => ({ ...l, items: l.items.filter((i) => i.id !== item.id) }))
                    }
                  >
                    {dados ? (
                      <Component dados={dados} h={item.h} w={item.w} />
                    ) : (
                      <div className="flex h-full flex-col gap-3">
                        <Skeleton className="h-8 w-2/3" />
                        <Skeleton className="min-h-8 flex-1" />
                      </div>
                    )}
                  </WidgetCard>
                )
              })}
            </Grid>
          </SortableContext>
        </DndContext>
      )}

      <Sheet
        open={gallery}
        onOpenChange={setGallery}
        title="Adicionar widget"
        size="sm"
        description="Widgets que estão fora da sua Home"
      >
        {outside.length === 0 ? (
          <EmptyState size="compact" title="Todos os widgets já estão na sua Home" />
        ) : (
          <ul className="flex flex-col gap-2">
            {outside.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    home.update((l) => ({ ...l, items: [...l.items, { id, w: 1, h: 1 }] }))
                    setGallery(false)
                  }}
                  className="flex w-full items-center gap-3 rounded-md bg-surface p-3 text-left hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
                >
                  <span
                    aria-hidden
                    className="grid h-10 w-14 shrink-0 grid-rows-3 gap-1 rounded-sm bg-surface-raised p-1.5"
                  >
                    <span className="w-2/3 rounded-pill bg-brand-primary" />
                    <span className="rounded-pill bg-content-secondary opacity-40" />
                    <span className="w-1/2 rounded-pill bg-content-secondary opacity-40" />
                  </span>
                  <span className="flex-1 text-label text-content">{WIDGETS[id].title}</span>
                  <Plus aria-hidden className="size-4 text-brand-primary" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Voltar a Home para a arrumação original?"
        confirmLabel="Sim, voltar ao original"
        onConfirm={() => {
          home.reset()
          setConfirmReset(false)
        }}
      >
        Os cards voltam para a ordem e o tamanho de fábrica. Nada é guardado até você clicar em
        Salvar.
      </ConfirmDialog>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (open || blocker.state !== 'blocked') return
          home.cancel()
          blocker.proceed()
        }}
        title="Salvar as mudanças da Home?"
        confirmLabel="Salvar e sair"
        cancelLabel="Sair sem salvar"
        onConfirm={() => {
          save()
          blocker.proceed?.()
        }}
      >
        Você mexeu na Home e ainda não salvou.
      </ConfirmDialog>
    </section>
  )
}

function Grid({
  loading,
  editing,
  children,
}: {
  loading: boolean
  editing: boolean
  children: React.ReactNode
}) {
  // Linhas de altura fixa (pequeno = 1, médio = 2, grande = 3). Organizando, abre espaço
  // entre as colunas para os controles que ficam à direita de cada card.
  const cls = cn(
    'grid grid-flow-row-dense auto-rows-60 grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3',
    editing && 'gap-x-12 pr-10',
  )
  return loading ? (
    <SkeletonGroup label="Carregando a Home" className={cls}>
      {children}
    </SkeletonGroup>
  ) : (
    <div className={cls}>{children}</div>
  )
}
