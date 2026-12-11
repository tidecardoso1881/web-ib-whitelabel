import { describe, expect, it } from 'vitest'
// @ts-expect-error script em JavaScript puro, sem tipos
import { checkSource } from './check-tokens.mjs'

const ids = (src: string) => checkSource(src).map((p: { rule: string }) => p.rule)

describe('check-tokens', () => {
  it.each([
    ['<div style={{ color: "#3CC8C1" }} />', 'cor-hex'],
    ['const c = "#fff"', 'cor-hex'],
    ['background: rgb(0 0 0 / 50%);', 'funcao-de-cor'],
    ['color: oklch(0.7 0.1 200);', 'funcao-de-cor'],
    ['<p className="bg-[#123456]" />', 'valor-livre'],
    ['<p className="text-[13px]" />', 'valor-livre'],
  ])('barra %s', (src, rule) => {
    expect(ids(src)).toContain(rule)
  })

  it.each([
    '<p className="bg-surface text-brand-primary h-control-md" />',
    '<div style={{ background: "var(--ib-bg-app)" }} />',
    '<div className="w-[55%] grid-cols-[22rem_1fr]" />',
    '<a href="#marca">ir</a>',
    '<a href="#add">Adicionar</a>',
    'const x = "#fff" // tokens-ignore',
    '&#123;',
  ])('permite %s', (src) => {
    expect(checkSource(src)).toEqual([])
  })
})
