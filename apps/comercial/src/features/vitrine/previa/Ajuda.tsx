import { useState } from 'react'
import { ThumbsUp, ThumbsDown, Phone } from 'lucide-react'
import { Button } from '@ib/ui/actions/Button'
import { Accordion } from '@ib/ui/controls/Accordion'
import { SearchField } from '@ib/ui/fields/SearchField'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { duvidas, atendimento } from './dados'

export function Ajuda() {
  const [busca, buscar] = useState('')
  const filtro = busca.trim().toLocaleLowerCase('pt-BR')
  const grupos = duvidas
    .map(({ grupo, itens }) => ({
      grupo,
      itens: itens.filter((par) => par.join(' ').toLocaleLowerCase('pt-BR').includes(filtro)),
    }))
    .filter((g) => g.itens.length)
  return (
    <>
      <SearchField
        label="Buscar na Ajuda"
        placeholder="Busque por Pix, boleto, cartão, senha..."
        value={busca}
        onValueChange={buscar}
        className="h-16 max-w-3xl text-subtitle"
      />
      {!grupos.length && (
        <EmptyState kind="sem-resultado" title="Nenhuma pergunta encontrada">
          Tente outra palavra.
        </EmptyState>
      )}
      {grupos.map(({ grupo, itens }) => (
        <section key={grupo} className="rounded-lg bg-surface p-6 shadow-card">
          <h2 className="mb-2 text-subtitle font-bold">{grupo}</h2>
          <Accordion
            key={filtro}
            type="multiple"
            defaultValue={filtro ? itens.map(([titulo]) => titulo) : []}
            sections={itens.map(([title, resposta]) => ({
              title,
              value: title,
              content: (
                <>
                  <p className="text-body text-content-secondary">{resposta}</p>
                  <div className="mt-4 flex items-center gap-3 text-detail">
                    Esta resposta ajudou?
                    <Button variant="secondary" size="sm" icon={ThumbsUp} aria-pressed={false}>
                      Ajudou
                    </Button>
                    <Button variant="secondary" size="sm" icon={ThumbsDown} aria-pressed={false}>
                      Não ajudou
                    </Button>
                  </div>
                </>
              ),
            }))}
          />
        </section>
      ))}
      <section className="rounded-lg bg-surface p-6 shadow-card">
        <h2 className="mb-2 text-subtitle font-bold">Atendimento</h2>
        <p className="flex items-center gap-2">
          <Phone aria-hidden className="size-4" />
          {atendimento}
        </p>
      </section>
    </>
  )
}
