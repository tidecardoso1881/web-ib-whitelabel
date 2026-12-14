import { Check, Delete, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Modal } from '@/components/overlays/Modal'
import { cn } from '@/lib/cn'
import { shufflePairs, type KeyPair } from './keyPairs'

export type { KeyPair }

const ORDERED: KeyPair[] = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [8, 9],
]

export interface PasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Recebe as teclas tocadas, em ordem. Quem confere a senha é o servidor, nunca a tela. */
  onConfirm: (keys: KeyPair[]) => void
  /** Quantos dígitos tem a senha (padrão 6). */
  length?: number
  title?: string
  description?: string
  /** false mostra as teclas em ordem (0 ou 1, 2 ou 3…), como no Figma. Padrão: embaralhadas. */
  shuffle?: boolean
  /** Mensagem de erro, ex.: "Senha incorreta. Restam 2 tentativas." */
  error?: string
}

/**
 * Senha eletrônica com teclado virtual (Figma "Modal - Senha"). Cada tecla vale por dois
 * números e a ordem muda a cada abertura; assim, nem quem olha a tela nem um programa que
 * grava o teclado descobre a senha. O que foi digitado aparece só como pontos.
 */
export function PasswordDialog({ open, onOpenChange, ...rest }: PasswordDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={rest.title ?? 'Senha eletrônica'}
      description={rest.description ?? 'Digite aqui a sua senha eletrônica'}
      closable={false}
    >
      {/* O conteúdo só existe com a janela aberta: cada abertura começa vazia e embaralhada. */}
      {open && <PasswordPad {...rest} onCancel={() => onOpenChange(false)} />}
    </Modal>
  )
}

function PasswordPad({
  onConfirm,
  onCancel,
  length = 6,
  shuffle = true,
  error,
}: Omit<PasswordDialogProps, 'open' | 'onOpenChange' | 'title' | 'description'> & {
  onCancel: () => void
}) {
  const [pairs] = useState(() => (shuffle ? shufflePairs() : ORDERED))
  const [keys, setKeys] = useState<KeyPair[]>([])
  const full = keys.length >= length

  const press = (pair: KeyPair) => {
    if (!full) setKeys((k) => [...k, pair])
  }
  const erase = () => setKeys((k) => k.slice(0, -1))

  return (
    <div
      className="flex flex-col gap-6"
      onKeyDown={(e) => {
        if (e.key === 'Backspace') {
          e.preventDefault()
          erase()
        }
      }}
    >
      <div>
        <div
          aria-hidden
          className={cn(
            'flex h-12 items-end justify-center gap-2 border-b pb-3',
            error ? 'border-danger' : 'border-content',
          )}
        >
          {Array.from({ length }, (_, i) => (
            <span
              key={i}
              className={cn(
                'flex w-5 justify-center',
                i < keys.length ? 'text-title leading-none' : 'border-b-2 border-content-secondary',
              )}
            >
              {i < keys.length ? '•' : ''}
            </span>
          ))}
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {keys.length} de {length} dígitos
        </p>
        {error && (
          <p role="alert" className="mt-2 text-detail text-danger">
            {error}
          </p>
        )}
      </div>

      <div role="group" aria-label="Teclado virtual" className="grid grid-cols-3 gap-4">
        {pairs.map((pair) => (
          <button
            key={pair.join('-')}
            type="button"
            onClick={() => press(pair)}
            disabled={full}
            className={keyClass}
          >
            {pair[0]} ou {pair[1]}
          </button>
        ))}
        <button
          type="button"
          onClick={erase}
          disabled={keys.length === 0}
          aria-label="Apagar o último dígito"
          className={keyClass}
        >
          <Delete aria-hidden className="size-6" />
        </button>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="secondary" icon={X} onClick={onCancel}>
          Cancelar
        </Button>
        <Button icon={Check} disabled={!full} onClick={() => onConfirm(keys)}>
          Confirmar
        </Button>
      </div>
    </div>
  )
}

const keyClass =
  'flex h-14 items-center justify-center rounded-lg border border-content text-subtitle font-bold text-content tabular-nums enabled:hover:border-brand-primary enabled:hover:text-brand-primary enabled:active:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:opacity-50'
