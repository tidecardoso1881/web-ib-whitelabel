import type { BrandConfig } from '@ib/tema'

const chaveEditor = 'comercial:marca-cms'
const idValido = /^[a-z0-9-]{10,32}$/

export function idDoEditor() {
  const id = sessionStorage.getItem(chaveEditor)
  return id && idValido.test(id) ? id : null
}

/** POST /api/cms/marcas na criação e PUT /api/cms/marcas/:id nas edições da aba. */
export async function salvarMarca(marca: BrandConfig, enviar = fetch) {
  const id = idDoEditor()
  const resposta = await enviar(id ? `/api/cms/marcas/${id}` : '/api/cms/marcas', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ marca }),
    signal: AbortSignal.timeout(15000),
  })
  if (!resposta.ok) throw new Error('Falha ao salvar a marca')
  const dados: unknown = await resposta.json()
  if (
    !dados ||
    typeof dados !== 'object' ||
    !('id' in dados) ||
    typeof dados.id !== 'string' ||
    !idValido.test(dados.id) ||
    (id && dados.id !== id)
  ) {
    throw new Error('Identificador de marca inválido')
  }
  sessionStorage.setItem(chaveEditor, dados.id)
  return dados.id
}
