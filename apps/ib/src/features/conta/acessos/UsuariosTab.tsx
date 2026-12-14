import { Lock, Pencil, Unlock } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge, type BadgeTone } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { SearchField } from '@/components/fields/SearchField'
import { Select } from '@/components/fields/Select'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { servicos } from '@/servicos'
import {
  PERFIL_LABEL,
  STATUS_LABEL,
  statusUsuarioSchema,
  type StatusUsuario,
  type UsuarioDaConta,
} from '@/servicos/contratos/acessos'
import { useMutacao, useConsulta } from '@/servicos/react'
import { useAutorizar } from '../comum/useAutorizar'
import { UsuarioForm, type DadosUsuario } from './UsuarioForm'

const TODOS = 'todos'

const tomDoStatus: Record<StatusUsuario, BadgeTone> = {
  ativo: 'sucesso',
  bloqueado: 'erro',
  'convite-enviado': 'info',
}

const opcoesStatus = [
  { value: TODOS, label: 'Todos os status' },
  ...statusUsuarioSchema.options.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
]

const col = columnsFor<UsuarioDaConta>()
const colunas = col.columns([
  col.accessor('nome', {
    header: 'Nome',
    sortFn: 'text',
    cell: (c) => (
      <span className="flex items-center gap-2">
        {c.getValue()}
        {c.row.original.eu && <span className="text-caption text-content-secondary">(você)</span>}
      </span>
    ),
  }),
  col.accessor('email', { header: 'E-mail', sortFn: 'text' }),
  col.accessor('perfil', {
    header: 'Perfil',
    sortFn: 'text',
    cell: (c) => PERFIL_LABEL[c.getValue()],
  }),
  col.accessor('alcada', {
    header: 'Alçada',
    sortFn: 'basic',
    cell: (c) => <Money value={c.getValue()} />,
  }),
  col.accessor('status', {
    header: 'Status',
    sortFn: 'text',
    cell: (c) => <Badge tone={tomDoStatus[c.getValue()]}>{STATUS_LABEL[c.getValue()]}</Badge>,
  }),
])

