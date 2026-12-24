import type { CedenteCore, NovoCedenteCore, SalvarPagadorCore } from '@ib/contratos/core-fundacao'
import type { Efeito } from '../../efeitos.ts'
import { ErroCore } from '../../erro.ts'
import type { Estado } from '../../estado.ts'
import type { CedenteDaCobranca, PagadorDaCobranca } from '../repositorio.ts'
import {
  dadosDoPedido,
  efeitoAtribuicao,
  efeitoCedenteCriado,
  efeitoGrupoCriado,
  efeitoPagadorSalvo,
  efeitoSituacaoDoCedente,
  exigirGrupo,
  exigirPagador,
  novaVersao,
  novoIdDeCedente,
  novoIdDePagador,
  semRepetidos,
  versaoComGrupo,
  guardar,
  type PagadorGuardado,
  type VersaoNova,
} from './regras.ts'

// Camada de arquivo do cadastro: lê e grava `estado.cobranca` dentro da escrita atômica do repositório
// em arquivo (que cuida da idempotência, da trilha e da gravação). Toda leitura filtra o parceiro (R-17).
// Cada função confere tudo antes de mudar o estado, para uma recusa nunca deixar mudança pela metade.

export interface Quem {
  parceiro: string
  ator: string
}

const contaExiste = (estado: Estado, { parceiro }: Quem, conta: string) =>
  estado.contas.some((item) => item.id === conta && item.parceiro === parceiro)

const grupoExiste = (estado: Estado, { parceiro }: Quem, conta: string, nome: string) =>
  estado.cobranca.grupos.some(
    (item) => item.parceiro === parceiro && item.conta === conta && item.nome === nome,
  )

function cedenteDe(estado: Estado, { parceiro }: Quem, conta: string, id: string) {
  const achado = estado.cobranca.cedentes.find(
    (item) => item.id === id && item.parceiro === parceiro && item.conta === conta,
  )
  return achado
}

/** Versão vigente (a maior) do pagador da conta, ou `null` se ele não é desta conta e deste parceiro. */
function vigente(
  estado: Estado,
  { parceiro }: Quem,
  conta: string,
  id: string,
): PagadorDaCobranca | null {
  const cabecalho = estado.cobranca.pagadores.find(
    (item) => item.id === id && item.parceiro === parceiro && item.conta === conta,
  )
  if (!cabecalho) return null
  let maior: (typeof estado.cobranca.pagadorVersoes)[number] | undefined
  for (const versao of estado.cobranca.pagadorVersoes)
    if (
      versao.pagador === id &&
      versao.parceiro === parceiro &&
      (!maior || versao.versao > maior.versao)
    )
      maior = versao
  if (!maior) return null
  return {
    id,
    conta,
    versao: maior.versao,
    nome: maior.nome,
    documento: maior.documento,
    email: maior.email,
    telefone: maior.telefone,
    cep: maior.cep,
    endereco: maior.endereco,
    grupo: maior.grupo,
    criadoEm: cabecalho.criadoEm,
  }
}

function gravarVersao(estado: Estado, { parceiro }: Quem, versao: VersaoNova) {
  estado.cobranca.pagadorVersoes.push({
    pagador: versao.pagador,
    versao: versao.versao,
    parceiro,
    conta: versao.conta,
    nome: versao.nome,
    documento: versao.documento,
    email: versao.email,
    telefone: versao.telefone,
    cep: versao.cep,
    endereco: versao.endereco,
    grupo: versao.grupo,
    ator: versao.ator,
    criadoEm: versao.criadoEm,
  })
}

export function criarCedente(
  estado: Estado,
  instante: Date,
  quem: Quem,
  conta: string,
  entrada: NovoCedenteCore,
): Efeito<CedenteCore> {
  if (!contaExiste(estado, quem, conta)) throw new ErroCore('conta_inexistente')
  if (
    estado.cobranca.cedentes.some(
      (item) => item.parceiro === quem.parceiro && item.codigoCedente === entrada.codigoCedente,
    )
  )
    throw new ErroCore('codigo_cedente_em_uso')
  const cedente = {
    id: novoIdDeCedente(),
    parceiro: quem.parceiro,
    conta,
    nome: entrada.nome,
    documento: entrada.documento,
    codigoCedente: entrada.codigoCedente,
    ultimoNossoNumero: 0,
    situacao: 'ativo' as const,
    criadoPor: quem.ator,
    criadoEm: instante.toISOString(),
  }
  estado.cobranca.cedentes.push(cedente)
  return efeitoCedenteCriado(cedente, entrada.motivo)
}

