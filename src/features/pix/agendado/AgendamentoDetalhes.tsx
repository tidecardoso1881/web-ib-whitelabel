import { CalendarX, Pencil, Repeat, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Money } from '@/components/data/Money'
import { Badge } from '@/components/feedback/Badge'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { DetailItem, DetailSection, Sheet } from '@/components/overlays/Sheet'
import type { PixAgendamento } from '@/demo/pix'
import { chaveResumo } from '../lib/chave'
import {
  RECORRENCIA_LABEL,
  RECORRENCIA_PLURAL,
  diaBR,
  enviosDe,
  proximaData,
  type Agendamento,
} from './agenda'

export type Cancelamento = 'envio' | 'recorrencia'

/**
 * Detalhes de um agendamento (H6.9-c, Figma "Modal - Detalhes - PIX agendado"):
 * dados, próximos envios e as ações editar, cancelar só o próximo envio ou a recorrência
 * inteira, sempre com confirmação.
 */
export function AgendamentoDetalhes({
  agendamento: a,
  onOpenChange,
  onEditar,
  onCancelar,
}: {
  agendamento: Agendamento | null
  onOpenChange: (open: boolean) => void
  onEditar: (a: PixAgendamento) => void
  onCancelar: (a: PixAgendamento, tipo: Cancelamento) => void
}) {
  const [confirmar, setConfirmar] = useState<Cancelamento | null>(null)
  if (!a) return null
  const ativo = a.status === 'ativo'
  const recorrente = a.recorrencia !== 'unica'
  const seguinte = proximaData(a.data, a.recorrencia, a.diaDoMes)
  const ultimoEnvio = !seguinte || (a.ate !== undefined && seguinte > a.ate)
  const proximos = enviosDe(a, { n: 4 })

  const footer = ativo ? (
    <>
      <Button variant="secondary" icon={Pencil} onClick={() => onEditar(a)}>
        Editar
      </Button>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" icon={CalendarX} onClick={() => setConfirmar('envio')}>
          {recorrente ? 'Cancelar este envio' : 'Cancelar agendamento'}
        </Button>
        {recorrente && (
          <Button variant="secondary" icon={Repeat} onClick={() => setConfirmar('recorrencia')}>
            Cancelar recorrência
          </Button>
        )}
      </div>
    </>
  ) : (
    <Button variant="secondary" icon={X} onClick={() => onOpenChange(false)}>
      Fechar
    </Button>
  )

  return (
    <>
      <Sheet
        open={!!a}
        onOpenChange={onOpenChange}
        title="Detalhes do Pix agendado"
        description={`Pix agendado para ${a.contatoNome}`}
        footer={footer}
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <Money value={a.valor} className="text-title font-bold text-content" />
            <Badge tone={ativo ? 'sucesso' : 'neutro'}>{ativo ? 'Agendado' : 'Cancelado'}</Badge>
          </div>
          <p className="text-body text-content-secondary">para {a.contatoNome}</p>
        </div>
        <DetailSection title="Envio">
          <DetailItem label={ativo ? 'Próximo envio' : 'Data prevista'}>{diaBR(a.data)}</DetailItem>
          <DetailItem label="Recorrência">{RECORRENCIA_LABEL[a.recorrencia]}</DetailItem>
          {recorrente && (
            <DetailItem label="Até">{a.ate ? diaBR(a.ate) : 'Até cancelar'}</DetailItem>
          )}
          <DetailItem label="Chave Pix">
            {a.chave ? chaveResumo(a.chave.tipo, a.chave.valor) : '—'}
          </DetailItem>
          {a.descricao && <DetailItem label="Descrição">{a.descricao}</DetailItem>}
        </DetailSection>
        {ativo && recorrente && (
          <section className="flex flex-col gap-3 pt-6">
            <h3 className="text-modal-title font-normal text-brand-primary">Próximos envios</h3>
            <ul className="flex flex-col divide-y divide-line-subtle">
              {proximos.map((dia) => (
                <li key={dia} className="flex justify-between gap-4 py-2.5 text-body">
                  <span className="text-content">{diaBR(dia)}</span>
                  <Money value={a.valor} className="text-content" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirmar === 'envio'}
        onOpenChange={(o) => !o && setConfirmar(null)}
        title={recorrente && !ultimoEnvio ? 'Cancelar só este envio?' : 'Cancelar agendamento?'}
        confirmLabel="Sim, cancelar"
        onConfirm={() => {
          setConfirmar(null)
          onCancelar(a, 'envio')
        }}
      >
        <p>
          {recorrente && !ultimoEnvio
            ? `O Pix de ${diaBR(a.data)} para ${a.contatoNome} não será enviado. A recorrência continua a partir de ${diaBR(seguinte!)}.`
            : `O Pix de ${diaBR(a.data)} para ${a.contatoNome} não será enviado.`}
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirmar === 'recorrencia'}
        onOpenChange={(o) => !o && setConfirmar(null)}
        title="Cancelar a recorrência inteira?"
        confirmLabel="Sim, cancelar todos"
        onConfirm={() => {
          setConfirmar(null)
          onCancelar(a, 'recorrencia')
        }}
      >
        <p>
          Nenhum dos próximos Pix {RECORRENCIA_PLURAL[a.recorrencia]} para {a.contatoNome} será
          enviado.
        </p>
      </ConfirmDialog>
    </>
  )
}
