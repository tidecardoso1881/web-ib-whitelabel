import { describe, expect, it } from 'vitest'
import { crc16, lerBrCode, montarBrCode } from './brcode.ts'

// Dados fictícios. A chave aleatória é um UUID de exemplo; o CNPJ tem dígitos válidos.
const chave = '123e4567-e89b-12d3-a456-426614174000'

/** Monta um BR Code à mão (campos TLV) com o CRC certo, para testar o que `montarBrCode` não gera. */
const tlv = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, '0')}${valor}`
function comCrc(corpo: string) {
  const base = `${corpo}6304`
  return base + crc16(base)
}
const topoEstatico = (extra = '', conta = tlv('00', 'br.gov.bcb.pix') + tlv('01', chave)) =>
  tlv('00', '01') + tlv('26', conta) + tlv('52', '0000') + tlv('53', '986') + extra

describe('crc16 (CCITT-FALSE)', () => {
  it('bate com o vetor de referência "123456789" = 29B1', () => {
    expect(crc16('123456789')).toBe('29B1')
  })
  it('texto vazio devolve o valor inicial e sempre tem 4 letras maiúsculas', () => {
    expect(crc16('')).toBe('FFFF')
    expect(crc16('a')).toMatch(/^[0-9A-F]{4}$/)
  })
})

describe('montarBrCode e lerBrCode', () => {
  it('ida e volta: o que se monta se lê igual, com o valor em centavos', () => {
    const codigo = montarBrCode({
      chave,
      nome: 'Comércio Aurora',
      cidade: 'São Paulo',
      valorCentavos: 12_345,
      txid: 'PEDIDO123',
      descricao: 'Pedido 123',
    })
    expect(lerBrCode(codigo)).toEqual({
      chave,
      url: null,
      tipo: 'estatico',
      nome: 'Comercio Aurora', // sem acento
      cidade: 'Sao Paulo',
      valorCentavos: 12_345,
      txid: 'PEDIDO123',
      descricao: 'Pedido 123',
    })
  })
  it('sem valor quem paga digita; sem txid vale "***"', () => {
    const lido = lerBrCode(montarBrCode({ chave, nome: 'Aurora', cidade: 'Recife' }))
    expect(lido).toMatchObject({ valorCentavos: null, txid: '***', descricao: null })
  })
  it('valores pequenos e redondos não perdem centavos', () => {
    for (const valorCentavos of [1, 9, 10, 99, 100, 101, 100_000, 9_999_999_999]) {
      const lido = lerBrCode(
        montarBrCode({ chave, nome: 'Aurora', cidade: 'Recife', valorCentavos }),
      )
      expect(lido?.valorCentavos, String(valorCentavos)).toBe(valorCentavos)
    }
  })
  it('valor de montagem inválido é recusado', () => {
    for (const valorCentavos of [-1, 1.5, Number.NaN])
      expect(() => montarBrCode({ chave, nome: 'A', cidade: 'B', valorCentavos })).toThrow()
  })
  it('aceita espaço e quebra de linha nas pontas e CRC em minúsculas', () => {
    const codigo = montarBrCode({ chave, nome: 'Aurora', cidade: 'Recife', valorCentavos: 500 })
    expect(lerBrCode(`  \n${codigo}\r\n`)?.valorCentavos).toBe(500)
    const minusculo = codigo.slice(0, -4) + codigo.slice(-4).toLowerCase()
    expect(lerBrCode(minusculo)).not.toBeNull()
  })
  it('lê o QR Code dinâmico: só o endereço da cobrança, sem chave', () => {
    const conta = tlv('00', 'br.gov.bcb.pix') + tlv('25', 'pix.banco.example/qr/v2/abc')
    const codigo = comCrc(
      topoEstatico(
        tlv('54', '10.50') + tlv('58', 'BR') + tlv('59', 'AURORA') + tlv('60', 'RECIFE'),
        conta,
      ) + tlv('62', tlv('05', 'TXIDDINAMICO0000000000000000000001')),
    )
    expect(lerBrCode(codigo)).toMatchObject({
      tipo: 'dinamico',
      chave: '',
      url: 'pix.banco.example/qr/v2/abc',
      valorCentavos: 1050,
      txid: 'TXIDDINAMICO0000000000000000000001',
    })
  })
})

describe('lerBrCode recusa o que não é Pix válido (422 codigo_pix_invalido)', () => {
  const valido = montarBrCode({ chave, nome: 'Aurora', cidade: 'Recife', valorCentavos: 500 })
  it('CRC trocado no último caractere', () => {
    const ultimo = valido.at(-1) === '0' ? '1' : '0'
    expect(lerBrCode(valido.slice(0, -1) + ultimo)).toBeNull()
  })
  it('um caractere alterado no corpo (o CRC não confere mais)', () => {
    expect(lerBrCode(valido.replace('Aurora', 'Aurorb'))).toBeNull()
  })
  it('texto vazio, curto, longo demais ou sem o início do padrão', () => {
    expect(lerBrCode('')).toBeNull()
    expect(lerBrCode('000201')).toBeNull()
    expect(lerBrCode('x'.repeat(513))).toBeNull()
    expect(lerBrCode(valido.replace(/^000201/, '000202'))).toBeNull()
  })
  it('campo com tamanho que não é número, ou que passa do fim (não pode travar)', () => {
    expect(lerBrCode(comCrc(topoEstatico() + '59-4AURO'))).toBeNull()
    expect(lerBrCode(comCrc(topoEstatico() + '5999AURORA'))).toBeNull()
    expect(lerBrCode(comCrc(topoEstatico() + '59 4AURO'))).toBeNull()
  })
  it('sem o identificador br.gov.bcb.pix, ou sem chave nem endereço', () => {
    const outroGui = tlv('00', 'br.gov.bcb.outro') + tlv('01', chave)
    expect(lerBrCode(comCrc(topoEstatico('', outroGui)))).toBeNull()
    expect(lerBrCode(comCrc(topoEstatico('', tlv('00', 'br.gov.bcb.pix'))))).toBeNull()
  })
  it('chave que não é chave Pix', () => {
    const ruim = tlv('00', 'br.gov.bcb.pix') + tlv('01', 'isto-nao-e-chave')
    expect(lerBrCode(comCrc(topoEstatico('', ruim)))).toBeNull()
  })
  it('valor zero, negativo, com vírgula ou com mais de duas casas', () => {
    for (const valor of ['0.00', '0', '-1.00', '10,50', '10.505', '1e3', ''])
      expect(lerBrCode(comCrc(topoEstatico(tlv('54', valor)))), valor).toBeNull()
  })
})
