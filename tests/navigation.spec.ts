import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const phone = { width: 390, height: 820 }
const desktop = { width: 1200, height: 820 }

test.describe('US05 nawigacja', () => {
  test('AC05-P telefon: menu przesuwa treść i otwiera Laboratorium', async ({ page }) => {
    await page.setViewportSize(phone)
    await page.goto('/artykuly/przykladowy-wpis')
    const heading = page.getByRole('heading', { level: 1, name: 'Przykładowy wpis' })
    await expect(heading).toBeVisible()
    const before = await heading.boundingBox()
    expect(before).not.toBeNull()

    await page.getByRole('button', { name: 'Otwórz menu' }).click()
    const menu = page.getByRole('navigation', { name: 'Menu główne' })
    await expect(menu.getByRole('link', { name: 'Laboratorium' })).toBeVisible()
    await expect.poll(async () => (await heading.boundingBox())?.y ?? 0).toBeGreaterThan(before!.y)

    await menu.getByRole('link', { name: 'Laboratorium' }).click()
    await expect(page).toHaveURL('/laboratorium')
    await expect(page.getByRole('heading', { level: 1, name: 'Laboratorium' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Otwórz menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    await expect
      .poll(async () =>
        page.locator('#menu-glowne').evaluate((node) => node.getBoundingClientRect().height),
      )
      .toBe(0)
  })

  test('AC05-N Escape i krzyżyk zamykają menu bez zmiany adresu', async ({ page }) => {
    await page.setViewportSize(phone)
    await page.goto('/artykuly/przykladowy-wpis')
    const startUrl = page.url()
    const openButton = page.getByRole('button', { name: 'Otwórz menu' })

    await openButton.click()
    await expect(page.getByRole('button', { name: 'Zamknij menu' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page).toHaveURL(startUrl)
    await expect(page.getByRole('button', { name: 'Otwórz menu' })).toBeFocused()

    await page.getByRole('button', { name: 'Otwórz menu' }).click()
    await page.getByRole('button', { name: 'Zamknij menu' }).click()
    await expect(page).toHaveURL(startUrl)
    await expect(page.getByRole('button', { name: 'Otwórz menu' })).toBeFocused()
  })

  test('skip link przenosi fokus do #tresc i kolejny Tab wchodzi w treść', async ({ page }) => {
    await page.setViewportSize(desktop)
    const response = await page.goto('/nieznana')
    expect(response?.status()).toBe(404)
    const skip = page.getByRole('link', { name: 'Przejdź do treści' })
    await skip.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#tresc')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Wróć na stronę główną' })).toBeFocused()
  })

  test('zwężenie okna przenosi fokus z Artykuły na przycisk menu', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.goto('/laboratorium')
    const articles = page.getByRole('navigation', { name: 'Nawigacja główna' }).getByRole('link', {
      name: 'Artykuły',
    })
    await articles.focus()
    await expect(articles).toBeFocused()
    await page.setViewportSize(phone)
    await expect(page.getByRole('button', { name: 'Otwórz menu' })).toBeFocused()
  })

  test('zamknięty panel mobilny nie jest w Tab przed hydracją klienta', async ({ page }) => {
    await page.setViewportSize(phone)
    await page.route('**/_next/static/chunks/**', (route) => route.abort())
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html.js')).toBeAttached()
    await page.getByRole('button', { name: 'Otwórz menu' }).focus()
    for (let step = 0; step < 4; step += 1) {
      await page.keyboard.press('Tab')
      const inClosedPanel = await page.evaluate(() => {
        const panel = document.getElementById('menu-glowne')
        const active = document.activeElement
        return Boolean(panel && active instanceof Node && panel.contains(active))
      })
      expect(inClosedPanel).toBe(false)
    }
  })

  test('AC05-B poszerzenie okna przenosi fokus na Artykuły', async ({ page }) => {
    await page.setViewportSize(phone)
    await page.goto('/laboratorium')
    await page.getByRole('button', { name: 'Otwórz menu' }).focus()
    await expect(page.getByRole('button', { name: 'Otwórz menu' })).toBeFocused()

    await page.setViewportSize(desktop)
    const articles = page.getByRole('navigation', { name: 'Nawigacja główna' }).getByRole('link', {
      name: 'Artykuły',
    })
    await expect(articles).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('navigation', { name: 'Nawigacja główna' }).getByRole('link', {
        name: 'Laboratorium',
      }),
    ).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(
      page
        .getByRole('navigation', { name: 'Nawigacja główna' })
        .getByRole('link', { name: 'O mnie' }),
    ).toBeFocused()

    await page.getByRole('link', { name: 'zakrzewski.ai' }).click()
    await expect(page).toHaveURL('/')
  })

  test('logo hover i active używają tych samych kolorów co linki nawigacji', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.goto('/')

    const logo = page.getByRole('link', { name: 'zakrzewski.ai' })
    const navLink = page.getByRole('navigation', { name: 'Nawigacja główna' }).getByRole('link', {
      name: 'Artykuły',
    })
    await expect(logo).toBeVisible()
    await expect(navLink).toBeVisible()

    const readPaint = async (locator: typeof logo) =>
      locator.evaluate((node) => {
        const style = getComputedStyle(node)
        const span = node.querySelector('span')
        return {
          color: style.color,
          transition: style.transitionProperty,
          duration: style.transitionDuration,
          timing: style.transitionTimingFunction,
          spanColor: span ? getComputedStyle(span).color : null,
        }
      })

    const logoIdle = await readPaint(logo)
    const navIdle = await readPaint(navLink)
    expect(logoIdle.transition).toContain('color')
    expect(logoIdle.duration).toBe(navIdle.duration)
    expect(logoIdle.timing).toBe(navIdle.timing)
    expect(logoIdle.spanColor).toBe(logoIdle.color)

    await logo.hover()
    const hoverToken = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.color = 'var(--z-hover)'
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })
    await expect.poll(async () => (await readPaint(logo)).color).toBe(hoverToken)
    const logoHover = await readPaint(logo)
    await navLink.hover()
    await expect.poll(async () => (await readPaint(navLink)).color).toBe(hoverToken)
    expect(logoHover.spanColor).toBe(logoHover.color)
    expect(logoHover.color).not.toBe(logoIdle.color)

    await logo.hover()
    await page.mouse.down()
    const pressed = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.color = 'var(--z-pressed)'
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })
    await expect.poll(async () => (await readPaint(logo)).color).toBe(pressed)
    await page.mouse.up()
  })

  for (const width of [320, 390, 768, 1200, 1440]) {
    test('Nagłówek mieści się w szerokości ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 })
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
      await expect(page.getByRole('link', { name: 'zakrzewski.ai' })).toBeVisible()
    })
  }
})
