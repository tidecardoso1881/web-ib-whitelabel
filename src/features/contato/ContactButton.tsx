import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/actions/Button'

/**
 * Botão "Quero o meu banco", fixo no canto de baixo à direita. Fica acima do rodapé do
 * portal e abaixo dos painéis e janelas (que usam z-40 e z-50).
 */
export function ContactButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="fixed right-6 bottom-16 z-30">
      <Button variant="primary" icon={MessageCircle} onClick={onClick} aria-haspopup="dialog">
        Quero o meu banco
      </Button>
    </div>
  )
}
