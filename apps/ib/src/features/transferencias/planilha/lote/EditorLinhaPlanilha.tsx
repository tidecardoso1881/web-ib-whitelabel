import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { useHideValues } from '@/components/data/hideValues'
import { TextField } from '@/components/fields/TextField'
import {
  validarLinhaPlanilha,
  type CamposLinhaPlanilha,
  type LinhaPlanilha,
} from '../importar/planilha'

const campos = [
  { chave: 'nome', rotulo: 'Nome', maxLength: 120 },
  { chave: 'documento', rotulo: 'CPF ou CNPJ', maxLength: 18 },
  { chave: 'banco', rotulo: 'Código do banco', maxLength: 3, inputMode: 'numeric' },
  { chave: 'agencia', rotulo: 'Agência', maxLength: 12 },
  { chave: 'conta', rotulo: 'Conta', maxLength: 20 },
  { chave: 'tipo', rotulo: 'Tipo', maxLength: 8, hint: 'TED, TEF ou Pix' },
  { chave: 'chavePix', rotulo: 'Chave Pix', maxLength: 77 },
  { chave: 'valor', rotulo: 'Valor', maxLength: 20, inputMode: 'decimal' },
  { chave: 'data', rotulo: 'Data', maxLength: 10, hint: 'DD/MM/AAAA ou AAAA-MM-DD' },
  { chave: 'descricao', rotulo: 'Descrição', maxLength: 180 },
] as const

interface EditorLinhaPlanilhaProps {
  linha: LinhaPlanilha
  disabled: boolean
  onSalvar: (linha: LinhaPlanilha) => void
}

export function EditorLinhaPlanilha({ linha, disabled, onSalvar }: EditorLinhaPlanilhaProps) {
  const form = useRef<HTMLFormElement>(null)
  const [dados, setDados] = useState(linha.campos)
  const [edicoes, setEdicoes] = useState<Partial<Record<keyof CamposLinhaPlanilha, boolean>>>({})
  const ocultar = useHideValues()

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (disabled) return
    const revisada = validarLinhaPlanilha(dados, linha.numero)
    setEdicoes({})
    onSalvar(revisada)
    if (revisada.erros.length > 0) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus(),
      )
    }
  }

  return (
    <form
      ref={form}
      aria-label={`Editar linha ${linha.numero}`}
      noValidate
      onSubmit={salvar}
      className="grid min-w-0 gap-4"
    >
      <h3 className="text-body font-semibold">Editar linha {linha.numero}</h3>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {campos.map(({ chave, rotulo, ...atributos }) => {
          const escondido = chave === 'valor' && ocultar
          return (
            <TextField
              key={chave}
              label={rotulo}
              {...atributos}
              hint={
                escondido
                  ? 'Mostre os valores para editar.'
                  : 'hint' in atributos
                    ? atributos.hint
                    : undefined
              }
              error={edicoes[chave] ? undefined : linha.errosPorCampo?.[chave]}
              disabled={disabled || escondido}
              value={escondido ? '•••' : dados[chave]}
              onChange={(evento) => {
                const valor = evento.target.value
                setDados((atuais) => ({ ...atuais, [chave]: valor }))
                setEdicoes((atuais) => ({ ...atuais, [chave]: true }))
              }}
            />
          )
        })}
      </div>
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" type="submit" disabled={disabled}>
          Salvar linha
        </Button>
      </div>
    </form>
  )
}
