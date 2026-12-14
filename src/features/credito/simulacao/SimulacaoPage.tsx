import { useState } from 'react'
import { ArrowRight, Lock } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { useHideValues } from '@/components/data/hideValues'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import { Modal } from '@/components/overlays/Modal'
import { useRecurso } from '@/config/useRecurso'
import { calcularCredito } from '@/features/credito/comum/calculoCredito'
import { CreditoLayout } from '@/features/credito/comum/CreditoLayout'
import { contratacaoPath, simulacaoPath } from '@/features/credito/comum/routes'
import { servicos } from '@/servicos'
import {
  carenciaCreditoSchema,
  produtoCreditoSchema,
  type CarenciaCredito,
  type OfertaCredito,
  type SimulacaoCredito,
} from '@/servicos/contratos/credito'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import { ResumoSimulacao } from './ResumoSimulacao'
import { TabelaSimulacao } from './TabelaSimulacao'
import { valorCredito } from './valorCredito'

interface SimuladorProps {
  conta: string
  ofertas: OfertaCredito[]
  oferta: OfertaCredito
}

interface FormularioSimulacaoProps {
  conta: string
  oferta: OfertaCredito
  comparar: (simulacao: SimulacaoCredito) => void
  limiteComparacoes: boolean
}

function FormularioSimulacao({
  conta,
  oferta,
  comparar,
  limiteComparacoes,
}: FormularioSimulacaoProps) {
  const navegar = useNavigate()
  const contratacao = useRecurso('credito.contratacao')
  const oculto = useHideValues()
  const [digitado, setDigitado] = useState('')
  const [prazo, setPrazo] = useState(oferta.prazos[0] ?? 1)
  const [carencia, setCarencia] = useState<CarenciaCredito>(oferta.carencias[0] ?? 0)
  const [abrirTabela, setAbrirTabela] = useState(false)
  const [acao, setAcao] = useState<'comparar' | 'contratar'>('comparar')
  const [data] = useState(() => new Date())
  const valor = valorCredito(digitado)
  let erroValor
  if (digitado && valor === undefined) erroValor = 'Informe um valor em reais.'
  if (valor !== undefined && valor < oferta.minimo) erroValor = 'Valor abaixo do mínimo.'
  if (valor !== undefined && valor > oferta.disponivel)
    erroValor = 'Valor acima do limite disponível.'
  const resultado =
    !erroValor && valor !== undefined
      ? calcularCredito({ valor, prazo, carencia, taxaMensal: oferta.taxaMensal, data })
      : undefined
  const simulacao = useMutacao(servicos.credito.simular)

  async function salvar(destino: 'comparar' | 'contratar') {
    if (!resultado || valor === undefined || simulacao.executando) return
    setAcao(destino)
    try {
      const salva = await simulacao.executar({
        conta,
        produto: oferta.produto,
        valor,
        prazo,
        carencia,
      })
      if (destino === 'comparar') comparar(salva)
      else void navegar(contratacaoPath(salva.id))
    } catch {
      // useMutacao entrega a mensagem na interface e permite tentar novamente.
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section
        aria-labelledby="credito-condicoes"
        className="grid content-start gap-4 rounded-lg bg-surface p-6 shadow-card"
      >
        <h2 id="credito-condicoes" className="text-subtitle text-content">
          Condições da oferta
        </h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-detail text-content-secondary">Valor mínimo</dt>
            <dd className="text-body text-content">
              <Money value={oferta.minimo} />
            </dd>
          </div>
          <div>
            <dt className="text-detail text-content-secondary">Limite disponível</dt>
            <dd className="text-body text-content">
              <Money value={oferta.disponivel} />
            </dd>
          </div>
        </dl>
        <TextField
          label="Valor do crédito"
          prefix="R$"
          inputMode="decimal"
          autoComplete="off"
          maxLength={16}
          placeholder={oculto ? 'Valor oculto' : '0,00'}
          value={oculto ? '' : digitado}
          disabled={oculto}
          onChange={(evento) => setDigitado(evento.target.value)}
          error={oculto ? undefined : erroValor}
        />
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Prazo"
            options={oferta.prazos.map((meses) => ({
              label: `${meses} ${meses === 1 ? 'mês' : 'meses'}`,
              value: String(meses),
            }))}
            value={String(prazo)}
            onValueChange={(valor) => setPrazo(Number(valor))}
          />
          <Select
            label="Carência"
            options={oferta.carencias.map((dias) => ({
              label: dias === 0 ? 'Sem carência' : `${dias} dias`,
              value: String(dias),
            }))}
            value={String(carencia)}
            onValueChange={(valor) => {
              const dias = carenciaCreditoSchema.safeParse(Number(valor))
              if (dias.success) setCarencia(dias.data)
            }}
          />
        </div>
      </section>

      <section
        aria-labelledby="credito-resultado"
        className="grid content-start gap-4 rounded-lg bg-surface p-6 shadow-card"
      >
        <h2 id="credito-resultado" className="text-subtitle text-content">
          Resultado da simulação
        </h2>
        {resultado ? (
          <>
            <ResumoSimulacao simulacao={resultado} />
            <Button
              size="sm"
              variant="ghost"
              className="justify-self-start"
              onClick={() => setAbrirTabela(true)}
            >
              Ver tabela de parcelas
            </Button>
            <Modal
              open={abrirTabela}
              onOpenChange={setAbrirTabela}
              size="lg"
              title="Tabela de parcelas"
            >
              <TabelaSimulacao parcelas={resultado.parcelas} />
            </Modal>
            <div className="flex flex-wrap gap-3">
              <Button
                size="sm"
                variant="secondary"
                loading={simulacao.executando && acao === 'comparar'}
                disabled={limiteComparacoes || simulacao.executando}
                onClick={() => void salvar('comparar')}
              >
                Comparar
              </Button>
              <Button
                size="sm"
                iconEnd={contratacao.liberado ? ArrowRight : Lock}
                loading={simulacao.executando && acao === 'contratar'}
                disabled={simulacao.executando}
                aria-label={
                  contratacao.liberado ? undefined : 'Contratar (bloqueado na demonstração)'
                }
                onClick={() => void salvar('contratar')}
              >
                Contratar
              </Button>
            </div>
            {limiteComparacoes && (
              <p className="text-detail text-content-secondary">
                Remova uma simulação para comparar outra.
              </p>
            )}
            {simulacao.erro && <Alert tone="erro" title={simulacao.erro.mensagem} />}
          </>
        ) : (
          <p className="text-body text-content-secondary">
            Informe um valor dentro do limite para ver as parcelas.
          </p>
        )}
      </section>
    </div>
  )
}

function Simulador({ conta, ofertas, oferta }: SimuladorProps) {
  const navegar = useNavigate()
  const [comparacoes, setComparacoes] = useState<SimulacaoCredito[]>([])

  return (
    <>
      <div className="rounded-lg bg-surface p-6 shadow-card">
        <Select
          label="Produto"
          options={ofertas.map(({ produto, nome }) => ({ value: produto, label: nome }))}
          value={oferta.produto}
          onValueChange={(valor) => {
            const produto = produtoCreditoSchema.safeParse(valor)
            if (produto.success) void navegar(simulacaoPath(produto.data))
          }}
        />
      </div>
      <FormularioSimulacao
        key={oferta.produto}
        conta={conta}
        oferta={oferta}
        comparar={(simulacao) => setComparacoes((atuais) => [...atuais, simulacao].slice(0, 3))}
        limiteComparacoes={comparacoes.length >= 3}
      />
      {comparacoes.length > 0 && (
        <section aria-labelledby="credito-comparacao" className="grid gap-4">
          <div>
            <h2 id="credito-comparacao" className="text-subtitle text-content">
              Comparação de simulações
            </h2>
            <p className="text-detail text-content-secondary" role="status">
              {comparacoes.length} de 3 simulações
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {comparacoes.map((simulacao, indice) => (
              <article
                key={simulacao.id}
                className="flex min-w-0 flex-col gap-3 rounded-lg bg-surface p-4 shadow-card"
              >
                <h3 className="text-subtitle break-words text-content">Simulação {indice + 1}</h3>
                <p className="text-body break-words text-content">{simulacao.nome}</p>
                <p className="text-detail text-content-secondary">
                  <Money value={simulacao.valor} /> em {simulacao.prazo}{' '}
                  {simulacao.prazo === 1 ? 'mês' : 'meses'}
                </p>
                <ResumoSimulacao simulacao={simulacao} />
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-auto self-start"
                  aria-label={`Remover simulação ${indice + 1}`}
                  onClick={() =>
                    setComparacoes((atuais) => atuais.filter(({ id }) => id !== simulacao.id))
                  }
                >
                  Remover
                </Button>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

export function SimulacaoPage() {
  const { produto } = useParams()
  const conta = useSession()?.accountId ?? ''
  const consulta = useConsulta(
    conta ? ['credito', conta] : null,
    () => servicos.credito.listarOfertas({ conta }),
    [conta],
  )
  const ofertas = consulta.dados?.ofertas ?? []
  const oferta = ofertas.find((item) => item.produto === produto)

  return (
    <CreditoLayout titulo="Simulação de crédito">
      <ConsultaEstado {...consulta} vazio={!oferta} tituloVazio="Oferta de crédito indisponível">
        {oferta && <Simulador key={conta} conta={conta} ofertas={ofertas} oferta={oferta} />}
      </ConsultaEstado>
    </CreditoLayout>
  )
}
