import { useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Alert } from '@/components/feedback/Alert'
import { TextField } from '@/components/fields/TextField'
import { Sheet } from '@/components/overlays/Sheet'
import {
  camposNovoPagador,
  mensagensPagador,
  pagadorVazio,
} from '@/features/cobranca/emissao/dadosEmissao'
import { servicos } from '@/servicos'
import { dadosCadastroPagadorSchema, type Pagador } from '@/servicos/contratos/cobranca'
import { useMutacao } from '@/servicos/react'

const campos = [
  ...camposNovoPagador,
  {
    chave: 'telefone',
    rotulo: 'Telefone',
    maxLength: 20,
    autoComplete: 'tel-national',
    type: 'tel',
  },
] as const
const mensagens = { ...mensagensPagador, telefone: 'Informe o telefone com DDD.' }
type Campo = (typeof campos)[number]['chave']

interface EditorPagadorProps {
  conta: string
  pagador?: Pagador
  onClose: () => void
  onSave: (pagador: Pagador) => void
}

export function EditorPagador({ conta, pagador, onClose, onSave }: EditorPagadorProps) {
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const salvando = useRef(false)
  const [dados, setDados] = useState({
    ...(pagador ?? pagadorVazio),
    telefone: pagador?.telefone ?? '',
  })
  const [erros, setErros] = useState<Partial<Record<Campo, string>>>({})
  const salvar = useMutacao(servicos.cobranca.salvarPagador)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (salvando.current) return
    const validacao = dadosCadastroPagadorSchema.safeParse(dados)
    if (!validacao.success) {
      const camposInvalidos = new Set(validacao.error.issues.map((erro) => erro.path[0]))
      const novosErros: Partial<Record<Campo, string>> = {}
      for (const { chave } of campos) {
        if (camposInvalidos.has(chave)) novosErros[chave] = mensagens[chave]
      }
      setErros(novosErros)
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }
    salvando.current = true
    setErros({})
    try {
      onSave(await salvar.executar({ conta, id: pagador?.id, dados: validacao.data }))
    } catch {
      // A mutação exibe a falha no painel.
    } finally {
      salvando.current = false
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(aberto) => {
        if (!aberto && !salvando.current) onClose()
      }}
      title={pagador ? 'Editar pagador' : 'Novo pagador'}
      description="Dados do pagador para usar na emissão de boletos."
      footer={
        <>
          <Button variant="secondary" disabled={salvar.executando} onClick={onClose}>
            Cancelar
          </Button>
          <Button form={id} type="submit" loading={salvar.executando}>
            Salvar pagador
          </Button>
        </>
      }
    >
      <form
        id={id}
        ref={form}
        noValidate
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        onSubmit={(evento) => void enviar(evento)}
      >
        {campos.map(({ chave, rotulo, ...atributos }) => (
          <TextField
            key={chave}
            label={rotulo}
            {...atributos}
            required
            value={dados[chave]}
            error={erros[chave]}
            disabled={salvar.executando}
            onChange={(evento) => {
              const valor = evento.target.value
              setDados((atuais) => ({ ...atuais, [chave]: valor }))
              setErros((atuais) => ({ ...atuais, [chave]: undefined }))
            }}
          />
        ))}
        {salvar.erro && (
          <Alert className="sm:col-span-2" tone="erro" title="Não foi possível salvar o pagador">
            {salvar.erro.mensagem}
          </Alert>
        )}
      </form>
    </Sheet>
  )
}
