import { Barcode, FileSpreadsheet, Link2, ListChecks, ReceiptText, UsersRound } from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import type { Shortcut } from '@/components/actions/ShortcutStrip'
import { Money } from '@/components/data/Money'
import { useHideValues } from '@/components/data/hideValues'
import { Select } from '@/components/fields/Select'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { servicos } from '@/servicos'
import type { PeriodoCobranca, ResumoCarteira } from '@/servicos/contratos/cobranca'
import { useConsulta, useSession } from '@/servicos/react'
import { dataBoleto } from '../comum/regrasBoleto'
import { boletoPath, cobrancaExtraPath, emissaoPath, gestaoPath } from '../comum/rotasCobranca'
import { RecebimentosGrafico } from './RecebimentosGrafico'

const atalhos: Shortcut[] = [
  { id: 'emissao', label: 'Emitir boleto', icon: ReceiptText, to: emissaoPath },
  { id: 'gestao', label: 'Gestão de boletos', icon: ListChecks, to: gestaoPath },
  {
    id: 'planilha',
    label: 'Emissão por planilha',
    icon: FileSpreadsheet,
    to: cobrancaExtraPath('planilha'),
  },
  { id: 'pagadores', label: 'Pagadores', icon: UsersRound, to: cobrancaExtraPath('pagadores') },
  {
    id: 'link',
    label: 'Link de pagamento',
    icon: Link2,
    to: cobrancaExtraPath('link-de-pagamento'),
  },
  { id: 'dda', label: 'DDA', icon: Barcode, to: cobrancaExtraPath('dda') },
]

const periodos = [
  { value: '7', label: '7 dias', periodo: 7 },
  { value: '15', label: '15 dias', periodo: 15 },
  { value: '30', label: '30 dias', periodo: 30 },
  { value: 'total', label: 'Total', periodo: 'total' },
] satisfies { value: string; label: string; periodo: PeriodoCobranca }[]

const totais = [
  { campo: 'aVencer', rotulo: 'A vencer' },
  { campo: 'vencidos', rotulo: 'Vencidos' },
  { campo: 'pagos', rotulo: 'Pagos' },
] as const

const classeLink =
  'font-medium break-words text-brand-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus'

interface CarteiraProps {
  resumo: ResumoCarteira
  tituloId: string
}