/** Lista de usuários da conta, com busca, filtro por status, edição e bloqueio. */
export function UsuariosTab({
  conta,
  usuario,
  novoAberto,
  onNovoFechar,
}: {
  conta: string
  usuario: string
  novoAberto: boolean
  onNovoFechar: () => void
}) {
  const toast = useToast()
  const auth = useAutorizar()
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState(TODOS)
  const [editando, setEditando] = useState<UsuarioDaConta | null>(null)
  const [bloqueio, setBloqueio] = useState<UsuarioDaConta | null>(null)
  const [erroEmail, setErroEmail] = useState<string>()

  const lista = useConsulta(
    ['acessos', conta],
    () =>
      servicos.acessos.listar({
        conta,
        usuario,
        busca: busca.trim() || undefined,
        status: status === TODOS ? undefined : (status as StatusUsuario),
      }),
    [conta, usuario, busca, status],
  )
  const criar = useMutacao(servicos.acessos.criar)
  const atualizar = useMutacao(servicos.acessos.atualizar)
  const bloquear = useMutacao(servicos.acessos.bloquear)

  const filtrando = busca.trim() !== '' || status !== TODOS
  const usuarios = lista.dados ?? []

  const convidar = (d: DadosUsuario) => {
    setErroEmail(undefined)
    auth.ask(`convite para ${d.nome}`, () => {
      criar
        .executar({ conta, executadoPor: usuario, ...d })
        .then((novo) => {
          toast({ title: 'Convite enviado', description: `${novo.nome} foi convidado.` })
          onNovoFechar()
        })
        .catch((e: { codigo?: string; mensagem?: string }) => {
          if (e.codigo === 'validacao') setErroEmail(e.mensagem)
          else toast({ title: 'Não foi possível convidar', description: e.mensagem, tone: 'erro' })
        })
    })
  }

  const salvar = (d: DadosUsuario) => {
    if (!editando) return
    atualizar
      .executar({
        conta,
        executadoPor: usuario,
        id: editando.id,
        perfil: d.perfil,
        alcada: d.alcada,
      })
      .then((u) => {
        toast({ title: 'Usuário atualizado', description: `${u.nome} foi salvo.` })
        setEditando(null)
      })
      .catch((e: { mensagem?: string }) =>
        toast({ title: 'Não foi possível salvar', description: e.mensagem, tone: 'erro' }),
      )
  }

  const confirmarBloqueio = () => {
    if (!bloqueio) return
    const alvo = bloqueio
    const bloquearAgora = alvo.status !== 'bloqueado'
    bloquear
      .executar({ conta, executadoPor: usuario, id: alvo.id, bloquear: bloquearAgora })
      .then(() => {
        toast({
          title: bloquearAgora ? 'Usuário bloqueado' : 'Usuário desbloqueado',
          description: alvo.nome,
        })
        setBloqueio(null)
      })
      .catch((e: { mensagem?: string }) => {
        setBloqueio(null)
        toast({ title: 'Não foi possível concluir', description: e.mensagem, tone: 'erro' })
      })
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-4">
        <SearchField
          label="Buscar usuário por nome ou e-mail"
          placeholder="Buscar por nome ou e-mail"
          value={busca}
          onValueChange={setBusca}
          className="w-full max-w-sm"
        />
        <Select
          label="Status"
          size="sm"
          options={opcoesStatus}
          value={status}
          onValueChange={setStatus}
          className="w-52"
        />
      </div>

      <ConsultaEstado
        carregando={lista.carregando}
        erro={lista.erro}
        recarregar={lista.recarregar}
        vazio={usuarios.length === 0}
        tituloVazio={filtrando ? 'Nenhum usuário encontrado' : 'Nenhum usuário cadastrado'}
        mensagemVazia={
          filtrando ? 'Mude a busca ou o status.' : 'Use "Novo usuário" para convidar alguém.'
        }
      >
        <DataTable
          caption="Usuários da conta"
          data={usuarios}
          columns={colunas}
          getRowId={(u) => u.id}
          getRowLabel={(u) => `usuário ${u.nome}`}
          pageSize={10}
          rowActions={(u) => (
            <span className="inline-flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                icon={Pencil}
                aria-label={`Editar ${u.nome}`}
                onClick={() => setEditando(u)}
              >
                <span className="max-lg:sr-only">Editar</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={u.status === 'bloqueado' ? Unlock : Lock}
                disabled={u.eu}
                title={u.eu ? 'Você não pode bloquear o seu próprio acesso.' : undefined}
                aria-label={
                  u.eu
                    ? `Bloquear ${u.nome} (indisponível: você não pode bloquear o seu próprio acesso)`
                    : `${u.status === 'bloqueado' ? 'Desbloquear' : 'Bloquear'} ${u.nome}`
                }
                onClick={() => setBloqueio(u)}
              >
                <span className="max-lg:sr-only">
                  {u.status === 'bloqueado' ? 'Desbloquear' : 'Bloquear'}
                </span>
              </Button>
            </span>
          )}
        />
        {usuarios.some((u) => u.eu) && (
          <p className="mt-3 text-caption text-content-secondary">
            Você não pode bloquear o seu próprio acesso.
          </p>
        )}
      </ConsultaEstado>

      {novoAberto && (
        <UsuarioForm
          erroDoServico={erroEmail}
          ocupado={criar.executando}
          onOpenChange={(o) => {
            if (!o) {
              setErroEmail(undefined)
              onNovoFechar()
            }
          }}
          onSubmit={convidar}
        />
      )}
      {editando && (
        <UsuarioForm
          key={editando.id}
          editando={editando}
          ocupado={atualizar.executando}
          onOpenChange={(o) => !o && setEditando(null)}
          onSubmit={salvar}
        />
      )}
      <ConfirmDialog
        open={!!bloqueio}
        onOpenChange={(o) => !o && setBloqueio(null)}
        title={
          bloqueio?.status === 'bloqueado'
            ? `Desbloquear ${bloqueio.nome}?`
            : `Bloquear ${bloqueio?.nome ?? ''}?`
        }
        confirmLabel={bloqueio?.status === 'bloqueado' ? 'Sim, desbloquear' : 'Sim, bloquear'}
        loading={bloquear.executando}
        onConfirm={confirmarBloqueio}
      >
        {bloqueio?.status === 'bloqueado'
          ? 'A pessoa volta a entrar no banco com o perfil que tinha.'
          : 'A pessoa deixa de entrar no banco até você desbloquear.'}
      </ConfirmDialog>
      {auth.dialogs}
    </div>
  )
}
