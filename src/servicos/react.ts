import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DependencyList,
} from 'react'
import { lerAprovacoes } from '@/demo/aprovacoes'
import { lerLimites, lerLimitesConfigurados } from '@/demo/limites'
import { comLimitesPix, lerPixSalvo } from '@/demo/pix'
import { assinarSessao, readSession } from '@/demo/session'
import { assinar, type DominioServico } from './index'
import { normalizarErroServico, type ErroServico } from './http'
import { assinar as assinarSimulado } from './simulado/assinaturas'
import { periodoConfiguradoDosLimites } from './simulado/limites'

type ChaveConsulta = DominioServico | readonly [DominioServico, string] | null

interface EstadoConsulta<T> {
  dados?: T
  carregando: boolean
  erro: ErroServico | null
}

export function useConsulta<T>(chave: ChaveConsulta, fn: () => Promise<T>, deps: DependencyList) {
  const dominio = typeof chave === 'string' ? chave : chave?.[0]
  const identificador = typeof chave === 'string' ? undefined : chave?.[1]
  const [revisao, setRevisao] = useState(0)
  const [resultado, setResultado] = useState<{
    assinatura: readonly unknown[]
    revisao: number
    estado: EstadoConsulta<T>
  }>()
  const recarregar = useCallback(() => setRevisao((n) => n + 1), [])
  const assinatura = [dominio, identificador, ...deps]

  useEffect(() => {
    if (dominio) return assinar(dominio, recarregar)
  }, [dominio, recarregar])

  // oxlint-disable-next-line react-hooks/exhaustive-deps -- O chamador declara as dependências da consulta.
  useEffect(() => {
    if (!dominio) return
    let ativa = true
    void Promise.resolve()
      .then(fn)
      .then(
        (dados) => {
          if (ativa)
            setResultado({ assinatura, revisao, estado: { dados, carregando: false, erro: null } })
        },
        (erro: unknown) => {
          if (ativa) {
            setResultado({
              assinatura,
              revisao,
              estado: { carregando: false, erro: normalizarErroServico(erro) },
            })
          }
        },
      )
    return () => {
      ativa = false
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- As dependências pertencem à consulta.
  }, [dominio, identificador, revisao, ...deps])

  const atual =
    resultado &&
    resultado.assinatura.length === assinatura.length &&
    assinatura.every((valor, indice) => Object.is(valor, resultado.assinatura[indice]))
  const estado =
    atual && (!resultado.estado.erro || resultado.revisao === revisao)
      ? resultado.estado
      : { dados: undefined, carregando: !!dominio, erro: null }
  return { ...estado, recarregar }
}

export function useMutacao<Entrada, Saida>(fn: (entrada: Entrada) => Promise<Saida>) {
  const [pendentes, setPendentes] = useState(0)
  const [erro, setErro] = useState<ErroServico | null>(null)
  const sequencia = useRef(0)

  const executar = async (entrada: Entrada) => {
    const atual = ++sequencia.current
    setPendentes((n) => n + 1)
    setErro(null)
    try {
      return await fn(entrada)
    } catch (causa) {
      const normalizado = normalizarErroServico(causa)
      if (sequencia.current === atual) setErro(normalizado)
      throw normalizado
    } finally {
      setPendentes((n) => n - 1)
    }
  }

  return { executar, executando: pendentes > 0, erro }
}

export function useSession() {
  return useSyncExternalStore(assinarSessao, readSession, () => null)
}

const assinarPix = (fn: () => void) => assinarSimulado('pix', fn)
const assinarLimites = (fn: () => void) => assinarSimulado('limites', fn)
const assinarAprovacoes = (fn: () => void) => assinarSimulado('aprovacoes', fn)

/** Projeção compatível com as telas do Pix anteriores à migração. */
export function usePixDadosLegado(conta: string | null | undefined) {
  const dados = useSyncExternalStore(
    assinarPix,
    () => (conta ? lerPixSalvo(conta) : null),
    () => null,
  )
  const limites = useSyncExternalStore(
    assinarLimites,
    () => lerLimitesConfigurados(conta),
    () => null,
  )
  const disponivel = useSyncExternalStore(
    assinarLimites,
    () => lerLimites(conta)?.tipos.Pix.pj.disponivel,
    () => undefined,
  )
  const periodo = useSyncExternalStore(
    assinarLimites,
    () => (conta ? periodoConfiguradoDosLimites(conta) : undefined),
    () => undefined,
  )
  const pendentes = useSyncExternalStore(
    assinarAprovacoes,
    () => lerAprovacoes(conta).filter((p) => p.status === 'pendente').length,
    () => 0,
  )
  return useMemo(() => {
    if (!dados || !limites || disponivel === undefined || periodo === undefined) return null
    const { pj, pf } = limites.tipos.Pix
    return comLimitesPix({ ...dados, aprovacoesPendentes: pendentes }, periodo, {
      pj: { ...pj, disponivel },
      pf,
    })
  }, [dados, limites, disponivel, periodo, pendentes])
}
