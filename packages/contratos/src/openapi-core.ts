import { z } from 'zod'
import { boletoCoreSchema } from './core-boletos.ts'
import {
  ajusteCoreSchema,
  comprovanteCoreSchema,
  contaCoreSchema,
  lancamentoCoreSchema,
  lancamentoExtratoCoreSchema,
  paginaExtratoCoreSchema,
  saldoCoreSchema,
  transferenciaCoreSchema,
} from './core-contas.ts'
import {
  executarAgendadosCoreSchema,
  novaTransferenciaCoreSchema,
  paginaTransferenciasCoreSchema,
  resultadoExecucaoAgendadosCoreSchema,
  resultadoTransferenciaCoreSchema,
  titularCoreSchema,
  transferenciaDetalheCoreSchema,
} from './core-transferencias.ts'
import {
  aberturaAceitaSchema,
  aberturaContaSchema,
  aprovacaoAberturaSchema,
  empresaSchema,
  habilitacaoSchema,
  habilitarParceiroSchema,
  liberacaoContaSchema,
  novaEmpresaSchema,
  novoMasterSchema,
  pedidoContaSchema,
  verificacaoEmpresaSchema,
} from './core-empresa.ts'
import {
  atorCoreSchema,
  cabecalhosCore,
  cabecalhosRespostaCore,
  canalCoreSchema,
  catalogoErrosCore,
  chaveIdempotenciaSchema,
  configuracaoParceiroSchema,
  configuracaoParceiroVersaoSchema,
  corpoVazioCoreSchema,
  documentoOpenApiSchema,
  erroCoreSchema,
  estornoCoreSchema,
  motivoCoreSchema,
  novaConfiguracaoParceiroSchema,
  operacaoCoreSchema,
  rotasCoreV1,
  saudeCoreSchema,
  sementeCoreSchema,
  type CodigoErroCore,
  type RotaCore,
} from './core-fundacao.ts'

// Gera o OpenAPI 3.1 do core a partir de rotasCoreV1 (SDD-00, 4.4). Sem dependência além do zod.
// O arquivo salvo em openapi/core.v1.json é conferido pelo teste de deriva (openapi-core.test.ts);
// para atualizar: node packages/contratos/scripts/gerar-openapi.ts

type Json = null | boolean | number | string | Json[] | { [chave: string]: Json }
type ObjetoJson = { [chave: string]: Json }

const VERSAO_CONTRATO = '1.0.0'

/** Schemas com nome em components.schemas. A ordem define a ordem no documento. */
const componentes: [string, z.ZodType][] = [
  ['ContaCore', contaCoreSchema],
  ['LancamentoCore', lancamentoCoreSchema],
  ['SaldoCore', saldoCoreSchema],
  ['LancamentoExtratoCore', lancamentoExtratoCoreSchema],
  ['PaginaExtratoCore', paginaExtratoCoreSchema],
  ['OperacaoCore', operacaoCoreSchema],
  ['TransferenciaCore', transferenciaCoreSchema],
  ['ComprovanteCore', comprovanteCoreSchema],
  ['NovaTransferenciaCore', novaTransferenciaCoreSchema],
  ['ResultadoTransferenciaCore', resultadoTransferenciaCoreSchema],
  ['TransferenciaDetalheCore', transferenciaDetalheCoreSchema],
  ['PaginaTransferenciasCore', paginaTransferenciasCoreSchema],
  ['TitularCore', titularCoreSchema],
  ['ExecutarAgendadosCore', executarAgendadosCoreSchema],
  ['ResultadoExecucaoAgendadosCore', resultadoExecucaoAgendadosCoreSchema],
  ['AjusteCore', ajusteCoreSchema],
  ['BoletoCore', boletoCoreSchema],
  ['EstornoCore', estornoCoreSchema],
  ['ConfiguracaoParceiro', configuracaoParceiroSchema],
  ['NovaConfiguracaoParceiro', novaConfiguracaoParceiroSchema],
  ['ConfiguracaoParceiroVersao', configuracaoParceiroVersaoSchema],
  ['CorpoVazio', corpoVazioCoreSchema],
  ['SementeCore', sementeCoreSchema],
  ['SaudeCore', saudeCoreSchema],
  ['DocumentoOpenApi', documentoOpenApiSchema],
  ['Habilitacao', habilitacaoSchema],
  ['HabilitarParceiro', habilitarParceiroSchema],
  ['Empresa', empresaSchema],
  ['NovaEmpresa', novaEmpresaSchema],
  ['VerificacaoEmpresa', verificacaoEmpresaSchema],
  ['AberturaConta', aberturaContaSchema],
  ['AberturaAceita', aberturaAceitaSchema],
  ['AprovacaoAbertura', aprovacaoAberturaSchema],
  ['PedidoConta', pedidoContaSchema],
  ['NovoMaster', novoMasterSchema],
  ['LiberacaoConta', liberacaoContaSchema],
  ['ErroCore', erroCoreSchema],
]

