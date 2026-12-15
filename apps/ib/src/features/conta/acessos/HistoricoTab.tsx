import { DataTable } from '@ib/ui/data/DataTable'
import { useHideValues } from '@ib/ui/data/hideValues'
import { columnsFor } from '@ib/ui/data/tableSetup'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { servicos } from '@/servicos'
import type { RegistroDeAcesso } from '@ib/contratos/acessos'
import { useConsulta } from '@/servicos/react'
import { quandoBR } from './valor'

const col = columnsFor<RegistroDeAcesso>()
const colunas = col.columns([
  col.accessor('quando', { header: 'Quando', cell: (c) => quandoBR(c.getValue()) }),
  col.accessor('quem', { header: 'Quem' }),
  col.accessor('acao', { header: 'O que fez', cell: (c) => <AcaoTexto texto={c.getValue()} /> }),
  col.accessor('alvo', { header: 'Usuário afetado' }),
])

/** Valores em reais dentro do texto da ação respeitam "Ocultar valores". */
function AcaoTexto({ texto }: { texto: string }) {
  const oculto = useHideValues()
  if (!oculto) return <>{texto}</>
  return <>{texto.replace(VALOR, 'R$ •••')}</>
}

const VALOR = /R\$\s?-?[\d.]+(?:,\d{2})?/g

/** Quem fez o quê e quando, do mais recente para o mais antigo (a ordem vem do serviço). */
export function HistoricoTab({ conta }: { conta: string }) {
  const historico = useConsulta(['acessos', conta], () => servicos.acessos.historico({ conta }), [
    conta,
  ])
  const registros = historico.dados ?? []
  return (
    <ConsultaEstado
      carregando={historico.carregando}
      erro={historico.erro}
      recarregar={historico.recarregar}
      vazio={registros.length === 0}
      tituloVazio="Nada no histórico"
      mensagemVazia="As mudanças de acesso aparecem aqui."
    >
      <DataTable
        caption="Histórico de acessos, do mais recente ao mais antigo"
        data={registros}
        columns={colunas}
        getRowId={(r) => r.id}
        getRowLabel={(r) => `registro de ${r.alvo}`}
        pageSize={10}
      />
    </ConsultaEstado>
  )
}
