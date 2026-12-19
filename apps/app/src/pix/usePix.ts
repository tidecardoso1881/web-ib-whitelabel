import { createContext, useContext, useEffect, useState } from 'react'
import { router } from 'expo-router'
import type { ContaBancaria } from '@ib/contratos/contas'
import { listarContas } from '../servicos/pix'
import { contatos, type Contato } from './regras'
export function useEstado(conta: ContaBancaria) {
  const [oculto, ocultar] = useState(false)
  const [agendados, agendar] = useState<number[]>([])
  const [lista, atualizar] = useState(contatos)
  const [destino, selecionar] = useState<Contato>()
  const [salvar, marcar] = useState(false)
  const [contas, definirContas] = useState<ContaBancaria[]>([])
  const [erro, falhou] = useState(false)
  const [tentativa, repetir] = useState(0)
  useEffect(() => {
    let ativo = true
    listarContas()
      .then((d) => {
        if (ativo) definirContas(d)
      })
      .catch(() => {
        if (ativo) falhou(true)
      })
    return () => {
      ativo = false
    }
  }, [tentativa, conta.saldo])
  function escolher(c: Contato) {
    selecionar(c)
    marcar(false)
    router.push(c.canal === 'Pix' ? '/pix-chave' : '/pix-valor')
  }
  return {
    conta,
    oculto,
    ocultar,
    lista,
    atualizar,
    destino,
    selecionar,
    salvar,
    marcar,
    contas,
    agendados,
    agendar,
    erro,
    tentar: () => {
      falhou(false)
      repetir(tentativa + 1)
    },
    escolher,
  }
}
export const Contexto = createContext<ReturnType<typeof useEstado> | null>(null)
export function usePix() {
  const dados = useContext(Contexto)
  if (!dados) throw new Error('Conta indisponível.')
  return dados
}
