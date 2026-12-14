import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/actions/Button'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from '@/components/data/DateField'
import { Money } from '@/components/data/Money'
import { Combobox } from '@/components/fields/Combobox'
import { TextField } from '@/components/fields/TextField'
import { Alert } from '@/components/feedback/Alert'
import { Sheet } from '@/components/overlays/Sheet'
import type { PixAgendamento, PixDados, PixRecorrencia } from '@/demo/pix'
import { chaveResumo, detectChaveTipo, formatChave, normalizeChave } from '../lib/chave'
import {
  RECORRENCIA_LABEL,
  amanha,
  diaBR,
  maskValor,
  parseDia,
  parseValor,
  toDia,
  valorParaCampo,
} from './agenda'

/** O que o formulário entrega para gravar (igual ao `agendarPix` da base, sem id e status). */
export type AgendamentoNovo = Omit<PixAgendamento, 'id' | 'status'>

type Modo = 'contato' | 'chave'

interface Campos {
  modo: Modo
  contatoId: string
  chave: string
  valor: string
  data: Date | undefined
  recorrencia: PixRecorrencia
  ate: Date | undefined
  descricao: string
}

type Erros = Partial<Record<'contato' | 'chave' | 'valor' | 'data' | 'ate' | 'descricao', string>>

const DESCRICAO_MAX = 140

/** Nomes fictícios para quem recebe por uma chave que não está nos contatos. */
const FAVORECIDOS = [
  'Horizonte Serviços Gerais Ltda.',
  'Ponto Alto Materiais de Escritório',
  'Ana Beatriz Ramos',
  'Rota Sul Comércio Ltda.',
  'Carlos Eduardo Nunes',
]

function favorecidoDaChave(dados: PixDados, tipo: ReturnType<typeof detectChaveTipo>, v: string) {
  if (!tipo) return null
  const norm = normalizeChave(tipo, v)
  const contato = dados.contatos.find(
    (c) => c.chave && c.chave.tipo === tipo && normalizeChave(c.chave.tipo, c.chave.valor) === norm,
  )
  if (contato) return contato.nome
  const hash = [...norm].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) >>> 0, 7)
  return FAVORECIDOS[hash % FAVORECIDOS.length]
}

function inicial(dados: PixDados, a?: PixAgendamento): Campos {
  // Só é "contato" se a chave agendada for a mesma do contato; senão, edita pela chave.
  const contato =
    a?.chave &&
    dados.contatos.find(
      (c) =>
        c.nome === a.contatoNome &&
        c.chave?.tipo === a.chave!.tipo &&
        normalizeChave(c.chave.tipo, c.chave.valor) ===
          normalizeChave(a.chave!.tipo, a.chave!.valor),
    )
  return {
    modo: a && !contato ? 'chave' : 'contato',
    contatoId: contato?.id ?? '',
    chave: a && !contato && a.chave ? a.chave.valor : '',
    valor: a ? valorParaCampo(a.valor) : '',
    data: a ? parseDia(a.data) : undefined,
    recorrencia: a?.recorrencia ?? 'unica',
    ate: a?.ate ? parseDia(a.ate) : undefined,
    descricao: a?.descricao ?? '',
  }
}

/**
 * Agendar ou editar um Pix (H6.9-b): quem recebe (contato ou chave), valor, data a partir
 * de amanhã, recorrência com data final opcional e descrição. Depois, a revisão; quem usa
 * confirma com senha e token em `onConfirm`.
 */
