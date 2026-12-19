import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { KeyRound, QrCode, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@ib/ui/actions/Button'
import { RadioGroup } from '@ib/ui/controls/RadioGroup'
import { Alert } from '@ib/ui/feedback/Alert'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { useToast } from '@ib/ui/feedback/toastContext'
import { Select } from '@ib/ui/fields/Select'
import { TextField } from '@ib/ui/fields/TextField'
import type { PixChave, PixCobranca } from '@ib/contratos/pix'
import { PixCard, pixLinkButton } from '../components/PixCard'
import { PixPageHeader } from '../components/PixPageHeader'
import { PIX_FEATURES } from '../routes'
import { usePixConta } from '../usePixConta'
import {
  chaveTexto,
  descricaoMax,
  limparDescricao,
  maskValor,
  parseValor,
  VALIDADE_DINAMICO_HORAS,
  type TipoQr,
} from './cobranca'
import { QrCodeCobranca } from './QrCodeCobranca'
import { UltimosQrCodes } from './UltimosQrCodes'

const TIPOS = [
  {
    value: 'estatico',
    label: 'Estático',
    description: 'Pode ser pago mais de uma vez, com ou sem valor.',
  },
  {
    value: 'dinamico',
    label: 'Dinâmico',
    description: `Cobrança única, com valor e validade de ${VALIDADE_DINAMICO_HORAS} horas.`,
  },
]

/**
 * Cobrar com QR Code (H6.5): escolhe a chave, o tipo (estático ou dinâmico), o valor e a
 * descrição, gera o QR Code com o copia e cola, e lista os últimos QR Codes gerados.
 */
export function CobrarPage() {
  const toast = useToast()
  const { account, dados, consulta } = usePixConta()
  const ativas = useMemo(() => dados?.chaves.filter((c) => c.status === 'ativa') ?? [], [dados])
  const [tipo, setTipo] = useState<TipoQr>('estatico')
  const [chaveId, setChaveId] = useState('')
  const [valor, setValor] = useState('')
  const [descricao, setDescricao] = useState('')
  const [erroValor, setErroValor] = useState<string>()
  const [erroDescricao, setErroDescricao] = useState<string>()
  const [gerada, setGerada] = useState<PixCobranca | null>(null)
  const cobranca = useMutacao(servicos.pix.cobrar)
  const [geradaChave, setGeradaChave] = useState<PixChave>()
  const resultadoRef = useRef<HTMLHeadingElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const chave = ativas.find((c) => c.id === chaveId) ?? ativas[0]
  const maxDescricao = descricaoMax(chave)

  useEffect(() => {
    if (gerada) resultadoRef.current?.focus()
  }, [gerada])

  if (!dados && (consulta.carregando || consulta.erro)) return <ConsultaEstado {...consulta} />
  if (!account || !dados)
    return <EmptyState kind="erro" title="Não foi possível abrir o Pix desta conta." />

  const gerar = async () => {
    if (!chave) return
    const v = parseValor(valor)
    if (tipo === 'dinamico' && v === null) {
      setErroValor('Informe o valor: o QR Code dinâmico é uma cobrança com valor definido.')
      return
    }
    // O código leva a descrição sem acento: grava igual, para a tela mostrar o que quem paga vê.
    const desc = limparDescricao(descricao)
    if (desc.length > maxDescricao) {
      setErroDescricao(`Com esta chave, a descrição cabe em até ${maxDescricao} letras.`)
      return
    }
    setErroValor(undefined)
    setErroDescricao(undefined)
    const c = await cobranca
      .executar({
        conta: account.id,
        chaveId: chave.id,
        valor: v,
        descricao: desc || undefined,
        // Estático: sem identificador ("***"). Dinâmico: a base gera um identificador único.
        txid: tipo === 'estatico' ? '***' : undefined,
      })
      .catch(() => null)
    if (!c) {
      toast({ title: 'Não foi possível gerar o QR Code', tone: 'erro' })
      return
    }
    setGerada(c)
    setGeradaChave(chave)
    toast({ title: 'QR Code gerado' })
  }

  const novo = () => {
    setGerada(null)
    setValor('')
    setDescricao('')
    // Volta o foco para o começo do formulário (quem usa teclado não se perde).
    formRef.current?.querySelector<HTMLElement>('[role="radio"][data-state="checked"]')?.focus()
  }

  return (
    <>
      <PixPageHeader
        title={PIX_FEATURES.cobrar.title}
        description="Gere um QR Code Pix para receber de um cliente, com ou sem valor."
      />

      {ativas.length === 0 ? (
        <Alert
          tone="atencao"
          title="Você ainda não tem chave Pix ativa para cobrar"
          action={
            <Link to={PIX_FEATURES.chaves.path} className={pixLinkButton}>
              <KeyRound aria-hidden className="size-4" />
              Cadastrar chave em Minhas chaves
            </Link>
          }
        >
          Para gerar um QR Code, cadastre uma chave Pix (CNPJ, e-mail, celular ou aleatória).
        </Alert>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <PixCard
            title="Gerar QR Code"
            description="Valor e descrição são opcionais no QR Code estático."
          >
            <form
              data-tour="pix-cobrar-form"
              ref={formRef}
              noValidate
              className="flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault()
                gerar()
              }}
            >
              <RadioGroup
                label="Tipo de QR Code"
                orientation="horizontal"
                options={TIPOS}
                value={tipo}
                onValueChange={(v) => {
                  setTipo(v as TipoQr)
                  setErroValor(undefined)
                }}
              />
              <Select
                label="Chave para receber"
                options={ativas.map((c) => ({ value: c.id, label: chaveTexto(c) }))}
                value={chave?.id}
                onValueChange={(v) => {
                  setChaveId(v)
                  setErroDescricao(undefined)
                }}
              />
              <TextField
                label="Valor"
                prefix="R$"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0,00"
                value={valor}
                onChange={(e) => {
                  setValor(maskValor(e.target.value))
                  setErroValor(undefined)
                }}
                error={erroValor}
                hint={
                  tipo === 'dinamico'
                    ? 'Obrigatório no QR Code dinâmico.'
                    : 'Opcional. Sem valor, quem paga digita.'
                }
              />
              <TextField
                label="Descrição"
                autoComplete="off"
                disabled={maxDescricao === 0}
                value={descricao}
                onChange={(e) => {
                  setDescricao(e.target.value)
                  setErroDescricao(undefined)
                }}
                error={erroDescricao}
                hint={
                  maxDescricao === 0
                    ? 'Com esta chave não cabe descrição no código.'
                    : `Opcional. Aparece para quem paga, sem acentos, até ${maxDescricao} letras.`
                }
              />
              <div>
                <Button loading={cobranca.executando} type="submit" icon={QrCode}>
                  Gerar QR Code
                </Button>
              </div>
            </form>
          </PixCard>

          {gerada ? (
            <section
              aria-labelledby="pix-qr-gerado"
              className="flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
            >
              <h2
                id="pix-qr-gerado"
                ref={resultadoRef}
                tabIndex={-1}
                className="text-subtitle text-content outline-none"
              >
                QR Code gerado
              </h2>
              <QrCodeCobranca
                cobranca={gerada}
                chave={geradaChave ? chaveTexto(geradaChave) : undefined}
                actions={
                  <Button variant="ghost" icon={RotateCcw} onClick={novo}>
                    Gerar outro QR Code
                  </Button>
                }
              />
            </section>
          ) : (
            <PixCard title="Seu QR Code aparece aqui">
              <EmptyState title="Nenhum QR Code gerado agora">
                Preencha os dados e clique em “Gerar QR Code”.
              </EmptyState>
            </PixCard>
          )}
        </div>
      )}

      <div data-tour="pix-cobrar-ultimos">
        <UltimosQrCodes cobrancas={dados.cobrancas} />
      </div>
    </>
  )
}
