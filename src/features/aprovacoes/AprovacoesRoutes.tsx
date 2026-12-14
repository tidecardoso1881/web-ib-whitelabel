import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { RouteObject } from 'react-router'
import { Button } from '@/components/actions/Button'
import { Tabs } from '@/components/controls/Tabs'
import { useToast } from '@/components/feedback/toastContext'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useRecurso } from '@/config/useRecurso'
import { servicos } from '@/servicos'
import { useMutacao, useSession } from '@/servicos/react'
import { CobrancaPendenciasPage } from './cobranca/CobrancaPendenciasPage'
import { HistoricoPage } from './historico/HistoricoPage'
import { PendentesPage } from './pendentes/PendentesPage'

export function AprovacoesPage() {
  const conta = useSession()?.accountId ?? undefined
  return <AprovacoesDaConta key={conta} conta={conta} />
}

interface AprovacoesDaContaProps {
  conta?: string
}

function AprovacoesDaConta({ conta }: AprovacoesDaContaProps) {
  const [aba, setAba] = useState('transferencias')
  const { liberado } = useRecurso('aprovacoes.exemplos')
  const gerar = useMutacao(servicos.aprovacoes.gerarExemplos)
  const toast = useToast()

  async function gerarExemplos() {
    if (!conta || gerar.executando) return
    try {
      await gerar.executar({ conta })
      toast({ title: '5 pendências de exemplo criadas' })
    } catch (erro) {
      toast({
        title: 'Não foi possível gerar os exemplos',
        description: erro instanceof Error ? erro.message : 'Tente de novo.',
        tone: 'erro',
      })
    }
  }

  const podeGerar = conta && liberado && aba === 'transferencias'
  const botaoExemplos = {
    icon: Sparkles,
    loading: gerar.executando,
    onClick: () => void gerarExemplos(),
    children: 'Gerar exemplos',
  }

  return (
    <AreaLayout
      title="Aprovações"
      crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Aprovações' }]}
      actions={podeGerar && <Button {...botaoExemplos} variant="secondary" />}
    >
      {conta && (
        <Tabs
          label="Tipos de aprovação"
          value={aba}
          onValueChange={setAba}
          items={[
            {
              value: 'transferencias',
              label: 'Transferências e pagamentos',
              content: (
                <PendentesPage
                  conta={conta}
                  acaoVazia={podeGerar && <Button {...botaoExemplos} />}
                />
              ),
            },
            {
              value: 'instrucoes',
              label: 'Instruções de cobrança',
              content: <CobrancaPendenciasPage conta={conta} tipo="Instrução de cobrança" />,
            },
            {
              value: 'cedente',
              label: 'Troca de cedente',
              content: <CobrancaPendenciasPage conta={conta} tipo="Troca de cedente" />,
            },
            { value: 'historico', label: 'Histórico', content: <HistoricoPage conta={conta} /> },
          ]}
        />
      )}
    </AreaLayout>
  )
}

export const aprovacoesRoutes: RouteObject = {
  path: 'aprovacoes',
  element: <AprovacoesPage />,
}
