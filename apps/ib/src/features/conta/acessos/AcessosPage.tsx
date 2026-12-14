import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Tabs } from '@/components/controls/Tabs'
import { ContaPageHeader } from '../comum/ContaPageHeader'
import { useContaId, useUsuarioId } from '../comum/usePerfil'
import { HistoricoTab } from './HistoricoTab'
import { PerfisTab } from './PerfisTab'
import { UsuariosTab } from './UsuariosTab'

/** Gestão de acessos (H12.2): usuários, matriz de perfis e histórico das mudanças. */
export function AcessosPage() {
  const conta = useContaId()
  const usuario = useUsuarioId()
  const [aba, setAba] = useState('usuarios')
  const [novoAberto, setNovoAberto] = useState(false)

  return (
    <>
      <ContaPageHeader
        title="Gestão de acessos"
        subtitle="Quem entra na conta, o que cada pessoa faz e até quanto aprova."
        actions={
          <Button
            icon={UserPlus}
            onClick={() => {
              setAba('usuarios')
              setNovoAberto(true)
            }}
          >
            Novo usuário
          </Button>
        }
      />
      <div className="rounded-lg bg-surface p-6 shadow-card">
        <Tabs
          label="Gestão de acessos"
          value={aba}
          onValueChange={setAba}
          items={[
            {
              value: 'usuarios',
              label: 'Usuários',
              content: (
                <UsuariosTab
                  conta={conta}
                  usuario={usuario}
                  novoAberto={novoAberto}
                  onNovoFechar={() => setNovoAberto(false)}
                />
              ),
            },
            { value: 'perfis', label: 'Perfis', content: <PerfisTab conta={conta} /> },
            { value: 'historico', label: 'Histórico', content: <HistoricoTab conta={conta} /> },
          ]}
        />
      </div>
    </>
  )
}
