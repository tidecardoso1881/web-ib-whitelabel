import { useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import { Sheet } from '@/components/overlays/Sheet'
import { servicos } from '@/servicos'
import { nomeGrupoPagadoresSchema } from '@/servicos/contratos/cobranca'
import { useMutacao } from '@/servicos/react'

interface GrupoPagadoresSheetProps {
  conta: string
  grupos: string[]
  /** Identificadores selecionados para um grupo existente. Sem seleção, cria um grupo. */
  ids?: string[]
  onClose: () => void
  onSave: () => void
}

export function GrupoPagadoresSheet({
  conta,
  grupos,
  ids,
  onClose,
  onSave,
}: GrupoPagadoresSheetProps) {
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const enviando = useRef(false)
  const [grupo, setGrupo] = useState('')
  const [erroEmCampo, setErroEmCampo] = useState<string>()
  const criar = useMutacao(servicos.cobranca.criarGrupoPagadores)
  const adicionar = useMutacao(servicos.cobranca.adicionarPagadoresAoGrupo)
  const { executando, erro } = ids ? adicionar : criar

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando.current) return
    const validacao = nomeGrupoPagadoresSchema.safeParse(grupo)
    if (!validacao.success || (ids && !grupos.includes(grupo))) {
      setErroEmCampo(ids ? 'Escolha um grupo.' : 'Confira o nome do grupo.')
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }
    enviando.current = true
    try {
      if (ids) await adicionar.executar({ conta, grupo: validacao.data, ids })
      else await criar.executar({ conta, nome: validacao.data })
      onSave()
    } catch {
      // A mutação exibe a falha no painel.
    } finally {
      enviando.current = false
    }
  }

  function atualizar(valor: string) {
    setGrupo(valor)
    setErroEmCampo(undefined)
  }

  return (
    <Sheet
      open
      size="sm"
      title={ids ? 'Adicionar ao grupo' : 'Novo grupo'}
      description={
        ids ? 'Escolha o grupo dos pagadores selecionados.' : 'Dê um nome ao grupo de pagadores.'
      }
      onOpenChange={(aberto) => {
        if (!aberto && !enviando.current) onClose()
      }}
      footer={
        <>
          <Button variant="secondary" disabled={executando} onClick={onClose}>
            Cancelar
          </Button>
          <Button form={id} type="submit" loading={executando}>
            {ids ? 'Adicionar' : 'Criar grupo'}
          </Button>
        </>
      }
    >
      <form
        id={id}
        ref={form}
        noValidate
        className="grid gap-4"
        onSubmit={(evento) => void enviar(evento)}
      >
        {ids ? (
          <Select
            label="Grupo"
            options={grupos.map((nome) => ({ value: nome, label: nome }))}
            value={grupo}
            onValueChange={atualizar}
            error={erroEmCampo}
            disabled={executando}
          />
        ) : (
          <TextField
            label="Nome do grupo"
            maxLength={nomeGrupoPagadoresSchema.maxLength ?? undefined}
            required
            value={grupo}
            onChange={(evento) => atualizar(evento.target.value)}
            error={erroEmCampo}
            disabled={executando}
          />
        )}
        {erro && (
          <Alert tone="erro" title="Não foi possível salvar o grupo">
            {erro.mensagem}
          </Alert>
        )}
      </form>
    </Sheet>
  )
}
