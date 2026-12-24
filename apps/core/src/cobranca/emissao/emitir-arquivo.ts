import { ErroCore } from '../../erro.ts'
import { buscarConta, configuracaoVigente } from '../../estado.ts'
import type { Contexto } from '../../repositorio.ts'
import type { EstadoCobranca } from '../estado.ts'
import type { EscritaEmArquivo, PagadorDaCobranca } from '../repositorio.ts'
import { dataContabil } from './calendario.ts'
import { limiteDoBoleto } from './limite.ts'
import { planejarEmissao } from './plano.ts'
import type { EmitirBoletosCore } from './tipos.ts'

/** Pagador da conta com os dados da versão vigente (a de maior versão), ou `null`. */
function pagadorDaConta(
  cobranca: EstadoCobranca,
  parceiro: string,
  conta: string,
  id: string,
): PagadorDaCobranca | null {
  const item = cobranca.pagadores.find(
    (candidato) =>
      candidato.id === id && candidato.parceiro === parceiro && candidato.conta === conta,
  )
  const vigente = cobranca.pagadorVersoes
    .filter((candidato) => candidato.pagador === id)
    .toSorted((a, b) => b.versao - a.versao)[0]
  if (!item || !vigente) return null
  return {
    id,
    conta,
    versao: vigente.versao,
    nome: vigente.nome,
    documento: vigente.documento,
    email: vigente.email,
    telefone: vigente.telefone,
    cep: vigente.cep,
    endereco: vigente.endereco,
    grupo: vigente.grupo,
    criadoEm: item.criadoEm,
  }
}

/** Emissão sobre o estado em arquivo: planeja tudo e só então grava, num passo só (R-16). */
export function emitirEmArquivo(
  escrita: EscritaEmArquivo,
  parceiro: string,
  conta: string,
  entrada: EmitirBoletosCore,
  contexto: Contexto,
) {
  return escrita.escrever(contexto, { conta, ...entrada }, 201, (estado, instante) => {
    const configuracao = configuracaoVigente(estado, parceiro)
    if (!configuracao) throw new ErroCore('parceiro_indisponivel')
    const dadosDaConta = buscarConta(estado, parceiro, conta)
    const pedidos = new Set(entrada.boletos.map((item) => item.cedenteId))
    const cedentes = new Map(
      estado.cobranca.cedentes
        .filter(
          (item) => item.parceiro === parceiro && item.conta === conta && pedidos.has(item.id),
        )
        .map((item) => [item.id, item]),
    )

    const plano = planejarEmissao({
      parceiro,
      conta,
      ator: contexto.ator,
      chave: contexto.chave ?? contexto.requisicao,
      instante,
      hoje: dataContabil(instante),
      banco: configuracao.dados.banco.codigo,
      limiteCentavos: limiteDoBoleto(configuracao.dados),
      situacaoConta: dadosDaConta.situacao,
      pedido: entrada,
      cedentes,
      pagadorCadastrado:
        entrada.pagador.tipo === 'cadastrado'
          ? pagadorDaConta(estado.cobranca, parceiro, conta, entrada.pagador.id)
          : null,
    })

    // Daqui em diante nada recusa: o estado só muda com o plano inteiro aprovado (CB-11).
    const cobranca = estado.cobranca
    if (plano.pagadorNovo) {
      cobranca.pagadores.push(plano.pagadorNovo.pagador)
      cobranca.pagadorVersoes.push(plano.pagadorNovo.versao)
    }
    if (plano.serie) cobranca.series.push(plano.serie)
    for (const [id, ultimo] of plano.ultimos) {
      const cedente = cobranca.cedentes.find((item) => item.id === id)!
      cedente.ultimoNossoNumero = ultimo
    }
    let seq = cobranca.eventos.reduce((maior, item) => Math.max(maior, item.seq), 0)
    for (const item of plano.boletos) {
      cobranca.boletos.push(item.boleto)
      cobranca.nossosNumeros.push(item.nossoNumero)
      cobranca.registros.push(item.registro)
      cobranca.eventos.push({ ...item.evento, seq: ++seq })
      cobranca.envios.push(item.envio)
    }
    return {
      corpo: plano.resposta,
      acao: 'cobranca.boletos.emitir',
      depois: plano.resumoParaTrilha,
    }
  })
}