export function AgendamentoForm({
  open,
  onOpenChange,
  dados,
  editando,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  dados: PixDados
  /** Agendamento a editar; sem ele, é um agendamento novo. */
  editando?: PixAgendamento
  onConfirm: (novo: AgendamentoNovo) => void
}) {
  const [campos, setCampos] = useState(() => inicial(dados, editando))
  const [erros, setErros] = useState<Erros>({})
  const [revisao, setRevisao] = useState<AgendamentoNovo | null>(null)
  const set = <K extends keyof Campos>(k: K, v: Campos[K]) => {
    setCampos((c) => ({ ...c, [k]: v }))
    setErros((e) => ({ ...e, [k === 'contatoId' ? 'contato' : k]: undefined }))
  }

  const contatos = dados.contatos.filter((c) => c.chave)
  const tipo = campos.modo === 'chave' ? detectChaveTipo(campos.chave) : null
  const favorecido =
    campos.modo === 'chave' && tipo ? favorecidoDaChave(dados, tipo, campos.chave) : null
  const minimo = amanha()
  const limite = dados.limites.pj.total

  const validar = (): AgendamentoNovo | null => {
    const e: Erros = {}
    let contatoNome = ''
    let chave: AgendamentoNovo['chave'] = null
    if (campos.modo === 'contato') {
      const c = contatos.find((x) => x.id === campos.contatoId)
      if (!c) e.contato = 'Escolha um contato'
      else {
        contatoNome = c.nome
        chave = c.chave
      }
    } else if (!tipo || !favorecido) {
      e.chave = campos.chave.trim() ? 'Chave Pix inválida' : 'Digite a chave Pix'
    } else {
      contatoNome = favorecido
      chave = { tipo, valor: formatChave(tipo, campos.chave) }
    }
    const valor = parseValor(campos.valor)
    if (valor <= 0) e.valor = 'Digite um valor maior que zero'
    else if (valor > limite)
      e.valor = `Acima do limite de Pix da conta (R$ ${valorParaCampo(limite)})`
    // Na edição, a data que já estava agendada (mesmo que seja hoje) continua valendo.
    const mesmaData = !!editando && !!campos.data && toDia(campos.data) === editando.data
    if (!campos.data) e.data = 'Escolha a data do envio'
    else if (campos.data < minimo && !mesmaData)
      e.data = `Data passada ou de hoje. Escolha a partir de ${diaBR(toDia(minimo))}`
    if (campos.recorrencia !== 'unica' && campos.ate && campos.data && campos.ate < campos.data)
      e.ate = 'A data final precisa ser igual ou depois do primeiro envio'
    if (campos.descricao.length > DESCRICAO_MAX) e.descricao = `Use até ${DESCRICAO_MAX} caracteres`
    setErros(e)
    if (Object.keys(e).length || !campos.data) return null
    return {
      contatoNome,
      chave,
      valor,
      data: toDia(campos.data),
      recorrencia: campos.recorrencia,
      ...(campos.recorrencia !== 'unica' && campos.ate ? { ate: toDia(campos.ate) } : {}),
      ...(campos.descricao.trim() ? { descricao: campos.descricao.trim() } : {}),
    }
  }

  const titulo = editando ? 'Editar agendamento' : 'Agendar Pix'

  const footer = revisao ? (
    <>
      <Button variant="secondary" icon={ArrowLeft} onClick={() => setRevisao(null)}>
        Voltar e corrigir
      </Button>
      <Button icon={Check} onClick={() => onConfirm(revisao)}>
        {editando ? 'Confirmar alteração' : 'Confirmar agendamento'}
      </Button>
    </>
  ) : (
    <>
      <Button variant="secondary" onClick={() => onOpenChange(false)}>
        Cancelar
      </Button>
      <Button
        iconEnd={ArrowRight}
        onClick={() => {
          const ok = validar()
          if (ok) setRevisao(ok)
        }}
      >
        Continuar
      </Button>
    </>
  )

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={titulo}
      description={
        revisao ? 'Revise os dados do agendamento antes de confirmar' : 'Dados do Pix agendado'
      }
      footer={footer}
    >
      {revisao ? (
        <Revisao a={revisao} editando={!!editando} />
      ) : (
        <form
          noValidate
          className="flex flex-col gap-6 pt-2"
          onSubmit={(ev) => {
            ev.preventDefault()
            const ok = validar()
            if (ok) setRevisao(ok)
          }}
        >
          <RadioGroup
            label="Para quem"
            orientation="horizontal"
            value={campos.modo}
            onValueChange={(v) => set('modo', v as Modo)}
            options={[
              { value: 'contato', label: 'Um contato' },
              { value: 'chave', label: 'Uma chave Pix' },
            ]}
          />
          {campos.modo === 'contato' ? (
            <Combobox
              label="Contato"
              placeholder="Busque pelo nome"
              emptyText="Nenhum contato encontrado"
              options={contatos.map((c) => ({ value: c.id, label: c.nome }))}
              value={campos.contatoId}
              onValueChange={(v) => set('contatoId', v)}
              error={erros.contato}
              hint={(() => {
                const c = contatos.find((x) => x.id === campos.contatoId)
                return c?.chave ? chaveResumo(c.chave.tipo, c.chave.valor) : undefined
              })()}
            />
          ) : (
            <TextField
              label="Chave Pix"
              placeholder="CPF, CNPJ, e-mail, celular ou chave aleatória"
              autoComplete="off"
              value={campos.chave}
              onChange={(e) => set('chave', e.target.value)}
              error={erros.chave}
              hint={
                tipo && favorecido
                  ? `${favorecido} · chave ${chaveResumo(tipo, formatChave(tipo, campos.chave))}`
                  : 'O tipo da chave é reconhecido sozinho'
              }
            />
          )}
          <TextField
            label="Valor"
            prefix="R$"
            inputMode="numeric"
            placeholder="0,00"
            autoComplete="off"
            value={campos.valor}
            onChange={(e) => set('valor', maskValor(e.target.value))}
            error={erros.valor}
          />
          <RadioGroup
            label="Recorrência"
            orientation="horizontal"
            value={campos.recorrencia}
            onValueChange={(v) => set('recorrencia', v as PixRecorrencia)}
            options={(['unica', 'semanal', 'mensal'] as const).map((r) => ({
              value: r,
              label: RECORRENCIA_LABEL[r],
            }))}
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <DateField
              label={campos.recorrencia === 'unica' ? 'Data do envio' : 'Primeiro envio'}
              value={campos.data}
              onChange={(d) => set('data', d)}
              min={minimo}
              error={erros.data}
              hint={`A partir de ${diaBR(toDia(minimo))}`}
            />
            {campos.recorrencia !== 'unica' && (
              <DateField
                label="Até (opcional)"
                value={campos.ate}
                onChange={(d) => set('ate', d)}
                min={campos.data ?? minimo}
                error={erros.ate}
                hint="Sem data final, segue até você cancelar"
              />
            )}
          </div>
          <TextField
            label="Descrição (opcional)"
            placeholder="Ex.: Aluguel da sala"
            maxLength={DESCRICAO_MAX}
            value={campos.descricao}
            onChange={(e) => set('descricao', e.target.value)}
            error={erros.descricao}
          />
          {/* Enter em qualquer campo segue para a revisão. */}
          <button type="submit" hidden aria-hidden tabIndex={-1} />
        </form>
      )}
    </Sheet>
  )
}

