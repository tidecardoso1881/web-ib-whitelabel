import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { Camera, CameraOff, QrCode, ScanLine } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@ib/ui/actions/Button'
import { Money } from '@ib/ui/data/Money'
import { Alert } from '@ib/ui/feedback/Alert'
import { FileDrop } from '@ib/ui/fields/FileDrop'
import { TextField } from '@ib/ui/fields/TextField'
import type { PixTransacao } from '@ib/contratos/pix'
import { PixCard, pixLinkButton } from '../components/PixCard'
import { usePixAuthorize } from '../components/PixAuthorize'
import { PixPageHeader } from '../components/PixPageHeader'
import { PixReceipt } from '../components/PixReceipt'
import { CHAVE_LABEL } from '../lib/chave'
import { readQrFromImage } from '../lib/qrImage'
import { pagarPath, PIX_BASE, PIX_FEATURES } from '../routes'
import { usePixConta } from '../usePixConta'
import { cobrancaDoQr, lerQrPix, parseValor, type QrPix } from './lerPayload'
import { temCamera, useCameraQr } from './useCameraQr'

const MSG_SEM_QR = 'Não encontramos um QR Code Pix nesta imagem'
const MSG_CODIGO = 'Código Pix inválido'
const TAMANHO_MAX = 10 * 1024 * 1024
const formatoData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

type Etapa =
  | { tipo: 'ler' }
  | { tipo: 'revisar'; qr: QrPix }
  | { tipo: 'pronto'; qr: QrPix; transacao: PixTransacao }

/** H6.10 Ler QR Code: imagem, câmera ou código colado → revisar → senha e token → comprovante. */
export function LerQrPage() {
  const [etapa, setEtapa] = useState<Etapa>({ tipo: 'ler' })
  const titulo = useRef<HTMLDivElement>(null)
  const primeira = useRef(true)

  // Ao trocar de etapa (inclusive ao voltar para ler), o foco vai para o conteúdo novo.
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    titulo.current?.focus()
  }, [etapa])

  return (
    <div className="flex flex-col gap-6">
      <PixPageHeader
        title={PIX_FEATURES['ler-qr'].title}
        description="Pague um QR Code Pix pelo computador: envie a imagem, use a câmera ou cole o código."
      />
      <div ref={titulo} tabIndex={-1} className="outline-none">
        {etapa.tipo === 'ler' && <Ler onLido={(qr) => setEtapa({ tipo: 'revisar', qr })} />}
        {etapa.tipo === 'revisar' && (
          <Revisar
            qr={etapa.qr}
            onVoltar={() => setEtapa({ tipo: 'ler' })}
            onPago={(transacao) => setEtapa({ tipo: 'pronto', qr: etapa.qr, transacao })}
          />
        )}
        {etapa.tipo === 'pronto' && (
          <Comprovante
            qr={etapa.qr}
            transacao={etapa.transacao}
            onOutro={() => setEtapa({ tipo: 'ler' })}
          />
        )}
      </div>
    </div>
  )
}

/* ---------------- 1. ler ---------------- */

