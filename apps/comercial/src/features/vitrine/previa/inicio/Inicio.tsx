import { ArrowRight, Copy, QrCode, Share2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@ib/ui/actions/Button'
import { IconButton } from '@ib/ui/actions/IconButton'
import { BrandCard } from '@ib/ui/brand/BrandCard'
import { ChipGroup } from '@ib/ui/controls/ChipGroup'
import { Money } from '@ib/ui/data/Money'
import { SearchField } from '@ib/ui/fields/SearchField'
import { TextField } from '@ib/ui/fields/TextField'
import { PageHeader } from '@ib/ui/navigation/PageHeader'
import { inicio, pix } from '../dados'

interface ResumoProps {
  titulo: string
  detalhe?: string
  destino?: string | null
  children: ReactNode
}

function Resumo({ titulo, detalhe, destino = titulo, children }: ResumoProps) {
  return (
    <section className="flex min-h-60 min-w-0 flex-col gap-4 rounded-lg bg-surface p-6 shadow-card">
      <div className="flex items-center gap-3">
        <h2 className="text-subtitle text-brand-primary">{titulo}</h2>
        {detalhe && <span className="text-caption text-content-secondary">{detalhe}</span>}
        {destino && (
          <a
            href="#"
            aria-label={`Abrir ${destino}`}
            className="ml-auto grid size-8 place-items-center rounded-md hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <ArrowRight aria-hidden className="size-5" />
          </a>
        )}
      </div>
      {children}
    </section>
  )
}

function Filtros({ nome, opcoes }: { nome: string; opcoes: string[] }) {
  return (
    <ChipGroup
      label={nome}
      options={opcoes.map((label) => ({ label, value: label }))}
      value={opcoes[0]}
      onValueChange={() => undefined}
      className="[&>*]:h-6 [&>*]:grow [&>*]:justify-center [&>*]:px-3"
    />
  )
}

const periodos = ['Últimos 7 dias', '15', '30']
const barras = [
  { nome: 'Pagos', valor: inicio.cobranca.pagos, cor: 'bg-info' },
  { nome: 'Vencidos', valor: inicio.cobranca.vencidos, cor: 'bg-danger' },
  { nome: 'Total a vencer', valor: inicio.cobranca.aVencer, cor: 'bg-success' },
]
const maiorValor = Math.max(...barras.map(({ valor }) => valor))
const percentual = Math.round((100 * inicio.entradas) / (inicio.entradas + inicio.saidas))

/** Painel fixo da demonstração, sem edição, consultas ou transações. */
export function Inicio() {
  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        title={`Olá, ${inicio.nome}! Que bom ter você de volta.`}
        subtitle="O resumo da sua empresa. Organize os cards do seu jeito."
        crumbs={[{ label: 'Início' }]}
        helpTo="#"
      />
      <div className="grid grid-cols-3 gap-6">
        <Resumo titulo="Extrato">
          <Filtros nome="Período do extrato" opcoes={[...periodos, 'Futuros']} />
          <div className="flex items-center gap-4">
            <div
              className="grid size-24 place-items-center rounded-full"
              style={{
                background: `conic-gradient(var(--color-brand-primary) ${percentual}%, var(--color-brand-secondary) 0)`,
              }}
            >
              <div className="grid size-20 place-content-center rounded-full bg-app text-center">
                <span className="text-caption text-brand-primary">Entradas</span>
                <strong className="text-subtitle">{percentual}%</strong>
              </div>
            </div>
            <dl className="grid gap-1 text-body">
              <dt className="text-detail font-bold">Entradas</dt>
              <dd>
                <Money value={inicio.entradas} />
              </dd>
              <dt className="text-detail font-bold">Saídas</dt>
              <dd>
                <Money value={inicio.saidas} />
              </dd>
            </dl>
          </div>
        </Resumo>
        <Resumo titulo="Pagar" destino="Transferências e pagamentos">
          <div className="flex items-end gap-3">
            <TextField
              label="Linha digitável ou Pix copia e cola"
              size="sm"
              className="flex-1"
              readOnly
            />
            <IconButton icon={ArrowRight} label="Continuar o pagamento" labelSide="left" />
          </div>
          <dl className="flex justify-between text-detail">
            {['Valor a pagar', 'Vencimento', 'Beneficiário'].map((nome) => (
              <div key={nome} className="text-center first:text-left last:text-right">
                <dt className="text-brand-primary">{nome}</dt>
                <dd>–</dd>
              </div>
            ))}
          </dl>
        </Resumo>
        <Resumo titulo="Cartão da empresa" destino={null}>
          <div className="flex flex-1 items-center gap-4">
            <BrandCard className="w-1/2 -rotate-6" />
            <div className="flex flex-col items-end gap-2 text-right">
              <strong className="text-label">
                Segurança, praticidade e controle total dos seus gastos
              </strong>
              <p className="text-caption text-content-secondary">
                Simplifique a gestão das suas finanças com nosso cartão de débito.
              </p>
              <Button size="sm">Peça o seu</Button>
            </div>
          </div>
        </Resumo>
        <Resumo titulo="Cobrança">
          <Filtros nome="Período da cobrança" opcoes={[...periodos, 'Total']} />
          <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-detail">
            {barras.map(({ nome, valor, cor }) => (
              <div key={nome} className="contents">
                <dt className="font-bold">{nome}</dt>
                <dd aria-hidden className="rounded-pill bg-surface-raised">
                  <div
                    className={`h-2 rounded-pill ${cor}`}
                    style={{ width: `${(100 * valor) / maiorValor}%` }}
                  />
                </dd>
                <dd className="text-right">
                  <Money value={valor} />
                </dd>
              </div>
            ))}
          </dl>
        </Resumo>
        <Resumo titulo="Multicontas">
          <dl className="grid grid-cols-2 gap-3 text-subtitle">
            <div>
              <dt className="text-label text-brand-primary">Saldo total</dt>
              <dd>
                <Money value={inicio.saldoTotal} />
              </dd>
            </div>
            <div>
              <dt className="text-label text-brand-primary">Total de contas</dt>
              <dd>{inicio.contas}</dd>
            </div>
          </dl>
          <div className="flex justify-between rounded-sm bg-surface-raised px-3 py-1 text-detail">
            <strong className="text-brand-primary">{inicio.agendadas} transações agendadas</strong>
            <Money value={inicio.valorAgendado} />
          </div>
        </Resumo>
        <Resumo titulo="Limites" detalhe={`Disponíveis · ${inicio.periodo}`}>
          <Filtros
            nome="Tipo de limite"
            opcoes={['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras']}
          />
          <dl className="grid grid-cols-[2fr_3fr] items-center gap-2 text-detail">
            {Object.entries(inicio.limites).map(([pessoa, limite]) => (
              <div key={pessoa} className="contents">
                <dt>{pessoa}</dt>
                <dd className="rounded-sm bg-surface-raised px-3 py-1 text-right">
                  <Money value={limite} />
                </dd>
              </div>
            ))}
          </dl>
        </Resumo>
        <Resumo titulo="Transferir" destino="Transferências e pagamentos">
          <SearchField
            label="Buscar favorecido cadastrado"
            placeholder="Buscar favorecido cadastrado"
            value=""
            onValueChange={() => undefined}
            readOnly
          />
          <div className="flex items-end gap-3">
            <TextField size="sm" label="Valor" placeholder="R$ 0,00" readOnly />
            <TextField size="sm" label="Data" readOnly />
            <IconButton icon={ArrowRight} label="Continuar a transferência" labelSide="left" />
          </div>
        </Resumo>
        <Resumo titulo="Pix">
          <div className="flex items-center gap-3 text-detail">
            <QrCode aria-hidden className="size-20 rounded-sm bg-light p-2 text-content-on-light" />
            <div>
              <p className="text-brand-primary">QR code estático</p>
              <p>
                <strong>CNPJ</strong> {inicio.cnpj}
              </p>
              <p>Sem valor definido</p>
              <IconButton variant="plain" icon={Copy} label="Copiar QR code estático" />
              <IconButton variant="plain" icon={Share2} label="Compartilhar QR code estático" />
            </div>
          </div>
          <ul className="flex gap-3" aria-label="Minhas chaves">
            {pix.chaves.map(({ tipo }) => (
              <li key={tipo} className="flex items-center">
                <span className="rounded-sm bg-surface-raised px-2 py-1 text-caption font-bold">
                  {tipo}
                </span>
                <IconButton variant="plain" icon={Copy} label={`Copiar chave ${tipo}`} />
              </li>
            ))}
          </ul>
        </Resumo>
        <Resumo titulo="Aprovações">
          <dl className="grid gap-2 text-detail">
            {Object.entries(inicio.aprovacoes).map(([tipo, quantidade]) => (
              <div
                key={tipo}
                className="flex justify-between gap-2 rounded-sm bg-surface-raised px-3 py-1"
              >
                <dt>{tipo}</dt>
                <dd className="shrink-0 font-bold">
                  {quantidade} {quantidade === 1 ? 'pendente' : 'pendentes'}
                </dd>
              </div>
            ))}
          </dl>
        </Resumo>
      </div>
    </section>
  )
}
