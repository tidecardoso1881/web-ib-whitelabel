import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  ajusteCoreSchema,
  comprovanteCoreSchema,
  contaCoreSchema,
  lancamentoCoreSchema,
  transferenciaCoreSchema,
} from '@ib/contratos/core-contas'
import { boletoCoreSchema } from '@ib/contratos/core-boletos'
import {
  configuracaoParceiroVersaoSchema,
  estornoCoreSchema,
  novaConfiguracaoParceiroSchema,
} from '@ib/contratos/core-fundacao'
import { ErroCore } from './erro.ts'
import {
  buscarConta,
  buscarInterna,
  completar,
  configuracaoVigente,
  estadoSchema,
  type Estado,
} from './estado.ts'
import { buscarRegistro, jsonCanonico, resumoDoPedido } from './idempotencia.ts'
import { efetivar, estornar, operacaoCompleta } from './razao.ts'
import type {
  Contexto,
  RepositorioCore,
  RepositorioParceiro,
  Resultado,
  SituacaoParceiro,
} from './repositorio.ts'
import { estadoDaSemente } from './semente.ts'
import { gravarTrilha, type EntradaTrilha, type GanchosTrilha } from './trilha.ts'

export interface OpcoesArquivo {
  /** Relógio. Os testes fixam o instante (T-18). */
  agora?: () => Date
  ganchos?: GanchosTrilha
}

interface Efeito<T> {
  corpo: T
  operacao?: string
  /** Sem `acao`, nada vai para a trilha (ex.: compensar boleto já compensado). */
  acao?: string
  antes?: unknown
  depois?: unknown
}

