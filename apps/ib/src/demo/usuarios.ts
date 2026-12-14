/**
 * Dados fictícios da demonstração. Empresas, CNPJs e pessoas são inventados; os CNPJs têm
 * dígitos válidos só para os campos aceitarem, e não pertencem a ninguém.
 */
export interface DemoAccount {
  id: string
  razaoSocial: string
  cnpj: string
  agencia: string
  conta: string
  categoria: string
  saldo: number
}

export interface DemoUser {
  id: string
  nome: string
  /** CPF de exemplo, válido só pelo cálculo dos dígitos. */
  cpf: string
  contas: DemoAccount[]
}

export const demoUser: DemoUser = {
  id: 'usuario-demo',
  nome: 'Marina Duarte',
  cpf: '123.456.789-09',
  contas: [
    {
      id: 'atlas',
      razaoSocial: 'Atlas Comércio de Alimentos Ltda',
      cnpj: '11.222.333/0001-81',
      agencia: '0001',
      conta: '12345-6',
      categoria: 'Conta PJ Empresarial',
      saldo: 248_930.15,
    },
    {
      id: 'nova-rota',
      razaoSocial: 'Nova Rota Logística S.A.',
      cnpj: '44.555.666/0001-81',
      agencia: '0001',
      conta: '23456-7',
      categoria: 'Conta PJ Premium',
      saldo: 1_082_417.9,
    },
    {
      id: 'atelie-verde',
      razaoSocial: 'Ateliê Verde Design ME',
      cnpj: '77.888.999/0001-81',
      agencia: '0001',
      conta: '34567-8',
      categoria: 'Conta PJ Essencial',
      saldo: 18_204.6,
    },
  ],
}

export const findAccount = (id: string | null | undefined) =>
  demoUser.contas.find((c) => c.id === id) ?? null
