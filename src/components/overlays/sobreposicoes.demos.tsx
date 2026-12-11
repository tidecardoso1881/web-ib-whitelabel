import { CircleHelp, Copy, Download, Eye, Pencil, Send, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { TextField } from '@/components/fields/TextField'
import { ActionsMenu } from './ActionsMenu'
import { ChoicePopover } from './ChoicePopover'
import { ConfirmDialog } from './ConfirmDialog'
import { Modal } from './Modal'
import { DetailItem, DetailSection, Sheet } from './Sheet'
import { Tooltip } from './Tooltip'

/** Demonstrações interativas do catálogo de Sobreposições. Dados fictícios. */

function useResult() {
  const [msg, setMsg] = useState('')
  const view = (
    <p role="status" className="min-h-6 text-detail text-content-muted">
      {msg}
    </p>
  )
  return [view, setMsg] as const
}

export function ConfirmDemo() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useResult()
  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="secondary" icon={Trash2} onClick={() => setOpen(true)}>
        Excluir grupo de pagadores
      </Button>
      {result}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Tem certeza que deseja excluir este grupo de pagadores?"
        confirmLabel="Sim, excluir"
        loading={loading}
        onConfirm={() => {
          setLoading(true)
          setTimeout(() => {
            setLoading(false)
            setOpen(false)
            setResult('Grupo excluído (demonstração).')
          }, 900)
        }}
      >
        <p>Esta ação não poderá ser desfeita.</p>
        <p>
          Não se preocupe. Os pagadores que fazem parte deste grupo não serão excluídos da sua base.
        </p>
      </ConfirmDialog>
    </div>
  )
}

export function ModalDemo() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [result, setResult] = useResult()
  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="secondary" icon={Download} onClick={() => setOpen(true)}>
        Exportar relatório
      </Button>
      {result}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Exportar relatório"
        description="Enviaremos o arquivo para o e-mail abaixo assim que ficar pronto."
        footer={
          <>
            <Button variant="secondary" icon={X} onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              icon={Send}
              onClick={() => {
                setOpen(false)
                setResult(`Relatório a caminho de ${email || 'seu e-mail'} (demonstração).`)
              }}
            >
              Enviar
            </Button>
          </>
        }
      >
        <TextField
          label="E-mail"
          type="email"
          placeholder="nome@empresa.com.br"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Modal>
    </div>
  )
}

export function SheetDemo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="secondary" icon={Eye} onClick={() => setOpen(true)}>
        Ver pagador
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Pagador"
        footer={
          <>
            <Button variant="secondary" icon={X} onClick={() => setOpen(false)}>
              Fechar
            </Button>
            <Button variant="secondary" icon={Pencil} onClick={() => setOpen(false)}>
              Editar pagador
            </Button>
          </>
        }
      >
        <DetailSection title="Dados">
          <DetailItem label="Nome / Razão social">Mariana Souza</DetailItem>
          <DetailItem label="CPF / CNPJ">000.000.000-00</DetailItem>
        </DetailSection>
        <DetailSection title="Endereço">
          <DetailItem label="CEP">01000-000</DetailItem>
          <DetailItem label="Logradouro">Rua das Palmeiras</DetailItem>
          <DetailItem label="Nº">120</DetailItem>
          <DetailItem label="Cidade">Campinas</DetailItem>
          <DetailItem label="Estado">SP</DetailItem>
          <DetailItem label="E-mail">financeiro@exemplo.com.br</DetailItem>
        </DetailSection>
        <DetailSection title="Perfis">
          <DetailItem label="Protesto">Automático · 5 dias após o vencimento</DetailItem>
          <DetailItem label="Negativação">Seguir carteira</DetailItem>
          <DetailItem label="Régua de comunicação">Comunicação 1</DetailItem>
        </DetailSection>
      </Sheet>
    </>
  )
}

export function TooltipDemo() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Tooltip
        content={
          <>
            <strong className="block font-medium">Aprovado por Ana Costa</strong>
            10/09/2026 às 10h25
          </>
        }
      >
        <button
          type="button"
          className="rounded-sm text-detail text-brand-primary underline focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          Aprovado
        </button>
      </Tooltip>
      <span className="flex items-center gap-2 text-body text-content">
        Tarifa por boleto
        <Tooltip
          content="R$ 2,50 por boleto pago. Boletos cancelados não pagam tarifa."
          side="right"
        >
          <button
            type="button"
            aria-label="Sobre a tarifa por boleto"
            className="flex size-6 items-center justify-center rounded-full text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <CircleHelp aria-hidden className="size-4.5" />
          </button>
        </Tooltip>
      </span>
    </div>
  )
}

export function ActionsMenuDemo() {
  const [result, setResult] = useResult()
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex w-full items-center justify-between gap-4 rounded-md bg-surface px-4 py-3">
        <span className="text-body text-content">Boleto 00123 · R$ 1.250,00</span>
        <ActionsMenu
          label="Mais ações do boleto 00123"
          actions={[
            { label: 'Ver detalhes', icon: Eye, onSelect: () => setResult('Ver detalhes') },
            { label: 'Copiar código', icon: Copy, onSelect: () => setResult('Código copiado') },
            { label: 'Baixar PDF', icon: Download, onSelect: () => setResult('Baixar PDF') },
            {
              label: 'Cancelar boleto',
              icon: Trash2,
              onSelect: () => setResult('Cancelar boleto'),
              separated: true,
            },
          ]}
        />
      </div>
      {result}
    </div>
  )
}

export function ChoicePopoverDemo() {
  const [result, setResult] = useResult()
  return (
    <div className="flex flex-col items-start gap-3">
      <ChoicePopover
        title="Escolha o que deseja fazer"
        options={[
          { value: 'baixar', label: 'Baixar' },
          { value: 'enviar', label: 'Enviar por e-mail' },
        ]}
        onConfirm={(v) => setResult(v === 'baixar' ? 'Baixando…' : 'Enviando por e-mail…')}
      >
        <Button variant="secondary" icon={Download}>
          Comprovantes
        </Button>
      </ChoicePopover>
      {result}
    </div>
  )
}
