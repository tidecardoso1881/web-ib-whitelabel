import { expect, test } from 'vitest'
import { isPreviewPage, isPreviewShortcut } from './portalPreview'

test.each([
  '/banco',
  '/banco/pix',
  '/banco/pix/cobrar',
  '/banco/transferencias',
  '/banco/transferencias/ted',
  '/banco/credito',
  '/banco/ajuda',
])('P18b inclui a rota %s na prévia', (path) => {
  expect(isPreviewPage(path)).toBe(true)
})

test.each([
  '/banco/extrato',
  '/banco/cobranca',
  '/banco/cartoes',
  '/banco/pix/pagar',
  '/banco/transferencias/tef',
  '/banco/credito/contratos',
])('P18b exclui a rota %s da prévia', (path) => {
  expect(isPreviewPage(path)).toBe(false)
})

test('P18b só exibe os atalhos de Receber Pix e TED', () => {
  expect(isPreviewShortcut('/banco/pix/cobrar')).toBe(true)
  expect(isPreviewShortcut('/banco/transferencias/ted')).toBe(true)
  expect(isPreviewShortcut('/banco/pix')).toBe(false)
  expect(isPreviewShortcut('/banco/transferencias/pagar')).toBe(false)
})
