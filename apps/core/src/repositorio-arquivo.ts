import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  ajusteCoreSchema,
  contaCoreSchema,
  transferenciaCoreSchema,
} from '@ib/contratos/core-contas'
import { estornoCoreSchema, novaConfiguracaoParceiroSchema } from '@ib/contratos/core-fundacao'
import { cobrancaEmArquivo } from './cobranca/arquivo.ts'
import {
  efeitoAjustar,
  efeitoCompensar,
  efeitoConfiguracao,
  efeitoEstornar,
  efeitoTransferir,
  type Efeito,
} from './efeitos.ts'
import {
  efeitoAbrirConta,
  efeitoAprovarAbertura,
  efeitoCadastrarEmpresa,
  efeitoHabilitarParceiro,
  efeitoLiberarConta,
  efeitoVerificarEmpresa,
  efeitoVincularMaster,
  obterEmpresa,
  obterPedido,
} from './efeitos-empresa.ts'
import {
  aprovacaoAberturaSchema,
  liberacaoContaSchema,
  novaEmpresaSchema,
  novoMasterSchema,
  verificacaoEmpresaSchema,
  type AberturaAceita,
  type Empresa,
  type Habilitacao,
  type PedidoConta,
} from './empresa.ts'
import { ErroCore } from './erro.ts'
import {
  conferirDataDoSaldo,
  contaNaoApareceAoLeitor,
  lancamentoNaoApareceAoLeitor,
  lancamentosLidos,
  montarSaldo,
  paginaDoExtratoEmMemoria,
  podeLer,
  type Leitor,
  saldoNoFimDoDia,
} from './leitura-conta.ts'
import { buscarConta, completar, configuracaoVigente, estadoSchema, type Estado } from './estado.ts'
import { buscarRegistro, resumoDoPedido } from './idempotencia.ts'
import type {
  Contexto,
  RepositorioCore,
  RepositorioParceiro,
  Resultado,
  SituacaoParceiro,
} from './repositorio.ts'
import { estadoDaSemente, hoje } from './semente.ts'
import { gravarTrilha, type EntradaTrilha, type GanchosTrilha } from './trilha.ts'

const ERROS_TRANSITORIOS_DO_RENAME = new Set(['EPERM', 'EBUSY', 'EACCES'])
const TENTATIVAS_DO_RENAME = 5

/**
 * No Windows o rename sobre o arquivo de estado falha com EPERM/EBUSY/EACCES por instantes quando
 * antivírus ou indexador o seguram. Até 5 tentativas, espera de 10 a 50 ms, só para esses códigos;
 * qualquer outro erro sobe na hora.
 */
export async function renomearComRetentativa(
  de: string,
  para: string,
  renomear: (de: string, para: string) => Promise<void> = rename,
  esperar: (ms: number) => Promise<void> = (ms) => new Promise((ok) => setTimeout(ok, ms)),
): Promise<void> {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await renomear(de, para)
    } catch (erro) {
      const codigo = erro instanceof Error && 'code' in erro ? String(erro.code) : ''
      if (!ERROS_TRANSITORIOS_DO_RENAME.has(codigo) || tentativa >= TENTATIVAS_DO_RENAME) throw erro
      await esperar(tentativa * 10)
    }
  }
}

