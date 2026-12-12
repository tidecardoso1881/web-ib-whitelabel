import { Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/actions/Button'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import { ContaPageHeader } from '../comum/ContaPageHeader'
import { useAutorizar } from '../comum/useAutorizar'
import { usePerfil, useUsuarioId } from '../comum/usePerfil'
import { PerfilForm } from './PerfilForm'
import type { ValoresPerfil } from './validarPerfil'

const FUSO = 'America/Sao_Paulo'

/** "11/12/2026 às 09:40", no horário de Brasília. */
function dataEHora(iso: string) {
  const d = new Date(iso)
  const dia = d.toLocaleDateString('pt-BR', { timeZone: FUSO })
  const hora = d.toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' })
  return `${dia} às ${hora}`
}

/** Meu perfil (H12.3): dados da pessoa logada e edição de nome, e-mail e celular. */
export function PerfilPage() {
  const usuario = useUsuarioId()
  const perfil = usePerfil()
  const toast = useToast()
  const auth = useAutorizar()
  const [editando, setEditando] = useState(false)
  const salvar = useMutacao((v: ValoresPerfil) =>
    servicos.usuario.atualizarPerfil({ usuario, ...v }),
  )

  const confirmar = (v: ValoresPerfil) => {
    auth.ask('Salvar os dados do seu perfil', () => {
      salvar.executar(v).then(
        () => {
          setEditando(false)
          toast({ title: 'Perfil atualizado', description: 'Seus dados foram salvos.' })
        },
        (erro: { mensagem?: string }) =>
          toast({
            tone: 'erro',
            title: 'Não foi possível salvar',
            description: erro.mensagem ?? 'Tente de novo em instantes.',
          }),
      )
    })
  }

  const p = perfil.dados
  return (
    <>
      <ContaPageHeader
        title="Meu perfil"
        subtitle="Seus dados de acesso ao banco."
        actions={
          <Button icon={Pencil} disabled={!p} onClick={() => setEditando(true)}>
            Editar
          </Button>
        }
      />
      <ConsultaEstado
        carregando={perfil.carregando}
        erro={perfil.erro}
        recarregar={perfil.recarregar}
      >
        {p && (
          <section
            aria-label="Dados do perfil"
            className="flex flex-col gap-8 rounded-lg bg-surface p-6 shadow-card sm:p-8"
          >
            <div className="flex items-center gap-5">
              <span
                data-testid="perfil-avatar"
                aria-hidden
                className="flex size-20 shrink-0 items-center justify-center rounded-full bg-brand-fill text-title font-bold text-on-brand"
              >
                {p.iniciais}
              </span>
              <div className="flex min-w-0 flex-col">
                <h2 className="text-title font-bold break-words text-content">{p.nome}</h2>
                <p className="text-body text-content-secondary">{p.cargo}</p>
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Dado nome="E-mail">{p.email}</Dado>
              <Dado nome="Celular">{p.celular}</Dado>
              <Dado nome="CPF">{p.cpfMascarado}</Dado>
              <Dado nome="Perfil de acesso">{p.perfilAcesso}</Dado>
              <Dado nome="Último acesso">{dataEHora(p.ultimoAcessoEm)}</Dado>
            </dl>
          </section>
        )}
      </ConsultaEstado>

      {editando && p && (
        <PerfilForm
          inicial={{ nome: p.nome, email: p.email, celular: p.celular }}
          onOpenChange={(aberto) => !aberto && setEditando(false)}
          onValido={confirmar}
        />
      )}
      {auth.dialogs}
    </>
  )
}

function Dado({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-detail text-content-secondary">{nome}</dt>
      <dd className="text-body break-words text-content">{children}</dd>
    </div>
  )
}
