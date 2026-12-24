import { existsSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { ConfiguracaoParceiroVersao, RotaCore } from '@ib/contratos/core-fundacao'
import { ErroCore } from '../erro.ts'
import type { Contexto } from '../repositorio.ts'
import type { EntradaTrilha } from '../trilha.ts'
import type { CobrancaDoParceiro } from './repositorio.ts'

// Roteador da cobrança (mapa de aderência 4.1). É o único desvio de `servidor.ts` para a cobrança:
// rotas `cobranca.*` (IB), `admin.cobranca.*` (retaguarda) e `publico.links.*` (pagador, sem `X-Ator`).
// O servidor já autenticou, validou cabeçalhos, caminho, consulta e corpo e conferiu a chave de
// idempotência; o roteador aplica o que é da cobrança e entrega ao manipulador da frente:
//   1. rota sem manipulador: `404 nao_encontrado`, sem conferir nada e sem gravar nada;
//   2. produto `cobranca` desligado no parceiro: `403 produto_indisponivel` (menos na retaguarda);
//   3. rota do IB com `{conta}`: a conta só aparece ao Master vinculado (D1), senão `404 conta_inexistente`;
//   4. leitura da retaguarda: `X-Motivo` obrigatório (D7) e acesso registrado na trilha;
//   5. recusa em rota de escrita deixa rastro na trilha (sem detalhe interno).
//
// COMO UMA FRENTE ENTRA: cria `cobranca/<frente>/rotas.ts` com `export const rotas`, um objeto
// `{ '<id da rota>': manipulador }`. O roteador descobre as pastas sozinho: nenhuma frente edita este
// arquivo, o `servidor.ts`, o `repositorio*.ts` nem o `estado.ts`. Um id repetido entre frentes, ou que
// não seja de cobrança, derruba o carregamento (defeito de código, nunca resposta ao cliente).

export type PapelDoChamador = 'bff' | 'retaguarda' | 'sem-token'

/** O que o servidor entrega à frente, já validado. Nada aqui vem do corpo sem passar pelo contrato. */
export interface PedidoCobranca {
  rota: RotaCore
  parceiro: string
  /** Parâmetros do caminho, já decodificados e validados por `caminhoParametros`. */
  parametros: Record<string, string>
  /** Consulta validada por `rota.consulta`; `undefined` se a rota não tem. */
  filtros: unknown
  /** Corpo validado por `rota.pedido`; `undefined` se a rota não tem. */
  entrada: unknown
  contexto: Contexto
  papel: PapelDoChamador
  /** `X-Ator` como veio (`vinculo:<id>` do Master no IB). Em rota pública não existe. */
  ator: string | undefined
  cobranca: CobrancaDoParceiro
}

export interface RespostaCobranca {
  status: number
  corpo: unknown
  /** Veio da tabela de idempotência (`Idempotent-Replayed: true`). */
  repetida?: boolean
}

export type ManipuladorCobranca = (pedido: PedidoCobranca) => Promise<RespostaCobranca>
export type TabelaDeRotas = Readonly<Record<string, ManipuladorCobranca>>

/** O que o roteador pede ao servidor além do pedido: a configuração do parceiro e a trilha. */
export interface ApoioDoRoteador {
  configuracao(): Promise<ConfiguracaoParceiroVersao>
  registrarTrilha(entrada: EntradaTrilha): Promise<void>
}

const PREFIXOS = ['cobranca.', 'admin.cobranca.', 'publico.links.']

export const ehRotaDeCobranca = (id: string) => PREFIXOS.some((prefixo) => id.startsWith(prefixo))
/** Rota do pagador do link: sem sessão e sem `X-Ator` (ator `publico:<link>`, da frente H). */
export const ehRotaPublica = (id: string) => id.startsWith('publico.')

const PASTA_DAS_FRENTES = import.meta.dirname

/** Lê `cobranca/<frente>/rotas.ts` de cada pasta. Ordem de nome, para o resultado não variar. */
export async function carregarRotasDasFrentes(pasta = PASTA_DAS_FRENTES): Promise<TabelaDeRotas> {
  const tabela: Record<string, ManipuladorCobranca> = {}
  const donos = new Map<string, string>()
  const pastas = (await readdir(pasta, { withFileTypes: true }))
    .filter((item) => item.isDirectory())
    .map((item) => item.name)
    .toSorted()
  for (const frente of pastas) {
    const arquivo = join(pasta, frente, 'rotas.ts')
    if (!existsSync(arquivo)) continue
    const modulo = (await import(pathToFileURL(arquivo).href)) as { rotas?: unknown }
    if (typeof modulo.rotas !== 'object' || modulo.rotas === null)
      throw new Error('cobranca/' + frente + '/rotas.ts precisa exportar `rotas`.')
    for (const [id, manipulador] of Object.entries(modulo.rotas)) {
      if (!ehRotaDeCobranca(id))
        throw new Error('cobranca/' + frente + ': ' + id + ' não é rota de cobrança.')
      if (typeof manipulador !== 'function')
        throw new Error('cobranca/' + frente + ': ' + id + ' precisa ser uma função.')
      const outro = donos.get(id)
      if (outro)
        throw new Error(id + ' está em cobranca/' + outro + ' e em cobranca/' + frente + '.')
      donos.set(id, frente)
      tabela[id] = manipulador as ManipuladorCobranca
    }
  }
  return tabela
}

let carregadas: Promise<TabelaDeRotas> | undefined
function rotasDasFrentes() {
  carregadas ??= carregarRotasDasFrentes().catch((erro: unknown) => {
    carregadas = undefined // defeito de código: a próxima chamada tenta de novo
    throw erro
  })
  return carregadas
}

/** Vai da rota do contrato ao manipulador da frente, aplicando as regras comuns da cobrança. */
export async function rotearCobranca(
  pedido: Omit<PedidoCobranca, 'cobranca'> & { cobranca: () => CobrancaDoParceiro },
  apoio: ApoioDoRoteador,
  rotas?: TabelaDeRotas,
): Promise<RespostaCobranca> {
  const { rota } = pedido
  const manipulador = (rotas ?? (await rotasDasFrentes()))[rota.id]
  if (!manipulador) throw new ErroCore('nao_encontrado')
  const cobranca = pedido.cobranca()
  const completo: PedidoCobranca = { ...pedido, cobranca }
  const leituraDaRetaguarda = rota.admin && !rota.escrita && pedido.papel === 'retaguarda'

  async function executar() {
    if (!rota.admin && !(await apoio.configuracao()).dados.produtos.includes('cobranca'))
      throw new ErroCore('produto_indisponivel')
    if (!rota.admin && !ehRotaPublica(rota.id) && pedido.parametros.conta)
      await cobranca.contaDoMaster(pedido.parametros.conta, pedido.ator)
    if (leituraDaRetaguarda && !pedido.contexto.motivo)
      throw new ErroCore('entrada_invalida', [{ campo: 'X-Motivo', problema: 'obrigatório' }])
    const resposta = await manipulador(completo)
    if (leituraDaRetaguarda)
      await apoio.registrarTrilha({
        parceiro: pedido.parceiro,
        acao: 'acesso_dado_cliente',
        ator: pedido.contexto.ator,
        canal: pedido.contexto.canal,
        requisicao: pedido.contexto.requisicao,
        motivo: pedido.contexto.motivo,
        depois: { rota: rota.id },
      })
    return resposta
  }

  try {
    return await executar()
  } catch (erro) {
    // Recusa em escrita deixa rastro: quem pediu, qual rota e por qual motivo, sem detalhe interno.
    if (erro instanceof ErroCore && rota.escrita)
      await apoio
        .registrarTrilha({
          parceiro: pedido.parceiro,
          acao: 'cobranca.recusar',
          ator: pedido.contexto.ator,
          canal: pedido.contexto.canal,
          requisicao: pedido.contexto.requisicao,
          motivo: pedido.contexto.motivo,
          depois: { rota: rota.id, erro: erro.erro },
        })
        .catch(() => undefined)
    throw erro
  }
}
