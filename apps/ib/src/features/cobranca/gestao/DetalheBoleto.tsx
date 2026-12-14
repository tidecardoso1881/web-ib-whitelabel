import { CalendarClock, Download, Lock, Mail, Trash2, WandSparkles } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/actions/Button'
import { CopyButton } from '@/components/data/CopyButton'
import { useHideValues } from '@/components/data/hideValues'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { Sheet } from '@/components/overlays/Sheet'
import { useRecurso } from '@/config/useRecurso'
import { BoletoResumo } from '@/features/cobranca/comum/BoletoResumo'
import { formatarLinhaDigitavel } from '@/features/cobranca/comum/linhaDigitavel'
import { dataIso } from '@/features/cobranca/comum/regrasBoleto'
import { instrucoesPath } from '@/features/cobranca/comum/rotasCobranca'
import { modoServicos, servicos } from '@/servicos'
import type { Boleto } from '@/servicos/contratos/cobranca'
import { useConsulta } from '@/servicos/react'
import { acoesGestao, boletoAberto, type TipoAcaoGestao } from './gestaoBoletos'

interface DetalheBoletoProps {
  conta: string
  id?: string
  mensagem?: string
  onFechar: () => void
  onAcao: (tipo: TipoAcaoGestao, boleto: Boleto) => void
}

const formatarMomento = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function DetalheBoleto({ conta, id, mensagem, onFechar, onAcao }: DetalheBoletoProps) {
  const navigate = useNavigate()
  const instrucoes = useRecurso('cobranca.instrucoes')
  const ocultar = useHideValues()
  const consulta = useConsulta(
    id ? ['cobranca', id] : null,
    () => servicos.cobranca.obterBoleto({ conta, id: id ?? '' }),
    [conta, id],
  )
  const boleto = consulta.dados
  const aberto = boleto ? boletoAberto(boleto) : false
  const simulacao = modoServicos() === 'simulado'
  const vencido = boleto ? aberto && boleto.vencimento < dataIso() : false

  return (
    <Sheet
      open={!!id}
      onOpenChange={(open) => {
        if (!open) onFechar()
      }}
      title="Detalhes do boleto"
    >
      <ConsultaEstado {...consulta} vazio={!boleto} tituloVazio="Boleto indisponível">
        {boleto && (
          <div className="flex flex-col gap-6">
            {mensagem && <Alert tone="sucesso" title={mensagem} />}
            <BoletoResumo boleto={boleto} />
            <p className="text-body text-content">{boleto.descricao}</p>
            {boleto.parcela && (
              <p className="text-detail text-content-secondary">
                Parcela {boleto.parcela.numero} de {boleto.parcela.total}
              </p>
            )}
            {boleto.valorPago !== undefined && (
              <p className="text-detail text-content-secondary">
                Valor recebido <Money value={boleto.valorPago} />
              </p>
            )}
            {!ocultar && (
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-detail text-content-secondary">Linha digitável</span>
                <div className="flex items-center gap-2">
                  <span className="min-w-0 font-mono text-detail wrap-anywhere text-content">
                    {formatarLinhaDigitavel(boleto.linhaDigitavel)}
                  </span>
                  <CopyButton text={boleto.linhaDigitavel} label="linha digitável" />
                </div>
              </div>
            )}
            <section
              aria-label="Histórico do boleto"
              className="flex flex-col gap-3 border-t border-line-subtle pt-5"
            >
              <h3 className="text-title text-content">Histórico</h3>
              <ol className="flex flex-col gap-2">
                {boleto.historico.map((evento, indice) => (
                  <li
                    key={`${evento.data}-${indice}`}
                    className="flex flex-wrap justify-between gap-2 text-detail"
                  >
                    <span>{evento.descricao}</span>
                    <time dateTime={evento.data} className="text-content-secondary">
                      {formatarMomento.format(new Date(evento.data))}
                    </time>
                  </li>
                ))}
              </ol>
            </section>
            <section
              aria-label="Ações do boleto"
              className="flex flex-col gap-3 border-t border-line-subtle pt-5"
            >
              <h3 className="text-title text-content">Ações</h3>
              <div className="flex flex-wrap gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Mail}
                  onClick={() => onAcao('enviar-email', boleto)}
                >
                  {acoesGestao['enviar-email']}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Download}
                  onClick={() => onAcao('exportar', boleto)}
                >
                  {acoesGestao.exportar}
                </Button>
                {aberto && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={CalendarClock}
                      onClick={() => onAcao('prorrogar', boleto)}
                    >
                      {acoesGestao.prorrogar}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Trash2}
                      onClick={() => onAcao('cancelar', boleto)}
                    >
                      {acoesGestao.cancelar}
                    </Button>
                  </>
                )}
                {vencido && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={instrucoes.liberado ? undefined : Lock}
                    aria-label={instrucoes.liberado ? undefined : 'Instruções (bloqueado)'}
                    onClick={() => void navigate(instrucoesPath([boleto.id]))}
                  >
                    Instruções
                  </Button>
                )}
              </div>
              {aberto && simulacao && (
                <div className="flex flex-wrap items-center gap-3">
                  <Badge tone="info">Simulação</Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={WandSparkles}
                    onClick={() => onAcao('simular-pagamento', boleto)}
                  >
                    {acoesGestao['simular-pagamento']}
                  </Button>
                </div>
              )}
            </section>
          </div>
        )}
      </ConsultaEstado>
    </Sheet>
  )
}
