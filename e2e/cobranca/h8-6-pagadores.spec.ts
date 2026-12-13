import type { Page } from '@playwright/test'
import { entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

const rota = '/banco/cobranca/pagadores'
const primeiro = 'Armazém Lago de Cedro'
const segundo = 'Oficina Vento de Âmbar'
const novo = 'Papelaria Pomar Azul'
const nomeGrupo = 'Fornecedores do Pomar'

async function abrirPagadores(page: Page) {
  await entrarDireto(page, rota)
  await expect(page.getByRole('table', { name: 'Pagadores' })).toBeVisible()
}

test('H8.6-a busca pagadores por nome ou documento', async ({ page }) => {
  await abrirPagadores(page)
  const tabela = page.getByRole('table', { name: 'Pagadores' })
  const busca = page.getByRole('searchbox', { name: 'Buscar pagadores' })
  const documento = await tabela
    .getByRole('row', { name: new RegExp(primeiro) })
    .getByRole('cell')
    .nth(2)
    .innerText()

  await busca.fill('armazem lago')
  await expect(tabela.getByRole('row', { name: new RegExp(primeiro) })).toBeVisible()
  await expect(tabela.getByRole('row', { name: new RegExp(segundo) })).toHaveCount(0)
  await busca.fill(documento)
  await expect(tabela.getByRole('row', { name: new RegExp(primeiro) })).toBeVisible()
  await busca.fill('Não há um pagador com este nome')
  await expect(page.getByText('Nenhum pagador encontrado')).toBeVisible()
  await page.getByRole('button', { name: 'Limpar busca' }).click()
  await expect(tabela.getByRole('row', { name: new RegExp(segundo) })).toBeVisible()
  await semRolagemLateral(page)
})

test('H8.6-b valida, cadastra, edita e reaproveita o pagador na Emissão', async ({ page }) => {
  await abrirPagadores(page)
  await page.getByRole('button', { name: 'Novo pagador' }).click()
  const cadastro = page.getByRole('dialog', { name: 'Novo pagador' })
  const documento = cadastro.getByRole('textbox', { name: 'CPF ou CNPJ' })
  const telefone = cadastro.getByRole('textbox', { name: 'Telefone' })
  await cadastro.getByRole('textbox', { name: 'Nome ou razão social' }).fill(novo)
  await documento.fill('11.222.333/0001-80')
  await cadastro.getByRole('textbox', { name: 'E-mail' }).fill('pomar@example.test')
  await cadastro.getByRole('textbox', { name: 'CEP' }).fill('12345-678')
  await cadastro.getByRole('textbox', { name: 'Endereço' }).fill('Rua Lua de Linho, 10')
  await telefone.fill('123')
  await cadastro.getByRole('button', { name: 'Salvar pagador' }).click()
  await expect(documento).toBeFocused()
  await expect(documento).toHaveAccessibleDescription('Confira o CPF ou CNPJ.')
  await expect(telefone).toHaveAccessibleDescription('Informe o telefone com DDD.')
  await documento.fill('11.222.333/0001-81')
  await telefone.fill('(11) 99999-0000')
  await cadastro.getByRole('button', { name: 'Salvar pagador' }).click()
  await expect(page.getByRole('button', { name: 'Novo pagador' })).toBeFocused()

  const editar = page.getByRole('button', { name: `Editar ${novo}` })
  await editar.click()
  const edicao = page.getByRole('dialog', { name: 'Editar pagador' })
  await expect(edicao.getByRole('textbox', { name: 'Telefone' })).toHaveValue(
    /\(?11\)? ?99999-?0000/,
  )
  await edicao.getByRole('textbox', { name: 'Nome ou razão social' }).fill(`${novo} Editora`)
  await edicao.getByRole('button', { name: 'Salvar pagador' }).click()
  await expect(page.getByRole('button', { name: `Editar ${novo} Editora` })).toBeVisible()

  await page.goto('/banco/cobranca/emissao')
  const buscarNaEmissao = page.getByRole('combobox', { name: 'Buscar pagador' })
  await buscarNaEmissao.fill(novo)
  await page.getByRole('option', { name: new RegExp(`${novo} Editora`) }).click()
  await expect(buscarNaEmissao).toHaveValue(new RegExp(`${novo} Editora`))
  await semRolagemLateral(page)
})

test('H8.6-c cria um grupo, adiciona pagadores e filtra a lista', async ({ page }) => {
  await abrirPagadores(page)
  await page.getByRole('button', { name: 'Novo grupo' }).click()
  const cadastro = page.getByRole('dialog', { name: 'Novo grupo' })
  await cadastro.getByRole('textbox', { name: 'Nome do grupo' }).fill(nomeGrupo)
  await cadastro.getByRole('button', { name: 'Criar grupo' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Grupo criado' })).toBeVisible()

  await page.getByRole('checkbox', { name: `Selecionar ${primeiro}` }).check()
  await page.getByRole('checkbox', { name: `Selecionar ${segundo}` }).check()
  await page.getByRole('button', { name: 'Adicionar ao grupo' }).click()
  const adicionar = page.getByRole('dialog', { name: 'Adicionar ao grupo' })
  await adicionar.getByRole('combobox', { name: 'Grupo' }).click()
  await page.getByRole('option', { name: nomeGrupo }).click()
  await adicionar.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Pagadores adicionados ao grupo' }),
  ).toBeVisible()

  await page.reload()
  await expect(page.getByRole('table', { name: 'Pagadores' })).toBeVisible()
  await page.getByRole('button', { name: 'Filtrar', exact: true }).click()
  const filtros = page.getByRole('dialog', { name: 'Filtros' })
  await filtros.getByRole('combobox', { name: 'Grupo' }).click()
  await page.getByRole('option', { name: nomeGrupo }).click()
  await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
  const tabela = page.getByRole('table', { name: 'Pagadores' })
  await expect(tabela.getByRole('row', { name: new RegExp(primeiro) })).toBeVisible()
  await expect(tabela.getByRole('row', { name: new RegExp(segundo) })).toBeVisible()
  await expect(tabela.getByRole('cell', { name: nomeGrupo })).toHaveCount(2)
  await expect(tabela.getByRole('row')).toHaveCount(3)
  await semRolagemLateral(page)
})
