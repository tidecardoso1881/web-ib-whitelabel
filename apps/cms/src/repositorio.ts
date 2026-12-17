import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { marcaSalvaSchema, type MarcaSalva } from '@ib/contratos/marcas'
import type { BrandConfig } from '@ib/tema/schema'

export interface RepositorioMarcas {
  criar(marca: BrandConfig): Promise<MarcaSalva>
  buscar(id: string): Promise<MarcaSalva | undefined>
  atualizar(id: string, marca: BrandConfig): Promise<MarcaSalva | undefined>
}

export function repositorioLocal(
  pasta = join(import.meta.dirname, '../.dados'),
): RepositorioMarcas {
  const arquivo = join(pasta, 'marcas.json')
  async function ler(): Promise<MarcaSalva[]> {
    try {
      return marcaSalvaSchema.array().parse(JSON.parse(await readFile(arquivo, 'utf8')))
    } catch (erro) {
      if (erro instanceof Error && 'code' in erro && erro.code === 'ENOENT') return []
      throw erro
    }
  }

  // Uma única instância do CMS. Serializa a leitura e a escrita para não perder alterações.
  let fila = Promise.resolve()
  function gravar<T extends MarcaSalva | undefined>(alterar: (lista: MarcaSalva[]) => T) {
    const operacao = fila.then(async () => {
      const lista = await ler()
      const registro = alterar(lista)
      if (registro) {
        await mkdir(pasta, { recursive: true })
        const temporario = arquivo + '.' + randomUUID()
        try {
          await writeFile(temporario, JSON.stringify(lista))
          await rename(temporario, arquivo)
        } finally {
          await rm(temporario, { force: true })
        }
      }
      return registro
    })
    fila = operacao.then(
      () => undefined,
      () => undefined,
    )
    return operacao
  }

  return {
    criar: (marca) =>
      gravar((lista) => {
        const agora = new Date().toISOString()
        const registro = {
          id: randomUUID().replaceAll('-', ''),
          criadaEm: agora,
          atualizadaEm: agora,
          marca,
        }
        lista.push(registro)
        return registro
      }),
    buscar: async (id) => (await ler()).find((item) => item.id === id),
    atualizar: (id, marca) =>
      gravar((lista) => {
        const registro = lista.find((item) => item.id === id)
        if (registro) {
          registro.marca = marca
          registro.atualizadaEm = new Date().toISOString()
        }
        return registro
      }),
  }
}
