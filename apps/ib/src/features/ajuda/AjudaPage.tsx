import { Clock, Phone, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Accordion } from '@/components/controls/Accordion'
import { SearchField } from '@/components/fields/SearchField'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useToast } from '@/components/feedback/toastContext'
import { EmBreveInterno } from '@/components/layout/AreaLayout'
import { PageHeader } from '@/components/navigation/PageHeader'
import { servicos } from '@/servicos'
import type { AvaliacoesAjuda, PerguntaAjuda, VotoAjuda } from '@/servicos/contratos/ajuda'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import { Destacar, filtrar } from './busca'

const ROTULO: Record<VotoAjuda, string> = { ajudou: 'Ajudou', 'nao-ajudou': 'Não ajudou' }

function Avaliacao({
  id,
  voto,
  enviando,
  onVotar,
}: {
  id: string
  voto?: VotoAjuda
  enviando: boolean
  onVotar: (v: VotoAjuda) => void
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <span id={`ajuda-avaliar-${id}`} className="text-detail text-content-secondary">
        Esta resposta ajudou?
      </span>
      <div role="group" aria-labelledby={`ajuda-avaliar-${id}`} className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={ThumbsUp}
          aria-pressed={voto === 'ajudou'}
          disabled={enviando}
          onClick={() => onVotar('ajudou')}
        >
          Ajudou
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={ThumbsDown}
          aria-pressed={voto === 'nao-ajudou'}
          disabled={enviando}
          onClick={() => onVotar('nao-ajudou')}
        >
          Não ajudou
        </Button>
      </div>
      <p role="status" className="flex flex-wrap gap-x-2 text-detail text-content">
        {voto && (
          <>
            <span className="font-medium">Obrigado pela avaliação</span>
            <span className="text-content-secondary">Você marcou: {ROTULO[voto]}</span>
          </>
        )}
      </p>
    </div>
  )
}

/**
 * Ajuda (H12.9): busca em destaque, perguntas por categoria em sanfona, avaliação de cada
 * resposta e bloco de atendimento. O termo buscado aparece marcado nas respostas.
 */
export function AjudaPage() {
  const usuario = useSession()?.userId ?? ''
  const toast = useToast()
  const [termo, setTermo] = useState('')
  const [abertas, setAbertas] = useState<Record<string, string[]>>({})
  const [locais, setLocais] = useState<AvaliacoesAjuda>({})
  const atendimento = useRef<HTMLElement>(null)

  const central = useConsulta('ajuda', () => servicos.ajuda.central(), [])
  const avaliacoes = useConsulta(
    usuario ? ['ajuda', usuario] : null,
    () => servicos.ajuda.avaliacoes({ usuario }),
    [usuario],
  )
  const avaliar = useMutacao(servicos.ajuda.avaliar)

  const votos: AvaliacoesAjuda = { ...avaliacoes.dados, ...locais }
  const todas = central.dados?.categorias ?? []
  const categorias = filtrar(todas, termo)
  const total = categorias.reduce((n, c) => n + c.perguntas.length, 0)
  const buscando = termo.trim() !== ''

  // Ao buscar, as respostas que combinam abrem sozinhas para o termo aparecer marcado.
  // Calculado na renderização (e não na digitação) para valer também quando a busca é
  // digitada antes de a central terminar de carregar.
  const mudarTermo = (novo: string) => {
    setTermo(novo)
    setAbertas({})
  }
  const abertasDa = (c: (typeof categorias)[number]) =>
    abertas[c.id] ?? (buscando ? c.perguntas.map((p) => p.id) : [])

  const votar = async (pergunta: PerguntaAjuda, voto: VotoAjuda) => {
    try {
      const novas = await avaliar.executar({ usuario, pergunta: pergunta.id, voto })
      setLocais(novas)
    } catch {
      toast({
        title: 'Não foi possível enviar a avaliação',
        description: 'Tente de novo em instantes.',
        tone: 'erro',
      })
    }
  }

  const irParaAtendimento = () => {
    atendimento.current?.focus()
    atendimento.current?.scrollIntoView?.({ block: 'start' })
  }

  return (
    <>
      <PageHeader
        title="Ajuda"
        subtitle="Encontre respostas ou fale com a gente."
        crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Ajuda' }]}
        helpTo={null}
      />
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <SearchField
            label="Buscar na Ajuda"
            placeholder="Busque por Pix, boleto, cartão, senha..."
            value={termo}
            onValueChange={mudarTermo}
            className="h-16 max-w-3xl text-subtitle"
          />
          <p aria-live="polite" className="min-h-5 text-detail text-content-secondary">
            {buscando && central.dados
              ? total === 0
                ? '0 perguntas encontradas'
                : `${total} ${total === 1 ? 'pergunta encontrada' : 'perguntas encontradas'}`
              : ''}
          </p>
        </div>

        <ConsultaEstado
          carregando={central.carregando}
          erro={central.erro}
          recarregar={central.recarregar}
        >
          {categorias.length === 0 ? (
            <EmptyState
              kind="sem-resultado"
              title="Nenhuma pergunta encontrada"
              className="rounded-lg bg-surface shadow-card"
              action={
                <Button variant="secondary" onClick={irParaAtendimento}>
                  Falar com o atendimento
                </Button>
              }
            >
              Tente outra palavra ou fale com o atendimento.
            </EmptyState>
          ) : (
            <div className="flex flex-col gap-6">
              {categorias.map((c) => (
                <section
                  key={c.id}
                  aria-labelledby={`ajuda-cat-${c.id}`}
                  className="rounded-lg bg-surface p-6 shadow-card"
                >
                  <h2
                    id={`ajuda-cat-${c.id}`}
                    className="mb-2 text-subtitle font-bold text-content"
                  >
                    {c.nome}
                  </h2>
                  <Accordion
                    type="multiple"
                    value={abertasDa(c)}
                    onValueChange={(v) => setAbertas((a) => ({ ...a, [c.id]: v }))}
                    sections={c.perguntas.map((p) => ({
                      value: p.id,
                      title: p.pergunta,
                      content: (
                        <>
                          <p className="text-body text-content-secondary">
                            <Destacar texto={p.resposta} termo={termo} />
                          </p>
                          <Avaliacao
                            id={p.id}
                            voto={votos[p.id]}
                            enviando={avaliar.executando}
                            onVotar={(v) => void votar(p, v)}
                          />
                        </>
                      ),
                    }))}
                  />
                </section>
              ))}
            </div>
          )}
        </ConsultaEstado>

        <section
          id="atendimento"
          ref={atendimento}
          tabIndex={-1}
          aria-labelledby="ajuda-atendimento"
          className="flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-card outline-none focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          <h2 id="ajuda-atendimento" className="text-subtitle font-bold text-content">
            Atendimento
          </h2>
          {central.dados && (
            <>
              <ul aria-label="Telefones" className="flex flex-col gap-2">
                {central.dados.atendimento.telefones.map((t) => (
                  <li key={t.rotulo} className="flex flex-wrap items-center gap-2 text-body">
                    <Phone aria-hidden className="size-4 text-brand-primary" />
                    <span className="text-content-secondary">{t.rotulo}:</span>
                    <span className="font-medium text-content">{t.numero}</span>
                  </li>
                ))}
              </ul>
              <p className="flex items-center gap-2 text-body text-content-secondary">
                <Clock aria-hidden className="size-4 text-brand-primary" />
                {central.dados.atendimento.horario}
              </p>
            </>
          )}
          <EmBreveInterno feature="Chat com o atendimento" />
        </section>
      </div>
    </>
  )
}
