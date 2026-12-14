import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/actions/Button'
import { Checkbox } from '@/components/controls/Checkbox'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { PasswordDialog } from '@/components/security/PasswordDialog'
import { useRecurso } from '@/config/useRecurso'
import { servicos } from '@/servicos'
import type {
  ContratoCredito,
  RecebivelCredito,
  SimulacaoCredito,
} from '@/servicos/contratos/credito'
import { useConsulta, useMutacao } from '@/servicos/react'
import { simulacaoPath } from '../comum/routes'
import { RecebiveisContratacao } from './RecebiveisContratacao'
import { ResultadoContratacao } from './ResultadoContratacao'
import { TermoContratacao } from './TermoContratacao'

interface FormularioContratacaoProps {
  simulacao: SimulacaoCredito
}

export function FormularioContratacao({ simulacao }: FormularioContratacaoProps) {
  const { conta, id: simulacaoId } = simulacao
  const antecipacao = simulacao.produto === 'antecipacao'
  const consulta = useConsulta(
    antecipacao ? ['credito', conta] : null,
    () => servicos.credito.listarRecebiveis({ conta }),
    [conta],
  )
  const contratar = useMutacao(servicos.credito.contratar)
  const [confirmando, setConfirmando] = useState(false)
  const [aceitou, setAceitou] = useState(false)
  const [marcados, setMarcados] = useState<string[]>([])
  const [ultimaTentativa, setUltimaTentativa] = useState<string[]>()
  const [contrato, setContrato] = useState<ContratoCredito>()
  const { liberado: simulacaoLiberada } = useRecurso('credito.simulacao')
  const selecionados = (consulta.dados ?? []).filter((item) => marcados.includes(item.id))
  const totalSelecionado = selecionados.reduce((total, item) => total + item.valor, 0)
  const retentativa =
    antecipacao && contratar.erro?.codigo === 'indisponivel' && totalSelecionado < simulacao.valor
      ? ultimaTentativa
      : undefined
  const podeContratar =
    aceitou && (!antecipacao || totalSelecionado >= simulacao.valor || retentativa !== undefined)

  async function confirmar() {
    setConfirmando(false)
    if (!podeContratar || contratar.executando) return
    const recebiveis = retentativa ?? selecionados.map(({ id }) => id)
    setUltimaTentativa(recebiveis)

    try {
      setContrato(await contratar.executar({ conta, simulacaoId, recebiveis }))
    } catch {
      // A resposta de falha fica com a mutação e é exibida no formulário.
    }
  }

  function selecionar(item: RecebivelCredito, marcado: boolean) {
    setUltimaTentativa(undefined)
    setMarcados((atuais) =>
      marcado ? [...atuais, item.id] : atuais.filter((id) => id !== item.id),
    )
  }

  if (contrato) return <ResultadoContratacao contrato={contrato} />

  return (
    <>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <section
          aria-labelledby="resumo-contratacao"
          className="flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-card"
        >
          <h2 id="resumo-contratacao" className="text-subtitle font-bold text-content">
            Resumo da contratação
          </h2>
          <p className="text-body font-medium text-content">{simulacao.nome}</p>
          <dl className="grid grid-cols-2 gap-4 text-body">
            <div>
              <dt className="text-detail text-content-secondary">Valor solicitado</dt>
              <dd className="font-bold text-content">
                <Money value={simulacao.valor} />
              </dd>
            </div>
            <div>
              <dt className="text-detail text-content-secondary">Prazo</dt>
              <dd className="font-bold text-content">
                {simulacao.prazo} {simulacao.prazo === 1 ? 'mês' : 'meses'}
              </dd>
            </div>
            <div>
              <dt className="text-detail text-content-secondary">Parcela</dt>
              <dd className="font-bold text-content">
                <Money value={simulacao.parcela} />
              </dd>
            </div>
            <div>
              <dt className="text-detail text-content-secondary">Total a pagar</dt>
              <dd className="font-bold text-content">
                <Money value={simulacao.total} />
              </dd>
            </div>
          </dl>
          {antecipacao && (
            <ConsultaEstado
              {...consulta}
              vazio={!consulta.dados?.length}
              tituloVazio="Nenhum recebível disponível"
              mensagemVazia="Volte à simulação para escolher outra oferta."
            >
              {consulta.dados && (
                <RecebiveisContratacao
                  simulacao={simulacao}
                  itens={consulta.dados}
                  marcados={marcados}
                  totalSelecionado={totalSelecionado}
                  onSelecionar={selecionar}
                />
              )}
            </ConsultaEstado>
          )}
        </section>
        <section
          aria-labelledby="termo-contratacao"
          className="flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-card"
        >
          <h2 id="termo-contratacao" className="text-subtitle font-bold text-content">
            Termo de contratação
          </h2>
          <TermoContratacao />
          <Checkbox label="Li e aceito" checked={aceitou} onCheckedChange={setAceitou} />
          {contratar.erro && (
            <Alert tone="erro" title="A contratação não foi confirmada">
              {contratar.erro.mensagem}
            </Alert>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <Button
              disabled={!podeContratar || confirmando}
              loading={contratar.executando}
              loadingText="Confirmando"
              onClick={() => setConfirmando(true)}
            >
              {retentativa ? 'Tentar confirmar de novo' : 'Confirmar contratação'}
            </Button>
            {simulacaoLiberada && (
              <Link
                to={simulacaoPath(simulacao.produto)}
                className="rounded-sm text-body text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
              >
                Voltar à simulação
              </Link>
            )}
          </div>
        </section>
      </div>
      <PasswordDialog
        open={confirmando}
        onOpenChange={setConfirmando}
        title="Confirmar contratação de crédito"
        description={`Digite sua senha eletrônica para confirmar a contratação de ${simulacao.nome}.`}
        onConfirm={confirmar}
      />
    </>
  )
}
