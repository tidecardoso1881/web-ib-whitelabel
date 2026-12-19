import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { ArrowLeftRight, Plus, Share2, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@ib/ui/actions/Button'
import { IconButton } from '@ib/ui/actions/IconButton'
import { CopyButton } from '@ib/ui/data/CopyButton'
import { formatDate } from '@ib/ui/data/dates'
import { Badge } from '@ib/ui/feedback/Badge'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { useToast } from '@ib/ui/feedback/toastContext'
import { ConfirmDialog } from '@ib/ui/overlays/ConfirmDialog'
import type { PixChave } from '@ib/contratos/pix'
import type { DemoAccount } from '@/servicos'
import { usePixAuthorize } from '../components/PixAuthorize'
import { PixCard } from '../components/PixCard'
import { PixPageHeader } from '../components/PixPageHeader'
import { CHAVE_LABEL } from '../lib/chave'
import { PIX_FEATURES } from '../routes'
import { usePixConta } from '../usePixConta'
import { NovaChaveModal, type NovaChaveModo } from './NovaChaveModal'
import { LIMITE_CHAVES_PJ, textoCompartilhar, vagasRestantes, type TipoCadastro } from './regras'

/**
 * Depois que o botão que abriu a janela some (chave excluída) ou a janela é trocada pela
 * senha e o token, o foco cairia no fim da página: leva para o botão de cadastrar.
 */
function focarSePerdido(id: string) {
  const tentar = () => {
    if (document.activeElement && document.activeElement !== document.body) return
    const alvo = document.getElementById(id)
    if (alvo && !(alvo as HTMLButtonElement).disabled) alvo.focus()
  }
  setTimeout(tentar, 0)
  setTimeout(tentar, 300)
}

/**
 * Minhas chaves (H6.6): lista as chaves da conta com copiar, compartilhar e excluir;
 * cadastra CNPJ, e-mail, celular ou aleatória; pede portabilidade de outro banco.
 * Tudo grava no estado comum do Pix, então a tela inicial muda junto.
 */
export function ChavesPage() {
  const { account, dados, consulta } = usePixConta()
  const toast = useToast()
  const auth = usePixAuthorize()
  const cadastro = useMutacao(servicos.pix.cadastrarChave)
  const remocao = useMutacao(servicos.pix.removerChave)
  const limiteId = useId()
  const cadastrarId = useId()
  const [modal, setModal] = useState<NovaChaveModo | null>(null)
  /** Muda a cada cadastro feito, para a próxima janela começar limpa. */
  const [rodada, setRodada] = useState(0)
  const [modoJanela, setModoJanela] = useState<NovaChaveModo>('cadastro')
  // A chave fica guardada enquanto o aviso fecha, para o texto não trocar na animação.
  const [excluir, setExcluir] = useState<PixChave | null>(null)
  const [confirmando, setConfirmando] = useState(false)

  if (!dados && (consulta.carregando || consulta.erro)) return <ConsultaEstado {...consulta} />
  if (!account || !dados)
    return <EmptyState kind="erro" title="Não foi possível abrir as chaves desta conta." />

  const { chaves } = dados
  const vagas = vagasRestantes(chaves)
  const noLimite = vagas === 0

  const abrir = (modo: NovaChaveModo) => {
    if (modo !== modoJanela) setRodada((r) => r + 1)
    setModoJanela(modo)
    setModal(modo)
  }

  const continuar = (input: { tipo: TipoCadastro; valor: string }) => {
    const portabilidade = modoJanela === 'portabilidade'
    setModal(null)
    auth.ask(async () => {
      try {
        await cadastro.executar({
          conta: account.id,
          tipo: input.tipo,
          valor: input.valor,
          portabilidade,
        })
      } catch (erro) {
        toast({
          title: 'Chave não cadastrada',
          description: erro instanceof Error ? erro.message : 'Tente de novo.',
          tone: 'erro',
        })
        return
      }
      setRodada((n) => n + 1)
      focarSePerdido(cadastrarId)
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

  const confirmarExclusao = async () => {
    if (!excluir) return
    try {
      await remocao.executar({ conta: account.id, chaveId: excluir.id })
    } catch {
      toast({ title: 'Não foi possível excluir a chave', tone: 'erro' })
      return
    }
    toast({
      title: excluir.status === 'portabilidade' ? 'Portabilidade cancelada' : 'Chave excluída',
      description: `${CHAVE_LABEL[excluir.tipo]} ${excluir.valor}`,
    })
    setConfirmando(false)
    focarSePerdido(cadastrarId)
  }

  const acoes = (
    <>
      <Button
        variant="secondary"
        icon={ArrowLeftRight}
        disabled={noLimite}
        aria-describedby={noLimite ? limiteId : undefined}
        onClick={() => abrir('portabilidade')}
      >
        Trazer de outro banco
      </Button>
      <Button
        id={cadastrarId}
        variant="primary"
        icon={Plus}
        disabled={noLimite}
        aria-describedby={noLimite ? limiteId : undefined}
        onClick={() => abrir('cadastro')}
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
              <Button variant="primary" icon={Plus} onClick={() => abrir('cadastro')}>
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
                onExcluir={() => {
                  setExcluir(c)
                  setConfirmando(true)
                }}
                onCompartilhado={(r) => {
                  if (r === 'copiado')
                    toast({
                      title: 'Chave copiada para compartilhar',
                      description: 'Cole a mensagem onde quiser enviar.',
                    })
                  if (r === 'falhou')
                    toast({
                      title: 'Não foi possível compartilhar',
                      description: 'Use o botão de copiar ao lado da chave.',
                      tone: 'erro',
                    })
                }}
              />
            ))}
          </ul>
        )}
      </PixCard>

      <NovaChaveModal
        key={rodada}
        modo={modoJanela}
        open={modal !== null}
        onOpenChange={(o) => !o && setModal(null)}
        account={account}
        chaves={chaves}
        onContinue={continuar}
      />

      <ConfirmDialog
        open={confirmando}
        onOpenChange={setConfirmando}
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
  /** "copiado": sem o compartilhar do sistema, a mensagem foi copiada. */
  onCompartilhado: (resultado: 'compartilhado' | 'copiado' | 'falhou') => void
}) {
  const nome = `chave ${CHAVE_LABEL[chave.tipo]} ${chave.valor}`
  const emPortabilidade = chave.status === 'portabilidade'

  const compartilhar = async () => {
    const text = textoCompartilhar(chave, account.razaoSocial)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Chave Pix', text })
        onCompartilhado('compartilhado')
        return
      } catch (e) {
        // A pessoa fechou o compartilhar: nada a fazer.
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      onCompartilhado('copiado')
    } catch {
      onCompartilhado('falhou')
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
