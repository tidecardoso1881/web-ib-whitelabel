import { addDays, parseISO } from 'date-fns'
import { useRef, useState } from 'react'
import { DateField } from '@/components/data/DateField'
import { useHideValues } from '@/components/data/hideValues'
import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { dataIso, diaUtil } from '@/features/cobranca/comum/regrasBoleto'
import { servicos } from '@/servicos'
import type { AcaoBoleto, Boleto } from '@/servicos/contratos/cobranca'
import { useMutacao, useSession } from '@/servicos/react'
import {
  acoesGestao,
  baixarCsvBoletos,
  maximoAcaoEmLote,
  resultadoGestao,
  type TipoAcaoGestao,
} from './gestaoBoletos'

export interface PedidoAcaoGestao {
  tipo: TipoAcaoGestao
  boletos: Boleto[]
  limparSelecao?: () => void
}

interface ConfirmarAcaoBoletoProps {
  conta: string
  pedido: PedidoAcaoGestao
  onCancelar: () => void
  onConcluir: (mensagem: string) => void
}

const confirmacoes: Record<TipoAcaoGestao, string> = {
  cancelar: 'Sim, cancelar',
  prorrogar: 'Sim, prorrogar',
  'enviar-email': 'Sim, enviar',
  exportar: 'Sim, exportar',
  'simular-pagamento': 'Sim, simular',
}

export function ConfirmarAcaoBoleto({
  conta,
  pedido,
  onCancelar,
  onConcluir,
}: ConfirmarAcaoBoletoProps) {
  const { tipo, boletos } = pedido
  const [data, setData] = useState<Date>()
  const [erroData, setErroData] = useState<string>()
  const campoData = useRef<HTMLDivElement>(null)
  const executando = useRef(false)
  const [erro, setErro] = useState('')
  const ocultar = useHideValues()
  const mutacao = useMutacao(servicos.cobranca.acaoEmLote)
  const usuario = useSession()?.userId ?? ''
  // Um id por diálogo: repetir a confirmação não duplica o pedido na fila de aprovação.
  const solicitacaoId = useRef(crypto.randomUUID())
  const quantidade = boletos.length
  const primeiroDiaValido = boletos.reduce((min, boleto) => {
    const seguinte = dataIso(addDays(parseISO(boleto.vencimento), 1))
    return seguinte > min ? seguinte : min
  }, dataIso())

  async function confirmar() {
    if (executando.current) return
    let acao: AcaoBoleto
    if (tipo === 'prorrogar') {
      const vencimento = data ? dataIso(data) : ''
      if (!vencimento || !diaUtil(vencimento) || vencimento < primeiroDiaValido) {
        setErroData('Escolha um dia útil após o vencimento atual e a partir de hoje.')
        campoData.current?.querySelector('input')?.focus()
        return
      }
      acao = { tipo, vencimento }
    } else {
      acao = { tipo }
    }
    executando.current = true
    setErro('')
    try {
      const ids = boletos.map(({ id }) => id)
      const lotes =
        acao.tipo === 'exportar'
          ? Array.from({ length: Math.ceil(ids.length / maximoAcaoEmLote) }, (_, indice) =>
              ids.slice(indice * maximoAcaoEmLote, (indice + 1) * maximoAcaoEmLote),
            )
          : [ids]
      const respostas = []
      const instrucao =
        acao.tipo === 'prorrogar' ? { usuario, solicitacaoId: solicitacaoId.current } : undefined
      for (const lote of lotes)
        respostas.push(await mutacao.executar({ conta, ids: lote, acao, instrucao }))
      const aprovacao = respostas.find((resposta) => resposta.aprovacaoId)
      if (aprovacao) {
        pedido.limparSelecao?.()
        onConcluir('Prorrogação enviada para aprovação.')
        return
      }
      if (acao.tipo === 'exportar') {
        baixarCsvBoletos(
          respostas.flatMap((resposta) => resposta.boletos),
          ocultar,
        )
      }
      pedido.limparSelecao?.()
      onConcluir(
        resultadoGestao(
          tipo,
          respostas.reduce((total, resposta) => total + resposta.alterados, 0),
        ),
      )
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Tente novamente.')
    } finally {
      executando.current = false
    }
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !executando.current) onCancelar()
      }}
      title={`${acoesGestao[tipo]}?`}
      confirmLabel={confirmacoes[tipo]}
      loading={mutacao.executando}
      onConfirm={() => void confirmar()}
    >
      <p>{quantidade === 1 ? 'Ação para 1 boleto.' : `Ação para ${quantidade} boletos.`}</p>
      {tipo === 'prorrogar' && (
        <div ref={campoData}>
          <DateField
            label="Novo vencimento"
            value={data}
            min={parseISO(primeiroDiaValido)}
            onChange={(novaData) => {
              setData(novaData)
              setErroData(undefined)
            }}
            error={erroData}
          />
        </div>
      )}
      {tipo === 'enviar-email' && <p>Envio simulado para o e-mail de cada pagador.</p>}
      {tipo === 'simular-pagamento' && (
        <p>A simulação registra o recebimento na conta da demonstração.</p>
      )}
      {erro && (
        <Alert tone="erro" title="Não foi possível concluir">
          {erro}
        </Alert>
      )}
    </ConfirmDialog>
  )
}
