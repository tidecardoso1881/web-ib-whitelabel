import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import {
  contaCoreSchema,
  lancamentoCoreSchema,
  comprovanteCoreSchema,
  transferenciaCoreSchema,
  ajusteCoreSchema,
  type ContaCore,
  type PeriodoCore,
  type LancamentoCore,
  type AjusteCore,
  type TransferenciaCore,
  type ComprovanteCore,
} from '@ib/contratos/core-contas'
import { boletoCoreSchema, type BoletoCore } from '@ib/contratos/core-boletos'
import { boletosIniciais, hoje, semente } from './semente.ts'

export interface RepositorioCore {
  listarBoletos(status?: BoletoCore['status']): Promise<BoletoCore[]>
  compensar(id: string): Promise<BoletoCore>
  listarContas(): Promise<ContaCore[]>
  conta(id: string): Promise<ContaCore>
  lancamentos(id: string, periodo: PeriodoCore): Promise<LancamentoCore[]>
  transferir(entrada: TransferenciaCore): Promise<ComprovanteCore>
  ajustar(entrada: AjusteCore): Promise<LancamentoCore>
  restaurar(): Promise<void>
}

export class ErroCore extends Error {
  readonly status: 400 | 404 | 409 | 422
  readonly erro: string
  constructor(status: ErroCore['status'], erro: string, mensagem: string) {
    super(mensagem)
    this.status = status
    this.erro = erro
  }
}

const estadoSchema = z.object({
  boletos: boletoCoreSchema.array().default(boletosIniciais),
  contas: contaCoreSchema.array(),
  lancamentos: lancamentoCoreSchema.array(),
  comprovantes: comprovanteCoreSchema.array(),
})
type Estado = z.infer<typeof estadoSchema>

function buscar(estado: Estado, id: string) {
  const conta = estado.contas.find((item) => item.id === id)
  if (!conta) throw new ErroCore(404, 'conta_inexistente', 'Conta não encontrada.')
  return conta
}

function registrar(
  estado: Estado,
  conta: ContaCore,
  dados: Omit<LancamentoCore, 'conta' | 'id' | 'status'>,
) {
  const saldo = conta.saldo + dados.valor
  if (saldo < 0) throw new ErroCore(422, 'saldo_insuficiente', 'Saldo insuficiente.')
  if (!Number.isSafeInteger(saldo))
    throw new ErroCore(422, 'saldo_invalido', 'Saldo acima do limite.')
  conta.saldo = saldo
  const movimento: LancamentoCore = {
    ...dados,
    id: randomUUID(),
    conta: conta.id,
    status: 'efetivado',
  }
  estado.lancamentos.unshift(movimento)
  return movimento
}

export function repositorioLocal(pasta = join(import.meta.dirname, '../.dados')): RepositorioCore {
  const arquivo = join(pasta, 'core.json')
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
      return estadoSchema.parse(JSON.parse(await readFile(arquivo, 'utf8')))
    } catch (erro) {
      if (!(erro instanceof Error && 'code' in erro && erro.code === 'ENOENT')) throw erro
      const inicial = semente()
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
  return {
    listarContas: () => serializar(async () => (await ler()).contas),
    listarBoletos: (status) =>
      serializar(async () => {
        const { boletos } = await ler()
        return status ? boletos.filter((boleto) => boleto.status === status) : boletos
      }),
    compensar: (id) =>
      serializar(async () => {
        const estado = await ler()
        const boleto = estado.boletos.find((item) => item.id === id)
        if (!boleto) throw new ErroCore(404, 'boleto_inexistente', 'Boleto não encontrado.')
        if (boleto.status === 'cancelado')
          throw new ErroCore(409, 'boleto_cancelado', 'Boleto cancelado.')
        if (boleto.status === 'compensado') return boleto
        registrar(estado, buscar(estado, boleto.conta), {
          data: hoje(),
          canal: 'Cobrança',
          tipo: 'Boleto compensado',
          contraparte: boleto.pagador,
          descricao: 'Boleto ' + boleto.nossoNumero,
          valor: boleto.valorCentavos,
          origem: { modulo: 'cobranca', id },
        })
        boleto.status = 'compensado'
        await salvar(estado)
        return boleto
      }),
    conta: (id) => serializar(async () => buscar(await ler(), id)),
    lancamentos: (id, { de, ate }) =>
      serializar(async () => {
        const estado = await ler()
        buscar(estado, id)
        return estado.lancamentos.filter(
          (item) =>
            item.conta === id &&
            (!de || item.data >= de) &&
            (!ate || item.data.slice(0, 10) <= ate),
        )
      }),
    transferir: (entrada) =>
      serializar(async () => {
        const transferencia = transferenciaCoreSchema.parse(entrada)
        const estado = await ler()
        const anterior = estado.comprovantes.find(
          (item) => item.transferencia.idempotencia === transferencia.idempotencia,
        )
        if (anterior) {
          if (!isDeepStrictEqual(anterior.transferencia, transferencia))
            throw new ErroCore(409, 'chave_em_uso', 'Chave já usada em outra transferência.')
          return anterior
        }
        const origem = buscar(estado, transferencia.origem)
        const destino = buscar(estado, transferencia.destino)
        const comprovante = { id: randomUUID(), transferencia }
        const dados = {
          data: hoje(),
          descricao: transferencia.descricao,
          origem: { modulo: 'transferencias', id: comprovante.id },
        }
        registrar(estado, origem, {
          ...dados,
          canal: 'TEF',
          tipo: 'TEF enviada',
          contraparte: destino.titular,
          valor: -transferencia.valorCentavos,
        })
        registrar(estado, destino, {
          ...dados,
          canal: 'TEF',
          tipo: 'TEF recebida',
          contraparte: origem.titular,
          valor: transferencia.valorCentavos,
        })
        estado.comprovantes.push(comprovante)
        await salvar(estado)
        return comprovante
      }),
    ajustar: (entrada) =>
      serializar(async () => {
        const ajuste = ajusteCoreSchema.parse(entrada)
        const estado = await ler()
        const credito = ajuste.tipo === 'credito'
        const movimento = registrar(estado, buscar(estado, ajuste.conta), {
          data: hoje(),
          canal: 'Crédito',
          tipo: credito ? 'Ajuste a crédito' : 'Ajuste a débito',
          contraparte: 'Administração',
          descricao: ajuste.motivo,
          valor: credito ? ajuste.valorCentavos : -ajuste.valorCentavos,
        })
        await salvar(estado)
        return movimento
      }),
    restaurar: () => serializar(() => salvar(semente())),
  }
}