function Revisao({ a, editando }: { a: AgendamentoNovo; editando: boolean }) {
  const linhas: [string, ReactNode][] = [
    ['Para quem', a.contatoNome],
    ['Chave Pix', a.chave ? chaveResumo(a.chave.tipo, a.chave.valor) : '—'],
    ['Valor', <Money key="v" value={a.valor} />],
    [a.recorrencia === 'unica' ? 'Data do envio' : 'Primeiro envio', diaBR(a.data)],
    ['Recorrência', RECORRENCIA_LABEL[a.recorrencia]],
  ]
  if (a.recorrencia !== 'unica') linhas.push(['Até', a.ate ? diaBR(a.ate) : 'Até cancelar'])
  if (a.descricao) linhas.push(['Descrição', a.descricao])
  return (
    <div className="flex flex-col gap-6 pt-2">
      <h3 className="text-subtitle text-content">Revise o agendamento</h3>
      <dl className="flex flex-col divide-y divide-line-subtle">
        {linhas.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-3 text-body">
            <dt className="text-content-secondary">{label}</dt>
            <dd className="text-right break-words text-content">{value}</dd>
          </div>
        ))}
      </dl>
      <Alert tone="info" title="Confirmação com senha e token">
        {editando
          ? 'A alteração vale para os próximos envios.'
          : 'O Pix sai na data escolhida, com o saldo disponível no dia.'}
      </Alert>
    </div>
  )
}
