import type { MouseEvent, SyntheticEvent } from 'react'
import { ArrowDownLeft, ArrowRightLeft } from 'lucide-react'
import { ShortcutTile } from '@ib/ui/actions/ShortcutTile'
import { PageHeader } from '@ib/ui/navigation/PageHeader'
import { useToast } from '@ib/ui/feedback/toastContext'
import { OfertasCredito } from '@ib/ui/data/OfertasCredito'
import { credito } from './dados'
import { Inicio } from './inicio/Inicio'
import { Pix } from './pix/Pix'
import { Receber } from './pix/Receber'
import { Transferencias } from './transferencias/Transferencias'
import { Ted } from './transferencias/Ted'
import { Ajuda } from './Ajuda'

import { areas, titulos, subtitulos, type Tela } from './navegacao'

interface ConteudoProps {
  tela: Tela
  abrir: (tela: Tela) => void
}

export function Conteudo({ tela, abrir }: ConteudoProps) {
  const toast = useToast()
  function bloquear(event: SyntheticEvent) {
    event.preventDefault()
    event.stopPropagation()
    toast({ title: 'Na prévia é só para olhar' })
  }
  function acao(event: MouseEvent) {
    if (!(event.target instanceof Element)) return
    const controle = event.target.closest('a[href],button')
    if (!controle) return
    if (controle.closest('form') && controle.matches('[role="combobox"],[role="radio"]')) return
    if (
      tela === 'ajuda' &&
      (controle.hasAttribute('aria-expanded') || controle.closest('[role="search"]'))
    )
      return
    bloquear(event)
  }
  const pai = tela === 'receber' ? 'pix' : tela === 'ted' ? 'transferencias' : null
  const telas = {
    home: <Inicio />,
    pix: <Pix />,
    transferencias: <Transferencias />,
    ted: <Ted />,
    receber: <Receber />,
    credito: <OfertasCredito resumo={credito} />,
    ajuda: <Ajuda />,
  }
  return (
    <div className="flex flex-1 flex-col gap-6">
      {tela !== 'home' && (
        <div
          onClickCapture={(event) => {
            if (!(event.target instanceof Element)) return
            const link = event.target.closest('a')
            if (!link) return
            event.preventDefault()
            event.stopPropagation()
            const destino = link.hash.slice(1)
            const area = areas.find((id) => id === destino)
            if (area) abrir(area)
          }}
          onAuxClickCapture={bloquear}
        >
          <PageHeader
            title={titulos[tela]}
            subtitle={subtitulos[tela]}
            helpTo={tela === 'ajuda' ? null : '#ajuda'}
            crumbs={[
              { label: 'Início', to: '#home' },
              ...(pai ? [{ label: titulos[pai], to: '#' + pai }] : []),
              { label: titulos[tela] },
            ]}
          />
        </div>
      )}
      {tela === 'pix' && (
        <nav aria-label="Atalhos do Pix">
          <ShortcutTile
            shape="wide"
            className="h-26 w-36"
            icon={ArrowDownLeft}
            onClick={() => abrir('receber')}
          >
            Receber Pix
          </ShortcutTile>
        </nav>
      )}
      {tela === 'transferencias' && (
        <ul aria-label="Atalhos de transferências e pagamentos">
          <li>
            <ShortcutTile
              shape="wide"
              className="h-26 w-36"
              icon={ArrowRightLeft}
              onClick={() => abrir('ted')}
            >
              TED
            </ShortcutTile>
          </li>
        </ul>
      )}
      <div
        className="flex flex-1 flex-col gap-6"
        onClickCapture={acao}
        onAuxClickCapture={acao}
        onSubmitCapture={bloquear}
      >
        {telas[tela]}
      </div>
    </div>
  )
}
