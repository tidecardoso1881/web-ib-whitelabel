import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { TextField } from '@/components/fields/TextField'
import { Sheet } from '@/components/overlays/Sheet'
import {
  mascararCelular,
  validarPerfil,
  type ErrosPerfil,
  type ValoresPerfil,
} from './validarPerfil'

const FORM_ID = 'perfil-form'

interface PerfilFormProps {
  inicial: ValoresPerfil
  onOpenChange: (aberto: boolean) => void
  /** Chamado só com dados válidos. */
  onValido: (dados: ValoresPerfil) => void
}

/** Painel "Editar perfil": valida com zod, mostra o erro no campo e leva o foco ao primeiro inválido. */
export function PerfilForm({ inicial, onOpenChange, onValido }: PerfilFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [valores, setValores] = useState<ValoresPerfil>(inicial)
  const [erros, setErros] = useState<ErrosPerfil>({})
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    if (tentativa === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativa])

  const mudar = (campo: keyof ValoresPerfil, valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }))
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }))
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const { erros: novos, dados } = validarPerfil(valores)
    setErros(novos)
    if (!dados) {
      setTentativa((n) => n + 1)
      return
    }
    onValido(dados)
  }

  return (
    <Sheet
      open
      onOpenChange={onOpenChange}
      title="Editar perfil"
      description="Altere nome, e-mail ou celular. Você confirma com senha e token."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        ref={formRef}
        noValidate
        onSubmit={enviar}
        className="flex flex-col gap-6 pt-4"
      >
        <TextField
          label="Nome"
          name="nome"
          autoComplete="name"
          value={valores.nome}
          error={erros.nome}
          onChange={(e) => mudar('nome', e.target.value)}
        />
        <TextField
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          value={valores.email}
          error={erros.email}
          onChange={(e) => mudar('email', e.target.value)}
        />
        <TextField
          label="Celular"
          name="celular"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="(11) 91234-5678"
          value={valores.celular}
          error={erros.celular}
          onChange={(e) => mudar('celular', mascararCelular(e.target.value))}
        />
      </form>
    </Sheet>
  )
}
