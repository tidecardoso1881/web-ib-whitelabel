import { ArrowLeftRight, Plus, Share2, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { IconButton } from '@/components/actions/IconButton'
import { CopyButton } from '@/components/data/CopyButton'
import { formatDate } from '@/components/data/dates'
import { Badge } from '@/components/feedback/Badge'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useToast } from '@/components/feedback/toastContext'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { addChave, removeChave, type PixChave } from '@/demo/pix'
import type { DemoAccount } from '@/demo/usuarios'
import { usePixAuthorize } from '../components/PixAuthorize'
import { PixCard } from '../components/PixCard'
import { PixPageHeader } from '../components/PixPageHeader'
import { CHAVE_LABEL, type ChaveTipo } from '../lib/chave'
import { PIX_FEATURES } from '../routes'
import { usePixConta } from '../usePixConta'
import { NovaChaveModal, type NovaChaveModo } from './NovaChaveModal'
import { LIMITE_CHAVES_PJ, textoCompartilhar, vagasRestantes } from './regras'

/**
 * Minhas chaves (H6.6): lista as chaves da conta com copiar, compartilhar e excluir;
 * cadastra CNPJ, e-mail, celular ou aleatória; pede portabilidade de outro banco.
 * Tudo grava no estado comum do Pix, então a tela inicial muda junto.
 */
export function ChavesPage() {
  const { account, dados } = usePixConta()
  const toast = useToast()
  const auth = usePixAuthorize()
  const limiteId = useId()
  const [modal, setModal] = useState<NovaChaveModo | null>(null)
  const [excluir, setExcluir] = useState<PixChave | null>(null)

  if (!account || !dados)
    return <EmptyState kind="erro" title="Não foi possível abrir as chaves desta conta." />

  const { chaves } = dados
  const vagas = vagasRestantes(chaves)
  const noLimite = vagas === 0

  const continuar = (input: { tipo: ChaveTipo; valor: string }) => {
    const portabilidade = modal === 'portabilidade'
    setModal(null)
    auth.ask(() => {
      addChave(account.id, { ...input, portabilidade })
      toast(
        portabilidade
          ? {
              title: 'Portabilidade pedida',
              description: `${CHAVE_LABEL[input.tipo]} ${input.valor}: aguardando o outro banco.`,
            }
          : {
              title: 'Chave cadastrada',
              description: `${CHAVE_LABEL[input.tipo]} ${input.valor} já pode receber Pix.`,
            },
      )
    })
  }

  const confirmarExclusao = () => {
    if (!excluir) return
    removeChave(account.id, excluir.id)
    toast({
      title: excluir.status === 'portabilidade' ? 'Portabilidade cancelada' : 'Chave excluída',
      description: `${CHAVE_LABEL[excluir.tipo]} ${excluir.valor}`,
    })
    setExcluir(null)
  }

  const acoes = (
    <>
      <Button
        variant="secondary"
        icon={ArrowLeftRight}
        disabled={noLimite}
        aria-describedby={noLimite ? limiteId : undefined}
        onClick={() => setModal('portabilidade')}
      >
        Trazer de outro banco
      </Button>
      <Button
        variant="primary"
        icon={Plus}
        disabled={noLimite}
        aria-describedby={noLimite ? limiteId : undefined}
        onClick={() => setModal('cadastro')}
      >
        Cadastrar chave
      </Button>
    </>
  )

  return (
    <>
      <PixPageHeader
        title={PIX_FEATURES.chaves.title}
        description="Chaves para receber Pix nesta conta. Quem paga usa a chave em vez de agência e conta."
        actions={acoes}
      />

      <p
        id={limiteId}
        className={noLimite ? 'text-body text-content' : 'text-body text-content-secondary'}
      >
        {noLimite
          ? `Você chegou ao limite de ${LIMITE_CHAVES_PJ} chaves desta conta. Exclua uma chave para cadastrar outra.`
          : `${chaves.length} de ${LIMITE_CHAVES_PJ} chaves cadastradas. Você ainda pode cadastrar ${vagas === 1 ? '1 chave' : `${vagas} chaves`}.`}
      </p>

      <PixCard title="Chaves desta conta" description={account.razaoSocial}>
        {chaves.length === 0 ? (
          <EmptyState
            title="Você ainda não tem chave Pix"
            action={
              <Button variant="primary" icon={Plus} onClick={() => setModal('cadastro')}>
                Cadastrar a primeira chave
              </Button>
            }
          >
            Cadastre uma chave para receber Pix sem passar agência e conta.
          </EmptyState>
        ) : (
          <ul className="flex flex-col divide-y divide-line-subtle">
            {chaves.map((c) => (
              <ChaveItem
                key={c.id}
                chave={c}
                account={account}
                onExcluir={() => setExcluir(c)}
                onCompartilhado={(copiado) =>
                  copiado &&
                  toast({
                    title: 'Chave copiada para compartilhar',
                    description: 'Cole a mensagem onde quiser enviar.',
                  })
                }
              />
            ))}
          </ul>
        )}
      </PixCard>

      {modal && (
        <NovaChaveModal
          key={modal}
          modo={modal}
          open
          onOpenChange={(o) => !o && setModal(null)}
          account={account}
          chaves={chaves}
          onContinue={continuar}
        />
      )}

      <ConfirmDialog
        open={!!excluir}
        onOpenChange={(o) => !o && setExcluir(null)}
        title={
          excluir?.status === 'portabilidade'
            ? 'Tem certeza que deseja cancelar a portabilidade desta chave?'
            : 'Tem certeza que deseja excluir esta chave Pix?'
        }
        confirmLabel={excluir?.status === 'portabilidade' ? 'Sim, cancelar' : 'Sim, excluir'}
        onConfirm={confirmarExclusao}
      >
        {excluir && (
          <>
            <p>
              <strong>{CHAVE_LABEL[excluir.tipo]}</strong> {excluir.valor}
            </p>
            <p className="text-content-secondary">
              {excluir.status === 'portabilidade'
                ? 'A chave continua no outro banco.'
                : 'Quem pagar por esta chave não vai mais encontrar a empresa. Você pode cadastrá-la de novo depois.'}
            </p>
          </>
        )}
      </ConfirmDialog>

      {auth.dialogs}
    </>
  )
}

