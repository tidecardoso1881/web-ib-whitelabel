import { Link } from 'react-router'
import { AppBackground } from '@/components/brand/AppBackground'
import { BrandLogo } from '@/components/brand/BrandLogo'

/** Tela provisória para o que ainda não foi construído nesta demonstração. */
export function ComingSoonPage({ title, text }: { title: string; text: string }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center font-base">
      <AppBackground />
      <div className="flex max-w-md flex-col items-center gap-5">
        <BrandLogo className="h-14 max-w-48 object-contain" />
        <h1 className="text-title text-content">{title}</h1>
        <p className="text-body text-content-secondary">{text}</p>
        <Link
          to="/montar"
          className="inline-flex h-control-md items-center rounded-md border border-brand-primary px-5 text-button text-content"
        >
          Voltar ao editor
        </Link>
      </div>
    </main>
  )
}