export interface OpcoesArquivo {
  /** Relógio. Os testes fixam o instante (T-18). */
  agora?: () => Date
  ganchos?: GanchosTrilha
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
      await renomearComRetentativa(temporario, arquivo)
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
          const corpo = {
            erro: erro.erro,
            mensagem: erro.message,
            ...(erro.detalhes && { detalhes: erro.detalhes }),
          }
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
    /** A conta, se o leitor puder lê-la; senão a mesma recusa do saldo (B-1). */
    const contaLegivel = (estado: Estado, id: string, leitor: Leitor) => {
      const conta = estado.contas.find((item) => item.id === id && item.parceiro === parceiro)
      const pessoas = estado.vinculosMaster
        .filter((item) => item.conta === id && item.parceiro === parceiro)
        .map((item) => item.pessoa)
      if (!conta || !podeLer(conta, pessoas, leitor)) throw contaNaoApareceAoLeitor()
      return conta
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
      saldo: (id, leitor, em) =>
        leitura((estado) => {
          const conta = contaLegivel(estado, id, leitor)
          conferirDataDoSaldo(em, hoje(agora()))
          const lancamentos = estado.lancamentos.filter((item) => item.conta === id)
          return montarSaldo(id, em ? saldoNoFimDoDia(lancamentos, em) : conta.saldo, em)
        }),
      extrato: (id, leitor, filtros) =>
        leitura((estado) => {
          const conta = contaLegivel(estado, id, leitor)
          const daConta = estado.lancamentos.filter((item) => item.conta === id)
          return paginaDoExtratoEmMemoria(
            lancamentosLidos(daConta, conta.saldo),
            filtros,
            hoje(agora()),
          )
        }),
      lancamento: (id, leitor, lancamento) =>
        leitura((estado) => {
          const conta = contaLegivel(estado, id, leitor)
          const daConta = estado.lancamentos.filter((item) => item.conta === id)
          const achado = lancamentosLidos(daConta, conta.saldo).find(
            (item) => item.lancamento.id === lancamento,
          )
          if (!achado) throw lancamentoNaoApareceAoLeitor()
          return achado.lancamento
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
        return escrever(contexto, corpo, 201, (estado, instante) =>
          efeitoTransferir({ parceiro, contexto, estado, instante }, transferencia, corpo),
        )
      },
      ajustar: (entrada, contexto) => {
        const ajuste = ajusteCoreSchema.parse(entrada)
        return escrever(contexto, ajuste, 201, (estado, instante) =>
          efeitoAjustar({ parceiro, contexto, estado, instante }, ajuste),
        )
      },
      compensar: (id, contexto) =>
        escrever(contexto, { boleto: id }, 200, (estado, instante) =>
          efeitoCompensar({ parceiro, contexto, estado, instante }, id),
        ),
      estornar: (entrada, contexto) => {
        const estorno = estornoCoreSchema.parse(entrada)
        return escrever(contexto, estorno, 201, (estado, instante) =>
          efeitoEstornar({ parceiro, contexto, estado, instante }, estorno),
        )
      },
      configuracao: () =>
        leitura((estado) => {
          const vigente = configuracaoVigente(estado, parceiro)
          if (!vigente) throw new ErroCore('parceiro_indisponivel')
          return vigente
        }),
      gravarConfiguracao: (entrada, contexto) => {
        const nova = novaConfiguracaoParceiroSchema.parse(entrada)
        return escrever(contexto, nova, 201, (estado, instante) =>
          efeitoConfiguracao({ parceiro, contexto, estado, instante }, nova),
        )
      },
      habilitar: (motivo, contexto) =>
        escrever(contexto, { motivo }, 201, (estado, instante) =>
          efeitoHabilitarParceiro({ parceiro, contexto, estado, instante }, motivo),
        ) as Promise<Resultado<Habilitacao>>,
      cadastrarEmpresa: (entrada, contexto) => {
        const nova = novaEmpresaSchema.parse(entrada)
        return escrever(contexto, nova, 201, (estado, instante) =>
          efeitoCadastrarEmpresa({ parceiro, contexto, estado, instante }, nova),
        ) as Promise<Resultado<Empresa>>
      },
      empresa: (id) => leitura((estado) => obterEmpresa(estado.empresas, parceiro, id)),
      verificarEmpresa: (id, entrada, contexto) => {
        const verificacao = verificacaoEmpresaSchema.parse(entrada)
        return escrever(contexto, { empresa: id, ...verificacao }, 201, (estado, instante) =>
          efeitoVerificarEmpresa({ parceiro, contexto, estado, instante }, id, verificacao),
        ) as Promise<Resultado<Empresa>>
      },
      pedirAbertura: (id, contexto) =>
        escrever(contexto, { empresa: id }, 201, (estado, instante) =>
          efeitoAbrirConta({ parceiro, contexto, estado, instante }, id),
        ) as Promise<Resultado<AberturaAceita>>,
      pedido: (id) => leitura((estado) => obterPedido(estado, parceiro, id)),
      aprovarAbertura: (id, entrada, contexto) => {
        const aprovacao = aprovacaoAberturaSchema.parse(entrada)
        return escrever(contexto, { pedido: id, ...aprovacao }, 201, (estado, instante) =>
          efeitoAprovarAbertura({ parceiro, contexto, estado, instante }, id, aprovacao),
        ) as Promise<Resultado<PedidoConta>>
      },
      vincularMaster: (conta, entrada, contexto) => {
        const novo = novoMasterSchema.parse(entrada)
        return escrever(contexto, { conta, ...novo }, 201, (estado, instante) =>
          efeitoVincularMaster({ parceiro, contexto, estado, instante }, conta, novo),
        ) as Promise<Resultado<PedidoConta>>
      },
      liberarConta: (conta, entrada, contexto) => {
        const liberacao = liberacaoContaSchema.parse(entrada)
        return escrever(contexto, { conta, ...liberacao }, 201, (estado, instante) =>
          efeitoLiberarConta({ parceiro, contexto, estado, instante }, conta, liberacao),
        ) as Promise<Resultado<PedidoConta>>
      },
      cobranca: () => cobrancaEmArquivo({ parceiro, agora, leitura, escrever }),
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
