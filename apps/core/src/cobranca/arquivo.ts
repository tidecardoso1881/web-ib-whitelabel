import type { Efeito } from '../efeitos.ts'
import type { Estado } from '../estado.ts'
import { contaNaoApareceAoLeitor, podeLer } from '../leitura-conta.ts'
import type { Contexto, Resultado } from '../repositorio.ts'
import type {
  BoletoDaCobranca,
  CedenteDaCobranca,
  CobrancaDoParceiro,
  PagadorDaCobranca,
} from './repositorio.ts'
import type { EstadoCobranca, PagadorVersaoArquivo } from './estado.ts'

// Implementação em arquivo da porta da cobrança. Lê o campo `cobranca` do estado; a escrita é a
// mesma `escrever` do repositório em arquivo (idempotência, trilha e gravação num passo só).

export interface AmarracaoArquivo {
  parceiro: string
  /** Relógio do repositório; sem ele vale o relógio real. */
  agora?: () => Date
  leitura<T>(ler: (estado: Estado) => T): Promise<T>
  escrever<T>(
    contexto: Contexto,
    corpoNormalizado: unknown,
    statusOk: 200 | 201,
    efeito: (estado: Estado, instante: Date) => Efeito<T>,
  ): Promise<Resultado<T>>
}

/** Versão vigente de cada pagador da conta (a de maior versão). */
function vigentes(cobranca: EstadoCobranca, parceiro: string, conta: string) {
  const maiores = new Map<string, PagadorVersaoArquivo>()
  for (const versao of cobranca.pagadorVersoes) {
    if (versao.parceiro !== parceiro || versao.conta !== conta) continue
    const atual = maiores.get(versao.pagador)
    if (!atual || versao.versao > atual.versao) maiores.set(versao.pagador, versao)
  }
  return cobranca.pagadores
    .filter((item) => item.parceiro === parceiro && item.conta === conta)
    .flatMap((item): PagadorDaCobranca[] => {
      const versao = maiores.get(item.id)
      if (!versao) return []
      return [
        {
          id: item.id,
          conta,
          versao: versao.versao,
          nome: versao.nome,
          documento: versao.documento,
          email: versao.email,
          telefone: versao.telefone,
          cep: versao.cep,
          endereco: versao.endereco,
          grupo: versao.grupo,
          criadoEm: item.criadoEm,
        },
      ]
    })
}

const paraCedente = (item: EstadoCobranca['cedentes'][number]): CedenteDaCobranca => ({
  id: item.id,
  conta: item.conta,
  nome: item.nome,
  documento: item.documento,
  codigoCedente: item.codigoCedente,
  ultimoNossoNumero: item.ultimoNossoNumero,
  situacao: item.situacao,
  criadoPor: item.criadoPor,
  criadoEm: item.criadoEm,
})

export function cobrancaEmArquivo({
  parceiro,
  agora = () => new Date(),
  leitura,
  escrever,
}: AmarracaoArquivo): CobrancaDoParceiro {
  const boletosDaConta = (estado: Estado, conta: string): BoletoDaCobranca[] =>
    estado.cobranca.boletos
      .filter((item) => item.parceiro === parceiro && item.conta === conta)
      .flatMap((item) => {
        const registro = estado.cobranca.registros.find(
          (candidato) => candidato.boleto === item.id && candidato.versao === item.versaoRegistro,
        )
        // Boleto sem a versão vigente é defeito do estado: não aparece, em vez de quebrar a lista.
        return registro ? [{ ...item, registro }] : []
      })
      .toReversed()

  return {
    armazenamento: 'arquivo',
    escritaEmArquivo: { escrever, ler: leitura },
    agora,
    contaDoMaster: (conta, ator) =>
      leitura((estado) => {
        const achada = estado.contas.find((item) => item.id === conta && item.parceiro === parceiro)
        const pessoas = estado.vinculosMaster
          .filter((item) => item.conta === conta && item.parceiro === parceiro)
          .map((item) => item.pessoa)
        // `retaguarda: false`: a rota do IB só atende o Master vinculado, qualquer que seja o token.
        if (!achada || !podeLer(achada, pessoas, { retaguarda: false, ator }))
          throw contaNaoApareceAoLeitor()
        return { id: achada.id, situacao: achada.situacao }
      }),
    cedentes: (conta) =>
      leitura((estado) =>
        estado.cobranca.cedentes
          .filter((item) => item.parceiro === parceiro && item.conta === conta)
          .map(paraCedente),
      ),
    cedente: (conta, id) =>
      leitura((estado) => {
        const achado = estado.cobranca.cedentes.find(
          (item) => item.id === id && item.parceiro === parceiro && item.conta === conta,
        )
        return achado ? paraCedente(achado) : null
      }),
    pagadores: (conta) => leitura((estado) => vigentes(estado.cobranca, parceiro, conta)),
    pagador: (conta, id) =>
      leitura(
        (estado) =>
          vigentes(estado.cobranca, parceiro, conta).find((item) => item.id === id) ?? null,
      ),
    grupos: (conta) =>
      leitura((estado) =>
        estado.cobranca.grupos
          .filter((item) => item.parceiro === parceiro && item.conta === conta)
          .map((item) => ({ nome: item.nome, criadoPor: item.criadoPor, criadoEm: item.criadoEm })),
      ),
    boletos: (conta) => leitura((estado) => boletosDaConta(estado, conta)),
    boleto: (conta, id) =>
      leitura((estado) => boletosDaConta(estado, conta).find((item) => item.id === id) ?? null),
    feriados: () =>
      leitura((estado) =>
        estado.cobranca.feriados
          .map((item) => ({ data: item.data, nome: item.nome }))
          .toSorted((a, b) => a.data.localeCompare(b.data)),
      ),
  }
}