const ref = (nome: string): ObjetoJson => ({ $ref: `#/components/schemas/${nome}` })

function jsonSchema(schema: z.ZodType): ObjetoJson {
  const { $schema: _ignorado, ...resto } = z.toJSONSchema(schema, {
    target: 'draft-2020-12',
    unrepresentable: 'any',
  }) as ObjetoJson
  return resto
}

function gerarComponentes(): { schemas: ObjetoJson; nomes: Map<z.ZodType, string> } {
  const registro = z.registry<{ id: string }>()
  for (const [id, schema] of componentes) registro.add(schema, { id })
  const { schemas } = z.toJSONSchema(registro, {
    target: 'draft-2020-12',
    unrepresentable: 'any',
    uri: (id) => `#/components/schemas/${id}`,
  }) as unknown as { schemas: Record<string, ObjetoJson> }
  const saida: ObjetoJson = {}
  for (const [id] of componentes) {
    const { $schema: _s, id: _id, ...resto } = schemas[id]
    saida[id] = resto
  }
  return { schemas: saida, nomes: new Map(componentes.map(([id, schema]) => [schema, id])) }
}

function schemaDe(schema: z.ZodType, nomes: Map<z.ZodType, string>): ObjetoJson {
  const nome = nomes.get(schema)
  if (nome) return ref(nome)
  if (schema instanceof z.ZodArray) {
    return { type: 'array', items: schemaDe(schema.element as z.ZodType, nomes) }
  }
  return jsonSchema(schema)
}

function parametrosDe(objeto: z.ZodObject | undefined, local: 'path' | 'query'): Json[] {
  if (!objeto) return []
  return Object.entries(objeto.shape).map(([nome, campo]) => {
    const schema = campo as z.ZodType
    const opcional = schema.safeParse(undefined).success
    const parametro: ObjetoJson = { name: nome, in: local, required: !opcional }
    if (objeto.description) parametro.description = objeto.description
    parametro.schema = jsonSchema(
      opcional && schema instanceof z.ZodOptional ? (schema.unwrap() as z.ZodType) : schema,
    )
    // Lista na consulta vai separada por vírgula (`canais=Pix,TED`), não repetindo o nome.
    if (local === 'query' && parametro.schema.type === 'array') {
      parametro.style = 'form'
      parametro.explode = false
    }
    return parametro
  })
}

const parametrosCabecalho: Record<string, ObjetoJson> = {
  Parceiro: {
    name: cabecalhosCore.parceiro,
    in: 'header',
    required: true,
    description: 'Parceiro do pedido. O repositório do core é escopado por ele.',
    schema: { type: 'string', minLength: 1, maxLength: 150 },
  },
  AtorObrigatorio: {
    name: cabecalhosCore.ator,
    in: 'header',
    required: true,
    description: 'Quem age: vinculo:<id> ou operador:<id>. Posto pelo BFF a partir da sessão.',
    schema: jsonSchema(atorCoreSchema),
  },
  AtorOpcional: {
    name: cabecalhosCore.ator,
    in: 'header',
    required: false,
    description: 'Quem age: vinculo:<id> ou operador:<id>. Obrigatório nas leituras da retaguarda.',
    schema: jsonSchema(atorCoreSchema),
  },
  Motivo: {
    name: cabecalhosCore.motivo,
    in: 'header',
    required: false,
    description:
      'Motivo do acesso, codificado em URI. Obrigatório quando o BFF da retaguarda lê ou muda dado de cliente.',
    schema: jsonSchema(motivoCoreSchema),
  },
  Canal: {
    name: cabecalhosCore.canal,
    in: 'header',
    required: false,
    description: 'Canal do cliente. Obrigatório nas chamadas do BFF.',
    schema: jsonSchema(canalCoreSchema),
  },
  Requisicao: {
    name: cabecalhosCore.requisicao,
    in: 'header',
    required: false,
    description: 'Id de correlação. O core gera se faltar e devolve na resposta.',
    schema: { type: 'string', minLength: 1, maxLength: 150 },
  },
  IpOrigem: {
    name: cabecalhosCore.ipOrigem,
    in: 'header',
    required: false,
    description: 'IP do cliente final, para a trilha de auditoria.',
    schema: { type: 'string', maxLength: 64 },
  },
  ChaveObrigatoria: {
    name: cabecalhosCore.idempotencia,
    in: 'header',
    required: true,
    description: 'Chave de idempotência. Repetir com a mesma chave devolve a mesma resposta.',
    schema: jsonSchema(chaveIdempotenciaSchema),
  },
  ChaveOuCorpo: {
    name: cabecalhosCore.idempotencia,
    in: 'header',
    required: false,
    description:
      'Chave de idempotência. Pode vir aqui ou no campo `idempotencia` do corpo; se vierem as duas, têm de ser iguais.',
    schema: jsonSchema(chaveIdempotenciaSchema),
  },
}

