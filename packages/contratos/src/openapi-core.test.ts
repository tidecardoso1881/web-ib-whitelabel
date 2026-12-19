import { describe, expect, it } from 'vitest'
import { rotasCoreV1 } from './core-fundacao.ts'
import { errosDaRota, gerarOpenApiCore, textoOpenApiCore } from './openapi-core.ts'

type Objeto = Record<string, unknown>
const objeto = (valor: unknown) => valor as Objeto

describe('OpenAPI do core v1', () => {
  // Teste de deriva (SDD-00, 4.4 e T-51): mudou schema ou rota sem gerar o arquivo, falha.
  // Para atualizar: npx vitest run -u packages/contratos/src/openapi-core.test.ts
  it('o arquivo salvo é igual ao que os contratos geram', async () => {
    await expect(textoOpenApiCore()).toMatchFileSnapshot('../openapi/core.v1.json')
  })

  it('é determinístico', () => {
    expect(textoOpenApiCore()).toBe(textoOpenApiCore())
  })

  it('tem uma operação por rota do registro, com o operationId da rota', () => {
    const paths = objeto(gerarOpenApiCore().paths)
    const ids = Object.values(paths).flatMap((metodos) =>
      Object.values(objeto(metodos)).map((op) => objeto(op).operationId),
    )
    expect(ids.sort()).toEqual(rotasCoreV1.map((rota) => rota.id).sort())
  })

  it('declara o status de sucesso e todos os erros de cada rota', () => {
    const paths = objeto(gerarOpenApiCore().paths)
    for (const rota of rotasCoreV1) {
      const respostas = objeto(
        objeto(objeto(paths[rota.caminho])[rota.metodo.toLowerCase()]).responses,
      )
      const esperados = [rota.status, ...errosDaRota(rota).keys()].map(String)
      expect(Object.keys(respostas).sort(), rota.id).toEqual(esperados.sort())
    }
  })

  it('exige Idempotency-Key no cabeçalho em toda escrita, salvo onde a chave pode vir no corpo', () => {
    const paths = objeto(gerarOpenApiCore().paths)
    for (const rota of rotasCoreV1.filter((r) => r.escrita)) {
      const parametros = objeto(objeto(paths[rota.caminho])[rota.metodo.toLowerCase()])
        .parameters as Objeto[]
      const refs = parametros.map((p) => p.$ref)
      const esperado = 'chaveNoCorpo' in rota ? 'ChaveOuCorpo' : 'ChaveObrigatoria'
      expect(refs, rota.id).toContain(`#/components/parameters/${esperado}`)
      expect(refs, rota.id).toContain('#/components/parameters/AtorObrigatorio')
    }
  })

  it('rotas /admin usam o token da retaguarda', () => {
    const paths = objeto(gerarOpenApiCore().paths)
    for (const rota of rotasCoreV1) {
      const seguranca = objeto(objeto(paths[rota.caminho])[rota.metodo.toLowerCase()]).security
      const esperado = rota.admin ? 'tokenRetaguarda' : 'tokenServico'
      expect(seguranca, rota.id).toEqual([{ [esperado]: [] }])
    }
  })

  it('leva a descrição dos refinamentos para o documento', () => {
    const schemas = objeto(objeto(gerarOpenApiCore().components).schemas)
    expect(objeto(schemas.TransferenciaCore).description).toMatch(/diferente/)
  })

  it('não contém valores indefinidos nem $schema soltos', () => {
    const texto = textoOpenApiCore()
    expect(JSON.parse(texto)).toEqual(gerarOpenApiCore())
    expect(texto).not.toContain('"$schema"')
  })
})
