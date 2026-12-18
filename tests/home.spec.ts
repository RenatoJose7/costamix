import { test, expect } from '@playwright/test'

test('apresentação 3D, giro e navegação até a galeria', async ({ page, isMobile }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const rotate = page.getByRole('button', { name: 'Girar caminhão para a direita' })
  await expect(rotate).toBeVisible({ timeout: 15000 })
  await rotate.click()
  await page.getByRole('button', { name: 'Restaurar visão inicial do caminhão' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()?.width,
  )
  if (isMobile) await page.getByRole('button', { name: 'Abrir menu' }).tap()
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Estrutura', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Dentro da usina' })).toBeInViewport()
  await page.getByRole('button', { name: 'Próxima foto' }).click()
  await expect(page.getByRole('img', { name: 'Painel de controle da dosagem' })).toBeVisible()
  await page.getByRole('button', { name: 'Foto anterior' }).click()
  await expect(page.getByText('01 / 06')).toBeVisible()
  expect(errors).toEqual([])
})
test('estimativa e pedido funcionam sem WebGL', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/#calculadora')
  await page.getByLabel('Comprimento (m)').fill('4,5')
  await page.getByLabel('Largura (m)').fill('5')
  const depth = page.getByLabel('Espessura (cm)')
  await depth.fill('-10')
  await page.getByRole('button', { name: 'Calcular volume' }).click()
  await expect(depth).toBeFocused()
  await depth.fill('10')
  await expect(page.getByText('2,25 m³')).toBeVisible()
  await page
    .getByRole('button', { name: 'Solicitar orçamento' })
    .filter({ visible: true })
    .nth(1)
    .click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Volume')).toHaveValue('2,25')
  await dialog.getByLabel('Seu nome').fill('Teste')
  await dialog.getByLabel('Cidade').fill('Poá')
  await dialog.getByLabel('Data').fill('2030-02-18')
  await dialog.getByLabel('Bombeamento').selectOption('Sim')
  await dialog.getByRole('button', { name: /Preparar mensagem/ }).click()
  await expect(dialog.getByRole('textbox')).toHaveValue(/Poá.*18\/02\/2030.*2,25 m³.*Sim/s)
  await dialog.getByRole('button', { name: 'Editar pedido' }).click()
  await expect(dialog.getByLabel('Seu nome')).toHaveValue('Teste')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
})
test('falha no GLB mantém navegação e conteúdo', async ({ page }) => {
  await page.route('**/betoneira.glb', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: /Girar caminhão/ })).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(page.getByText('Ir ao conteúdo')).toBeFocused()
  await page.getByRole('button', { name: 'Conheça nossa história' }).click()
  await expect(page.getByRole('dialog')).toContainText('Valéria Alves')
  await page.keyboard.press('Escape')
  await page.getByText('Quanto custa o m³ de concreto?').click()
  await expect(page.getByText(/O valor depende/)).toBeVisible()
})
test('movimento reduzido dispensa o GLB e a tela de carga', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let loaded = false
  page.on('request', (r) => {
    if (r.url().endsWith('.glb')) loaded = true
  })
  await page.goto('/')
  await expect(page.getByRole('banner').getByRole('button', { name: /Solicitar/ })).toBeVisible()
  expect(loaded).toBe(false)
})

test('a betoneira segue a rolagem até o centro da seção sem timeline CSS', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('**/betoneira.glb', (route) => route.abort())
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.loading')).toBeHidden()
  await page.addStyleTag({ content: '.two-worlds { view-timeline-name: none !important; }' })
  const section = page.getByRole('region', { name: 'Da usina à sua obra' })
  const truck = section.locator('.two-worlds-truck')

  const scrollTo = (fraction: number) => section.evaluate((section, fraction) => {
    const { top, height } = section.getBoundingClientRect()
    window.scrollTo({
      top: window.scrollY + top - innerHeight + (height + innerHeight) * fraction,
      behavior: 'instant',
    })
  }, fraction)
  const displacement = () => truck.evaluate((image) => {
    const transform = getComputedStyle(image).transform
    return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42
  })

  await scrollTo(.25)
  await expect.poll(displacement).toBeGreaterThan(30)
  const incoming = await displacement()
  await scrollTo(.4)
  await expect.poll(displacement).toBeLessThan(incoming)
  expect(await displacement()).toBeGreaterThan(0)
  await scrollTo(.5)
  await expect.poll(displacement).toBeLessThan(1)
  await scrollTo(.25)
  await expect.poll(displacement).toBeGreaterThan(30)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(displacement).toBe(0)
})

test('a entrada acompanha a imagem e libera o conteúdo antes do 3D', async ({ page }) => {
  let releasePoster!: () => void, releaseModel!: () => void
  const poster = new Promise<void>((resolve) => {
    releasePoster = resolve
  })
  const model = new Promise<void>((resolve) => {
    releaseModel = resolve
  })
  await page.route(/frota(-m)?\.webp$/, async (route) => {
    await poster
    await route.continue()
  })
  await page.route('**/betoneira.glb', async (route) => {
    await model
    await route.abort()
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const loader = page.getByRole('status').filter({ hasText: '%' })
  await expect(loader).toBeVisible()
  releasePoster()
  await expect(loader).toHaveCount(0)
  await page.getByRole('banner').getByRole('button', { name: 'Solicitar orçamento' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  releaseModel()
})
test('o foco acompanha o teclado entre as seções', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('**/betoneira.glb', (route) => route.abort())
  await page.goto('/')
  const story = page.getByRole('button', { name: 'Conheça nossa história' })
  if (isMobile) {
    const toggle = page.getByRole('button', { name: 'Abrir menu' })
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'A usina', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
  }
  await page.getByRole('link', { name: 'Role para explorar a usina' }).focus()
  await page.keyboard.press('Tab')
  await expect(story).toBeFocused()
  await expect(story).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Tab')
  const service = page.getByText('Concreto usinado', { exact: true })
  await expect(service).toBeFocused()
  await expect(service).toBeInViewport({ ratio: 1 })
})
