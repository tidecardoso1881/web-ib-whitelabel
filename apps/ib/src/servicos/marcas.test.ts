// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { neutralBrand } from '@ib/ui/theme/brands'
import { saveBrand } from '@ib/ui/theme/brand/storage'
import { obterMarca } from './marcas'

const id = 'marca-teste-24'

afterEach(() => {
  vi.unstubAllEnvs()
  localStorage.clear()
})

it('consulta e valida a marca do ID solicitado', async () => {
  const enviar = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id, marca: neutralBrand }))
    .mockResolvedValueOnce(Response.json({ id, marca: {} }))
    .mockResolvedValueOnce(Response.json({ id: 'outra-marca', marca: neutralBrand }))
  expect(await obterMarca(id, enviar)).toEqual(neutralBrand)
  expect(enviar).toHaveBeenCalledWith(`/api/cms/marcas/${id}`, expect.any(Object))
  expect(await obterMarca(id, enviar)).toBeNull()
  expect(await obterMarca(id, enviar)).toBeNull()
})

it('recusa IDs inválidos antes da consulta e distingue 404 de indisponibilidade', async () => {
  const enviar = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
  for (const valor of ['', 'a'.repeat(33), 'marca/teste-24', 'MARCA-TESTE-24']) {
    expect(await obterMarca(valor, enviar)).toBeNull()
  }
  expect(enviar).not.toHaveBeenCalled()
  expect(await obterMarca(id, enviar)).toBeNull()
  await expect(obterMarca(id, enviar)).rejects.toMatchObject({ codigo: 'indisponivel' })
})

it('em modo simulado lê a marca do navegador sem consultar a rede', async () => {
  vi.stubEnv('VITE_SERVICOS', 'simulado')
  saveBrand(neutralBrand, '')
  const enviar = vi.fn<typeof fetch>()
  expect(await obterMarca(id, enviar)).toEqual(neutralBrand)
  expect(enviar).not.toHaveBeenCalled()
})
