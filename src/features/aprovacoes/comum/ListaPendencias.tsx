import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { EmptyState } from '@/components/feedback/EmptyState'
import { TextField } from '@/components/fields/TextField'
import { Modal } from '@/components/overlays/Modal'
import { PasswordDialog } from '@/components/security/PasswordDialog'
import { TokenDialog } from '@/components/security/TokenDialog'
import { assinaturasPath } from '@/features/credito/comum/routes'
import { EXTRATO_PATH } from '@/features/extrato/ExtratoRoutes'
import { PIX_TOKEN_RECUSADO } from '@/features/pix/components/PixAuthorize'
import { servicos } from '@/servicos'
import {
  idLancamentoAprovacao,
  motivoReprovacaoSchema,
  type Pendencia,
} from '@/servicos/contratos/aprovacoes'
import { useMutacao } from '@/servicos/react'
import { DetalhePendencia } from './DetalhePendencia'
import { colunasPendencia, idPendencia, nomePendencia } from './colunasPendencia'
import { somarValores } from './resumo'

interface ListaPendenciasProps {
  conta: string
  pendencias: Pendencia[]
  permitirLote?: boolean
  tituloVazio?: string
  acaoVazia?: ReactNode
}

interface Decisao {
  acao: 'aprovar' | 'reprovar'
  itens: Pendencia[]
  emLote?: boolean
  limparSelecao?: () => void
}

interface AvisoDecisao {
  titulo: string
  link?: { destino: string; rotulo: string }
}