const cabecalhosResposta: Record<string, ObjetoJson> = {
  Requisicao: {
    description: 'Id de correlação do pedido.',
    schema: { type: 'string' },
  },
  Repeticao: {
    description:
      'Presente com `true` quando a resposta veio de uma chave de idempotência já usada.',
    schema: { type: 'string', const: 'true' },
  },
  TenteDepois: {
    description: 'Segundos até tentar de novo.',
    schema: { type: 'integer', minimum: 0 },
  },
}

const refParametro = (nome: string): ObjetoJson => ({ $ref: `#/components/parameters/${nome}` })
const refCabecalho = (nome: string): ObjetoJson => ({ $ref: `#/components/headers/${nome}` })

function cabecalhosDaRota(rota: RotaCore): Json[] {
  const lista: string[] = []
  if (rota.parceiro) lista.push('Parceiro')
  lista.push(rota.escrita ? 'AtorObrigatorio' : 'AtorOpcional')
  if (rota.escrita) lista.push(rota.chaveNoCorpo ? 'ChaveOuCorpo' : 'ChaveObrigatoria')
  if (rota.admin) lista.push('Motivo')
  lista.push('Canal', 'Requisicao', 'IpOrigem')
  return lista.map(refParametro)
}

/** Erros da rota, com `erro_interno`, agrupados por status HTTP na ordem do catálogo. */
export function errosDaRota(rota: Pick<RotaCore, 'erros'>): Map<number, CodigoErroCore[]> {
  const codigos = new Set<CodigoErroCore>([...rota.erros, 'erro_interno'])
  const grupos = new Map<number, CodigoErroCore[]>()
  for (const codigo of Object.keys(catalogoErrosCore) as CodigoErroCore[]) {
    if (!codigos.has(codigo)) continue
    const { status } = catalogoErrosCore[codigo]
    grupos.set(status, [...(grupos.get(status) ?? []), codigo])
  }
  return new Map([...grupos].sort(([a], [b]) => a - b))
}

function operacao(rota: RotaCore, nomes: Map<z.ZodType, string>): ObjetoJson {
  const respostas: ObjetoJson = {}
  const sucesso: ObjetoJson = {
    description: rota.resumo,
    headers: {
      [cabecalhosRespostaCore.requisicao]: refCabecalho('Requisicao'),
      ...(rota.escrita ? { [cabecalhosRespostaCore.repeticao]: refCabecalho('Repeticao') } : {}),
    },
    content: { 'application/json': { schema: schemaDe(rota.resposta, nomes) } },
  }
  respostas[String(rota.status)] = sucesso
  for (const [status, codigos] of errosDaRota(rota)) {
    const headers: ObjetoJson = { [cabecalhosRespostaCore.requisicao]: refCabecalho('Requisicao') }
    if (status === 503) headers[cabecalhosRespostaCore.tenteDepois] = refCabecalho('TenteDepois')
    respostas[String(status)] = {
      description: codigos
        .map((codigo) => `${codigo}: ${catalogoErrosCore[codigo].mensagem}`)
        .join(' '),
      headers,
      content: {
        'application/json': {
          schema: {
            allOf: [ref('ErroCore'), { type: 'object', properties: { erro: { enum: codigos } } }],
          },
        },
      },
    }
  }
  const saida: ObjetoJson = {
    operationId: rota.id,
    summary: rota.resumo,
    tags: [rota.admin ? 'retaguarda' : 'clientes'],
    security: [{ [rota.admin ? 'tokenRetaguarda' : 'tokenServico']: [] }],
    parameters: [
      ...parametrosDe(rota.caminhoParametros, 'path'),
      ...parametrosDe(rota.consulta, 'query'),
      ...cabecalhosDaRota(rota),
    ],
  }
  if (rota.somenteDemo) saida['x-somente-demo'] = true
  if (rota.pedido) {
    saida.requestBody = {
      required: true,
      content: { 'application/json': { schema: schemaDe(rota.pedido, nomes) } },
    }
  }
  saida.responses = respostas
  return saida
}

