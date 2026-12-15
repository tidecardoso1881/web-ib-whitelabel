// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { readPix, resetPix } from '@/demo/pix'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { buildBrCode, crc16 } from '../lib/brcode'
import { pixRoutes } from '../PixRoutes'
import {
  amanha,
  consultarChave,
  lerChave,
  lerCodigo,
  maskConta,
  maskValor,
  parseValor,
  validarConta,
  validarAte,
  validarData,
  validarValor,
} from './pagar'

const atlas = demoUser.contas[0]

function App({ start }: { start: string }) {
  const router = createMemoryRouter([{ path: '/banco', children: [pixRoutes] }], {
    initialEntries: [start],
  })
  return (
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  )
}

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount(atlas.id)
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  resetPix(atlas.id)
})

describe('E6 Pix · H6.2 Pagar com Pix (regras)', () => {
  it('H6.2-a reconhece o tipo da chave e devolve sempre o mesmo destinatário', () => {
    expect(lerChave('fulano@exemplo.com.br', [])?.destino).toMatchObject({
      via: 'chave',
      chave: { tipo: 'email' },
    })
    expect(lerChave('123.456.789-09', [])?.documento).toBe('***.456.789-**')
    expect(lerChave('isto não é chave', [])).toBeNull()
    const a = consultarChave('email', 'x@exemplo.com.br')
    expect(consultarChave('email', 'X@exemplo.com.br').nome).toBe(a.nome)
  })

  it('H6.2-a CNPJ diferente que termina igual ao de um contato não vira o contato', () => {
    const contatos = readPix(atlas.id)!.contatos
    expect(lerChave('04.965.432/0001-98', contatos)?.contatoId).toBeUndefined()
    expect(lerChave('98.765.432/0001-98', contatos)?.contatoId).toBe('c1')
  })

  it('H6.2-c código com tamanho de campo inválido é recusado sem travar', () => {
    const ok = buildBrCode({ chave: '12345678000195', nome: 'Loja', cidade: 'Curitiba', valor: 10 })
    const corpo = ok.slice(0, -8) + '99-4' + '6304'
    expect(lerCodigo(corpo + crc16(corpo))).toBeNull()
  })

  it('H6.2-a chave de um contato devolve o próprio contato', () => {
    const contatos = readPix(atlas.id)!.contatos
    const d = lerChave('financeiro@bellavista.exemplo.com.br', contatos)
    expect(d?.nome).toBe('Bella Vista Tecnologia')
    expect(d?.contatoId).toBe('c2')
  })

  it('H6.2-b valida agência, conta, nome e CPF/CNPJ', () => {
    const vazio = validarConta({
      banco: '',
      agencia: '',
      conta: '',
      tipoConta: '',
      nome: '',
      documento: '',
    })
    expect(Object.keys(vazio)).toHaveLength(6)
    expect(maskConta('567890')).toBe('56789-0')
    const ok = validarConta({
      banco: '341',
      agencia: '1234',
      conta: '56789-0',
      tipoConta: 'corrente',
      nome: 'Oficina',
      documento: '123.456.789-09',
    })
    expect(ok).toEqual({})
  })

  it('H6.2-c lê o copia e cola (quem recebe, cidade, valor) e recusa código inválido', () => {
    const payload = buildBrCode({
      chave: '12345678000195',
      nome: 'Loja Exemplo',
      cidade: 'Curitiba',
      valor: 10,
    })
    const d = lerCodigo(payload)
    expect(d?.nome).toBe('Loja Exemplo')
    expect(d?.destino.via === 'codigo' && d.destino.codigo.valor).toBe(10)
    expect(lerCodigo(payload.slice(0, -1) + '0')).toBeNull()
  })

  it('H6.2-d recusa valor zero, acima do saldo e acima do limite (só para agora)', () => {
    expect(maskValor('15000')).toBe('150,00')
    expect(parseValor('1.234,56')).toBe(1234.56)
    const ctx = { saldo: 1000, limite: 500 }
    expect(validarValor(0, { ...ctx, agora: true })).toMatch(/maior que zero/)
    expect(validarValor(1500, { ...ctx, agora: true })).toMatch(/saldo/)
    expect(validarValor(600, { ...ctx, agora: true })).toMatch(/limite/)
    expect(validarValor(600, { ...ctx, agora: false })).toBeUndefined()
  })

  it('H6.2-g recorrência: data final opcional, não antes do primeiro envio', () => {
    const inicio = new Date(2026, 11, 20)
    expect(validarAte(undefined, inicio)).toBeUndefined()
    expect(validarAte(new Date(2026, 11, 19), inicio)).toMatch(/antes do primeiro envio/)
    expect(validarAte(new Date(2027, 5, 20), inicio)).toBeUndefined()
  })

  it('H6.2-g data de agendamento a partir de amanhã', () => {
    const hoje = new Date(2026, 11, 12, 15)
    expect(validarData(new Date(2026, 11, 12), hoje)).toMatch(/amanhã/)
    expect(validarData(amanha(hoje), hoje)).toBeUndefined()
  })
})

describe('E6 Pix · H6.2 Pagar com Pix (tela)', () => {
  it('H6.2-f abre com o contato preenchido e sem problemas de acessibilidade', async () => {
    const { container } = render(<App start="/banco/pix/pagar?contato=c2" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Pagar com Pix' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Chave Pix' })).toHaveValue(
      'financeiro@bellavista.exemplo.com.br',
    )
    expect(screen.getAllByText('Bella Vista Tecnologia').length).toBeGreaterThan(0)
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.2-e envia, mostra o comprovante e grava o Pix', async () => {
    const user = userEvent.setup()
    render(<App start="/banco/pix/pagar?contato=c2" />)
    const antes = readPix(atlas.id)!.transacoes.length
    await user.type(screen.getByRole('textbox', { name: 'Valor' }), '5000')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar Pix' }))
    for (let i = 0; i < 6; i++)
      await user.click(screen.getAllByRole('button', { name: /^\d ou \d$/ })[0])
    await user.click(screen.getByRole('button', { name: 'Confirmar' }))
    await user.click(screen.getByRole('textbox', { name: 'Número 1 de 6' }))
    await user.keyboard('123456')
    await user.click(screen.getByRole('button', { name: 'Autenticar' }))
    expect(await screen.findByRole('region', { name: 'Pix enviado' })).toBeInTheDocument()
    const depois = readPix(atlas.id)!
    expect(depois.transacoes).toHaveLength(antes + 1)
    expect(depois.transacoes[0]).toMatchObject({ contraparte: 'Bella Vista Tecnologia', valor: 50 })
  })
})
