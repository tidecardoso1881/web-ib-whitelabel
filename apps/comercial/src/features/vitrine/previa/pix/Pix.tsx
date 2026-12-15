import {
  Building2,
  CircleCheckBig,
  Copy,
  KeyRound,
  List,
  QrCode,
  SendHorizontal,
  SlidersHorizontal,
  SlidersVertical,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '@ib/ui/actions/IconButton'
import { ShortcutTile } from '@ib/ui/actions/ShortcutTile'
import { DataTable } from '@ib/ui/data/DataTable'
import { Money } from '@ib/ui/data/Money'
import { columnsFor } from '@ib/ui/data/tableSetup'
import { SearchField } from '@ib/ui/fields/SearchField'
import { inicio, pix } from '../dados'
import { FluxoPix } from './FluxoPix'
import { PainelPix } from './PainelPix'

const envio = [
  { texto: 'Pagar com copia e cola', icon: Copy },
  { texto: 'Pagar com QR Code', icon: QrCode },
  { texto: 'Enviar com agência e conta', icon: Building2 },
  { texto: 'Enviar com chave Pix', icon: KeyRound },
]

const col = columnsFor<(typeof pix.contatos)[number]>()
const colunas = col.columns([
  col.accessor('nome', { header: 'Contato', enableSorting: false }),
  col.accessor('chave', { header: 'Chave Pix', enableSorting: false }),
])

function acao(Icon: LucideIcon, nome: string) {
  return (
    <a
      href="#"
      className="flex h-control-sm items-center gap-2 rounded-md border border-brand-primary px-4 text-detail hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      <Icon aria-hidden className="size-4" />
      {nome}
    </a>
  )
}

function Valores({ itens }: { itens: typeof pix.resumo }) {
  return (
    <dl className="divide-y divide-line-subtle text-body">
      {itens.map(({ label, valor }) => (
        <div key={label} className="flex justify-between py-2.5">
          <dt>{label}</dt>
          <dd>
            <Money value={valor} className="font-bold" />
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Pix() {
  const [busca, setBusca] = useState('')
  const termo = busca.trim().toLocaleLowerCase('pt-BR')
  const resultados = pix.contatos.filter(({ nome, chave }) =>
    `${nome} ${chave}`.toLocaleLowerCase('pt-BR').includes(termo),
  )
  return (
    <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-6">
      <div className="grid min-w-0 content-start gap-6">
        <PainelPix titulo="Enviar" apoio="Busque um favorecido cadastrado ou escolha como enviar.">
          <SearchField
            label="Buscar favorecido por nome ou chave"
            value={busca}
            onValueChange={setBusca}
            placeholder="Nome ou chave do favorecido"
            autoComplete="off"
            className="max-w-md"
          />
          {termo.length >= 2 && (
            <div role="status" className="grid gap-1 text-detail text-content-secondary">
              {resultados.length
                ? resultados.map(({ nome, chave }) => (
                    <a
                      href="#"
                      key={chave}
                      className="hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
                    >
                      {nome} · {chave}
                    </a>
                  ))
                : 'Nenhum favorecido encontrado.'}
            </div>
          )}
          <div className="grid grid-cols-4 gap-4">
            {envio.map(({ texto, icon }) => (
              <ShortcutTile
                key={texto}
                icon={icon}
                shape="wide"
                tone="raised"
                disabled
                className="w-full"
              >
                {texto}
              </ShortcutTile>
            ))}
          </div>
        </PainelPix>
        <PainelPix
          titulo="Minhas chaves"
          apoio="Crie, exclua ou traga chaves de outro banco na gestão de chaves."
          acao={acao(SlidersHorizontal, 'Gerir chaves Pix')}
        >
          <dl className="divide-y divide-line-subtle text-body">
            {pix.chaves.map(({ tipo, valor }) => (
              <div key={valor} className="flex items-center gap-3 py-2">
                <dt className="w-20 font-bold">{tipo}</dt>
                <dd className="flex items-center gap-3 text-content-secondary">
                  {valor}
                  <IconButton label={`Copiar chave ${tipo}`} icon={Copy} variant="plain" />
                </dd>
              </div>
            ))}
          </dl>
        </PainelPix>
        <PainelPix
          titulo="Contatos recorrentes"
          apoio={`Os ${pix.contatos.length} contatos para quem você mais enviou Pix.`}
        >
          <DataTable
            data={pix.contatos}
            caption="Contatos recorrentes"
            columns={colunas}
            getRowId={(c) => c.chave}
            getRowLabel={(c) => c.nome}
            pageSize={0}
            rowActions={(c) => (
              <IconButton
                variant="plain"
                icon={SendHorizontal}
                label={`Enviar Pix para ${c.nome}`}
              />
            )}
          />
        </PainelPix>
      </div>
      <div className="grid min-w-0 content-start gap-6">
        <FluxoPix />
        <PainelPix
          titulo="Resumo das transações"
          apoio="Últimos 30 dias e agendados a enviar."
          acao={acao(List, 'Ver extrato Pix')}
        >
          <Valores itens={pix.resumo} />
        </PainelPix>
        <PainelPix titulo="Aprovações" acao={acao(CircleCheckBig, 'Ir para aprovações')}>
          <p className="text-body text-content-secondary">
            Você tem {pix.aprovacoes} transações aguardando sua aprovação.
          </p>
        </PainelPix>
        <PainelPix
          titulo="Limites disponíveis"
          apoio={inicio.periodo}
          acao={acao(SlidersVertical, 'Gerir limites da conta')}
        >
          <Valores itens={pix.limites} />
        </PainelPix>
      </div>
    </div>
  )
}
