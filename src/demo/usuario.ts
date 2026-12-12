import type { DadosCadastrais, Dispositivo, Perfil, Seguranca } from '@/servicos/contratos/usuario'
import { demoUser, type DemoAccount } from './usuarios'

const perfil: Perfil = {
  id: demoUser.id,
  nome: demoUser.nome,
  iniciais: demoUser.nome
    .split(' ')
    .slice(0, 2)
    .map((palavra) => palavra[0])
    .join(''),
  cargo: 'Gerente administrativa',
  email: 'marina.duarte@exemplo.com.br',
  celular: '(11) 90000-2612',
  cpfMascarado: demoUser.cpf.replace(/^\d{3}(\.\d{3}\.\d{3}-)\d{2}$/, '***$1**'),
  perfilAcesso: 'Administradora',
  ultimoAcessoEm: '2026-12-11T12:40:00Z',
}

export function dadosDoUsuario(id: string) {
  return id === demoUser.id ? perfil : null
}

export function contaDoUsuario(id: string, conta?: string) {
  if (id !== demoUser.id) return null
  return (conta ? demoUser.contas.find((item) => item.id === conta) : demoUser.contas[0]) ?? null
}

const nomesFantasia: Record<string, string> = {
  atlas: 'Atlas Alimentos',
  'nova-rota': 'Nova Rota',
  'atelie-verde': 'Ateliê Verde',
}

export function cadastroDaEmpresa(conta: DemoAccount): DadosCadastrais {
  return {
    empresa: {
      razaoSocial: conta.razaoSocial,
      nomeFantasia: nomesFantasia[conta.id] ?? conta.razaoSocial,
      cnpj: conta.cnpj,
      aberturaEm: '2018-05-21',
      natureza: 'Pessoa jurídica',
    },
    endereco: {
      logradouro: 'Rua do Ipê Dourado',
      numero: '120',
      bairro: 'Vila das Flores',
      cidade: 'São Paulo',
      uf: 'SP',
      cep: '01000-000',
    },
    contato: {
      email: `contato@${conta.id}.exemplo.com.br`,
      telefone: '(11) 3000-1826',
    },
    representantes: [
      {
        nome: perfil.nome,
        cpfMascarado: perfil.cpfMascarado,
        cargo: perfil.cargo,
        poderes: 'Administrar a conta',
      },
    ],
    conta: { id: conta.id, agencia: conta.agencia, numero: conta.conta },
  }
}

export const dispositivosDoUsuario: Dispositivo[] = [
  {
    id: 'computador-atual',
    nome: 'Computador do escritório',
    navegador: 'Chrome',
    localAproximado: 'São Paulo, SP',
    ultimoUsoEm: perfil.ultimoAcessoEm,
    atual: true,
  },
  {
    id: 'tablet-escritorio',
    nome: 'Tablet do escritório',
    navegador: 'Safari',
    localAproximado: 'Campinas, SP',
    ultimoUsoEm: '2026-12-10T12:40:00Z',
    atual: false,
  },
]

export const segurancaDoUsuario: Seguranca = {
  token: { status: 'ativo', serieMascarada: '•••• 2612' },
  acessos: Array.from({ length: 10 }, (_, indice) => ({
    id: `acesso-${indice + 1}`,
    data: new Date(Date.parse(perfil.ultimoAcessoEm) - indice * 86_400_000).toISOString(),
    dispositivo: dispositivosDoUsuario[indice % dispositivosDoUsuario.length].nome,
    resultado: indice === 4 ? 'negado' : 'permitido',
  })),
}
