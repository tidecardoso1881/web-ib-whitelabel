import { expect, it } from 'vitest'
import { dadosDaConta, iniciais, plural, proporcao } from './formatos'

it('tira as iniciais do primeiro e do último nome', () => {
  expect(iniciais('Marina Duarte')).toBe('MD')
  expect(iniciais('  ana  maria  de souza ')).toBe('AS')
  expect(iniciais('Cher')).toBe('C')
  expect(iniciais('')).toBe('')
  expect(iniciais('élcio ávila')).toBe('ÉÁ')
})

it('flexiona a quantidade e separa os milhares', () => {
  expect(plural(1, 'boleto', 'boletos')).toBe('1 boleto')
  expect(plural(0, 'boleto', 'boletos')).toBe('0 boletos')
  expect(plural(1234, 'boleto', 'boletos')).toBe('1.234 boletos')
})

it('monta a linha de agência, conta e tipo do cabeçalho', () => {
  expect(
    dadosDaConta({
      id: 'atlas',
      agencia: '0001',
      conta: '12345-6',
      razaoSocial: 'Atlas',
      cnpj: '11.222.333/0001-81',
      categoria: 'Conta PJ Premium',
      saldo: 1,
    }),
  ).toBe('AGÊNCIA 0001 | CONTA 12345-6 | CONTA PJ PREMIUM')
})

it('calcula a fatia das entradas sem dividir por zero', () => {
  expect(proporcao(75, 25)).toBe(0.75)
  expect(proporcao(0, 40)).toBe(0)
  expect(proporcao(0, 0)).toBe(0)
})
