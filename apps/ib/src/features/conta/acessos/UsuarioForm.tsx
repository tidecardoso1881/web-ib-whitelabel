import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import { Sheet } from '@/components/overlays/Sheet'
import { isValidCpf, maskCpf } from '@/lib/cpf'
import {
  PERFIL_LABEL,
  perfilDeAcessoSchema,
  type PerfilDeAcesso,
  type UsuarioDaConta,
} from '@/servicos/contratos/acessos'
import { maskValor, parseValor, valorParaCampo } from './valor'

export interface DadosUsuario {
  nome: string
  cpf: string
  email: string
  perfil: PerfilDeAcesso
  alcada: number
}

type Campo = 'nome' | 'cpf' | 'email' | 'perfil'
type Erros = Partial<Record<Campo, string>>

const opcoesPerfil = perfilDeAcessoSchema.options.map((p) => ({
  value: p,
  label: PERFIL_LABEL[p],
}))

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)

/**
 * Painel de "Novo usuário" (nome, CPF, e-mail, perfil e alçada) e de edição (só perfil e
 * alçada). Valida ao enviar, liga cada erro ao campo e leva o foco ao primeiro inválido.
 */
export function UsuarioForm({
  editando,
  erroDoServico,
  ocupado,
  onOpenChange,
  onSubmit,
}: {
  editando?: UsuarioDaConta
  /** Erro devolvido pelo serviço para o e-mail (ex.: já existe). */
  erroDoServico?: string
  ocupado?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (dados: DadosUsuario) => void
}) {
  const [nome, setNome] = useState(editando?.nome ?? '')
  const [cpf, setCpf] = useState('')
  const [email, setEmail] = useState(editando?.email ?? '')
  const [perfil, setPerfil] = useState<string>(editando?.perfil ?? '')
  const [alcada, setAlcada] = useState(editando ? valorParaCampo(editando.alcada) : '')
  const [erros, setErros] = useState<Erros>({})
  const [tentativa, setTentativa] = useState(0)
  const form = useRef<HTMLFormElement>(null)

  const emailErro = erros.email ?? erroDoServico

  // Depois de mostrar os erros, o foco vai para o primeiro campo inválido.
  useEffect(() => {
    if (tentativa === 0 && !erroDoServico) return
    document.querySelector<HTMLElement>('#form-usuario [aria-invalid="true"]')?.focus()
  }, [tentativa, erroDoServico])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const novos: Erros = {}
    if (!editando) {
      if (nome.trim().length < 3) novos.nome = 'Informe o nome completo.'
      if (!isValidCpf(cpf)) novos.cpf = 'Informe um CPF válido.'
      if (!emailValido(email.trim())) novos.email = 'Informe um e-mail válido.'
    }
    if (!perfil) novos.perfil = 'Escolha um perfil.'
    setErros(novos)
    if (Object.keys(novos).length > 0) {
      setTentativa((n) => n + 1)
      return
    }
    onSubmit({
      nome: nome.trim(),
      cpf,
      email: email.trim(),
      perfil: perfil as PerfilDeAcesso,
      alcada: parseValor(alcada),
    })
  }

  const titulo = editando ? 'Editar usuário' : 'Novo usuário'
  return (
    <Sheet
      open
      onOpenChange={onOpenChange}
      title={titulo}
      size="sm"
      description={
        editando
          ? `Mude o perfil ou a alçada de ${editando.nome}.`
          : 'Preencha os dados para enviar o convite de acesso.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="form-usuario" loading={ocupado}>
            {editando ? 'Salvar alterações' : 'Enviar convite'}
          </Button>
        </>
      }
    >
      <form
        id="form-usuario"
        ref={form}
        noValidate
        onSubmit={enviar}
        className="flex flex-col gap-6"
      >
        {editando ? (
          <dl className="flex flex-col gap-1 text-body">
            <dt className="text-detail text-content-secondary">Usuário</dt>
            <dd>{editando.nome}</dd>
            <dd className="text-content-secondary">{editando.email}</dd>
          </dl>
        ) : (
          <>
            <TextField
              label="Nome completo"
              autoComplete="off"
              value={nome}
              error={erros.nome}
              onChange={(e) => setNome(e.target.value)}
            />
            <TextField
              label="CPF"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
              value={cpf}
              error={erros.cpf}
              onChange={(e) => setCpf(maskCpf(e.target.value))}
            />
            <TextField
              label="E-mail"
              type="email"
              autoComplete="off"
              value={email}
              error={emailErro}
              onChange={(e) => setEmail(e.target.value)}
            />
          </>
        )}
        <Select
          label="Perfil"
          options={opcoesPerfil}
          value={perfil}
          error={erros.perfil}
          onValueChange={setPerfil}
        />
        <TextField
          label="Alçada"
          hint="Valor máximo que a pessoa aprova sozinha. Use 0 para nenhum."
          inputMode="numeric"
          prefix="R$"
          placeholder="0,00"
          value={alcada}
          onChange={(e) => setAlcada(maskValor(e.target.value))}
        />
      </form>
    </Sheet>
  )
}
