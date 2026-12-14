import { CircleCheck, Lock, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { TextField } from '@/components/fields/TextField'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { Modal } from '@/components/overlays/Modal'
import { servicos } from '@/servicos'
import { useConsulta, useMutacao } from '@/servicos/react'
import { useUsuarioId } from '../comum/usePerfil'
import { Secao } from './Secao'

/** Código de exemplo que a tela mostra; na demonstração, qualquer código vale, menos 000000. */
const CODIGO_EXEMPLO = '482916'

export function TokenSecao() {
  const usuario = useUsuarioId()
  const toast = useToast()
  const seguranca = useConsulta(
    ['usuario', usuario],
    () => servicos.usuario.seguranca({ usuario }),
    [usuario],
  )
  const bloquear = useMutacao(servicos.usuario.bloquearToken)
  const [confirmandoBloqueio, setConfirmandoBloqueio] = useState(false)
  const [ativando, setAtivando] = useState(false)
  const token = seguranca.dados?.token

  const confirmarBloqueio = () => {
    bloquear.executar({ usuario }).then(
      () => {
        toast({ title: 'Token bloqueado', description: 'Ative um novo token para continuar.' })
        setConfirmandoBloqueio(false)
        seguranca.recarregar()
      },
      (erro: { mensagem?: string }) => {
        toast({ title: 'Não foi possível bloquear', description: erro.mensagem, tone: 'erro' })
        setConfirmandoBloqueio(false)
      },
    )
  }

  return (
    <Secao titulo="Token" descricao="O token gera os códigos que confirmam as suas operações.">
      <ConsultaEstado
        carregando={seguranca.carregando}
        erro={seguranca.erro}
        recarregar={seguranca.recarregar}
      >
        {token && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <dl className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <div className="flex flex-col gap-1">
                <dt className="text-detail text-content-secondary">Status</dt>
                <dd>
                  {token.status === 'ativo' ? (
                    <Badge tone="sucesso" icon={CircleCheck}>
                      Ativo
                    </Badge>
                  ) : (
                    <Badge tone="erro" icon={Lock}>
                      Bloqueado
                    </Badge>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-detail text-content-secondary">Número de série</dt>
                <dd className="text-body text-content">{token.serieMascarada}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              {token.status === 'ativo' && (
                <Button
                  variant="secondary"
                  icon={Lock}
                  onClick={() => setConfirmandoBloqueio(true)}
                >
                  Bloquear token
                </Button>
              )}
              <Button
                variant={token.status === 'ativo' ? 'secondary' : 'primary'}
                icon={ShieldCheck}
                onClick={() => setAtivando(true)}
              >
                Ativar novo token
              </Button>
            </div>
          </div>
        )}
      </ConsultaEstado>

      <ConfirmDialog
        open={confirmandoBloqueio}
        onOpenChange={setConfirmandoBloqueio}
        title="Bloquear o token?"
        confirmLabel="Sim, bloquear"
        loading={bloquear.executando}
        onConfirm={confirmarBloqueio}
      >
        <p>Sem token ativo, você não confirma operações até ativar um novo.</p>
      </ConfirmDialog>

      <Modal
        open={ativando}
        onOpenChange={setAtivando}
        title="Ativar novo token"
        description="Siga os dois passos."
      >
        {ativando && (
          <PassosDoToken
            usuario={usuario}
            onFechar={() => setAtivando(false)}
            onAtivado={() => {
              setAtivando(false)
              toast({ title: 'Novo token ativado', description: 'O número de série mudou.' })
              seguranca.recarregar()
            }}
          />
        )}
      </Modal>
    </Secao>
  )
}

function PassosDoToken({
  usuario,
  onFechar,
  onAtivado,
}: {
  usuario: string
  onFechar: () => void
  onAtivado: () => void
}) {
  const ativar = useMutacao(servicos.usuario.ativarNovoToken)
  const [passo, setPasso] = useState<1 | 2>(1)
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState<string>()

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(codigo)) {
      setErro('Digite os 6 números do código.')
      return
    }
    setErro(undefined)
    ativar
      .executar({ usuario, codigo })
      .then(onAtivado, (falha: { mensagem?: string }) =>
        setErro(falha.mensagem ?? 'Não foi possível ativar o token.'),
      )
  }

  if (passo === 1) {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-detail text-content-secondary">Passo 1 de 2</p>
        <p className="text-body text-content">
          No aplicativo do banco, peça um novo token. Ele mostra um código de 6 números.
        </p>
        <p className="text-body text-content">
          Nesta demonstração, use o código de exemplo <strong>{CODIGO_EXEMPLO}</strong>.
        </p>
        <div className="flex justify-between gap-3">
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button onClick={() => setPasso(2)}>Continuar</Button>
        </div>
      </div>
    )
  }
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <p className="text-detail text-content-secondary">Passo 2 de 2</p>
      <TextField
        label="Código do novo token"
        hint={`Código de exemplo: ${CODIGO_EXEMPLO}`}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        autoFocus
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        error={erro}
      />
      <div className="flex justify-between gap-3">
        <Button variant="secondary" onClick={() => setPasso(1)}>
          Voltar
        </Button>
        <Button type="submit" loading={ativar.executando} loadingText="Ativando">
          Ativar token
        </Button>
      </div>
    </form>
  )
}