function Carteira({ resumo, tituloId }: CarteiraProps) {
  const oculto = useHideValues()
  const proximosId = useId()
  const atrasosId = useId()
  return (
    <>
      <dl aria-labelledby={tituloId} className="grid gap-3 sm:grid-cols-3">
        {totais.map(({ campo, rotulo }) => {
          const { quantidade, valor } = resumo[campo]
          return (
            <div
              key={campo}
              className="flex min-w-0 flex-col gap-2 rounded-lg bg-surface p-4 shadow-card"
            >
              <dt className="text-label text-content-secondary">{rotulo}</dt>
              <dd className="text-title font-bold break-words text-content">
                <Money value={valor} />
              </dd>
              <dd className="text-detail text-content-secondary">
                {oculto ? (
                  <span aria-label="Quantidade oculta">••• boletos</span>
                ) : (
                  <>
                    {quantidade} {quantidade === 1 ? 'boleto' : 'boletos'}
                  </>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
      <RecebimentosGrafico dados={resumo.recebidosPorDia} />
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        <section
          aria-labelledby={proximosId}
          data-tour="cobranca-vencimentos"
          className="min-w-0 rounded-lg bg-surface p-4 shadow-card"
        >
          <h2 id={proximosId} className="text-title text-content">
            Próximos vencimentos
          </h2>
          {resumo.proximosVencimentos.length ? (
            <ul className="divide-y divide-line-subtle">
              {resumo.proximosVencimentos.map((boleto) => (
                <li
                  key={boleto.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 py-3"
                >
                  <div className="min-w-0">
                    <Link to={boletoPath(boleto.id)} className={classeLink}>
                      {boleto.pagador.nome}
                      <span className="sr-only">, boleto {boleto.nossoNumero}</span>
                    </Link>
                    <p className="text-detail text-content-secondary">
                      <time dateTime={boleto.vencimento}>{dataBoleto(boleto.vencimento)}</time>
                    </p>
                  </div>
                  <Money value={boleto.valor} className="text-detail font-bold" />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhum vencimento no período" />
          )}
        </section>
        <section
          aria-labelledby={atrasosId}
          data-tour="cobranca-atrasos"
          className="min-w-0 rounded-lg bg-surface p-4 shadow-card"
        >
          <h2 id={atrasosId} className="text-title text-content">
            Maiores pagadores em atraso
          </h2>
          {resumo.pagadoresEmAtraso.length ? (
            <ul className="divide-y divide-line-subtle">
              {resumo.pagadoresEmAtraso.map((pagador) => (
                <li
                  key={pagador.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 py-3"
                >
                  <div className="min-w-0">
                    <Link to={boletoPath(pagador.boletoId)} className={classeLink}>
                      {pagador.nome}
                      <span className="sr-only">, boleto de maior valor em atraso</span>
                    </Link>
                    <p className="text-detail text-content-secondary">{pagador.grupo}</p>
                  </div>
                  <Money value={pagador.valor} className="text-detail font-bold" />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhum atraso no período" />
          )}
          {resumo.gruposEmAtraso.length > 0 && (
            <div className="mt-3 border-t border-line-subtle pt-3">
              <h3 className="text-label text-content">Atrasos por grupo</h3>
              <dl className="text-detail text-content-secondary">
                {resumo.gruposEmAtraso.map(({ grupo, valor }) => (
                  <div key={grupo} className="flex flex-wrap justify-between gap-x-4 py-1">
                    <dt>{grupo}</dt>
                    <dd>
                      <Money value={valor} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

export function PainelCobrancaPage() {
  const conta = useSession()?.accountId
  const tituloResumo = useId()
  const [periodo, definirPeriodo] = useState<PeriodoCobranca>(30)
  const [cedente, definirCedente] = useState('todos')
  const chave = conta ? (['cobranca', conta] as const) : null
  const cedentes = useConsulta(
    chave,
    () => servicos.cobranca.listarCedentes({ conta: conta ?? '' }),
    [conta],
  )
  const resumo = useConsulta(
    chave,
    () =>
      servicos.cobranca.resumoCarteira({
        conta: conta ?? '',
        periodo,
        cedenteId: cedente === 'todos' ? undefined : cedente,
      }),
    [conta, periodo, cedente],
  )

  return (
    <AreaLayout
      title="Cobrança"
      crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Cobrança' }]}
      shortcuts={{
        label: 'Atalhos de cobrança',
        storageKey: 'ib:atalhos:cobranca',
        items: atalhos,
      }}
    >
      <p className="text-detail text-content-secondary">
        <span>Em construção nesta rodada</span> &middot; Emissão por planilha, Pagadores, Link de
        pagamento e DDA.
      </p>
      <section
        aria-labelledby={tituloResumo}
        data-tour="cobranca-resumo"
        className="flex min-w-0 flex-col gap-4"
      >
        <header className="flex flex-wrap items-end justify-between gap-4">
          <h2 id={tituloResumo} className="text-title text-content">
            Resumo da carteira
          </h2>
          {conta && (
            <div className="grid w-full gap-4 sm:grid-cols-2 lg:w-auto">
              <Select
                label="Período"
                options={periodos}
                value={String(periodo)}
                onValueChange={(valor) => {
                  const opcao = periodos.find((item) => item.value === valor)
                  if (opcao) definirPeriodo(opcao.periodo)
                }}
              />
              <Select
                label="Cedente"
                disabled={cedentes.carregando || !!cedentes.erro}
                options={[
                  { value: 'todos', label: 'Todos os cedentes' },
                  ...(cedentes.dados ?? []).map(({ id, nome }) => ({ value: id, label: nome })),
                ]}
                value={cedente}
                onValueChange={definirCedente}
              />
            </div>
          )}
        </header>
        <ConsultaEstado
          carregando={cedentes.carregando || resumo.carregando}
          erro={cedentes.erro ?? resumo.erro}
          recarregar={() => {
            cedentes.recarregar()
            resumo.recarregar()
          }}
          vazio={!resumo.dados}
          tituloVazio="Selecione uma conta para ver suas cobranças"
        >
          {resumo.dados && <Carteira resumo={resumo.dados} tituloId={tituloResumo} />}
        </ConsultaEstado>
      </section>
    </AreaLayout>
  )
}
