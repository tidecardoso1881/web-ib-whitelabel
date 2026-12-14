import { useLayoutEffect, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { BrandContext, useBrand } from './BrandContext'
import type { ThemeMode } from './brand/schema'
import { readShareCode } from './brand/share'
import { sinergiaBrand, sinergiaTokens } from './sinergia'

function colorDeclarations(theme: ThemeMode) {
  return Object.entries(sinergiaTokens[theme])
    .map(([name, value]) => `--ib-${name}:${value};`)
    .join('')
}

// Os portais Radix das demonstrações são montados ao lado da raiz do React.
const scope = ':is(.ib-sinergia, body:has(.ib-sinergia) > :not(#root))'
const css = `
  ${scope}{
    ${colorDeclarations('dark')}
    --ib-font-brand:'${sinergiaBrand.fonts.brand}';
    --ib-font-base:var(--ib-font-brand);
    --text-page-title:30px;
    --text-page-title--line-height:35px;
    --text-body:18px;
    --text-body--line-height:21px;
    font-family:var(--ib-font-brand),system-ui,sans-serif;
    color-scheme:dark;
  }
  :root[data-theme='light'] ${scope}{${colorDeclarations('light')}color-scheme:light;}
  ${scope} .text-page-title{
    font-size:var(--text-page-title);
    line-height:var(--text-page-title--line-height);
  }
  ${scope} .text-body{
    font-size:var(--text-body);
    line-height:var(--text-body--line-height);
  }
`

interface SinergiaScopeProps {
  children: ReactNode
  className?: string
}

/** Aplica a identidade do design system à página e aos seus exemplos. */
export function SinergiaScope({ children, className }: SinergiaScopeProps) {
  const visitor = useBrand()

  useLayoutEffect(() => {
    // Links antigos de /tema podiam aplicar uma marca. Remova o código antes da
    // importação feita pelo BrandProvider e preserve as âncoras do catálogo.
    if (!readShareCode(window.location.hash)) return
    const { pathname, search } = window.location
    window.history.replaceState(window.history.state, '', `${pathname}${search}`)
  }, [])

  return (
    <BrandContext.Provider
      value={{ ...visitor, brand: sinergiaBrand, tokens: sinergiaTokens[visitor.theme] }}
    >
      <div className={cn('ib-sinergia isolate text-content', className)}>
        <style>{css}</style>
        {children}
      </div>
    </BrandContext.Provider>
  )
}