export function repositorioLocal(
  pasta = join(import.meta.dirname, '../.dados'),
  opcoes: OpcoesArquivo = {},
): RepositorioCore {
  const arquivo = join(pasta, 'core.json')
  const agora = opcoes.agora ?? (() => new Date())
  async function salvar(estado: Estado) {
    await mkdir(pasta, { recursive: true })
    const temporario = arquivo + '.' + randomUUID()
    try {
      await writeFile(temporario, JSON.stringify(estado))
      await rename(temporario, arquivo)
    } finally {
      await rm(temporario, { force: true })
    }
  }
  async function ler(): Promise<Estado> {
    try {
      return completar(estadoSchema.parse(JSON.parse(await readFile(arquivo, 'utf8'))))
    } catch (erro) {
      if (!(erro instanceof Error && 'code' in erro && erro.code === 'ENOENT')) throw erro
      const inicial = estadoDaSemente(agora())
      await salvar(inicial)
      return inicial
    }
  }
  // Uma instância por arquivo. A fila inclui a primeira leitura, que cria a semente.
  let fila = Promise.resolve()
  function serializar<T>(executar: () => Promise<T>) {
    const operacao = fila.then(executar)
    fila = operacao.then(
      () => undefined,
      () => undefined,
    )
    return operacao
  }

  function doParceiro(parceiro: string): RepositorioParceiro {
    const existe = (estado: Estado) => estado.parceiros.some((item) => item.id === parceiro)
    function leitura<T>(ler_: (estado: Estado) => T) {
      return serializar(async () => {
        const estado = await ler()
        if (!existe(estado)) throw new ErroCore('parceiro_indisponivel')
        return ler_(estado)
      })
    }
    /** Roteiro de toda escrita: idempotência (6.2), efeito, trilha e gravação num passo só (R-16). */
    function escrever<T>(
      contexto: Contexto,
      corpoNormalizado: unknown,
      statusOk: 200 | 201,
      efeito: (estado: Estado, instante: Date) => Efeito<T>,
    ): Promise<Resultado<T>> {
      return serializar(async () => {
        const estado = await ler()
        if (!existe(estado)) throw new ErroCore('parceiro_indisponivel')
        const { chave, rota } = contexto
        const resumo = resumoDoPedido(rota, contexto.ator, corpoNormalizado)
        if (chave) {
          const anterior = buscarRegistro(estado.idempotencia, parceiro, rota, chave)
          if (anterior) {
            if (anterior.resumo !== resumo) throw new ErroCore('chave_em_uso')
            return { status: anterior.status, corpo: anterior.resposta as T, repetida: true }
          }
        }
        const instante = agora()
        const trilha = (
          alvo: Estado,
          entrada: Omit<EntradaTrilha, 'parceiro' | 'ator' | 'canal' | 'requisicao' | 'motivo'>,
        ) =>
          gravarTrilha(
            alvo,
            {
              parceiro,
              ator: contexto.ator,
              canal: contexto.canal,
              requisicao: contexto.requisicao,
              motivo: contexto.motivo,
              ...entrada,
            },
            instante,
            opcoes.ganchos,
          )
        try {
          const resultado = efeito(estado, instante)
          if (chave)
            estado.idempotencia.push({
              parceiro,
              escopo: rota,
              chave,
              resumo,
              status: statusOk,
              resposta: resultado.corpo,
              operacao: resultado.operacao ?? null,
            })
          if (resultado.acao)
            trilha(estado, {
              acao: resultado.acao,
              operacao: resultado.operacao,
              antes: resultado.antes,
              depois: resultado.depois,
            })
          await salvar(estado)
          return { status: statusOk, corpo: resultado.corpo, repetida: false }
        } catch (erro) {
          // Erro de negócio com chave: guarda a recusa depois de desfazer tudo (6.2).
          if (!(erro instanceof ErroCore) || !chave || ![409, 422].includes(erro.status)) throw erro
          const limpo = await ler()
          const corpo = { erro: erro.erro, mensagem: erro.message }
          limpo.idempotencia.push({
            parceiro,
            escopo: rota,
            chave,
            resumo,
            status: erro.status,
            resposta: corpo,
            operacao: null,
          })
          trilha(limpo, { acao: 'operacao.recusar', depois: { erro: erro.erro, rota } })
          await salvar(limpo)
          return { status: erro.status, corpo: corpo as T, repetida: false }
        }
      })
    }
    const situacaoDe = (estado: Estado): SituacaoParceiro | null => {
      const item = estado.parceiros.find((candidato) => candidato.id === parceiro)
      return item
        ? { situacao: item.situacao, configurado: !!configuracaoVigente(estado, parceiro) }
        : null
    }

    return {
      situacao: () => serializar(async () => situacaoDe(await ler())),
      conta: (id) => leitura((estado) => contaCoreSchema.parse(buscarConta(estado, parceiro, id))),
      listarContas: () =>
        leitura((estado) =>
          estado.contas
            .filter((conta) => conta.parceiro === parceiro)
            .map((conta) => contaCoreSchema.parse(conta)),
        ),
      lancamentos: (id, { de, ate }) =>
        leitura((estado) => {
          buscarConta(estado, parceiro, id)
          return estado.lancamentos.filter(
            (item) =>
              item.conta === id &&
              (!de || item.data >= de) &&
              (!ate || item.data.slice(0, 10) <= ate),
          )
        }),
      listarBoletos: (status) =>
        leitura((estado) => {
          const contas = new Set(
            estado.contas.filter((conta) => conta.parceiro === parceiro).map((conta) => conta.id),
          )
          return estado.boletos.filter(
            (boleto) => contas.has(boleto.conta) && (!status || boleto.status === status),
          )
        }),
      transferir: (entrada, contexto) => {
        const transferencia = transferenciaCoreSchema.parse(entrada)
        const { idempotencia: _chave, ...corpo } = transferencia
        return escrever(contexto, corpo, 201, (estado, instante) => {
          const configuracao = configuracaoVigente(estado, parceiro)
          if (!configuracao) throw new ErroCore('parceiro_indisponivel')
          if (!configuracao.dados.produtos.includes('transferencias'))
            throw new ErroCore('produto_indisponivel') // R-19
          if (transferencia.valorCentavos > configuracao.dados.limites.valorMaximoOperacaoCentavos)
            throw new ErroCore('valor_acima_do_limite') // R-20
          const origem = buscarConta(estado, parceiro, transferencia.origem)
          const destino = buscarConta(estado, parceiro, transferencia.destino)
          const id = randomUUID()
          const operacao = efetivar(estado, {
            parceiro,
            id,
            tipo: 'transferencia',
            modulo: 'transferencias',
            origem: { modulo: 'transferencias', id },
            ator: contexto.ator,
            canal: contexto.canal,
            requisicao: contexto.requisicao,
            pedido: corpo,
            agora: instante,
            partidas: [
              {
                conta: origem,
                valor: -transferencia.valorCentavos,
                canal: 'TEF',
                tipo: 'TEF enviada',
                contraparte: destino.titular,
                descricao: transferencia.descricao,
              },
              {
                conta: destino,
                valor: transferencia.valorCentavos,
                canal: 'TEF',
                tipo: 'TEF recebida',
                contraparte: origem.titular,
                descricao: transferencia.descricao,
              },
            ],
          })
          return {
            corpo: comprovanteCoreSchema.parse({
              id,
              transferencia: { ...corpo, ...(contexto.chave && { idempotencia: contexto.chave }) },
              operacao,
            }),
            operacao: id,
            acao: 'operacao.efetivar',
            depois: resumoDaOperacao(operacao),
          }
        })
      },
      ajustar: (entrada, contexto) => {
        const ajuste = ajusteCoreSchema.parse(entrada)
        return escrever(contexto, ajuste, 201, (estado, instante) => {
          const conta = buscarConta(estado, parceiro, ajuste.conta)
          const credito = ajuste.tipo === 'credito'
          const valor = credito ? ajuste.valorCentavos : -ajuste.valorCentavos
          const operacao = efetivar(estado, {
            parceiro,
            tipo: 'ajuste',
            modulo: 'retaguarda',
            ator: contexto.ator,
            canal: contexto.canal,
            requisicao: contexto.requisicao,
            pedido: ajuste,
            agora: instante,
            partidas: [
              {
                conta,
                valor,
                canal: 'Crédito',
                tipo: credito ? 'Ajuste a crédito' : 'Ajuste a débito',
                contraparte: 'Administração',
                descricao: ajuste.motivo,
              },
              {
                conta: buscarInterna(estado, parceiro, 'ajustes'),
                valor: -valor,
                canal: 'Crédito',
                tipo: 'Ajuste · contrapartida',
                contraparte: conta.titular,
                descricao: ajuste.motivo,
              },
            ],
          })
          return {
            corpo: lancamentoCoreSchema.parse(operacao.lancamentos[0]),
            operacao: operacao.id,
            acao: 'operacao.efetivar',
            depois: resumoDaOperacao(operacao),
          }
        })
      },
      compensar: (id, contexto) =>
        escrever(contexto, { boleto: id }, 200, (estado, instante) => {
          const boleto = estado.boletos.find((item) => item.id === id)
          const conta = estado.contas.find(
            (item) => item.id === boleto?.conta && item.parceiro === parceiro,
          )
          if (!boleto || !conta) throw new ErroCore('boleto_inexistente')
          if (boleto.status === 'cancelado') throw new ErroCore('boleto_cancelado')
          if (boleto.status === 'compensado') return { corpo: boletoCoreSchema.parse(boleto) }
          const operacao = efetivar(estado, {
            parceiro,
            tipo: 'compensacao_boleto',
            modulo: 'cobranca',
            origem: { modulo: 'cobranca', id },
            ator: contexto.ator,
            canal: contexto.canal,
            requisicao: contexto.requisicao,
            pedido: { boleto: id },
            agora: instante,
            partidas: [
              {
                conta,
                valor: boleto.valorCentavos,
                canal: 'Cobrança',
                tipo: 'Boleto compensado',
                contraparte: boleto.pagador,
                descricao: 'Boleto ' + boleto.nossoNumero,
              },
              {
                conta: buscarInterna(estado, parceiro, 'cobranca'),
                valor: -boleto.valorCentavos,
                canal: 'Cobrança',
                tipo: 'Boleto compensado · contrapartida',
                contraparte: boleto.pagador,
                descricao: 'Boleto ' + boleto.nossoNumero,
              },
            ],
          })
          boleto.status = 'compensado'
          return {
            corpo: boletoCoreSchema.parse(boleto),
            operacao: operacao.id,
            acao: 'operacao.efetivar',
            depois: resumoDaOperacao(operacao),
          }
        }),
      estornar: (entrada, contexto) => {
        const estorno = estornoCoreSchema.parse(entrada)
        return escrever(contexto, estorno, 201, (estado, instante) => {
          const operacao = estornar(estado, parceiro, estorno.operacao, estorno.motivo, {
            ator: contexto.ator,
            canal: contexto.canal,
            requisicao: contexto.requisicao,
            agora: instante,
          })
          return {
            corpo: operacao,
            operacao: operacao.id,
            acao: 'operacao.estornar',
            depois: { estornoDe: estorno.operacao, ...resumoDaOperacao(operacao) },
          }
        })
      },
      configuracao: () =>
        leitura((estado) => {
          const vigente = configuracaoVigente(estado, parceiro)
          if (!vigente) throw new ErroCore('parceiro_indisponivel')
          return vigente
        }),
      gravarConfiguracao: (entrada, contexto) => {
        const nova = novaConfiguracaoParceiroSchema.parse(entrada)
        return escrever(contexto, nova, 201, (estado, instante) => {
          const vigente = configuracaoVigente(estado, parceiro)
          if ((vigente?.versao ?? 0) !== nova.versaoAtual) throw new ErroCore('conflito_versao')
          const versao = configuracaoParceiroVersaoSchema.parse({
            parceiro,
            versao: nova.versaoAtual + 1,
            dados: nova.dados,
            criadoEm: instante.toISOString(),
            criadoPor: contexto.ator,
          })
          estado.configuracoes.push(versao)
          // Só os campos que mudaram (ADR-001, 1.4).
          const antes: Record<string, unknown> = {}
          const depois: Record<string, unknown> = {}
          for (const [campo, valor] of Object.entries(versao.dados)) {
            const anterior = vigente?.dados[campo as keyof typeof vigente.dados]
            if (jsonCanonico(anterior) === jsonCanonico(valor)) continue
            antes[campo] = anterior ?? null
            depois[campo] = valor
          }
          return {
            corpo: versao,
            acao: 'parceiro.configuracao.alterar',
            antes: { versao: vigente?.versao ?? 0, ...antes },
            depois: { versao: versao.versao, ...depois },
          }
        })
      },
    }
  }

  return {
    doParceiro,
    restaurar: (contexto) =>
      serializar(async () => {
        const instante = agora()
        const inicial = estadoDaSemente(instante)
        gravarTrilha(
          inicial,
          {
            parceiro: null,
            acao: 'semente.restaurar',
            ator: contexto.ator,
            canal: contexto.canal,
            requisicao: contexto.requisicao,
          },
          instante,
          opcoes.ganchos,
        )
        await salvar(inicial)
      }),
    saude: () => serializar(async () => void (await ler())),
    registrarTrilha: (entrada) =>
      serializar(async () => {
        const estado = await ler()
        gravarTrilha(estado, entrada, agora(), opcoes.ganchos)
        await salvar(estado)
      }),
    trilha: () => serializar(async () => (await ler()).trilha),
  }
}

/** Resumo da operação para a trilha: só ids e valores (R-15). */
function resumoDaOperacao(operacao: ReturnType<typeof operacaoCompleta>) {
  return {
    tipo: operacao.tipo,
    lancamentos: operacao.lancamentos.map((item) => ({ conta: item.conta, valor: item.valor })),
  }
}
