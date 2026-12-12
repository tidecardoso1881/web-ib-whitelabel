import { Check, Circle, KeyRound } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { TextField } from '@/components/fields/TextField'
import { useToast } from '@/components/feedback/toastContext'
import { servicos } from '@/servicos'
import { regrasDaSenha } from '@/servicos/contratos/usuario'
import { useMutacao } from '@/servicos/react'
import { useAutorizar } from '../comum/useAutorizar'
import { useUsuarioId } from '../comum/usePerfil'
import { formatarDia, formatarHora } from './formato'
import { Secao } from './Secao'

interface Erros {
  atual?: string
  nova?: string
  confirmacao?: string
}

/** Valida o formulário; devolve os erros por campo (vazio quando está tudo certo). */
function validarSenhas(atual: string, nova: string, confirmacao: string): Erros {
  const erros: Erros = {}
  if (!/^\d{6,8}$/.test(atual)) erros.atual = 'Digite a senha atual, de 6 a 8 números.'
  if (regrasDaSenha(nova, atual).some((r) => !r.ok))
    erros.nova = 'A nova senha não segue as regras.'
  if (confirmacao !== nova) erros.confirmacao = 'A confirmação é diferente da nova senha.'
  return erros
}

export function TrocarSenha() {
  const usuario = useUsuarioId()
  const toast = useToast()
  const auth = useAutorizar()
  const trocar = useMutacao(servicos.usuario.trocarSenha)
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erros, setErros] = useState<Erros>({})
  const [tentativas, setTentativas] = useState(0)
  const [alteradaEm, setAlteradaEm] = useState<string>()
  const form = useRef<HTMLFormElement>(null)
  const regras = regrasDaSenha(nova, atual)

  // Depois de mostrar os erros, o foco vai para o primeiro campo inválido.
  useEffect(() => {
    if (tentativas > 0)
      form.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
  }, [tentativas])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const encontrados = validarSenhas(atual, nova, confirmacao)
    setErros(encontrados)
    setTentativas((n) => n + 1)
    if (Object.keys(encontrados).length > 0) return
    auth.ask('trocar a senha eletrônica', () => {
      trocar.executar({ usuario, atual, nova }).then(
        (r) => {
          setAlteradaEm(r.alteradaEm)
          setAtual('')
          setNova('')
          setConfirmacao('')
          setErros({})
          setTentativas(0)
          toast({
            title: 'Senha eletrônica alterada',
            description: 'Use a nova senha no próximo acesso.',
          })
        },
        (erro: { mensagem?: string }) =>
          toast({
            title: 'Não foi possível trocar a senha',
            description: erro.mensagem,
            tone: 'erro',
          }),
      )
    })
  }

  return (
    <Secao
      titulo="Trocar senha eletrônica"
      descricao="A nova senha tem 8 números. Você confirma a troca com a senha e o token."
    >
      <form
        ref={form}
        onSubmit={enviar}
        noValidate
        aria-label="Trocar senha eletrônica"
        className="grid gap-6 md:grid-cols-2"
      >
        <div className="flex flex-col gap-5">
          <TextField
            label="Senha atual"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            maxLength={8}
            value={atual}
            onChange={(e) => setAtual(e.target.value)}
            error={erros.atual}
          />
          <TextField
            label="Nova senha"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={8}
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            error={erros.nova}
          />
          <TextField
            label="Confirmar nova senha"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={8}
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            error={erros.confirmacao}
          />
        </div>
        <div className="flex flex-col gap-3">
          <p id="regras-senha" className="text-body text-content">
            Regras da nova senha
          </p>
          <ul aria-labelledby="regras-senha" className="flex flex-col gap-2">
            {regras.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-detail text-content">
                {r.ok ? (
                  <Check aria-hidden className="size-4 shrink-0 text-success" />
                ) : (
                  <Circle aria-hidden className="size-4 shrink-0 text-content-muted" />
                )}
                <span>
                  {r.texto}
                  <span className="sr-only">{r.ok ? ': atendida' : ': pendente'}</span>
                </span>
              </li>
            ))}
          </ul>
          {alteradaEm && (
            <p role="status" className="text-detail text-content-secondary">
              Senha alterada em {formatarDia(alteradaEm)} às {formatarHora(alteradaEm)}.
            </p>
          )}
        </div>
        <div className="md:col-span-2">
          <Button type="submit" icon={KeyRound} loading={trocar.executando} loadingText="Trocando">
            Trocar senha
          </Button>
        </div>
      </form>
      {auth.dialogs}
    </Secao>
  )
}
