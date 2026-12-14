import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { Money } from '@/components/data/Money'
import { useHideValues } from '@/components/data/hideValues'
import { Alert } from '@/components/feedback/Alert'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useToast } from '@/components/feedback/toastContext'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import { dadosDaConta } from '@/demo/conta'
import { registrarDevolucao, valorDisponivelDevolucao, type PixTransacao } from '@/demo/pix'
import { excedeAlcada, servicos } from '@/servicos'
import { maskValor, parseValor, valorParaCampo } from '../agendado/agenda'
import { usePixAuthorize } from '../components/PixAuthorize'
import { pixLinkButton } from '../components/PixCard'
import { PixPageHeader } from '../components/PixPageHeader'
import { PixReceipt } from '../components/PixReceipt'
import { PIX_BASE, PIX_FEATURES } from '../routes'
import { usePixConta } from '../usePixConta'
import {
  MOTIVOS,
  MOTIVO_OUTRO_MAX,
  dataHoraBR,
  motivoTexto,
  validarDevolucao,
  type Erros,
  type Parte,
} from './devolucao'

interface Recebido {
  id: string
  contraparte: string
  valor: number
  quando: string
}

const TRILHA = [
  { label: 'Início', to: '/banco' },
  { label: 'Pix', to: PIX_BASE },
  { label: PIX_FEATURES.extrato.title, to: PIX_FEATURES.extrato.path },
]

/**
 * Devolver Pix (H6.8): devolve um Pix recebido, total ou parcialmente, com motivo e a mesma
 * confirmação por senha e token dos outros envios. Mostra o comprovante da devolução.
 */