const LARGURA = 100

// Serializa no mesmo formato que o prettier do repositório dá a um JSON: objeto sempre aberto,
// lista de valores simples numa linha só quando cabe em 100 colunas. Assim o arquivo gerado
// passa no format:check sem passo extra.
function formatar(valor: Json, recuo: string, ocupado: number, depois: number): string {
  if (valor === null || typeof valor !== 'object') return JSON.stringify(valor)
  const dentro = `${recuo}  `
  if (Array.isArray(valor)) {
    if (valor.length === 0) return '[]'
    if (valor.every((item) => item === null || typeof item !== 'object')) {
      const linha = `[${valor.map((item) => JSON.stringify(item)).join(', ')}]`
      if (ocupado + linha.length + depois <= LARGURA) return linha
    }
    const itens = valor.map(
      (item, i) =>
        `${dentro}${formatar(item, dentro, dentro.length, i < valor.length - 1 ? 1 : 0)}`,
    )
    return `[\n${itens.join(',\n')}\n${recuo}]`
  }
  const chaves = Object.keys(valor).filter((chave) => valor[chave] !== undefined)
  if (chaves.length === 0) return '{}'
  const linhas = chaves.map((chave, i) => {
    const rotulo = `${dentro}${JSON.stringify(chave)}: `
    const resto = i < chaves.length - 1 ? 1 : 0
    return `${rotulo}${formatar(valor[chave], dentro, rotulo.length, resto)}`
  })
  return `{\n${linhas.join(',\n')}\n${recuo}}`
}

/** Texto do arquivo openapi/core.v1.json, já no formato do prettier. */
export function textoOpenApiCore(): string {
  return `${formatar(gerarOpenApiCore(), '', 0, 0)}\n`
}

/** Monta o documento OpenAPI 3.1 do core v1. Determinístico: mesma entrada, mesmo JSON. */
export function gerarOpenApiCore(): ObjetoJson {
  const { schemas, nomes } = gerarComponentes()
  const paths: Record<string, ObjetoJson> = {}
  for (const rota of rotasCoreV1 as readonly RotaCore[]) {
    paths[rota.caminho] ??= {}
    paths[rota.caminho][rota.metodo.toLowerCase()] = operacao(rota, nomes)
  }
  return {
    openapi: '3.1.0',
    jsonSchemaDialect: 'https://json-schema.org/draft/2020-12/schema',
    info: {
      title: 'Core bancário do Portal IB Whitelabel',
      version: VERSAO_CONTRATO,
      description:
        'Gerado a partir de rotasCoreV1 em packages/contratos. Não edite à mão: rode node packages/contratos/scripts/gerar-openapi.ts. Dinheiro sempre em centavos inteiros.',
    },
    tags: [
      { name: 'clientes', description: 'Chamadas do BFF dos clientes (IB e app).' },
      { name: 'retaguarda', description: 'Chamadas da retaguarda, com o token dela.' },
    ],
    paths,
    components: {
      securitySchemes: {
        tokenServico: {
          type: 'http',
          scheme: 'bearer',
          description: 'Token de serviço do BFF dos clientes.',
        },
        tokenRetaguarda: {
          type: 'http',
          scheme: 'bearer',
          description: 'Token de serviço da retaguarda. Rotas /admin só aceitam este.',
        },
      },
      parameters: parametrosCabecalho,
      headers: cabecalhosResposta,
      schemas,
    },
  }
}
