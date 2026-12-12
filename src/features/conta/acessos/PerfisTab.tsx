import { Check, Minus } from 'lucide-react'
import { DataTable } from '@/components/data/DataTable'
import { columnsFor } from '@/components/data/tableSetup'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { servicos } from '@/servicos'
import { PERFIL_LABEL, type MatrizDoPerfil } from '@/servicos/contratos/acessos'
import { useConsulta } from '@/servicos/react'

type Linha = MatrizDoPerfil['areas'][number]

function Permissao({ ok }: { ok: boolean }) {
  const Icon = ok ? Check : Minus
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon aria-hidden className="size-4 shrink-0" />
      {ok ? 'Sim' : 'Não'}
    </span>
  )
}

const col = columnsFor<Linha>()
const colunas = col.columns([
  col.accessor('area', { header: 'Área' }),
  col.accessor((l) => l.permissoes.consultar, {
    id: 'consultar',
    header: 'Consultar',
    cell: (c) => <Permissao ok={c.getValue()} />,
  }),
  col.accessor((l) => l.permissoes.incluir, {
    id: 'incluir',
    header: 'Incluir',
    cell: (c) => <Permissao ok={c.getValue()} />,
  }),
  col.accessor((l) => l.permissoes.aprovar, {
    id: 'aprovar',
    header: 'Aprovar',
    cell: (c) => <Permissao ok={c.getValue()} />,
  }),
  col.accessor((l) => l.permissoes.administrar, {
    id: 'administrar',
    header: 'Administrar',
    cell: (c) => <Permissao ok={c.getValue()} />,
  }),
])

/** Matriz de permissões por perfil e área. Só leitura. */
export function PerfisTab({ conta }: { conta: string }) {
  const matriz = useConsulta(['acessos', conta], () => servicos.acessos.perfis({ conta }), [conta])
  const perfis = matriz.dados ?? []
  return (
    <div className="flex flex-col gap-8">
      <p className="text-body text-content-secondary">
        O que cada perfil pode fazer em cada área. Esta lista é só para consulta.
      </p>
      <ConsultaEstado
        carregando={matriz.carregando}
        erro={matriz.erro}
        recarregar={matriz.recarregar}
        vazio={perfis.length === 0}
        tituloVazio="Nenhum perfil encontrado"
      >
        {perfis.map((p) => (
          <section key={p.perfil} className="flex flex-col gap-3">
            <h2 className="text-subtitle font-bold text-content">{PERFIL_LABEL[p.perfil]}</h2>
            <DataTable
              caption={`Permissões do perfil ${PERFIL_LABEL[p.perfil]}`}
              data={p.areas}
              columns={colunas}
              getRowId={(l) => l.area}
              getRowLabel={(l) => `área ${l.area}`}
              pageSize={0}
            />
          </section>
        ))}
      </ConsultaEstado>
    </div>
  )
}
