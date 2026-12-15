// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { axeViolations, renderWithBrand } from '@ib/ui/test/render'
import { Retaguarda } from './Retaguarda'

const conta = {
  id: 'atlas',
  agencia: '0001',
  numero: '12345-6',
  titular: 'Atlas Comércio',
  saldo: 12345,
}
afterEach(() => vi.unstubAllGlobals())

function abrir() {
  const requisicao = vi.fn().mockResolvedValueOnce(Response.json([conta]))
  vi.stubGlobal('fetch', requisicao)
  const { container } = renderWithBrand(<Retaguarda />)
  return { container, requisicao }
}
test('lista contas em reais e possui controles acessíveis', async () => {
  const { container } = abrir()
  const tabela = await screen.findByRole('table')
  expect(tabela).toHaveTextContent('0001')
  expect(tabela).toHaveTextContent('Atlas Comércio')
  expect(tabela).toHaveTextContent('R$ 123,45')
  expect(await axeViolations(container)).toEqual([])
})

async function revisar(debito = false) {
  const usuario = userEvent.setup()
  await screen.findByRole('table')
  if (debito) await usuario.click(screen.getByRole('radio', { name: 'Débito' }))
  await usuario.type(screen.getByLabelText('Valor'), '150,50')
  await usuario.type(screen.getByLabelText('Motivo'), 'Correção')
  await usuario.click(screen.getByRole('button', { name: 'Revisar ajuste' }))
  const dialogo = await screen.findByRole('alertdialog')
  expect(dialogo).toHaveTextContent('R$ 150,50')
  return () => usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar ajuste' }))
}

test('envia centavos só após confirmar e consulta o novo saldo', async () => {
  const { requisicao } = abrir()
  requisicao
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json([{ ...conta, saldo: 27395 }]))
  const confirmar = await revisar()
  expect(requisicao).toHaveBeenCalledTimes(1)
  await confirmar()
  expect(requisicao).toHaveBeenCalledWith(
    '/core/admin/ajustes',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        conta: 'atlas',
        tipo: 'credito',
        valorCentavos: 15050,
        motivo: 'Correção',
      }),
    }),
  )
  expect(await screen.findByRole('table')).toHaveTextContent('R$ 273,95')
  expect(await screen.findByText('Saldo ajustado com sucesso.')).toBeVisible()
})
test('mantém o saldo e o formulário quando o débito é recusado', async () => {
  const { requisicao } = abrir()
  requisicao.mockResolvedValueOnce(Response.json({ erro: 'saldo_insuficiente' }, { status: 422 }))
  const confirmar = await revisar(true)
  await confirmar()
  expect(await screen.findByRole('alert')).toHaveTextContent('Saldo insuficiente')
  expect(screen.getByRole('table')).toHaveTextContent('R$ 123,45')
  expect(screen.getByLabelText('Motivo')).toHaveValue('Correção')
})