function Ler({ onLido }: { onLido: (qr: QrPix) => void }) {
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [lendo, setLendo] = useState(false)
  const [erroImagem, setErroImagem] = useState<string>()
  const [codigo, setCodigo] = useState('')
  const [erroCodigo, setErroCodigo] = useState<string>()
  const [cameraSemPix, setCameraSemPix] = useState(false)
  const camera = useCameraQr((texto) => {
    const qr = lerQrPix(texto)
    if (qr) onLido(qr)
    else setCameraSemPix(true)
    return !!qr
  })
  const vez = useRef(0)
  // Saiu da leitura (código colado ou câmera): uma imagem ainda sendo lida não muda mais a tela.
  useEffect(
    () => () => {
      vez.current += 1
    },
    [],
  )

  const lerImagem = async (file: File | null) => {
    setArquivo(file)
    setErroImagem(undefined)
    if (!file) return
    const minhaVez = ++vez.current
    setLendo(true)
    let texto: string | null = null
    try {
      texto = await readQrFromImage(file)
    } catch {
      texto = null
    }
    if (minhaVez !== vez.current) return
    setLendo(false)
    const qr = lerQrPix(texto)
    if (qr) onLido(qr)
    else {
      setArquivo(null)
      setErroImagem(MSG_SEM_QR)
    }
  }

  const colar = (e: FormEvent) => {
    e.preventDefault()
    const qr = lerQrPix(codigo)
    if (qr) onLido(qr)
    else setErroCodigo(MSG_CODIGO)
  }

  const cameraDisponivel = temCamera()
  const cameraAviso =
    camera.estado === 'sem-permissao'
      ? 'Você não permitiu o acesso à câmera. Envie uma imagem ou cole o código.'
      : camera.estado === 'sem-camera'
        ? 'Não encontramos uma câmera neste computador. Envie uma imagem ou cole o código.'
        : undefined

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <PixCard
        title="Enviar imagem do QR Code"
        description="Um print ou foto do QR Code. A imagem é lida no seu navegador e não sai do computador."
        className="xl:row-span-2"
      >
        <FileDrop
          label="Imagem do QR Code"
          accept="image/png,image/jpeg,image/webp,image/gif"
          hint="PNG, JPG, WEBP ou GIF, até 10 MB"
          maxSize={TAMANHO_MAX}
          file={arquivo}
          onFileChange={lerImagem}
          disabled={lendo}
        />
        {lendo && (
          <p role="status" className="text-detail text-content-secondary">
            Lendo o QR Code…
          </p>
        )}
        {erroImagem && (
          <Alert tone="erro" title={erroImagem}>
            Tente outra imagem, com o QR Code inteiro e nítido, ou cole o código ao lado.
          </Alert>
        )}

        <div className="flex flex-col gap-3 border-t border-line-subtle pt-4">
          <h3 className="text-label text-content">Usar a câmera</h3>
          {cameraDisponivel ? (
            <>
              <p className="text-detail text-content-secondary">
                Aponte a câmera do computador para o QR Code. Nada é gravado.
              </p>
              <video
                ref={camera.videoRef}
                muted
                playsInline
                aria-label="Imagem da câmera"
                hidden={camera.estado !== 'lendo' && camera.estado !== 'abrindo'}
                className="aspect-video w-full max-w-md rounded-md bg-surface-raised object-cover"
              />
              {camera.estado === 'lendo' && (
                <p role="status" className="flex items-center gap-2 text-detail text-content">
                  <ScanLine aria-hidden className="size-4 text-brand-primary" />
                  {cameraSemPix
                    ? 'Este QR Code não é de Pix. Aponte para outro.'
                    : 'Procurando o QR Code…'}
                </p>
              )}
              <div>
                {camera.estado === 'lendo' || camera.estado === 'abrindo' ? (
                  <Button variant="secondary" size="sm" icon={CameraOff} onClick={camera.fechar}>
                    Fechar câmera
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={Camera}
                    onClick={() => {
                      setCameraSemPix(false)
                      void camera.abrir()
                    }}
                  >
                    Abrir câmera
                  </Button>
                )}
              </div>
              {cameraAviso && <Alert tone="info" title={cameraAviso} />}
            </>
          ) : (
            <p className="text-detail text-content-secondary">
              Este navegador não oferece câmera. Envie uma imagem ou cole o código.
            </p>
          )}
        </div>
      </PixCard>

      <PixCard
        title="Colar o código Pix"
        description="Recebeu o código copia e cola junto do QR Code? Cole aqui."
      >
        <form onSubmit={colar} className="flex flex-col gap-4" noValidate>
          <TextField
            label="Código Pix (copia e cola)"
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value)
              setErroCodigo(undefined)
            }}
            error={erroCodigo}
            maxLength={512}
            autoComplete="off"
            spellCheck={false}
            placeholder="00020126..."
          />
          <div>
            <Button type="submit" icon={QrCode} disabled={!codigo.trim()}>
              Ler código
            </Button>
          </div>
        </form>
      </PixCard>

      <PixCard
        title="Não tem o QR Code?"
        description="Envie pela chave Pix ou por agência e conta."
      >
        <div>
          <Link to={pagarPath()} className={pixLinkButton}>
            Ir para Pagar com Pix
          </Link>
        </div>
      </PixCard>
    </div>
  )
}

/* ---------------- 2. revisar e pagar ---------------- */

