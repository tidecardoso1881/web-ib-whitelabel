import type { ReactNode } from 'react'
import { Money } from '@/components/data/Money'
import { DetailItem, DetailSection, Sheet } from '@/components/overlays/Sheet'
import type { Pendencia } from '@/servicos/contratos/aprovacoes'

interface DetalhePendenciaProps {
  pendencia: Pendencia
  onClose: () => void
  footer: ReactNode
}

export function DetalhePendencia({ pendencia, onClose, footer }: DetalhePendenciaProps) {
  const { lancamento } = pendencia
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
        <DetailItem label="Criada por">{pendencia.criadaPor}</DetailItem>
        <DetailItem label="Criada em">
          {new Date(pendencia.criadaEm).toLocaleString('pt-BR')}
        </DetailItem>
      </DetailSection>
    </Sheet>
  )
}
