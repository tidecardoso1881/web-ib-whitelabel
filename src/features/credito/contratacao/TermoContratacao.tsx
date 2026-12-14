export function TermoContratacao() {
  return (
    <div
      role="region"
      aria-label="Condições de contratação"
      tabIndex={0}
      className="border-line flex max-h-40 flex-col gap-3 overflow-y-auto rounded-md border bg-surface-raised p-4 text-detail text-content-secondary focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      <p>
        Este termo faz parte da demonstração de crédito empresarial. Os valores, as taxas e as datas
        pertencem a um cenário fictício.
      </p>
      <p>
        A empresa solicita o crédito nas condições do resumo. O prazo e a carência determinam a
        primeira data de vencimento. O IOF é descontado do valor liberado.
      </p>
      <p>
        A liberação depende da aprovação e das assinaturas exigidas para a conta. A ordem dos
        representantes fica disponível na etapa de assinaturas.
      </p>
      <p>
        Após a liberação, o valor entra na conta selecionada e os vencimentos aparecem no Extrato.
        Acompanhe o saldo devedor e as parcelas na área de contratos.
      </p>
      <p>
        Ao marcar o aceite, você confirma que conferiu o resumo e concorda com as condições
        apresentadas nesta demonstração.
      </p>
    </div>
  )
}