function Revisar({
  qr,
  onVoltar,
  onPago,
}: {
  qr: QrPix
  onVoltar: () => void
  onPago: (t: PixTransacao) => void
}) {
  const pagamento = useMutacao(servicos.pix.pagar)
  const { account, dados, consulta } = usePixConta()
  const auth = usePixAuthorize()
  const [valorTxt, setValorTxt] = useState('')
  const [erro, setErro] = useState<string>()
  if (!dados && (consulta.carregando || consulta.erro)) return <ConsultaEstado {...consulta} />
  if (!account || !dados) return null

  const cobranca = cobrancaDoQr(qr, dados.cobrancas)
  const limite = dados.limites.pj.disponivel

  const validar = (): number | null => {
    const valor = qr.valor ?? parseValor(valorTxt)
    if (valor === null || !(valor > 0)) return (setErro('Informe um valor maior que zero'), null)
    if (valor > account.saldo) return (setErro('Valor acima do saldo disponível'), null)
    if (valor > limite) return (setErro('Valor acima do limite Pix disponível'), null)
    return Math.round(valor * 100) / 100
  }

  const pagar = (e: FormEvent) => {
    e.preventDefault()
    setErro(undefined)
    const valor = validar()
    if (valor === null) return
    auth.ask(async () => {
      try {
        onPago(
          await pagamento.executar({
            conta: account.id,
            destino: { via: 'codigo', payload: qr.payload },
            valor,
            descricao: qr.descricao,
          }),
        )
      } catch (erro) {
        setErro(erro instanceof Error ? erro.message : 'Não foi possível pagar o Pix.')
      }
    })
  }

  return (
    <>
      <form onSubmit={pagar} noValidate className="flex max-w-2xl flex-col gap-6">
        <PixCard title="Confira o pagamento" description="Dados lidos do QR Code.">
          {cobranca && (
            <Alert tone="info" title="Este QR Code é de uma cobrança da sua conta">
              {cobranca.descricao ? `${cobranca.descricao}, ` : ''}gerada em Cobrar com QR Code.
            </Alert>
          )}
          <dl className="flex flex-col divide-y divide-line-subtle">
            <Linha rotulo="Para">{qr.nome}</Linha>
            {qr.cidade && <Linha rotulo="Cidade">{qr.cidade}</Linha>}
            {qr.chaveTipo ? (
              <Linha rotulo={`Chave (${CHAVE_LABEL[qr.chaveTipo]})`}>{qr.chave}</Linha>
            ) : (
              <Linha rotulo="QR Code dinâmico">
                <span className="break-all">{qr.url}</span>
              </Linha>
            )}
            {qr.descricao && <Linha rotulo="Descrição">{qr.descricao}</Linha>}
            {qr.txid && <Linha rotulo="Identificador da cobrança">{qr.txid}</Linha>}
            {qr.valor !== null && (
              <Linha rotulo="Valor">
                <Money value={qr.valor} className="text-subtitle font-bold" />
              </Linha>
            )}
          </dl>
          {qr.valor !== null ? (
            <p className="text-caption text-content-muted">
              O valor vem do QR Code e não pode ser mudado.
            </p>
          ) : (
            <TextField
              label="Valor"
              hint="Este QR Code não tem valor definido: digite quanto vai pagar."
              prefix="R$"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={valorTxt}
              onChange={(e) => {
                setValorTxt(e.target.value.replace(/[^\d.,]/g, '').slice(0, 16))
                setErro(undefined)
              }}
              error={erro}
              className="max-w-xs"
            />
          )}
          {erro && qr.valor !== null && <Alert tone="erro" title={erro} />}
          <p className="text-detail text-content-secondary">
            Limite Pix disponível agora: <Money value={limite} />
          </p>
        </PixCard>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={auth.busy || pagamento.executando}>
            Pagar
          </Button>
          <Button variant="secondary" onClick={onVoltar}>
            Ler outro QR Code
          </Button>
        </div>
      </form>
      {/* Fora do form: os eventos do diálogo (portal) sobem pela árvore do React. */}
      {auth.dialogs}
    </>
  )
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-3 text-body">
      <dt className="text-content-secondary">{rotulo}</dt>
      <dd className="min-w-0 text-right break-words text-content">{children}</dd>
    </div>
  )
}

/* ---------------- 3. comprovante ---------------- */

function Comprovante({
  qr,
  transacao,
  onOutro,
}: {
  qr: QrPix
  transacao: PixTransacao
  onOutro: () => void
}) {
  return (
    <PixReceipt
      valor={transacao.valor}
      endToEndId={transacao.endToEndId}
      lines={[
        { label: 'Para', value: qr.nome },
        qr.chaveTipo
          ? { label: `Chave (${CHAVE_LABEL[qr.chaveTipo]})`, value: qr.chave }
          : { label: 'QR Code dinâmico', value: <span className="break-all">{qr.url}</span> },
        ...(qr.txid ? [{ label: 'Identificador da cobrança', value: qr.txid }] : []),
        ...(qr.descricao ? [{ label: 'Descrição', value: qr.descricao }] : []),
        { label: 'Data e hora', value: formatoData.format(new Date(transacao.data)) },
      ]}
      actions={
        <>
          <Button variant="secondary" onClick={onOutro}>
            Ler outro QR Code
          </Button>
          <Link to={PIX_BASE} className={pixLinkButton}>
            Voltar para o Pix
          </Link>
        </>
      }
    />
  )
}
