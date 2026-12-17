import { test, expect } from '@playwright/test'

test('a capa aparece em #inicio com cache quente e sai sem novo clique', async ({page}) => {
  await page.goto('/#inicio')
  await page.waitForLoadState('load')
  await page.reload({waitUntil:'domcontentloaded'})
  const status = page.getByRole('status').filter({hasText:'%'})
  await expect(status).toBeVisible({timeout:1800})
  await expect(status).toHaveCount(0)
  await expect(page.getByRole('heading',{level:1})).toBeVisible()
})

test('links para seções internas não repetem a abertura', async ({page})=>{
  await page.goto('/#servicos',{waitUntil:'domcontentloaded'})
  await expect(page.getByRole('status').filter({hasText:'%'})).toHaveCount(0)
  await expect(page.getByRole('heading',{name:'Na sua obra'})).toBeInViewport()
})