export function ListaPendencias({
  conta,
  pendencias,
  permitirLote,
  tituloVazio = 'Nada esperando a sua aprovação',
  acaoVazia,
}: ListaPendenciasProps) {
  const [detalhe, setDetalhe] = useState<Pendencia | null>(null)
  const [decisao, setDecisao] = useState<Decisao | null>(null)
  const [motivo, setMotivo] = useState('')
  const [validarMotivo, setValidarMotivo] = useState(false)
  const [aviso, setAviso] = useState<AvisoDecisao | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const formulario = useRef<HTMLFormElement>(null)
  const gravando = useRef(false)
  const aprovar = useMutacao(servicos.aprovacoes.aprovarEmLote)
  const reprovar = useMutacao(servicos.aprovacoes.reprovar)
  const executando = aprovar.executando || reprovar.executando
  const motivoValidado = motivoReprovacaoSchema.safeParse(motivo)

  function iniciar(pedido: Decisao) {
    setErro(null)
    setAviso(null)
    if (pedido.itens.length > 100) {
      setErro('Selecione até 100 pendências por vez.')
      return
    }
    setMotivo('')
    setValidarMotivo(false)
    setDecisao(pedido)
  }

  function fecharDecisao(aberta: boolean) {
    if (!aberta && !gravando.current) {
      setDecisao(null)
      setErro(null)
    }
  }

  async function confirmar() {
    if (!decisao || gravando.current) return
    if (decisao.acao === 'reprovar' && !motivoValidado.success) {
      setValidarMotivo(true)
      formulario.current?.querySelector('input')?.focus()
      return
    }
    gravando.current = true
    setErro(null)
    const pedido = { conta, ids: decisao.itens.map(idPendencia) }
    try {
      const decididas =
        decisao.acao === 'aprovar'
          ? await aprovar.executar(pedido)
          : await reprovar.executar({ ...pedido, motivo: motivoValidado.data ?? '' })
      const aprovando = decisao.acao === 'aprovar'
      const quantidade = decididas.length
      const [primeira] = decididas
      const estado = aprovando ? 'aprovada' : 'reprovada'
      let link: AvisoDecisao['link']
      if (aprovando && quantidade === 1 && primeira) {
        if (primeira.tipo === 'Crédito' && primeira.exemplo) {
          link = { destino: assinaturasPath(primeira.id), rotulo: 'Ver assinaturas' }
        } else if (primeira.itens) {
          link = { destino: EXTRATO_PATH, rotulo: 'Ver lançamentos no Extrato' }
        } else {
          link = {
            destino: `/banco/comprovante/${encodeURIComponent(idLancamentoAprovacao(primeira.id))}`,
            rotulo: 'Ver comprovante',
          }
        }
      }
      setAviso({
        titulo:
          quantidade === 0
            ? 'Essas pendências já foram decididas'
            : quantidade === 1
              ? `Pendência ${estado}`
              : `${quantidade} pendências ${estado}s`,
        link,
      })
      decisao.limparSelecao?.()
      setDecisao(null)
      setDetalhe(null)
    } catch (causa) {
      const mensagem = causa instanceof Error ? causa.message : 'Tente de novo.'
      setErro(mensagem)
    } finally {
      gravando.current = false
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {aviso && (
        <Alert tone="sucesso" title={aviso.titulo} onClose={() => setAviso(null)}>
          {aviso.link && (
            <Link
              to={aviso.link.destino}
              className="text-brand-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              {aviso.link.rotulo}
            </Link>
          )}
        </Alert>
      )}
      {erro && !decisao && <Alert tone="erro" title={erro} onClose={() => setErro(null)} />}
      {pendencias.length ? (
        <div className="min-w-0 rounded-lg bg-surface p-4 shadow-card">
          <DataTable
            caption="Pendências de aprovação"
            data={pendencias}
            columns={colunasPendencia}
            getRowId={idPendencia}
            getRowLabel={nomePendencia}
            selectable={permitirLote}
            rowActions={(item) => (
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Detalhes de ${item.descricao}`}
                onClick={() => setDetalhe(item)}
              >
                Detalhes
              </Button>
            )}
            bulkActions={
              permitirLote
                ? (itens, limparSelecao) => (
                    <>
                      <span className="text-body">
                        Total selecionado <Money value={somarValores(itens)} />
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          iniciar({ acao: 'reprovar', itens, emLote: true, limparSelecao })
                        }
                      >
                        Reprovar selecionados
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          iniciar({ acao: 'aprovar', itens, emLote: true, limparSelecao })
                        }
                      >
                        Aprovar selecionados
                      </Button>
                    </>
                  )
                : undefined
            }
          />
        </div>
      ) : (
        <EmptyState
          title={tituloVazio}
          action={acaoVazia}
          className="rounded-lg bg-surface shadow-card"
        />
      )}
      {detalhe && (
        <DetalhePendencia
          pendencia={detalhe}
          onClose={() => setDetalhe(null)}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => iniciar({ acao: 'reprovar', itens: [detalhe] })}
              >
                Reprovar
              </Button>
              <Button onClick={() => iniciar({ acao: 'aprovar', itens: [detalhe] })}>
                Aprovar
              </Button>
            </>
          }
        />
      )}
      {decisao?.acao === 'aprovar' &&
        (decisao.emLote ? (
          <PasswordDialog
            open
            onOpenChange={fecharDecisao}
            onConfirm={confirmar}
            error={erro ?? undefined}
          />
        ) : (
          <TokenDialog
            open
            onOpenChange={fecharDecisao}
            onConfirm={(codigo) => {
              if (codigo === PIX_TOKEN_RECUSADO) {
                setErro('Token inválido ou expirado. Gere um novo código no aplicativo.')
                return
              }
              void confirmar()
            }}
            error={erro ?? undefined}
          />
        ))}
      {decisao?.acao === 'reprovar' && (
        <Modal open onOpenChange={fecharDecisao} title="Motivo da reprovação">
          <form
            ref={formulario}
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void confirmar()
            }}
          >
            <TextField
              label="Motivo"
              hint="Até 140 caracteres."
              maxLength={140}
              value={motivo}
              onChange={(event) => setMotivo(event.target.value)}
              error={
                validarMotivo && !motivoValidado.success
                  ? 'Informe o motivo da reprovação.'
                  : undefined
              }
            />
            {erro && <Alert tone="erro" title={erro} />}
            <div className="flex flex-wrap justify-between gap-3">
              <Button
                variant="secondary"
                disabled={executando}
                onClick={() => fecharDecisao(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={executando}>
                Confirmar reprovação
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
