import { useRef, useState } from 'react'
import { Tabs } from '@/components/controls/Tabs'
import { Alert } from '@/components/feedback/Alert'
import { EmptyState } from '@/components/feedback/EmptyState'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { TokenDialog } from '@/components/security/TokenDialog'
import { PIX_TOKEN_RECUSADO } from '@/features/pix/components/PixAuthorize'
import { transferenciasArea } from '@/features/transferencias/comum/rotas'
import { servicos } from '@/servicos'
import { useMutacao, useSession } from '@/servicos/react'
import { ImportarPlanilha } from '../importar/ImportarPlanilha'
import { type LinhaPlanilha } from '../importar/planilha'
import { LotesEnviados } from './LotesEnviados'
import { RevisaoPlanilha } from './RevisaoPlanilha'
import { pagamentosValidos } from './lote'

const titulo = 'Transferir por planilha'
const trilha = [{ label: 'Início', to: '/banco' }, transferenciasArea, { label: titulo }]

interface PlanilhaEmRevisao {
  nomeArquivo: string
  solicitacaoId: string
  linhas: LinhaPlanilha[]
}

export function PlanilhaPage() {
  const conta = useSession()?.accountId
  return (
    <AreaLayout title={titulo} crumbs={trilha}>
      {conta ? (
        <PlanilhaDaConta key={conta} conta={conta} />
      ) : (
        <EmptyState title="Selecione uma conta para transferir por planilha" />
      )}
    </AreaLayout>
  )
}

function PlanilhaDaConta({ conta }: { conta: string }) {
  const abas = useRef<HTMLDivElement>(null)
  const enviando = useRef(false)
  const [aba, setAba] = useState('importar')
  const [resumo, setResumo] = useState<PlanilhaEmRevisao>()
  const [tokenAberto, setTokenAberto] = useState(false)
  const [erroToken, setErroToken] = useState<string>()
  const [envioComFalha, setEnvioComFalha] = useState<string>()
  const [confirmacao, setConfirmacao] = useState(false)
  const mutacao = useMutacao(servicos.lotes.enviar)

  function importar(nomeArquivo: string, linhas: LinhaPlanilha[]) {
    setConfirmacao(false)
    setResumo({ nomeArquivo, linhas, solicitacaoId: crypto.randomUUID() })
    requestAnimationFrame(() =>
      abas.current?.querySelector<HTMLElement>('#revisao-planilha')?.focus(),
    )
  }

  function pedirToken() {
    setErroToken(undefined)
    setTokenAberto(true)
  }

  async function confirmar(codigo: string) {
    if (!resumo || enviando.current) return
    const linhas = pagamentosValidos(resumo.linhas)
    if (linhas.length === 0 || linhas.length !== resumo.linhas.length) return
    if (codigo === PIX_TOKEN_RECUSADO) {
      setErroToken('Token inválido ou expirado. Gere um novo código no aplicativo.')
      return
    }

    enviando.current = true
    setEnvioComFalha(undefined)
    setTokenAberto(false)
    try {
      await mutacao.executar({
        conta,
        nomeArquivo: resumo.nomeArquivo,
        solicitacaoId: resumo.solicitacaoId,
        linhas,
      })
      setResumo(undefined)
      setAba('enviados')
      setConfirmacao(true)
      requestAnimationFrame(() =>
        abas.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(),
      )
    } catch {
      setEnvioComFalha(resumo.solicitacaoId)
    } finally {
      enviando.current = false
    }
  }

  return (
    <div ref={abas} className="min-w-0">
      <Tabs
        label="Transferir por planilha"
        value={aba}
        onValueChange={setAba}
        items={[
          {
            value: 'importar',
            label: 'Importar planilha',
            content: resumo ? (
              <RevisaoPlanilha
                {...resumo}
                enviando={mutacao.executando}
                erroEnvio={
                  envioComFalha === resumo.solicitacaoId ? mutacao.erro?.mensagem : undefined
                }
                onLinhas={(linhas) => setResumo((atual) => atual && { ...atual, linhas })}
                onEnviar={pedirToken}
                onRecomecar={() => {
                  setResumo(undefined)
                  requestAnimationFrame(() =>
                    abas.current?.querySelector<HTMLElement>('input[type="file"]')?.focus(),
                  )
                }}
              />
            ) : (
              <ImportarPlanilha onImportar={importar} />
            ),
          },
          {
            value: 'enviados',
            label: 'Lotes enviados',
            content: (
              <div className="grid min-w-0 gap-4">
                {confirmacao && (
                  <Alert tone="sucesso" title="Lote enviado para aprovação">
                    Todos os pagamentos estão em uma única pendência.
                  </Alert>
                )}
                <LotesEnviados conta={conta} />
              </div>
            ),
          },
        ]}
      />
      <TokenDialog
        open={tokenAberto}
        title="Confirme com o token"
        error={erroToken}
        onOpenChange={setTokenAberto}
        onConfirm={(codigo) => void confirmar(codigo)}
      />
    </div>
  )
}
