import { useMemo, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import { columnsFor, type DataColumn } from '@/components/data/tableSetup'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { SearchField } from '@/components/fields/SearchField'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { servicos } from '@/servicos'
import type { TarifaAvulsa } from '@/servicos/contratos/tarifas'
import { useConsulta, useSession } from '@/servicos/react'
import { consultarCobradasNoMes, correspondeBusca, dataCurta, textoGratuitas } from './tarifas'

const titulo = 'Tarifas'
const trilha = [{ label: 'Início', to: '/banco' }, { label: titulo }]
const coluna = columnsFor<TarifaAvulsa>()
const colunas: DataColumn<TarifaAvulsa>[] = [
  coluna.accessor('servico', { header: 'Serviço' }),
  coluna.accessor('valor', {
    header: 'Valor por uso',
    cell: (item) => <Money value={item.getValue()} />,
  }),
  coluna.accessor('gratuitas', {
    header: 'Gratuitas por mês',
    cell: (item) => textoGratuitas(item.getValue()),
  }),
]
const identificar = ({ id }: TarifaAvulsa) => id
const nomear = ({ servico }: TarifaAvulsa) => servico
const listaVazia: TarifaAvulsa[] = []
const cartao = 'flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-4 shadow-card lg:p-6'

export function TarifasPage() {
  const conta = useSession()?.accountId
  if (conta) return <TarifasDaConta key={conta} conta={conta} />

  return (
    <AreaLayout title={titulo} crumbs={trilha}>
      <ConsultaEstado
        carregando={false}
        erro={null}
        recarregar={() => {}}
        vazio
        tituloVazio="Selecione uma conta para ver as tarifas"
      />
    </AreaLayout>
  )
}

function TarifasDaConta({ conta }: { conta: string }) {
  const [busca, setBusca] = useState('')
  const consulta = useConsulta(['tarifas', conta], () => servicos.tarifas.obter({ conta }), [conta])
  const avulsas = consulta.dados?.avulsas ?? listaVazia
  const filtradas = useMemo(
    () => avulsas.filter((item) => correspondeBusca(item, busca)),
    [avulsas, busca],
  )

  return (
    <AreaLayout
      title={titulo}
      crumbs={trilha}
      subtitle="Veja quanto você paga pelo pacote e por cada serviço."
    >
      <section aria-labelledby="tarifas-pacote" className={cartao}>
        <h2 id="tarifas-pacote" className="text-title font-bold text-content">
          Pacote atual
        </h2>
        <ConsultaEstado
          {...consulta}
          vazio={!consulta.dados}
          tituloVazio="Nenhum pacote contratado"
        >
          {consulta.dados && (
            <div className="flex flex-col gap-3">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-body font-bold text-content">
                  {consulta.dados.pacote.nome}
                </span>
                <span className="text-body text-content-secondary">
                  Mensalidade: <Money value={consulta.dados.pacote.mensalidade} />
                </span>
              </p>
              <div>
                <h3 className="text-label font-bold text-content">O que inclui</h3>
                <ul className="mt-1 list-disc pl-5 text-body text-content">
                  {consulta.dados.pacote.inclui.map((texto) => (
                    <li key={texto}>{texto}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </ConsultaEstado>
      </section>

      <section aria-labelledby="tarifas-avulsas" className={cartao}>
        <h2 id="tarifas-avulsas" className="text-title font-bold text-content">
          Tarifas avulsas
        </h2>
        <p className="text-detail text-content-secondary">
          Valem depois de usar a cota gratuita do mês.
        </p>
        <SearchField
          label="Buscar serviço"
          placeholder="Buscar serviço"
          value={busca}
          onValueChange={setBusca}
          maxLength={120}
        />
        {filtradas.length === 0 && avulsas.length > 0 ? (
          <EmptyState
            kind="sem-resultado"
            title="Nenhum serviço encontrado"
            action={
              <Button variant="secondary" onClick={() => setBusca('')}>
                Limpar busca
              </Button>
            }
          >
            Mude o texto da busca para ver outros serviços.
          </EmptyState>
        ) : (
          <ConsultaEstado
            {...consulta}
            vazio={avulsas.length === 0}
            tituloVazio="Nenhuma tarifa avulsa"
          >
            <DataTable
              caption="Tarifas avulsas"
              columns={colunas}
              data={filtradas}
              getRowId={identificar}
              getRowLabel={nomear}
              pageSize={0}
            />
          </ConsultaEstado>
        )}
      </section>

      <CobradasNoMes conta={conta} />
    </AreaLayout>
  )
}

function CobradasNoMes({ conta }: { conta: string }) {
  const consulta = useConsulta(['lancamentos', conta], () => consultarCobradasNoMes(conta), [conta])
  const itens = consulta.dados?.itens ?? []

  return (
    <section aria-labelledby="tarifas-mes" className={cartao}>
      <h2 id="tarifas-mes" className="text-title font-bold text-content">
        Cobradas neste mês
      </h2>
      <ConsultaEstado
        {...consulta}
        vazio={itens.length === 0}
        tituloVazio="Nenhuma tarifa cobrada neste mês"
        mensagemVazia="Quando uma tarifa for debitada, ela aparece aqui."
      >
        <ul className="flex flex-col divide-y divide-line-subtle">
          {itens.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-4 py-2">
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="text-body text-content">{l.tipo}</span>
                <span className="text-detail text-content-secondary">
                  {dataCurta(l.data)} · {l.contraparte}
                </span>
              </span>
              <Money value={Math.abs(l.valor)} className="shrink-0 text-body text-content" />
            </li>
          ))}
        </ul>
        <p className="flex items-center justify-between gap-4 border-t border-line-subtle pt-3 text-body font-bold text-content">
          <span>Total cobrado no mês</span>
          <Money value={consulta.dados?.total ?? 0} />
        </p>
      </ConsultaEstado>
    </section>
  )
}
