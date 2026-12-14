import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { servicos } from '@/servicos'
import type { LinkPagamento } from '@/servicos/contratos/linksPagamento'
import { useMutacao } from '@/servicos/react'

interface DesativarLinkProps {
  conta: string
  link: LinkPagamento
  onFechar: () => void
  onDesativado: () => void
}

export function DesativarLink({ conta, link, onFechar, onDesativado }: DesativarLinkProps) {
  const desativacao = useMutacao(servicos.linksPagamento.desativar)

  async function desativar() {
    try {
      await desativacao.executar({ conta, id: link.id })
      onDesativado()
    } catch {
      // A mutação mantém a falha visível na janela de confirmação.
    }
  }

  return (
    <ConfirmDialog
      open
      title="Desativar este link?"
      confirmLabel="Desativar"
      cancelLabel="Voltar"
      loading={desativacao.executando}
      onOpenChange={(open) => {
        if (!open && !desativacao.executando) onFechar()
      }}
      onConfirm={() => void desativar()}
    >
      <p className="wrap-anywhere">O link de {link.descricao} deixará de aceitar pagamentos.</p>
      {desativacao.erro && (
        <Alert tone="erro" title="Não foi possível desativar o link">
          {desativacao.erro.mensagem}
        </Alert>
      )}
    </ConfirmDialog>
  )
}
