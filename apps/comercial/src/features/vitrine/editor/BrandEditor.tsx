import { useEffect, useState, type MouseEvent } from 'react'
import { Spinner } from '@ib/ui/ui/Spinner'
import { idDoEditor, salvarMarca } from './marcaCms'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { AppBackground } from '@ib/ui/brand/AppBackground'
import { Toaster } from '@ib/ui/feedback/Toaster'
import { useToast } from '@ib/ui/feedback/toastContext'
import { neutralBrand } from '@ib/ui/theme/brands'
import { BrandPanel } from './BrandPanel'
import { useBrand } from '@ib/ui/theme/BrandContext'
import { CHAVE_SESSAO, lerSessao } from '@ib/contratos/sessao'
import { ContatoLauncher } from '@ib/ui/contato'
import { EditorPreview } from './EditorPreview'
import {
  contagemImagensFaltando,
  imagensFaltando,
  mensagemImagensFaltando,
} from './imagensObrigatorias'

/** Editor "Monte seu banco" (E1): opções à esquerda, pré-visualização ao vivo à direita. */
export function BrandEditor() {
  const { brand, setBrand } = useBrand()
  const loggedIn = Boolean(lerSessao(sessionStorage.getItem(CHAVE_SESSAO))?.accountId)
  // Começa em preto, cinza e branco. Uma marca que o visitante já montou continua.
  // Também troca uma marca neutra antiga, salva quando ela ainda tinha nome.
  const startsNeutral =
    brand.id !== 'personalizada' &&
    (brand.id !== neutralBrand.id || brand.name !== neutralBrand.name)
  useEffect(() => {
    if (startsNeutral) setBrand(neutralBrand)
  }, [startsNeutral, setBrand])

  return (
    <div className="ib-tool min-h-dvh bg-app font-base text-content">
      <Toaster position="top">
        <AppBackground />
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              aria-label="Voltar ao início"
              className="grid size-11 place-items-center rounded-md text-content-secondary hover:bg-surface"
            >
              <ArrowLeft aria-hidden className="size-5" />
            </Link>
          </div>
          <AcoesDeSeguir loggedIn={loggedIn} />
        </header>

        <div className="grid gap-6 px-5 pb-10 sm:px-8 lg:grid-cols-[22rem_1fr]">
          <h1 className="text-page-title text-content lg:col-span-2">Monte seu banco</h1>
          <div className="lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
            <BrandPanel
              showIdentity={false}
              showLogin={false}
              showShare={false}
              resetTo={neutralBrand}
            />
          </div>
          <main className="min-w-0">
            <EditorPreview />
          </main>
        </div>
        <ContatoLauncher />
      </Toaster>
    </div>
  )
}

const seguirClasse =
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus'

/**
 * "Ver meu banco" / "Voltar ao meu banco" e "Ver o login": só levam adiante com as imagens
 * obrigatórias importadas. Sem elas continuam visíveis e focáveis (aria-disabled), não navegam,
 * avisam o que falta e levam ao grupo "Importar logo". A regra é só deste editor: o `/tema` e o
 * acesso direto pela URL não são bloqueados.
 */
function AcoesDeSeguir({ loggedIn }: { loggedIn: boolean }) {
  const { brand } = useBrand()
  const toast = useToast()
  const faltando = imagensFaltando(brand)
  const bloqueado = faltando.length > 0

  const [salvando, setSalvando] = useState(false)
  const simulado = import.meta.env.VITE_SERVICOS === 'simulado'
  const id = simulado ? null : idDoEditor()
  const busca = id ? `?marca=${id}` : ''

  async function seguir(evento: MouseEvent<HTMLAnchorElement>) {
    if (!bloqueado && simulado) return
    evento.preventDefault()
    if (salvando) return
    if (!bloqueado) {
      const destino = evento.currentTarget.pathname
      setSalvando(true)
      try {
        const salvo = await salvarMarca(brand)
        window.location.assign(`${destino}?marca=${salvo}`)
      } catch {
        toast({ title: 'Não foi possível salvar sua marca. Tente de novo.', tone: 'erro' })
      } finally {
        setSalvando(false)
      }
      return
    }
    toast({ title: mensagemImagensFaltando(faltando), tone: 'erro' })
    // Falta algum logo: vai ao grupo "Importar logo". Só falta a imagem do login: vai a "Importar imagem".
    const soFaltaImagem = faltando.every((nome) => nome === 'imagem do login')
    const grupo = document.getElementById(soFaltaImagem ? 'importar-imagem' : 'importar-logo')
    grupo?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
    grupo?.querySelector<HTMLInputElement>('input[type="file"]')?.focus()
  }

  return (
    <div className="flex flex-wrap items-start justify-end gap-3">
      {/* Quem veio do banco (já entrou) volta direto; o login continua a um clique. */}
      {loggedIn && (
        <a
          href={`/entrar${busca}`}
          aria-disabled={bloqueado || salvando || undefined}
          aria-describedby={bloqueado ? 'seguir-ajuda' : undefined}
          onClick={seguir}
          className={`self-center text-button text-content-secondary underline-offset-4 hover:text-content hover:underline ${seguirClasse}`}
        >
          Ver o login
        </a>
      )}
      <div className="flex flex-col items-end gap-1">
        <a
          href={`${loggedIn ? '/banco' : '/entrar'}${busca}`}
          aria-disabled={bloqueado || salvando || undefined}
          aria-busy={salvando}
          aria-describedby={bloqueado ? 'seguir-ajuda' : undefined}
          onClick={seguir}
          className={`inline-flex h-control-md items-center gap-2.5 rounded-md bg-brand-fill px-5 text-button text-on-brand ${seguirClasse}`}
        >
          {salvando ? 'Salvando…' : loggedIn ? 'Voltar ao meu banco' : 'Ver meu banco'}
          {salvando ? <Spinner label={null} /> : <ArrowRight aria-hidden className="size-5" />}
        </a>
        {bloqueado && (
          <p id="seguir-ajuda" className="text-detail text-content-secondary">
            {contagemImagensFaltando(faltando)}
          </p>
        )}
      </div>
    </div>
  )
}
