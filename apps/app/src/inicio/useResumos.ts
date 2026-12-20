import { useEffect, useState } from 'react'
import type { ContaBancaria } from '@ib/contratos/contas'
import { servicoContas } from '../servicos/contas'
import { carregarResumos, type ResumosInicio } from '../servicos/resumos'

export type Carga<T> = { tipo: 'carregando' } | { tipo: 'erro' } | { tipo: 'pronto'; dados: T }

/** Carrega os resumos simulados da conta. Troque a `key` do componente para recarregar ao mudar de conta. */
export function useResumos(conta: string) {
  const [carga, definir] = useState<Carga<ResumosInicio>>({ tipo: 'carregando' })
  const [tentativa, repetir] = useState(0)
  useEffect(() => {
    let ativo = true
    carregarResumos(conta).then(
      (dados) => {
        if (ativo) definir({ tipo: 'pronto', dados })
      },
      () => {
        if (ativo) definir({ tipo: 'erro' })
      },
    )
    return () => {
      ativo = false
    }
  }, [conta, tentativa])
  return {
    carga,
    tentarDeNovo() {
      definir({ tipo: 'carregando' })
      repetir(tentativa + 1)
    },
  }
}

// A última lista fica guardada para a tela Filtrar abrir já com as opções, sem esperar o BFF de novo.
let guardadas: ContaBancaria[] | undefined

/** Lista as contas do usuário no BFF, mostrando a última lista enquanto confirma a atual. */
export function useContas() {
  const [carga, definir] = useState<Carga<ContaBancaria[]>>(
    guardadas ? { tipo: 'pronto', dados: guardadas } : { tipo: 'carregando' },
  )
  const [tentativa, repetir] = useState(0)
  useEffect(() => {
    let ativo = true
    servicoContas.listar().then(
      (dados) => {
        guardadas = dados
        if (ativo) definir({ tipo: 'pronto', dados })
      },
      () => {
        if (ativo) definir((atual) => (atual.tipo === 'pronto' ? atual : { tipo: 'erro' }))
      },
    )
    return () => {
      ativo = false
    }
  }, [tentativa])
  return {
    carga,
    tentarDeNovo() {
      definir({ tipo: 'carregando' })
      repetir(tentativa + 1)
    },
  }
}
