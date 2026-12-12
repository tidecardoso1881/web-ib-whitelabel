import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { servicos } from '@/servicos'
import type { Dispositivo } from '@/servicos/contratos/usuario'
import { useConsulta, useMutacao } from '@/servicos/react'
import { useUsuarioId } from '../comum/usePerfil'
import { formatarDia, formatarHora } from './formato'
import { Secao } from './Secao'

const col = columnsFor<Dispositivo>()
const colunas = col.columns([
  col.accessor('nome', {
    header: 'Dispositivo',
    sortFn: 'text',
    cell: (c) => (
      <span className="flex items-center gap-3">
        {c.getValue()}
        {c.row.original.atual && <Badge tone="info">Este computador</Badge>}
      </span>
    ),
  }),
  col.accessor('navegador', { header: 'Navegador', sortFn: 'text' }),
  col.accessor('localAproximado', { header: 'Local aproximado', sortFn: 'text' }),
  col.accessor('ultimoUsoEm', {
    header: 'Último uso',
    sortFn: 'alphanumeric',
    cell: (c) => `${formatarDia(c.getValue())} às ${formatarHora(c.getValue())}`,
  }),
])

export function Dispositivos() {
  const usuario = useUsuarioId()
  const toast = useToast()
  const lista = useConsulta(
    ['usuario', usuario],
    () => servicos.usuario.dispositivos({ usuario }),
    [usuario],
  )
  const remover = useMutacao(servicos.usuario.removerDispositivo)
  const [alvo, setAlvo] = useState<Dispositivo | null>(null)

  const confirmar = () => {
    if (!alvo) return
    remover.executar({ usuario, dispositivo: alvo.id }).then(
      () => {
        toast({ title: 'Dispositivo removido', description: alvo.nome })
        setAlvo(null)
        lista.recarregar()
      },
      (erro: { mensagem?: string }) => {
        toast({ title: 'Não foi possível remover', description: erro.mensagem, tone: 'erro' })
        setAlvo(null)
      },
    )
  }

  return (
    <Secao
      titulo="Dispositivos"
      descricao="Aparelhos que já entraram na sua conta. Remova os que você não usa mais."
    >
      <ConsultaEstado
        carregando={lista.carregando}
        erro={lista.erro}
        recarregar={lista.recarregar}
        vazio={lista.dados?.length === 0}
        tituloVazio="Nenhum dispositivo"
      >
        {lista.dados && (
          <DataTable
            caption="Dispositivos com acesso à conta"
            data={lista.dados}
            columns={colunas}
            getRowId={(d) => d.id}
            getRowLabel={(d) => `dispositivo ${d.nome}`}
            pageSize={0}
            rowActions={(d) =>
              d.atual ? null : (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  aria-label={`Remover ${d.nome}`}
                  onClick={() => setAlvo(d)}
                >
                  Remover
                </Button>
              )
            }
          />
        )}
      </ConsultaEstado>
      <ConfirmDialog
        open={alvo !== null}
        onOpenChange={(aberto) => !aberto && setAlvo(null)}
        title="Remover este dispositivo?"
        confirmLabel="Sim, remover"
        loading={remover.executando}
        onConfirm={confirmar}
      >
        <p>
          {alvo?.nome} ({alvo?.navegador}) não vai mais entrar na sua conta sem uma nova
          autorização.
        </p>
      </ConfirmDialog>
    </Secao>
  )
}
