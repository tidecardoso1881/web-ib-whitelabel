import { afterEach, expect, it, vi } from 'vitest'
import type { ContaBancaria } from '@ib/contratos/contas'
import {
  filtroDeContas,
  filtroVazio,
  filtrarContas,
  filtrosAtivos,
  limparFiltro,
  mudarFiltro,
  opcoesDoFiltro,
} from './filtroContas'

function conta(id: string, razaoSocial: string, categoria: string, numero: string, saldo: number) {
  return {
    id,
    razaoSocial,
    categoria,
    saldo,
    conta: numero,
    agencia: '0001',
    cnpj: '11.222.333/0001-81',
  } satisfies ContaBancaria
}
const contas = [
  conta('atlas', 'Atlas Comércio de Alimentos Ltda', 'Conta PJ Empresarial', '12345-6', 248930.15),
  conta('nova-rota', 'Nova Rota Logística S.A.', 'Conta PJ Premium', '23456-7', 1082417.9),
  conta('atelie-verde', 'Ateliê Verde Design ME', 'Conta PJ Essencial', '34567-8', 0),
]
const ids = (lista: ContaBancaria[]) => lista.map((c) => c.id)
afterEach(limparFiltro)

it('sem filtro devolve todas as contas, na mesma ordem', () => {
  expect(ids(filtrarContas(contas, filtroVazio))).toEqual(['atlas', 'nova-rota', 'atelie-verde'])
})

it('busca por número, titular ou tipo, sem diferenciar acento nem caixa', () => {
  const buscar = (busca: string) => ids(filtrarContas(contas, { ...filtroVazio, busca }))
  expect(buscar('23456')).toEqual(['nova-rota'])
  expect(buscar('ATELIE')).toEqual(['atelie-verde'])
  expect(buscar('  logistica ')).toEqual(['nova-rota'])
  expect(buscar('pj premium')).toEqual(['nova-rota'])
  expect(buscar('inexistente')).toEqual([])
})

it('combina tipo de conta, cedente e faixa de saldo', () => {
  const com = (parte: Partial<typeof filtroVazio>) =>
    ids(filtrarContas(contas, { ...filtroVazio, ...parte }))
  expect(com({ categoria: 'Conta PJ Premium' })).toEqual(['nova-rota'])
  expect(com({ cedente: 'Atlas Comércio de Alimentos Ltda' })).toEqual(['atlas'])
  expect(com({ saldo: 'positivo' })).toEqual(['atlas', 'nova-rota'])
  expect(com({ saldo: 'zerado' })).toEqual(['atelie-verde'])
  expect(com({ saldo: 'positivo', categoria: 'Conta PJ Essencial' })).toEqual([])
})

it('lista as opções sem repetir e em ordem alfabética', () => {
  const repetida = [
    ...contas,
    conta('outra', 'Atlas Comércio de Alimentos Ltda', 'Conta PJ Premium', '1', 1),
  ]
  expect(opcoesDoFiltro(repetida)).toEqual({
    categorias: ['Conta PJ Empresarial', 'Conta PJ Essencial', 'Conta PJ Premium'],
    cedentes: [
      'Ateliê Verde Design ME',
      'Atlas Comércio de Alimentos Ltda',
      'Nova Rota Logística S.A.',
    ],
  })
})

it('conta os campos preenchidos da tela Filtrar e ignora a busca', () => {
  expect(filtrosAtivos(filtroVazio)).toBe(0)
  expect(filtrosAtivos({ ...filtroVazio, busca: 'atlas' })).toBe(0)
  expect(filtrosAtivos({ busca: '', categoria: 'x', cedente: 'y', saldo: 'positivo' })).toBe(3)
})

it('mantém o filtro entre as telas, avisa quem acompanha e limpa tudo', () => {
  const ouvinte = vi.fn()
  const cancelar = filtroDeContas.assinar(ouvinte)
  mudarFiltro({ categoria: 'Conta PJ Premium' })
  mudarFiltro({ saldo: 'positivo' })
  expect(filtroDeContas.ler()).toEqual({
    ...filtroVazio,
    categoria: 'Conta PJ Premium',
    saldo: 'positivo',
  })
  expect(ouvinte).toHaveBeenCalledTimes(2)
  limparFiltro()
  expect(filtroDeContas.ler()).toBe(filtroVazio)
  limparFiltro()
  expect(ouvinte).toHaveBeenCalledTimes(3)
  cancelar()
  mudarFiltro({ busca: 'a' })
  expect(ouvinte).toHaveBeenCalledTimes(3)
})
