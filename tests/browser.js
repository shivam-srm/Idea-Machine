import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createApp } from '../server/app.js'
import { sample, fullText } from '../src/content.js'
import { setTimeout as delay } from 'node:timers/promises'

const result = {
  ...sample,
  titles: ['Letters from the Future', 'The Midnight Bus', 'A Letter for the Driver'],
  source: 'Local AI',
}
const live = process.env.LIVE_URL
const server = live
  ? null
  : createApp(async (input, signal, progress) => {
      progress('titles')
      await delay(350, null, { signal })
      if (input.topic === 'Fail') throw Error('test failure')
      return result
    }).listen(0, '127.0.0.1')
if (server) await once(server, 'listening')
const url = live || 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'] })
  page.setDefaultTimeout(5000)
  const errors = []
  if (live)
    page.on('response', (res) => {
      if (res.url().endsWith('/api/generate')) console.log('Generation HTTP', res.status())
    })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const topic = page.locator('#topic')
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  await page.getByText('Example', { exact: true }).waitFor()
  await click('API settings')
  await page.getByLabel('Generation provider').selectOption('local')
  await page.getByLabel('API key (optional for local APIs)').fill('browser-only-test-key')
  await click('Save settings')
  const savedProvider = await page.evaluate(() =>
    localStorage.getItem('idea-machine-provider-v1'),
  )
  assert.ok(savedProvider.includes('localhost:11434'))
  assert.ok(!savedProvider.includes('browser-only-test-key'))
  await click('API settings')
  assert.equal(
    await page.getByLabel('API key (optional for local APIs)').inputValue(),
    'browser-only-test-key',
  )
  await page.getByLabel('Generation provider').selectOption('server')
  await click('Save settings')
  await page.evaluate(() => document.fonts.ready)
  const animation = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).animationName)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.equal(await animation('.glint'), 'shimmer')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await animation('.glint'), 'none')
  assert.equal(await animation('.hero-text'), 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() =>
    Promise.all(['Anton', 'Inter'].map((name) => document.fonts.load('16px ' + name))),
  )
  for (const face of ['Anton', 'Inter']) {
    assert.ok(
      await page.evaluate(
        (name) =>
          [...document.fonts].some((font) => font.family === name && font.status === 'loaded'),
        face,
      ),
      face + ' did not load',
    )
  }
  for (const width of [1440, 1280, 1024, 860, 800, 620, 430, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 768 })
    const lines = await page
      .locator('h1')
      .evaluate((el) => Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)))
    assert.equal(lines, width > 850 ? 1 : 2, 'headline wrapping at ' + width)
    const titleStarts = await page
      .locator('ol li span[dir]')
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().left))
    assert.equal(new Set(titleStarts).size, 1, 'title alignment at ' + width)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      'overflow ' + width,
    )
  }
  await page.setViewportSize({ width: 1280, height: 768 })
  await click('Copy all')
  assert.equal(await clipboard(), fullText(sample))
  await click('Copy title 2')
  assert.equal(await clipboard(), sample.titles[1])
  await click('Preview')
  await page.getByRole('radio').nth(1).check()
  assert.equal(await page.locator('.video-info strong').textContent(), sample.titles[1])
  await page.locator('input[type=file]').setInputFiles('public/studio.png')
  await page.waitForFunction(
    () => document.querySelector('img[alt="Your thumbnail"]')?.naturalWidth > 0,
  )
  await click('Remove thumbnail')
  await click('Copy selected kit')
  assert.equal(
    await clipboard(),
    [sample.titles[1], sample.description, sample.hashtags.join(' ')].join('\n\n'),
  )
  await click('Film')
  assert.ok((await topic.inputValue()).includes('bus driver'))
  await click('Clear topic')
  assert.equal(await animation('.clapper'), 'clap')
  await click('Generate ideas')
  await page.getByRole('alert').waitFor()
  await click('Surprise me')
  assert.ok((await topic.inputValue()).length > 10)
  await topic.fill('A night bus driver gets a letter written ten years in the future')
  await page.getByLabel('Tone', { exact: true }).selectOption('Mysterious')
  await page.getByLabel('Video format', { exact: true }).selectOption('Short film')
  await topic.press('Control+Enter')
  await page.locator('.progress').waitFor()
  await click('Cancel generation')
  await button('Generate ideas').waitFor()
  assert.equal(await page.locator('.badge').textContent(), 'Example')
  await delay(800)
  await page.setViewportSize({ width: 390, height: 844 })
  await click('Generate ideas')
  await page.locator('.progress').waitFor()
  await page.locator('.progress').waitFor({ state: 'hidden', timeout: 85000 })
  assert.equal(
    await page.locator('.badge').textContent(),
    'Local AI',
    await page
      .getByRole('alert')
      .allTextContents()
      .then((list) => list.join(' ')),
  )
  console.log('Generated titles', await page.locator('ol li').allTextContents())
  assert.equal(await page.locator('ol li').count(), 3)
  assert.equal(await animation('.ideas ol li'), 'rise')
  await click('Save ideas')
  await click('Edit ideas')
  await page.getByLabel('Title 1', { exact: true }).fill('Future Mail | A Short Film')
  await click('Save changes')
  await page.reload()
  await click('Saved')
  await page.locator('.entry').first().click()
  await click('Copy title 1')
  assert.equal(await clipboard(), 'Future Mail | A Short Film')
  assert.equal(await page.locator('select').last().inputValue(), 'Short film')
  await click('History')
  await click('Remove from history')
  await page.getByText('No history yet').waitFor()
  await page.keyboard.press('Escape')
  await click('Saved')
  await click('Remove bookmark')
  await page.getByText('No saved ideas yet').waitFor()
  await click('Close')
  await click('Song')
  assert.equal(await page.locator('select').last().inputValue(), 'Auto')
  if (!live) {
    await topic.fill('Fail')
    await click('Generate ideas')
    await page.getByRole('alert').waitFor()
    await page.getByText('Future Mail | A Short Film').waitFor()
  } else {
    await topic.fill('A dreamy electronic dance track about a summer night in Mumbai')
    await click('Generate ideas')
    await page.locator('.progress').waitFor()
    await page.locator('.progress').waitFor({ state: 'hidden', timeout: 85000 })
    assert.equal(await page.getByRole('alert').count(), 0)
    console.log('Song titles', await page.locator('ol li').allTextContents())
  }
  assert.deepEqual(errors, [])
  console.log(
    'Passed viewport, copy, validation, cancellation, generation, editing, bookmarks and history checks.',
  )
} finally {
  await browser.close()
  server?.close()
}
