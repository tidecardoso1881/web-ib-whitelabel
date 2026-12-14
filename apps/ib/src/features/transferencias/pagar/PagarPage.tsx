import { Outlet, useLocation, useNavigate } from 'react-router'
import { Tabs } from '@/components/controls/Tabs'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useRecurso } from '@/config/useRecurso'
import { transferenciasArea, transferenciasPath } from '../comum/rotas'

const base = `${transferenciasPath}/pagar`

/** Pagar (E7 · H7.4 e H7.5): duas abas, cada uma com a sua rota e o seu recurso bloqueável. */
export function PagarPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const boleto = useRecurso('pagar.boleto').liberado
  const convenios = useRecurso('pagar.convenios').liberado
  const aba = pathname.startsWith(`${base}/convenios`) ? 'convenios' : 'boleto'
  const abas = [
    { value: 'boleto', label: 'Boleto', liberado: boleto },
    { value: 'convenios', label: 'Contas e tributos', liberado: convenios },
  ].filter((item) => item.liberado)

  return (
    <AreaLayout
      title="Pagar boleto"
      crumbs={[
        { label: 'Início', to: '/banco' },
        { label: transferenciasArea.label, to: transferenciasArea.to },
        { label: 'Pagar boleto' },
      ]}
    >
      <Tabs
        label="Tipo de pagamento"
        value={aba}
        onValueChange={(valor) => navigate(`${base}/${valor}`)}
        items={abas.map((item) => ({
          value: item.value,
          label: item.label,
          content: item.value === aba ? <Outlet /> : null,
        }))}
      />
    </AreaLayout>
  )
}
