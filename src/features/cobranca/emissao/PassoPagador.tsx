import { Checkbox } from '@/components/controls/Checkbox'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { Combobox } from '@/components/fields/Combobox'
import { TextField } from '@/components/fields/TextField'
import type { NovoPagador, Pagador } from '@/servicos/contratos/cobranca'
import { camposNovoPagador } from './dadosEmissao'

interface PassoPagadorProps {
  pagadores: Pagador[]
  pagadorId: string
  onPagador: (id: string) => void
  novo: boolean
  onModo: (novo: boolean) => void
  dados: NovoPagador
  onDado: (chave: keyof NovoPagador, valor: string) => void
  salvar: boolean
  onSalvar: (salvar: boolean) => void
  erros: Partial<Record<keyof NovoPagador | 'pagadorId', string>>
}

export function PassoPagador({
  pagadores,
  pagadorId,
  onPagador,
  novo,
  onModo,
  dados,
  onDado,
  salvar,
  onSalvar,
  erros,
}: PassoPagadorProps) {
  return (
    <div className="grid gap-5">
      <RadioGroup
        label="Tipo de pagador"
        orientation="horizontal"
        value={novo ? 'novo' : 'cadastrado'}
        onValueChange={(modo) => onModo(modo === 'novo')}
        options={[
          { value: 'cadastrado', label: 'Pagador cadastrado' },
          { value: 'novo', label: 'Novo pagador' },
        ]}
      />
      {novo ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {camposNovoPagador.map(({ chave, rotulo, ...atributos }) => (
            <TextField
              key={chave}
              label={rotulo}
              {...atributos}
              value={dados[chave]}
              error={erros[chave]}
              onChange={(evento) => onDado(chave, evento.target.value)}
            />
          ))}
          <Checkbox
            label="Salvar pagador"
            description="Use este cadastro nas próximas emissões."
            checked={salvar}
            onCheckedChange={onSalvar}
            className="lg:col-span-2"
          />
        </div>
      ) : (
        <Combobox
          label="Buscar pagador"
          placeholder="Digite o nome ou o documento"
          options={pagadores.map((pagador) => ({
            value: pagador.id,
            label: `${pagador.nome} · ${pagador.documento}`,
          }))}
          value={pagadorId}
          onValueChange={onPagador}
          error={erros.pagadorId}
          emptyText="Nenhum pagador encontrado."
        />
      )}
    </div>
  )
}
