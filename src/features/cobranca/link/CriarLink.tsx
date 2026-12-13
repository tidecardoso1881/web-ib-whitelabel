import { parseISO } from 'date-fns'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/actions/Button'
import { Checkbox } from '@/components/controls/Checkbox'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from '@/components/data/DateField'
import { Alert } from '@/components/feedback/Alert'
import { TextField } from '@/components/fields/TextField'
import { Modal } from '@/components/overlays/Modal'
import { dataIso } from '@/features/cobranca/comum/regrasBoleto'
import { maskValor, parseValor } from '@/features/pix/pagar/pagar'
import { servicos } from '@/servicos'
import {
  novoLinkPagamentoSchema,
  type LinkPagamento,
  type MeioPagamentoLink,
} from '@/servicos/contratos/linksPagamento'
import { useMutacao } from '@/servicos/react'
import { DadosLink } from './DadosLink'
import { hojeEmSaoPaulo, rotulosMeios } from './formatarLinks'

interface CriarLinkProps {
  conta: string
  onFechar: () => void
}

const tiposValor = [
  { value: 'fixo', label: 'Valor fixo' },
  { value: 'aberto', label: 'Valor aberto' },
]

const meiosDisponiveis: MeioPagamentoLink[] = ['boleto', 'pix', 'cartao']

const mensagens = {
  descricao: 'Informe a descrição do link.',
  valor: 'Informe um valor de R$ 0,01 a R$ 99.999.999,99.',
  validade: 'Informe uma data a partir de hoje.',
  meios: 'Selecione pelo menos um meio de pagamento.',
}

type Campo = keyof typeof mensagens

export function CriarLink({ conta, onFechar }: CriarLinkProps) {
  const idErroMeios = useId()
  const form = useRef<HTMLFormElement>(null)
  const ultimaSolicitacao = useRef<{ dados: string; id: string }>(undefined)
  const [descricao, setDescricao] = useState('')
  const [tipoValor, setTipoValor] = useState('fixo')
  const [valor, setValor] = useState('')
  const [validade, setValidade] = useState<Date>()
  const [meios, setMeios] = useState<MeioPagamentoLink[]>([])
  const [erros, setErros] = useState<Partial<Record<Campo, string>>>()
  const [criado, setCriado] = useState<LinkPagamento>()
  const envio = useMutacao(servicos.linksPagamento.criar)
  const hoje = hojeEmSaoPaulo()

  useEffect(() => {
    if (erros) {
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"], [data-erro] [role="checkbox"]')
        ?.focus()
    }
  }, [erros])

  async function criar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (envio.executando) return
    const data = validade ? dataIso(validade) : ''
    const validado = novoLinkPagamentoSchema.safeParse({
      descricao,
      valor: tipoValor === 'fixo' ? parseValor(valor) : undefined,
      validade: data,
      meios,
    })
    if (!validado.success || data < hoje) {
      const invalidos = new Set(validado.error?.issues.map((item) => item.path[0]))
      if (data < hoje) invalidos.add('validade')
      setErros({
        descricao: invalidos.has('descricao') ? mensagens.descricao : undefined,
        valor: invalidos.has('valor') ? mensagens.valor : undefined,
        validade: invalidos.has('validade') ? mensagens.validade : undefined,
        meios: invalidos.has('meios') ? mensagens.meios : undefined,
      })
      return
    }

    setErros(undefined)
    const dados = JSON.stringify(validado.data)
    const anterior = ultimaSolicitacao.current
    const solicitacaoId = anterior?.dados === dados ? anterior.id : crypto.randomUUID()
    ultimaSolicitacao.current = { dados, id: solicitacaoId }
    try {
      setCriado(await envio.executar({ conta, solicitacaoId, dados: validado.data }))
    } catch {
      // A mutação mantém a falha visível no formulário.
    }
  }

  return (
    <Modal
      open
      title={criado ? 'Link criado' : 'Novo link de pagamento'}
      onOpenChange={(open) => {
        if (!open && !envio.executando) onFechar()
      }}
      size="md"
      closable={!envio.executando}
    >
      {criado ? (
        <DadosLink link={criado} focarAoMontar />
      ) : (
        <form ref={form} className="flex flex-col gap-5" noValidate onSubmit={(e) => void criar(e)}>
          <TextField
            label="Descrição"
            maxLength={180}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            error={erros?.descricao}
            disabled={envio.executando}
            required
          />
          <RadioGroup
            label="Tipo de valor"
            options={tiposValor}
            orientation="horizontal"
            value={tipoValor}
            onValueChange={setTipoValor}
            disabled={envio.executando}
          />
          {tipoValor === 'fixo' && (
            <TextField
              label="Valor"
              value={valor}
              inputMode="numeric"
              onChange={(e) => setValor(maskValor(e.target.value))}
              error={erros?.valor}
              disabled={envio.executando}
              required
            />
          )}
          <DateField
            label="Validade"
            min={parseISO(hoje)}
            value={validade}
            onChange={setValidade}
            error={erros?.validade}
            disabled={envio.executando}
          />
          <fieldset
            className="flex flex-col gap-2"
            aria-describedby={erros?.meios ? idErroMeios : undefined}
            data-erro={erros?.meios ? '' : undefined}
          >
            <legend className="pb-2 text-subtitle text-content">Meios de pagamento</legend>
            <div className="flex flex-wrap gap-4">
              {meiosDisponiveis.map((meio) => (
                <Checkbox
                  key={meio}
                  label={rotulosMeios[meio]}
                  checked={meios.includes(meio)}
                  onCheckedChange={(marcado) =>
                    setMeios((atuais) =>
                      marcado ? [...atuais, meio] : atuais.filter((item) => item !== meio),
                    )
                  }
                  disabled={envio.executando}
                />
              ))}
            </div>
            {erros?.meios && (
              <p id={idErroMeios} className="text-detail text-danger">
                {erros.meios}
              </p>
            )}
          </fieldset>
          {envio.erro && (
            <Alert tone="erro" title="Não foi possível criar o link">
              {envio.erro.mensagem}
            </Alert>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={onFechar} disabled={envio.executando}>
              Cancelar
            </Button>
            <Button type="submit" loading={envio.executando}>
              Criar link
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
