import { ArrowRight, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@ib/ui/actions/Button'
import { RadioGroup } from '@ib/ui/controls/RadioGroup'
import { TextField } from '@ib/ui/fields/TextField'
import { Modal } from '@ib/ui/overlays/Modal'
import type { PixChave } from '@ib/contratos/pix'
import type { DemoAccount } from '@/servicos'
import { CHAVE_LABEL, maskCelular, type ChaveTipo } from '../lib/chave'
import {
  type TipoCadastro,
  TIPOS_CADASTRO,
  TIPOS_PORTABILIDADE,
  gerarChaveAleatoria,
  validarNovaChave,
} from './regras'

export type NovaChaveModo = 'cadastro' | 'portabilidade'

const DICA: Partial<Record<ChaveTipo, string>> = {
  email: 'Use um e-mail da empresa, como financeiro@empresa.com.br.',
  celular: 'DDD e número, como (11) 91234-5678.',
}

const TEXTO = {
  cadastro: {
    title: 'Cadastrar chave Pix',
    description: 'Escolha o tipo de chave. Depois você confirma com senha eletrônica e token.',
    pergunta: 'Tipo de chave',
  },
  portabilidade: {
    title: 'Trazer chave de outro banco',
    description:
      'Peça a portabilidade de uma chave que hoje está em outro banco. O outro banco tem até 7 dias para liberar; até lá, a chave aparece como "Portabilidade em andamento".',
    pergunta: 'Tipo da chave no outro banco',
  },
}

/**
 * Janela para cadastrar uma chave nova (H6.6-b) ou pedir a portabilidade de uma chave de
 * outro banco (H6.6-d). Valida as regras de tela; quem chama confirma com senha e token.
 */
export function NovaChaveModal({
  modo,
  open,
  onOpenChange,
  account,
  chaves,
  onContinue,
}: {
  modo: NovaChaveModo
  open: boolean
  onOpenChange: (open: boolean) => void
  account: DemoAccount
  chaves: PixChave[]
  /** Chave validada (com máscara), pronta para confirmar. */
  onContinue: (input: { tipo: TipoCadastro; valor: string }) => void
}) {
  const tipos = modo === 'cadastro' ? TIPOS_CADASTRO : TIPOS_PORTABILIDADE
  const [tipo, setTipo] = useState<TipoCadastro>('email')
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState<string>()
  const t = TEXTO[modo]

  const mudarTipo = (novo: string) => {
    const opcao = tipos.find((t) => t === novo)
    if (!opcao) return
    setTipo(opcao)
    setValor('')
    setErro(undefined)
  }

  const valorDoTipo = () => {
    if (tipo === 'cnpj') return account.cnpj
    if (tipo === 'aleatoria') return gerarChaveAleatoria()
    return valor
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const r = validarNovaChave(chaves, account, tipo, valorDoTipo())
    if (!r.ok) {
      setErro(r.erro)
      return
    }
    setErro(undefined)
    onContinue({ tipo, valor: r.valor })
  }

  /** Cancelar, X ou Esc: desiste e limpa. (Fechar para pedir a senha mantém o que foi digitado.) */
  const fechar = () => {
    setErro(undefined)
    setValor('')
    onOpenChange(false)
  }

  const formId = `form-nova-chave-${modo}`
  return (
    <Modal
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(true) : fechar())}
      title={t.title}
      description={t.description}
      size="md"
      footer={
        <>
          <Button variant="secondary" icon={X} onClick={fechar}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} variant="primary" iconEnd={ArrowRight}>
            Continuar
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={enviar} className="flex flex-col gap-6">
        <RadioGroup
          label={t.pergunta}
          value={tipo}
          onValueChange={mudarTipo}
          options={tipos.map((v) => ({
            value: v,
            label: CHAVE_LABEL[v],
            description:
              v === 'cnpj'
                ? `O CNPJ da empresa: ${account.cnpj}`
                : v === 'aleatoria'
                  ? 'Um código gerado pelo banco, sem expor dados da empresa.'
                  : undefined,
          }))}
        />
        {tipo === 'email' || tipo === 'celular' ? (
          <TextField
            label={tipo === 'email' ? 'Endereço de e-mail' : 'Número de celular'}
            type={tipo === 'email' ? 'email' : 'tel'}
            inputMode={tipo === 'email' ? 'email' : 'numeric'}
            autoComplete="off"
            maxLength={tipo === 'email' ? 77 : undefined}
            hint={DICA[tipo]}
            error={erro}
            value={valor}
            onChange={(e) => {
              setValor(tipo === 'celular' ? maskCelular(e.target.value) : e.target.value)
              setErro(undefined)
            }}
          />
        ) : (
          erro && (
            <p role="alert" className="text-detail text-danger">
              {erro}
            </p>
          )
        )}
      </form>
    </Modal>
  )
}