function ChaveItem({
  chave,
  account,
  onExcluir,
  onCompartilhado,
}: {
  chave: PixChave
  account: DemoAccount
  onExcluir: () => void
  /** true quando não havia compartilhar do sistema e a mensagem foi copiada. */
  onCompartilhado: (copiado: boolean) => void
}) {
  const nome = `chave ${CHAVE_LABEL[chave.tipo]} ${chave.valor}`
  const emPortabilidade = chave.status === 'portabilidade'

  const compartilhar = async () => {
    const text = textoCompartilhar(chave, account.razaoSocial)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Chave Pix', text })
        onCompartilhado(false)
        return
      } catch (e) {
        // A pessoa fechou o compartilhar: nada a fazer.
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      onCompartilhado(true)
    } catch {
      onCompartilhado(false)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-body font-bold text-content">{CHAVE_LABEL[chave.tipo]}</span>
          <span className="min-w-0 text-body break-all text-content-secondary">{chave.valor}</span>
          {emPortabilidade && <Badge tone="atencao">Portabilidade em andamento</Badge>}
        </div>
        <span className="text-detail text-content-muted">
          {emPortabilidade
            ? `Pedida em ${formatDate(new Date(chave.criadaEm))}. Ainda não pode ser usada para cobrar.`
            : `Cadastrada em ${formatDate(new Date(chave.criadaEm))}`}
        </span>
      </div>
      <div className="flex items-center gap-1">
        {!emPortabilidade && (
          <>
            <CopyButton text={chave.valor} label={nome} className="size-8" />
            <IconButton
              icon={Share2}
              variant="plain"
              labelSide="left"
              label={`Compartilhar ${nome}`}
              onClick={compartilhar}
            />
          </>
        )}
        <IconButton
          icon={Trash2}
          variant="plain"
          labelSide="left"
          label={emPortabilidade ? `Cancelar portabilidade da ${nome}` : `Excluir ${nome}`}
          onClick={onExcluir}
        />
      </div>
    </li>
  )
}
