import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Checkbox } from '@/components/controls/Checkbox'
import { Alert } from '@/components/feedback/Alert'
import { TextField } from '@/components/fields/TextField'
import { errosDoLead, leadSchema, limites, mascararTelefone, type CampoComErro } from './leadSchema'
import { demoSender, type LeadSender } from './leadSender'

export const TEXTO_CONSENTIMENTO = 'Aceito ser contatado pela equipe sobre esta demonstração.'

type Erros = Partial<Record<CampoComErro, string>>

/** Formulário "Quero o meu banco" (H13.2): valida, leva o foco ao erro e envia. */
export function ContactForm({
  linkMarca,
  sender = demoSender,
  onEnviado,
}: {
  /** Link da marca montada pelo visitante; sem ele, o aviso "vai junto" não aparece. */
  linkMarca?: string
  sender?: LeadSender
  onEnviado: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [valores, setValores] = useState({
    nome: '',
    empresa: '',
    cargo: '',
    email: '',
    telefone: '',
    mensagem: '',
    consentimento: false,
  })
  const [erros, setErros] = useState<Erros>({})
  const [falhou, setFalhou] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const mudar = (campo: keyof typeof valores, valor: string | boolean) => {
    setValores((v) => ({ ...v, [campo]: valor }))
    if (campo in erros) setErros((e) => ({ ...e, [campo]: undefined }))
  }

  function focarPrimeiroErro() {
    // Espera o React pintar os erros; depois o primeiro campo inválido (na ordem da tela) recebe o foco.
    requestAnimationFrame(() => {
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"], [data-erro-consentimento] button')
        ?.focus()
    })
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando) return
    const entrada = { ...valores, linkMarca }
    const encontrados = errosDoLead(entrada)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) {
      focarPrimeiroErro()
      return
    }
    // Campo-isca: gente não vê nem preenche; só robô. Finge que deu certo e não envia nada.
    const isca = new FormData(evento.currentTarget).get('site')
    if (typeof isca === 'string' && isca !== '') {
      onEnviado()
      return
    }
    setFalhou(false)
    setEnviando(true)
    try {
      await sender.send(leadSchema.parse({ ...entrada, consentimento: true }))
      onEnviado()
    } catch {
      setFalhou(true)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-5 pt-2">
      {falhou && (
        <Alert tone="erro" title="Não conseguimos enviar o seu pedido">
          Seus dados continuam aqui. Confira a conexão e tente de novo.
        </Alert>
      )}
      <TextField
        label="Nome"
        name="nome"
        autoComplete="name"
        maxLength={limites.nome}
        value={valores.nome}
        onChange={(e) => mudar('nome', e.target.value)}
        error={erros.nome}
        required
      />
      <TextField
        label="Empresa"
        name="empresa"
        autoComplete="organization"
        maxLength={limites.empresa}
        value={valores.empresa}
        onChange={(e) => mudar('empresa', e.target.value)}
        error={erros.empresa}
        required
      />
      <TextField
        label="Cargo (opcional)"
        name="cargo"
        autoComplete="organization-title"
        maxLength={limites.cargo}
        value={valores.cargo}
        onChange={(e) => mudar('cargo', e.target.value)}
      />
      <TextField
        label="E-mail"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        maxLength={limites.email}
        value={valores.email}
        onChange={(e) => mudar('email', e.target.value)}
        error={erros.email}
        required
      />
      <TextField
        label="Telefone (opcional)"
        name="telefone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="(11) 91234-5678"
        value={valores.telefone}
        onChange={(e) => mudar('telefone', mascararTelefone(e.target.value))}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="contato-mensagem" className="text-subtitle text-content-secondary">
          Mensagem (opcional)
        </label>
        <textarea
          id="contato-mensagem"
          name="mensagem"
          rows={3}
          maxLength={limites.mensagem}
          value={valores.mensagem}
          onChange={(e) => mudar('mensagem', e.target.value)}
          className="resize-none rounded-md border border-line-subtle bg-transparent px-3 py-2 text-input text-content outline-none placeholder:text-content-muted focus-visible:outline-2 focus-visible:outline-line-focus"
        />
      </div>
      {linkMarca && (
        <p className="text-detail text-content-secondary">
          O link do seu banco vai junto com o pedido.
        </p>
      )}
      <div
        data-erro-consentimento={erros.consentimento ? '' : undefined}
        className="flex flex-col gap-1.5"
      >
        <Checkbox
          label={TEXTO_CONSENTIMENTO}
          checked={valores.consentimento}
          onCheckedChange={(c) => mudar('consentimento', c)}
        />
        {erros.consentimento && (
          <p role="alert" className="text-detail text-danger">
            {erros.consentimento}
          </p>
        )}
      </div>
      {/* Isca contra robôs: fora da tela, fora do teclado e escondida do leitor de tela. */}
      <div aria-hidden className="absolute -left-2499 h-0 w-0 overflow-hidden">
        <label>
          Não preencha este campo
          <input type="text" name="site" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="sticky bottom-0 -mx-8 border-t border-line-subtle bg-app px-8 py-4 sm:-mx-12 sm:px-12">
        <Button type="submit" variant="primary" loading={enviando} loadingText="Enviando...">
          {falhou ? 'Tentar de novo' : 'Enviar'}
        </Button>
      </div>
    </form>
  )
}
