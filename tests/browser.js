import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'

// Имитируем адрес сайта проекта на GitHub Pages с произвольным именем репозитория.
const server = await preview({ base: '/pitlane-test/', preview: { host: '127.0.0.1', port: 5193 } })
const url = server.resolvedUrls.local[0]
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const p = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const el = (s) => p.locator(s)
  const click = (s) => el(s).first().click()
  const shot = async (name) => {
    if (!process.env.PITLANE_SHOTS) return
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(280)
    await p.screenshot({ path: '.qa/' + name + '.png' })
  }
  if (!process.env.PITLANE_LIVE) {
    await p.route('https://api.jolpi.ca/**', (r) => r.fulfill({ status: 503, body: 'Unavailable' }))
  } else {
    p.on('response', (r) => {
      if (r.url().includes('jolpi')) console.log(r.url(), r.status())
    })
  }
  await p.goto(url)
  assert.equal(new URL(p.url()).pathname, '/pitlane-test/')
  await el('.car').waitFor()
  await p.evaluate(async () => {
    await Promise.all([...document.images].map((image) => image.decode()))
    await document.fonts.ready
  })
  const resources = await p.evaluate(() =>
    [...document.querySelectorAll('script[src], link[href], img[src]')].map((e) => e.src || e.href),
  )
  assert.ok(resources.every((path) => path.startsWith(url)), resources.join(', '))
  console.log('OK пути к ресурсам GitHub Pages')
  await el('.loading').waitFor({ state: 'hidden', timeout: 12000 })
  if (!process.env.PITLANE_LIVE) {
    assert.match(await el('.notice').innerText(), /API недоступен/)
    console.log('OK HTTP 503 — резервная копия')
  } else assert.equal(await el('.notice').count(), 0)
  await shot('home')
  assert.equal(await el('.circuit').evaluate((node) => node.tabIndex), -1)
  await click('.circuit .track')
  await click('.circuit figcaption')
  assert.equal(await el('dialog').count(), 0)
  await click('.feature .btn')
  await el('dialog tbody tr').first().waitFor()
  await p.waitForFunction(
    () => !document.querySelector('dialog .status')?.innerText.includes('Загружаем'),
    null,
    { timeout: 11000 },
  )
  if (process.env.PITLANE_LIVE) assert.equal(await el('dialog .status').count(), 0)
  assert.equal(await el('tbody tr').count(), 22)
  await shot('race')
  await click('tbody button')
  assert.match(await el('dialog h2').innerText(), /Ферстаппен/)
  console.log('OK Абу-Даби — 22 строки, карточка Ферстаппена')
  await click('.notes .btn')
  assert.match(await el('[role="alert"]').innerText(), /Введите/)
  await el('textarea').fill('x'.repeat(301))
  await click('.notes .btn')
  assert.match(await el('[role="alert"]').innerText(), /Сократите/)
  console.log('OK пустая и длинная заметки отклонены')
  const payload = '<img src=x onerror="window.unsafe=1">'
  await el('textarea').fill(payload)
  await click('.notes .btn')
  await click('dialog .star')
  await p.reload()
  await click('.fav')
  await click('.cardBody')
  assert.equal(await el('.notes p').innerText(), payload)
  assert.equal(await el('.notes img').count(), 0)
  assert.equal(await p.evaluate(() => window.unsafe), undefined)
  console.log('OK избранное и текст после перезагрузки, HTML не исполнен')
  await click('dialog .btn')
  await el('.selectors').waitFor()
  assert.equal(await el('.selectors select').first().inputValue(), 'max_verstappen')
  await el('.selectors select').last().selectOption('norris')
  assert.equal(
    await el('.selectors select').first().locator('option[value=norris]').isDisabled(),
    true,
  )
  await p.evaluate(() => window.scrollTo(0, 145))
  await shot('compare')
  console.log('OK сравнение с Норрисом, запрет одинаковой пары')
  await click('nav a[href="#drivers"]')
  await el('input[type=search]').fill('Несуществующий')
  await el('.empty').waitFor()
  await el('input[type=search]').fill('  VERST ')
  assert.equal(await el('.cardBody').count(), 1)
  await el('input[type=search]').fill('')
  await el('select[aria-label=Команда]').selectOption('ferrari')
  assert.equal(await el('.cardBody').count(), 2)
  await shot('drivers')
  console.log('OK пустая выдача, поиск VERST и фильтр Ferrari')
  await click('nav a[href="#calendar"]')
  await el('.event').first().waitFor()
  await shot('calendar')
  await el('select[aria-label=Сезон]').selectOption('2025')
  await p.reload()
  assert.equal(await el('select[aria-label=Сезон]').inputValue(), '2025')
  assert.equal(await el('.event').count(), 24)
  await el('select[aria-label=Сезон]').selectOption('2026')
  console.log('OK сезон 2025 сохранён, 24 этапа')
  for (const width of [320, 390, 700, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 844 })
    for (const page of ['home', 'calendar', 'drivers', 'teams', 'compare', 'favorites']) {
      await p.evaluate((key) => {
        location.hash = key
      }, page)
      await p.waitForFunction(
        (key) => document.querySelector('a[aria-current=page]')?.hash === '#' + key,
        page,
      )
      const diff = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.equal(diff, 0, page + ' ' + width)
      if (width === 390 && page === 'home') await shot('mobile')
      if (width === 768 && page === 'home') await shot('tablet')
    }
  }
  assert.deepEqual(errors, [])
  console.log('OK 6 ширин × 6 экранов, ошибок JS нет')
} finally {
  await browser?.close()
  await server.close()
}
