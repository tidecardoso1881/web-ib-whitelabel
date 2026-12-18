// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'
import { neutralBrand } from '@ib/ui/theme/brands'
import { idDoEditor, salvarMarca } from './marcaCms'

beforeEach(() => sessionStorage.clear())

it('cria a marca e atualiza o mesmo registro apenas na sessão do editor', async () => {
  const id = 'marca-teste-24'
  const enviar = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id }, { status: 201 }))
    .mockResolvedValueOnce(Response.json({ id }))
  expect(await salvarMarca(neutralBrand, enviar)).toBe(id)
  const editada = { ...neutralBrand, name: 'Banco das Folhas' }
  await salvarMarca(editada, enviar)
  expect(enviar).toHaveBeenNthCalledWith(
    1,
    '/api/cms/marcas',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ marca: neutralBrand }),
    }),
  )
  expect(enviar).toHaveBeenNthCalledWith(
    2,
    `/api/cms/marcas/${id}`,
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ marca: editada }),
    }),
  )
  sessionStorage.clear()
  expect(idDoEditor()).toBeNull()
})

it('não guarda identificador inválido nem perde o ID ao falhar a atualização', async () => {
  const enviar = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id: 'inválido' }))
    .mockResolvedValueOnce(Response.json({ id: 'marca-teste-24' }, { status: 201 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
  await expect(salvarMarca(neutralBrand, enviar)).rejects.toThrow()
  expect(idDoEditor()).toBeNull()
  await salvarMarca(neutralBrand, enviar)
  await expect(salvarMarca(neutralBrand, enviar)).rejects.toThrow()
  expect(idDoEditor()).toBe('marca-teste-24')
})