export function situacaoDoCedente(
  estado: Estado,
  quem: Quem,
  conta: string,
  id: string,
  situacao: CedenteDaCobranca['situacao'],
): Efeito<CedenteCore> {
  if (!contaExiste(estado, quem, conta)) throw new ErroCore('conta_inexistente')
  const cedente = cedenteDe(estado, quem, conta, id)
  if (!cedente) throw new ErroCore('cedente_inexistente')
  const efeito = efeitoSituacaoDoCedente(cedente, situacao)
  cedente.situacao = situacao
  return efeito
}

export function criarGrupo(
  estado: Estado,
  instante: Date,
  quem: Quem,
  conta: string,
  nome: string,
): Efeito<string> {
  if (grupoExiste(estado, quem, conta, nome)) throw new ErroCore('grupo_existente')
  estado.cobranca.grupos.push({
    conta,
    nome,
    parceiro: quem.parceiro,
    criadoPor: quem.ator,
    criadoEm: instante.toISOString(),
  })
  return efeitoGrupoCriado(conta, nome)
}

export function criarPagador(
  estado: Estado,
  instante: Date,
  quem: Quem,
  conta: string,
  entrada: SalvarPagadorCore,
): Efeito<PagadorGuardado> {
  if (entrada.grupo !== undefined) exigirGrupo(grupoExiste(estado, quem, conta, entrada.grupo))
  const id = novoIdDePagador()
  const versao = novaVersao(
    {
      pagador: id,
      conta,
      dados: dadosDoPedido(entrada.dados),
      grupoPedido: entrada.grupo,
      ator: quem.ator,
      instante,
    },
    null,
  )
  estado.cobranca.pagadores.push({
    id,
    parceiro: quem.parceiro,
    conta,
    criadoEm: instante.toISOString(),
  })
  gravarVersao(estado, quem, versao)
  return efeitoPagadorSalvo(versao, null)
}

export function atualizarPagador(
  estado: Estado,
  instante: Date,
  quem: Quem,
  conta: string,
  id: string,
  entrada: SalvarPagadorCore,
): Efeito<PagadorGuardado> {
  const atual = exigirPagador(vigente(estado, quem, conta, id))
  if (entrada.grupo !== undefined) exigirGrupo(grupoExiste(estado, quem, conta, entrada.grupo))
  const versao = novaVersao(
    {
      pagador: id,
      conta,
      dados: dadosDoPedido(entrada.dados),
      grupoPedido: entrada.grupo,
      ator: quem.ator,
      instante,
    },
    atual,
  )
  gravarVersao(estado, quem, versao)
  return efeitoPagadorSalvo(versao, atual)
}

export function adicionarAoGrupo(
  estado: Estado,
  instante: Date,
  quem: Quem,
  conta: string,
  grupo: string,
  ids: readonly string[],
): Efeito<PagadorGuardado[]> {
  exigirGrupo(grupoExiste(estado, quem, conta, grupo))
  const pedidos = semRepetidos(ids)
  const vigentes = pedidos.map((id) => exigirPagador(vigente(estado, quem, conta, id)))
  // A lista volta na ordem do cadastro, a mesma da listagem.
  const posicao = (id: string) => estado.cobranca.pagadores.findIndex((item) => item.id === id)
  vigentes.sort((a, b) => posicao(a.id) - posicao(b.id))
  const alterados: string[] = []
  const selecionados = vigentes.map((atual): PagadorGuardado => {
    if (atual.grupo === grupo) return guardar({ pagador: atual.id, ...atual })
    const versao = versaoComGrupo(atual, grupo, quem.ator, instante)
    gravarVersao(estado, quem, versao)
    alterados.push(atual.id)
    return guardar(versao)
  })
  return efeitoAtribuicao(conta, grupo, selecionados, alterados)
}

/** Versões já gravadas, para devolver o pagador por inteiro no lugar da referência guardada (CB-62). */
export function lerVersoes(
  estado: Estado,
  { parceiro }: Quem,
  conta: string,
  refs: readonly PagadorGuardado[],
) {
  return refs.map((ref) => {
    const achada = estado.cobranca.pagadorVersoes.find(
      (item) =>
        item.pagador === ref.id &&
        item.versao === ref.versao &&
        item.parceiro === parceiro &&
        item.conta === conta,
    )
    if (!achada) throw new Error('Versão do pagador guardada não foi encontrada.')
    return { id: ref.id, ...achada }
  })
}
