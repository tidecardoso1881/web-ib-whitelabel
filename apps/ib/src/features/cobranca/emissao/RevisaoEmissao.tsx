import type { ReactNode } from 'react'
import { Money } from '@/components/data/Money'
import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import type { Cedente, DadosEmissaoBoleto, NovoPagador } from '@/servicos/contratos/cobranca'
import { percentual, tiposCobranca } from './dadosEmissao'
import { ParcelasEmissao } from './ParcelasEmissao'

interface RevisaoEmissaoProps {
  pagador: NovoPagador
  salvar: boolean
  cedente?: Cedente
  primeiro: DadosEmissaoBoleto
  titulos: DadosEmissaoBoleto[]
}

export function RevisaoEmissao({
  pagador,
  salvar,
  cedente,
  primeiro,
  titulos,
}: RevisaoEmissaoProps) {
  const { tipo, descricao, vencimento, encargos } = primeiro
  const total =
    titulos.reduce((centavos, titulo) => centavos + Math.round(titulo.valor * 100), 0) / 100
  const linhas: [string, ReactNode][] = [
    ['Pagador', pagador.nome],
    ['CPF ou CNPJ', pagador.documento],
    ['E-mail', pagador.email],
    ['Endereço', `${pagador.endereco} · CEP ${pagador.cep}`],
    ['Cedente', cedente?.nome],
    ['Tipo de cobrança', tiposCobranca[tipo]],
    ['Descrição', descricao],
    [tipo === 'simples' ? 'Vencimento' : 'Primeiro vencimento', dataBoleto(vencimento)],
    ['Valor total', <Money key="total" value={total} />],
    ['Juros ao mês', `${percentual.format(encargos.juros)}%`],
    ['Multa', `${percentual.format(encargos.multa)}%`],
    [
      'Desconto',
      encargos.desconto > 0 && encargos.descontoAte
        ? `${percentual.format(encargos.desconto)}% até ${dataBoleto(encargos.descontoAte)}`
        : 'Sem desconto',
    ],
  ]
  return (
    <div className="grid gap-5">
      <dl className="grid grid-cols-2 gap-4 rounded-md border border-line-subtle bg-surface-raised p-4">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo} className="min-w-0">
            <dt className="text-detail text-content-secondary">{rotulo}</dt>
            <dd className="text-body wrap-break-word">{valor}</dd>
          </div>
        ))}
      </dl>
      {salvar && (
        <p className="text-detail text-content-secondary">O pagador será salvo ao emitir.</p>
      )}
      {titulos.length > 1 && <ParcelasEmissao titulos={titulos} rotulo="Vencimentos da cobrança" />}
    </div>
  )
}
