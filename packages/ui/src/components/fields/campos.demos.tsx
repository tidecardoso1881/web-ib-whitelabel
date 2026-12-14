import { useState } from 'react'
import { Combobox } from './Combobox'
import { FileDrop } from './FileDrop'
import { MultiSelect } from './MultiSelect'
import { SearchField } from './SearchField'
import { carteiras } from './campos.data'
import { Select, type SelectOption } from './Select'
import { TextField } from './TextField'

/** Demonstrações interativas do catálogo de Campos. */

const pagadores: SelectOption[] = [
  'Renato Passos',
  'Renata Lima',
  'Renato Petrolini',
  'Mariana Souza',
  'João Araújo',
  'Ana Beatriz Costa',
].map((n) => ({ value: n.toLowerCase().replace(/\s/g, '-'), label: n }))

const situacoes: SelectOption[] = [
  { value: 'aberto', label: 'Em aberto' },
  { value: 'pago', label: 'Pago' },
  { value: 'vencido', label: 'Vencido' },
  { value: 'protestado', label: 'Protestado' },
  { value: 'baixado', label: 'Baixado' },
]

export function ValidatedFieldDemo() {
  const [email, setEmail] = useState('')
  const invalid = email !== '' && !/^\S+@\S+\.\S+$/.test(email)
  return (
    <TextField
      label="E-mail"
      type="email"
      placeholder="nome@empresa.com.br"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      error={invalid ? 'Digite um e-mail válido, como nome@empresa.com.br' : undefined}
      hint="Enviaremos o comprovante para este e-mail"
      className="w-full"
    />
  )
}

export function SearchDemo() {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  return (
    <div className="flex w-full flex-wrap items-center gap-4">
      <SearchField label="Buscar no portal" value={b} onValueChange={setB} collapsible />
      <SearchField
        label="Buscar pagador"
        placeholder="Nome / Documento federal"
        value={a}
        onValueChange={setA}
        className="min-w-0 flex-1"
      />
    </div>
  )
}

export function SelectDemo() {
  const [v, setV] = useState('')
  return (
    <Select
      label="Carteira"
      options={carteiras}
      value={v}
      onValueChange={setV}
      className="w-full"
    />
  )
}

export function ComboboxDemo() {
  const [v, setV] = useState('')
  return (
    <Combobox
      label="Pagador"
      placeholder="Digite o nome"
      options={pagadores}
      value={v}
      onValueChange={setV}
      hint='Experimente digitar "rena"'
      className="w-full"
    />
  )
}

export function MultiSelectDemo() {
  const [v, setV] = useState<string[]>(['aberto', 'vencido'])
  return (
    <MultiSelect
      label="Situação do boleto"
      options={situacoes}
      value={v}
      onValueChange={setV}
      className="w-full"
    />
  )
}

export function FileDropDemo() {
  const [file, setFile] = useState<File | null>(null)
  return (
    <FileDrop
      label="Arquivo de remessa"
      accept=".rem,.txt"
      maxSize={5 * 1024 * 1024}
      hint="Arquivos .rem ou .txt (CNAB 240 ou 400), até 5 MB"
      file={file}
      onFileChange={setFile}
      className="w-full"
    />
  )
}
