import { parseISO } from 'date-fns'
import type { ReactNode } from 'react'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import { formatDate } from '@/components/data/dates'
import { columnsFor } from '@/components/data/tableSetup'
import { DetailItem, DetailSection, Sheet } from '@/components/overlays/Sheet'
import { maskDocumentoTerceiro } from '@/features/pix/lib/chave'
import { onlyDigits } from '@/lib/cpf'
import type { ItemLoteAprovacao, Pendencia } from '@/servicos/contratos/aprovacoes'

interface DetalhePendenciaProps {
  pendencia: Pendencia
  onClose: () => void
  footer: ReactNode
}

function documentoDoLote(documento: string) {
  const digitos = onlyDigits(documento)
  return digitos.length === 14
    ? `**.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/****-**`
    : maskDocumentoTerceiro(documento)
}

const coluna = columnsFor<ItemLoteAprovacao>()
const colunasLote = coluna.columns([
  coluna.accessor('contraparte', {
    header: 'Nome',
    cell: (item) => (
      <span className="block max-w-48 wrap-anywhere whitespace-normal">{item.getValue()}</span>
    ),
  }),
  coluna.accessor('documento', {
    header: 'CPF ou CNPJ',
    cell: (item) => documentoDoLote(item.getValue()),
  }),
  coluna.accessor('canal', { header: 'Tipo' }),
  coluna.accessor('valor', {
    header: 'Valor',
    cell: (item) => <Money value={Math.abs(item.getValue())} />,
  }),
  coluna.accessor('data', {
    header: 'Data',
    cell: (item) => formatDate(parseISO(item.getValue())),
  }),
])

const idLinhaLote = (item: ItemLoteAprovacao) => String(item.numero)

export function DetalhePendencia({ pendencia, onClose, footer }: DetalhePendenciaProps) {
  const { itens, lancamento } = pendencia
  return (
    <Sheet
      open
      onOpenChange={(aberto) => !aberto && onClose()}
      title="Detalhes da pendência"
      footer={footer}
    >
      <DetailSection title={pendencia.descricao}>
        <DetailItem label="Tipo">{pendencia.tipo}</DetailItem>
        <DetailItem label="Valor">
          <Money value={pendencia.valor} />
        </DetailItem>
        {itens ? (
          <DetailItem label="Quantidade">{itens.length}</DetailItem>
        ) : (
          <>
            <DetailItem label="Operação">{lancamento.tipo}</DetailItem>
            <DetailItem label={lancamento.valor < 0 ? 'Para' : 'De'}>
              {lancamento.contraparte}
            </DetailItem>
            <DetailItem label="Canal">{lancamento.canal}</DetailItem>
            <DetailItem label="Data da operação">
              {new Date(
                lancamento.data.length === 10 ? `${lancamento.data}T12:00:00` : lancamento.data,
              ).toLocaleDateString('pt-BR')}
            </DetailItem>
            {pendencia.agendada && <DetailItem label="Agendamento">Agendada</DetailItem>}
            {pendencia.devolucaoPix && (
              <DetailItem label="Motivo da devolução">{pendencia.devolucaoPix.motivo}</DetailItem>
            )}
          </>
        )}
        <DetailItem label="Criada por">{pendencia.criadaPor}</DetailItem>
        <DetailItem label="Criada em">
          {new Date(pendencia.criadaEm).toLocaleString('pt-BR')}
        </DetailItem>
      </DetailSection>
      {itens && (
        <section className="mt-6 min-w-0">
          <DataTable
            caption="Itens do lote"
            data={itens}
            columns={colunasLote}
            getRowId={idLinhaLote}
            getRowLabel={(item) => item.contraparte}
            pageSize={10}
          />
        </section>
      )}
    </Sheet>
  )
}
