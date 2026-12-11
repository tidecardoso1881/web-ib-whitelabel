import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// O jsdom não tem a captura de ponteiro que os componentes Radix usam (toast, seleção).
if (typeof Element !== 'undefined' && !Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
}

afterEach(() => {
  if (typeof document === 'undefined') return
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})
