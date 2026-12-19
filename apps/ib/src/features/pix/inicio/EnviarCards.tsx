import { Building2, Copy, KeyRound, QrCode, SendHorizontal, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ShortcutTileDaRota } from '@ib/ui/actions/ShortcutTile'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { SearchField } from '@ib/ui/fields/SearchField'
import type { PixContato, PixDados } from '@ib/contratos/pix'
import { PixCard, pixLinkButton } from '../components/PixCard'
import { PixChaveLinha } from '../components/PixChave'
import { chaveResumo } from '../lib/chave'
import { pagarPath, PIX_FEATURES } from '../routes'

const COMO_ENVIAR = [
  { label: 'Pagar com copia e cola', icon: Copy, to: pagarPath({ modo: 'copia-e-cola' }) },
  { label: 'Pagar com QR Code', icon: QrCode, to: PIX_FEATURES['ler-qr'].path },
  { label: 'Enviar com agência e conta', icon: Building2, to: pagarPath({ modo: 'agencia' }) },
  { label: 'Enviar com chave Pix', icon: KeyRound, to: pagarPath({ modo: 'chave' }) },
]

const comoChega = (c: PixContato) =>
  c.chave
    ? chaveResumo(c.chave.tipo, c.chave.valor)
    : c.bancario
      ? `Ag. e conta | ${c.bancario.banco} | ${c.bancario.agencia} | ${c.bancario.conta}`
      : '—'

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Enviar: busca de favorecido e os quatro jeitos de enviar (Figma "Enviar"). */
export function EnviarCard({ dados }: { dados: PixDados }) {
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')
  const achados = useMemo(() => {
    const q = norm(busca.trim())
    if (q.length < 2) return []
    const digits = q.replace(/\D/g, '')
    return dados.contatos
      .filter(
        (c) =>
          norm(c.nome).includes(q) ||
          (digits.length >= 2 && c.documento.replace(/\D/g, '').includes(digits)),
      )
      .slice(0, 5)
  }, [busca, dados.contatos])

  return (
    <PixCard title="Enviar" description="Busque um favorecido cadastrado ou escolha como enviar.">
      <div className="flex flex-col gap-2">
        <SearchField
          label="Buscar favorecido por nome ou documento"
          placeholder="Nome ou CPF/CNPJ do favorecido"
          value={busca}
          onValueChange={setBusca}
          className="max-w-md"
        />
        {busca.trim().length >= 2 && (
          <div role="status" className="text-detail text-content-secondary">
            {achados.length === 0 ? (
              'Nenhum favorecido encontrado. Envie pela chave Pix.'
            ) : (
              <ul aria-label="Favorecidos encontrados" className="flex flex-col gap-1">
                {achados.map((c) => (
                  <li key={c.id}>
                    <Link
                      to={pagarPath({ contato: c.id })}
                      className="flex flex-wrap items-baseline gap-x-3 rounded-md px-3 py-2 text-body text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
                    >
                      <span>{c.nome}</span>
                      <span className="text-detail text-content-secondary">{comoChega(c)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <ul
        className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4"
        aria-label="Como enviar"
      >
        {COMO_ENVIAR.map((a) => (
          <li key={a.label}>
            <ShortcutTileDaRota
              to={a.to}
              shape="wide"
              tone="raised"
              icon={a.icon}
              onClick={() => navigate(a.to)}
              className="w-full"
            >
              {a.label}
            </ShortcutTileDaRota>
          </li>
        ))}
      </ul>
    </PixCard>
  )
}

/** Minhas chaves: as chaves ativas, com copiar, e o caminho para gerir. */
export function MinhasChavesCard({ dados }: { dados: PixDados }) {
  const ativas = dados.chaves.filter((c) => c.status === 'ativa')
  return (
    <PixCard
      title="Minhas chaves"
      description="Crie, exclua ou traga chaves de outro banco na gestão de chaves."
      actions={
        <Link to={PIX_FEATURES.chaves.path} className={pixLinkButton}>
          <SlidersHorizontal aria-hidden className="size-4" />
          Gerir chaves Pix
        </Link>
      }
    >
      {ativas.length === 0 ? (
        <EmptyState size="compact" title="Você ainda não tem chave Pix">
          Cadastre uma chave para receber Pix.
        </EmptyState>
      ) : (
        <ul className="flex flex-col divide-y divide-line-subtle">
          {ativas.map((c) => (
            <li key={c.id} className="py-2">
              <PixChaveLinha tipo={c.tipo} valor={c.valor} />
            </li>
          ))}
        </ul>
      )}
    </PixCard>
  )
}

/** Contatos recorrentes: os 10 para quem a empresa mais enviou Pix. */
export function ContatosCard({ dados }: { dados: PixDados }) {
  const lista = [...dados.contatos].sort((a, b) => b.envios - a.envios).slice(0, 10)
  return (
    <PixCard
      title="Contatos recorrentes"
      description={`Os ${lista.length} contatos para quem você mais enviou Pix.`}
    >
      {lista.length === 0 ? (
        <EmptyState size="compact" title="Nenhum contato ainda">
          Quem receber seus Pix aparece aqui.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-detail">
            <thead className="text-detail text-content-secondary">
              <tr className="border-b border-line-subtle">
                <th scope="col" className="py-2 pr-4 font-normal">
                  Contato
                </th>
                <th scope="col" className="py-2 pr-4 font-normal">
                  Chave Pix
                </th>
                <th scope="col" className="w-12 py-2">
                  <span className="sr-only">Enviar</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {lista.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 pr-4 text-content">{c.nome}</td>
                  <td className="py-2 pr-4 text-content-secondary">{comoChega(c)}</td>
                  <td className="py-2">
                    <Link
                      to={pagarPath({ contato: c.id })}
                      aria-label={`Enviar Pix para ${c.nome}`}
                      className="flex size-9 items-center justify-center rounded-md text-brand-primary hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
                    >
                      <SendHorizontal aria-hidden className="size-5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PixCard>
  )
}
