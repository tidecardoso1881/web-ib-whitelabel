import { z } from 'zod'
import { brandSchema } from '@ib/tema'
import { loadBrand } from '@ib/ui/theme/brand/storage'
import { ErroServico, normalizarErroServico } from './http'

const idMarca = z.string().regex(/^[a-z0-9-]{10,32}$/)
const registro = z.object({ id: idMarca, marca: brandSchema })

/** GET /api/cms/marcas/:id. O CMS é independente dos serviços bancários simulados. */
export async function obterMarca(id: string, enviar = fetch) {
  if (!idMarca.safeParse(id).success) return null
  if (import.meta.env.VITE_SERVICOS === 'simulado') return loadBrand()
  try {
    const resposta = await enviar(`/api/cms/marcas/${id}`, { signal: AbortSignal.timeout(15000) })
    if (resposta.status === 404) return null
    if (!resposta.ok) throw new ErroServico('indisponivel', 'Não foi possível carregar a marca.')
    const dados = registro.safeParse(await resposta.json())
    return dados.success && dados.data.id === id ? dados.data.marca : null
  } catch (erro) {
    throw normalizarErroServico(erro)
  }
}
