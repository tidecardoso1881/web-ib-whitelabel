import { CircleCheck, CircleX } from 'lucide-react'
import { DataTable } from '@/components/data/DataTable'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { servicos } from '@/servicos'
import type { Seguranca } from '@/servicos/contratos/usuario'
import { useConsulta } from '@/servicos/react'
import { useUsuarioId } from '../comum/usePerfil'
import { formatarDia, formatarHora } from './formato'
import { Secao } from './Secao'

type Acesso = Seguranca['acessos'][number]

const col = columnsFor<Acesso>()
const colunas = col.columns([
  col.accessor('data', {
    header: 'Data',
    sortFn: 'alphanumeric',
    cell: (c) => formatarDia(c.getValue()),
  }),
  col.display({
    id: 'hora',
    header: 'Hora',
    cell: (c) => formatarHora(c.row.original.data),
  }),
  col.accessor('dispositivo', { header: 'Dispositivo', sortFn: 'text' }),
  col.accessor('resultado', {
    header: 'Resultado',
    sortFn: 'text',
    cell: (c) =>
      c.getValue() === 'permitido' ? (
        <Badge tone="sucesso" icon={CircleCheck}>
          Permitido
        </Badge>
      ) : (
        <Badge tone="erro" icon={CircleX}>
          Negado
        </Badge>
      ),
  }),
])

export function HistoricoAcessos() {
  const usuario = useUsuarioId()
  const seguranca = useConsulta(
    ['usuario', usuario],
    () => servicos.usuario.seguranca({ usuario }),
    [usuario],
  )
  return (
    <Secao titulo="Histórico de acessos" descricao="Os últimos 10 acessos à sua conta.">
      <ConsultaEstado
        carregando={seguranca.carregando}
        erro={seguranca.erro}
        recarregar={seguranca.recarregar}
        vazio={seguranca.dados?.acessos.length === 0}
        tituloVazio="Nenhum acesso registrado"
      >
        {seguranca.dados && (
          <DataTable
            caption="Últimos acessos à conta"
            data={seguranca.dados.acessos}
            columns={colunas}
            getRowId={(a) => a.id}
            getRowLabel={(a) => `acesso de ${formatarDia(a.data)} às ${formatarHora(a.data)}`}
            pageSize={0}
          />
        )}
      </ConsultaEstado>
    </Secao>
  )
}