export function DevolverPixPage() {
  const { id = '' } = useParams()
  const { account, dados } = usePixConta()
  const toast = useToast()
  const auth = usePixAuthorize()
  const [parte, setParte] = useState<Parte>('total')
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const [outro, setOutro] = useState('')
  const [erros, setErros] = useState<Erros>({})
  const [feita, setFeita] = useState<PixTransacao | null>(null)
  const [erroLimite, setErroLimite] = useState<string>()
  const [paraAprovacao, setParaAprovacao] = useState(false)
  const ocultar = useHideValues()

  const cabecalho = <PixPageHeader title="Devolver Pix" crumbs={TRILHA} />
  if (!account || !dados)
    return (
      <>
        {cabecalho}
        <EmptyState kind="erro" title="Não foi possível abrir o Pix desta conta." />
      </>
    )

  // O Pix recebido pode vir do extrato do Pix ou de um movimento da Home (ex.: "m2").
  const doExtrato = dados.transacoes.find((t) => t.id === id && t.direcao === 'recebido')
  const daHome = dadosDaConta(account).movimentos.find(
    (m) => m.id === id && m.canal === 'Pix' && m.tipo.startsWith('Pix recebido'),
  )
  const recebido: Recebido | undefined = doExtrato
    ? { ...doExtrato, quando: dataHoraBR(doExtrato.data) }
    : daHome && {
        id: daHome.id,
        contraparte: daHome.contraparte,
        valor: Math.abs(daHome.valor),
        quando: daHome.dia === 'hoje' ? 'Hoje' : 'Ontem',
      }
  const disponivel = valorDisponivelDevolucao(account.id, id)
  const voltar = (
    <Link to={PIX_FEATURES.extrato.path} className={pixLinkButton}>
      Voltar ao Extrato Pix
    </Link>
  )

  if (feita) {
    return (
      <>
        {cabecalho}
        <PixReceipt
          title="Pix devolvido"
          valor={feita.valor}
          lines={[
            { label: 'Para', value: feita.contraparte },
            { label: 'Motivo', value: feita.descricao },
            { label: 'Data', value: dataHoraBR(feita.data) },
          ]}
          endToEndId={feita.endToEndId}
          actions={
            <>
              <Link
                to={`/banco/comprovante/${encodeURIComponent(feita.id)}`}
                className={pixLinkButton}
              >
                Ver comprovante
              </Link>
              {voltar}
            </>
          }
        />
      </>
    )
  }

  if (paraAprovacao) {
    return (
      <>
        {cabecalho}
        <section
          aria-label="Devolução enviada para aprovação"
          className="flex max-w-xl flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
        >
          <Alert tone="sucesso" title="Enviado para aprovação">
            A devolução passa da sua alçada e espera a decisão de quem aprova.
          </Alert>
          <div className="flex flex-wrap gap-3">
            <Link to="/banco/aprovacoes" className={pixLinkButton}>
              Ver Aprovações
            </Link>
            {voltar}
          </div>
        </section>
      </>
    )
  }

  if (!recebido) {
    return (
      <>
        {cabecalho}
        <EmptyState kind="sem-resultado" title="Não encontramos esse Pix recebido" action={voltar}>
          Abra o Pix pelo Extrato Pix e escolha &quot;Devolver&quot;.
        </EmptyState>
      </>
    )
  }

  if (disponivel <= 0) {
    return (
      <>
        {cabecalho}
        <EmptyState title="Este Pix já foi devolvido por inteiro" action={voltar}>
          Não há mais valor para devolver.
        </EmptyState>
      </>
    )
  }

  async function devolver(quanto: number) {
    const conta = account!.id
    const motivoFinal = motivoTexto(motivo, outro)
    try {
      // O limite pode ter mudado desde que a tela abriu: confere de novo antes de gravar.
      const { permitido } = await servicos.limites.verificar({ conta, tipo: 'Pix', valor: quanto })
      if (!permitido) {
        setErroLimite('Valor acima do limite Pix disponível agora.')
        return
      }
      if (excedeAlcada(quanto)) {
        await servicos.aprovacoes.enfileirar({
          conta,
          pendencia: {
            tipo: 'Pix',
            descricao: `Devolução de Pix para ${recebido!.contraparte}`,
            valor: quanto,
            devolucaoPix: { recebimentoId: recebido!.id, motivo: motivoFinal },
            lancamento: {
              data: new Date().toISOString(),
              canal: 'Pix',
              tipo: 'Pix devolvido',
              contraparte: recebido!.contraparte,
              valor: -quanto,
            },
          },
        })
        setParaAprovacao(true)
        return
      }
      const devolucao = registrarDevolucao(conta, recebido!.id, quanto, motivoFinal)
      if (!devolucao) {
        toast({
          title: 'Não foi possível devolver',
          description: 'O valor disponível mudou. Abra o Pix de novo pelo Extrato Pix.',
          tone: 'erro',
        })
        return
      }
      setFeita(devolucao)
    } catch {
      toast({
        title: 'Não foi possível devolver',
        description: 'Tente de novo em instantes.',
        tone: 'erro',
      })
    }
  }

  const confirmar = () => {
    const e = validarDevolucao({
      parte,
      valorTexto: valor,
      disponivel,
      motivo,
      outro,
      ocultarValores: ocultar,
    })
    setErros(e)
    setErroLimite(undefined)
    if (Object.keys(e).length) return
    const quanto = parte === 'total' ? disponivel : parseValor(valor)
    auth.ask(() => void devolver(quanto))
  }

  return (
    <>
      {cabecalho}
      <section
        aria-label="Pix recebido"
        className="flex max-w-xl flex-col gap-3 rounded-lg bg-surface p-6 shadow-card"
      >
        <h2 className="text-subtitle text-content">Pix recebido</h2>
        <dl className="flex flex-col divide-y divide-line-subtle">
          <Linha rotulo="De" valor={recebido.contraparte} />
          <Linha rotulo="Data" valor={recebido.quando} />
          <Linha rotulo="Valor recebido" valor={<Money value={recebido.valor} />} />
          <Linha
            rotulo="Disponível para devolver"
            valor={<Money value={disponivel} className="font-bold" />}
          />
        </dl>
      </section>

      <section
        aria-label="Dados da devolução"
        className="flex max-w-xl flex-col gap-5 rounded-lg bg-surface p-6 shadow-card"
      >
        {erroLimite && (
          <Alert tone="erro" title={erroLimite}>
            Nada foi devolvido. Tente um valor menor ou espere o limite voltar.
          </Alert>
        )}
        {disponivel < recebido.valor && (
          <Alert tone="info" title="Parte deste Pix já foi devolvida">
            Você pode devolver até o valor disponível.
          </Alert>
        )}
        <RadioGroup
          label="Quanto devolver"
          value={parte}
          onValueChange={(v) => {
            setParte(v as Parte)
            setErros({})
          }}
          options={[
            { value: 'total', label: 'Valor total disponível' },
            { value: 'parcial', label: 'Parte do valor' },
          ]}
        />
        {parte === 'parcial' && (
          <TextField
            label="Valor a devolver"
            prefix="R$"
            inputMode="numeric"
            placeholder="0,00"
            hint={ocultar ? 'Até o valor disponível' : `Até R$ ${valorParaCampo(disponivel)}`}
            value={valor}
            onChange={(e) => setValor(maskValor(e.target.value))}
            error={erros.valor}
          />
        )}
        <Select
          label="Motivo"
          placeholder="Selecione"
          options={MOTIVOS}
          value={motivo}
          onValueChange={setMotivo}
          error={erros.motivo}
        />
        {motivo === 'outro' && (
          <TextField
            label="Conte o motivo"
            maxLength={MOTIVO_OUTRO_MAX}
            hint={`Até ${MOTIVO_OUTRO_MAX} caracteres (${outro.length}/${MOTIVO_OUTRO_MAX})`}
            value={outro}
            onChange={(e) => setOutro(e.target.value)}
            error={erros.outro}
          />
        )}
        <div className="flex flex-wrap gap-3">
          <Button onClick={confirmar}>Devolver Pix</Button>
          {voltar}
        </div>
      </section>
      {auth.dialogs}
    </>
  )
}

function Linha({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-body">
      <dt className="text-content-secondary">{rotulo}</dt>
      <dd className="text-right text-content">{valor}</dd>
    </div>
  )
}
