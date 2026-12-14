import type { Page } from '@playwright/test'
import { digitarToken, entrarDireto, expect, test } from '../support/fixtures'

// H10.4 Cancelar cartão e pedir segunda via. cartao-1 (ativo) da carga inicial.
async function senha(page: Page) {
  const dialogo = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = dialogo.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
}

async function cancelar(page: Page, motivo: 'Perda' | 'Roubo' | 'Outro') {
  await page.getByRole('button', { name: 'Cancelar cartão' }).click()
  const passo1 = page.getByRole('dialog', { name: 'Cancelar cartão' })
  await expect(passo1.getByRole('button', { name: 'Continuar' })).toBeDisabled()
  await passo1.getByRole('radio', { name: motivo }).click()
  await passo1.getByRole('button', { name: 'Continuar' }).click()
  const passo2 = page.getByRole('dialog', { name: 'Tem certeza que deseja cancelar?' })
  await passo2.getByRole('button', { name: 'Sim, cancelar cartão' }).click()
  await senha(page)
  await digitarToken(page, '123456')
}

test.describe('H10.4 Cancelar cartão', () => {
  test('H10.4-a cancela em dois passos com token e o cartão passa a Cancelado', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-1')
    await cancelar(page, 'Roubo')
    const resumo = page.getByRole('region', { name: 'Resumo do cartão' })
    await expect(page.getByText('Cartão cancelado').first()).toBeVisible()
    await expect(resumo.getByText('Cancelado')).toBeVisible()
    await expect(resumo.getByText('Roubo')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Pedir segunda via' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Bloquear' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Cancelar cartão' })).toHaveCount(0)
  })

  test('H10.4-b "Não, voltar" no segundo passo não cancela o cartão', async ({ page }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-1')
    await page.getByRole('button', { name: 'Cancelar cartão' }).click()
    const passo1 = page.getByRole('dialog', { name: 'Cancelar cartão' })
    await passo1.getByRole('radio', { name: 'Outro' }).click()
    await passo1.getByRole('button', { name: 'Continuar' }).click()
    await page
      .getByRole('dialog', { name: 'Tem certeza que deseja cancelar?' })
      .getByRole('button', { name: 'Não, voltar' })
      .click()
    await expect(page.getByRole('dialog', { name: 'Cancelar cartão' })).toBeVisible()
    await page.getByRole('button', { name: 'Voltar', exact: true }).click()
    await expect(
      page.getByRole('region', { name: 'Resumo do cartão' }).getByText('Ativo'),
    ).toBeVisible()
  })

  test('H10.4-c pedir segunda via leva o cartão cancelado para A caminho, na etapa Pedido', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-1')
    await cancelar(page, 'Perda')
    await page.getByRole('button', { name: 'Pedir segunda via' }).click()
    await expect(page.getByText('Segunda via pedida').first()).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Resumo do cartão' }).getByText('A caminho'),
    ).toBeVisible()
    const etapas = page.getByRole('list', { name: 'Etapas da entrega do cartão' })
    await expect(etapas.getByRole('listitem').first()).toContainText('etapa atual')
    await expect(page.getByRole('button', { name: 'Pedir segunda via' })).toHaveCount(0)
  })

  test('H10.4-d a segunda via é recusada quando o limite antigo não cabe mais no total da empresa', async ({
    page,
  }) => {
    // O cartão 2 (R$ 40.000,00) sai da soma ao ser cancelado.
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-2')
    await cancelar(page, 'Perda')
    // Outro cartão ocupa o espaço: Marina vai a R$ 160.000,00 (a soma dos demais fecha em R$ 250.000,00).
    await page
      .getByRole('navigation', { name: 'Você está em' })
      .getByRole('link', { name: 'Cartões' })
      .click()
    await page
      .getByRole('button', { name: 'Ajustar limite do cartão final 4821, Marina Duarte' })
      .click()
    const painel = page.getByRole('dialog', { name: 'Ajustar limite' })
    await painel.getByRole('textbox', { name: 'Novo limite' }).fill('16000000')
    await painel.getByRole('button', { name: 'Confirmar novo limite' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByText('Limite atualizado').first()).toBeVisible()

    await page.goto('/banco/cartoes/cartao/cartao-2')
    await page.getByRole('button', { name: 'Pedir segunda via' }).click()
    await expect(page.getByText('Não foi possível concluir').first()).toBeVisible()
    await expect(page.getByText(/Não dá para pedir a segunda via/).first()).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Resumo do cartão' }).getByText('Cancelado'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Pedir segunda via' })).toBeVisible()
  })
})
