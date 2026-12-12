import { describe, expect, it } from 'vitest'
import { destinoVazio, validarDestino } from './destino'

const destino = {
  ...destinoVazio,
  banco: '001',
  agencia: '0001',
  conta: '20415-0',
  tipoConta: 'corrente' as const,
  nome: 'Livraria Serra de Vidro',
}

describe('destino da transferência', () => {
  it.each(['31483839000151', '31.483.839/0001-51', '123.456.789-09'])(
    'aceita o documento %s com dígitos verificadores válidos',
    (documento) => {
      expect(validarDestino({ ...destino, documento })).toMatchObject({
        dados: { documento },
        erros: {},
      })
    },
  )

  it('identifica o banco ausente e o dígito incorreto junto aos campos', () => {
    expect(
      validarDestino({ ...destino, banco: '', documento: '31.483.839/0001-50' }),
    ).toMatchObject({
      dados: null,
      erros: { banco: 'Selecione o banco.', documento: 'Informe um CPF ou CNPJ válido.' },
    })
  })
})
