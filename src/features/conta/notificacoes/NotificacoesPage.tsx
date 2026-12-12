import { CheckCheck, ChevronRight, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/actions/Button'
import { Checkbox } from '@/components/controls/Checkbox'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { Pagination } from '@/components/data/Pagination'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { servicos } from '@/servicos'
import { useConsulta, useMutacao } from '@/servicos/react'
import type { Notificacao } from '@/servicos/contratos/notificacoes'
import { ContaPageHeader } from '../comum/ContaPageHeader'
import { useUsuarioId } from '../comum/usePerfil'
import { DESTINO_NOTIFICACAO } from '../rotas'
import { FILTROS, TIPO, dataHora, paramsDoFiltro, type Filtro } from './notificacoes'

const TAMANHO = 10

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`
}

/**
 * Notificações (H12.7): lista com filtro por estado e tipo, seleção, "Marcar como lidas",
 * "Limpar" com confirmação e "Abrir" para a tela de cada aviso. O sino do topo lê o mesmo
 * serviço e se atualiza junto.
 */
export function NotificacoesPage() {
  const usuario = useUsuarioId()
  const navigate = useNavigate()
  const toast = useToast()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [pagina, setPagina] = useState(1)
  const [selecionadas, setSelecionadas] = useState<ReadonlySet<string>>(new Set())
  const [confirmando, setConfirmando] = useState(false)

  const lista = useConsulta(
    usuario ? ['notificacoes', usuario] : null,
    () =>
      servicos.notificacoes.listar({
        usuario,
        pagina,
        tamanho: TAMANHO,
        ...paramsDoFiltro(filtro),
      }),
    [usuario, filtro, pagina],
  )
  const marcar = useMutacao(servicos.notificacoes.marcarLidas)
  const limpar = useMutacao(servicos.notificacoes.limpar)

  const dados = lista.dados
  const itens = dados?.itens ?? []
  const total = dados?.total ?? 0
  const totalPaginas = Math.max(1, Math.ceil(total / TAMANHO))

  // Depois de limpar ou marcar, a página pode ter deixado de existir: volta para a última.
  useEffect(() => {
    if (dados && pagina > totalPaginas) setPagina(totalPaginas)
  }, [dados, pagina, totalPaginas])

  // A seleção só vale para o que ainda aparece na lista.
  const idsVisiveis = new Set(itens.map((n) => n.id))
  const marcadas = itens.filter((n) => selecionadas.has(n.id))
  const naoLidasMarcadas = marcadas.filter((n) => !n.lida)
  const todasMarcadas = itens.length > 0 && marcadas.length === itens.length

  const trocarFiltro = (novo: string) => {
    setFiltro(novo as Filtro)
    setPagina(1)
    setSelecionadas(new Set())
  }
  const alternar = (id: string, ligado: boolean) =>
    setSelecionadas((atual) => {
      const proximo = new Set([...atual].filter((x) => idsVisiveis.has(x)))
      if (ligado) proximo.add(id)
      else proximo.delete(id)
      return proximo
    })
  const alternarTodas = (ligado: boolean) =>
    setSelecionadas(ligado ? new Set(itens.map((n) => n.id)) : new Set())

  const falhou = (titulo: string) =>
    toast({ title: titulo, description: 'Tente de novo em instantes.', tone: 'erro' })

  const marcarLidas = async (ids: string[]) => {
    if (ids.length === 0) return
    try {
      await marcar.executar({ usuario, ids })
      toast({ title: ids.length === 1 ? 'Notificação lida' : 'Notificações lidas' })
    } catch {
      falhou('Não foi possível marcar como lidas')
    }
  }

  const limparSelecionadas = async () => {
    const ids = marcadas.map((n) => n.id)
    try {
      await limpar.executar({ usuario, ids })
      setSelecionadas(new Set())
      setConfirmando(false)
      toast({ title: ids.length === 1 ? 'Notificação limpa' : 'Notificações limpas' })
    } catch {
      setConfirmando(false)
      falhou('Não foi possível limpar')
    }
  }

  const abrir = (n: Notificacao) => {
    if (!n.destino) return
    if (!n.lida) void servicos.notificacoes.marcarLidas({ usuario, ids: [n.id] }).catch(() => {})
    navigate(DESTINO_NOTIFICACAO[n.destino])
  }

  const naoLidas = dados?.naoLidas ?? 0
  const filtrando = filtro !== 'todas'

  return (
    <>
      <ContaPageHeader
        title="Notificações"
        subtitle={
          dados ? plural(naoLidas, 'notificação não lida', 'notificações não lidas') : undefined
        }
      />
      <div className="flex flex-col gap-5">
        <ChipGroup
          label="Filtrar notificações"
          options={FILTROS}
          value={filtro}
          onValueChange={trocarFiltro}
        />
        <ConsultaEstado
          carregando={lista.carregando}
          erro={lista.erro}
          recarregar={lista.recarregar}
          vazio={itens.length === 0 && total === 0}
          tituloVazio={filtrando ? 'Nenhuma notificação neste filtro' : 'Você não tem notificações'}
          mensagemVazia={
            filtrando
              ? 'Escolha outro filtro para ver mais avisos.'
              : 'Quando houver um aviso novo, ele aparece aqui.'
          }
        >
          <div className="flex flex-wrap items-center gap-3">
            <Checkbox
              label="Selecionar tudo"
              checked={todasMarcadas ? true : marcadas.length > 0 ? 'indeterminate' : false}
              onCheckedChange={alternarTodas}
            />
            <span className="mr-auto text-detail text-content-secondary" aria-live="polite">
              {marcadas.length > 0 && plural(marcadas.length, 'selecionada', 'selecionadas')}
            </span>
            <Button
              variant="secondary"
              size="sm"
              icon={CheckCheck}
              disabled={naoLidasMarcadas.length === 0}
              loading={marcar.executando}
              onClick={() => void marcarLidas(naoLidasMarcadas.map((n) => n.id))}
            >
              Marcar como lidas
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Trash2}
              disabled={marcadas.length === 0}
              onClick={() => setConfirmando(true)}
            >
              Limpar
            </Button>
          </div>
          <ul aria-label="Notificações" className="flex flex-col">
            {itens.map((n) => {
              const { label, Icon } = TIPO[n.tipo]
              return (
                <li key={n.id} className="flex items-start gap-4 border-b border-line-subtle py-4">
                  <Checkbox
                    hideLabel
                    label={`Selecionar: ${n.titulo}`}
                    checked={selecionadas.has(n.id)}
                    onCheckedChange={(ligado) => alternar(n.id, ligado)}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1.5 text-caption text-content-secondary">
                        <Icon aria-hidden className="size-4" />
                        {label}
                      </span>
                      <time dateTime={n.criadaEm} className="text-caption text-content-secondary">
                        {dataHora(n.criadaEm)}
                      </time>
                    </div>
                    <p
                      className={
                        n.lida ? 'text-body text-content' : 'text-body font-bold text-content'
                      }
                    >
                      {n.titulo}
                    </p>
                    <p className="text-detail text-content-secondary">{n.mensagem}</p>
                  </div>
                  <Badge tone={n.lida ? 'neutro' : 'info'}>{n.lida ? 'Lida' : 'Nova'}</Badge>
                  <div className="flex shrink-0 items-center gap-2">
                    {!n.lida && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={CheckCheck}
                        aria-label={`Marcar como lida: ${n.titulo}`}
                        onClick={() => void marcarLidas([n.id])}
                      >
                        Marcar como lida
                      </Button>
                    )}
                    {n.destino && (
                      <Button
                        variant="secondary"
                        size="sm"
                        iconEnd={ChevronRight}
                        aria-label={`Abrir: ${n.titulo}`}
                        onClick={() => abrir(n)}
                      >
                        Abrir
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          {total > TAMANHO && (
            <Pagination
              label="Paginação das notificações"
              pageIndex={pagina - 1}
              pageCount={totalPaginas}
              pageSize={TAMANHO}
              total={total}
              onPageChange={(i) => {
                setPagina(i + 1)
                setSelecionadas(new Set())
              }}
            />
          )}
        </ConsultaEstado>
      </div>
      <ConfirmDialog
        open={confirmando}
        onOpenChange={setConfirmando}
        title={
          marcadas.length === 1
            ? 'Limpar a notificação selecionada?'
            : `Limpar as ${marcadas.length} notificações selecionadas?`
        }
        confirmLabel="Sim, limpar"
        loading={limpar.executando}
        onConfirm={() => void limparSelecionadas()}
      >
        <p>Elas saem da lista e não voltam.</p>
      </ConfirmDialog>
    </>
  )
}
