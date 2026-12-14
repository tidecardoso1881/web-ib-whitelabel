// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import { describe, expect, it } from 'vitest'
import { BrandProvider } from './BrandProvider'

describe('BrandProvider', () => {
  it('aplica a marca e o tema antes dos efeitos de layout das telas', () => {
    // Telas como as abas e os diálogos do Radix leem o estilo no próprio efeito de layout. Se a
    // marca ainda não estivesse na página, os textos com `transition-colors` animariam do padrão
    // para o tema logo ao abrir (texto claro sobre fundo claro por ~130 ms; o axe pega isso).
    document.getElementById('ib-brand')?.remove()
    delete document.documentElement.dataset.theme
    const vistoPelaTela: { estilo: boolean; tema: string | undefined }[] = []
    function Tela() {
      useLayoutEffect(() => {
        vistoPelaTela.push({
          estilo: document.getElementById('ib-brand') !== null,
          tema: document.documentElement.dataset.theme,
        })
      }, [])
      return null
    }
    render(
      <BrandProvider persist={false}>
        <Tela />
      </BrandProvider>,
    )
    expect(vistoPelaTela).toEqual([{ estilo: true, tema: expect.stringMatching(/^(light|dark)$/) }])
  })
})
