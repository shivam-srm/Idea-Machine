import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mock } from 'node:test'
import express from 'express'
import { chromium } from 'playwright'
import { createApp } from '../server/app.js'
import { sample, fullText } from '../src/content.js'
import { nvidiaQwen } from '../shared.js'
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
    })
      .use('/Idea-Machine', express.static('dist'))
      .listen(0, '127.0.0.1')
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
  // Windows normalizes line breaks when writing to the system clipboard.
  const clipboard = async () =>
    (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')
  await page.getByText('Example', { exact: true }).waitFor()
  if (!live) {
    await page.route('**/api/generate', (route) =>
      route.fulfill({ status: 503, json: { code: 'no_provider', error: 'No model' } }),
    )
    await click('Generate ideas')
    await click('Preview the example without a key')
    await page.getByRole('radio').first().waitFor()
    await click('Close')
    await click('Generate ideas')
    await click('Open API settings')
    await click('OpenRouter Free')
    assert.equal(
      await page.getByLabel('API endpoint').inputValue(),
      'https://openrouter.ai/api/v1/chat/completions',
    )
    assert.equal(await page.getByLabel('Model', { exact: true }).inputValue(), 'openrouter/free')
    await page.getByLabel('API key').fill('discard-me')
    await click('NVIDIA Qwen')
    assert.equal(await page.getByLabel('NVIDIA API key').inputValue(), '')
    await click('Close')
    assert.equal(await topic.inputValue(), sample.input.topic)
    await page.unroute('**/api/generate')
  }
  await click('API settings')
  await page.getByLabel('Generation provider').selectOption('local')
  await page.getByLabel('API key (if required)').fill('browser-only-test-key')
  await click('Save settings')
  const savedProvider = await page.evaluate(() => localStorage.getItem('idea-machine-provider-v1'))
  assert.ok(savedProvider.includes('localhost:11434'))
  assert.ok(!savedProvider.includes('browser-only-test-key'))
  await click('API settings')
  assert.equal(await page.getByLabel('API key (if required)').inputValue(), 'browser-only-test-key')
  await page.getByLabel('Generation provider').selectOption('custom')
  assert.match(await page.getByLabel('API endpoint').inputValue(), /^https:/)
  assert.equal(await page.getByLabel('API key').inputValue(), '')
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
  assert.equal(await animation('.studio-mark .level'), 'sound-check')
  await page.locator('.brand').hover()
  assert.equal(await animation('.studio-mark .level'), 'replay')
  await page.mouse.move(0, 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await animation('.studio-mark .level'), 'none')
  assert.equal(await animation('.studio-mark .spark'), 'none')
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
  await page.locator('.title-preview').nth(2).click()
  assert.ok(await page.getByRole('radio').nth(2).isChecked())
  assert.equal(await page.locator('.video-info strong').textContent(), sample.titles[2])
  await page.keyboard.press('Escape')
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
  assert.equal(await animation('.studio-mark .level'), 'recording')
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
  await click('Song')
  assert.equal(await topic.inputValue(), sample.input.topic)
  assert.equal(await page.locator('.badge').textContent(), 'Example')
  await click('Film')
  assert.equal(await page.getByLabel('Tone', { exact: true }).inputValue(), 'Mysterious')
  assert.equal(await page.getByLabel('Video format', { exact: true }).inputValue(), 'Short film')
  await page.getByText('Future Mail | A Short Film').waitFor()
  await page.reload()
  await click('Saved')
  await page.locator('.entry').first().click()
  await click('Copy title 1')
  assert.equal(await clipboard(), 'Future Mail | A Short Film')
  assert.equal(await page.locator('select').last().inputValue(), 'Short film')
  await click('History')
  await click('Remove from history')
  await page.getByText('No history yet').waitFor()
  await click('Undo')
  await page.locator('.entry').first().waitFor()
  await click('Remove from history')
  await page.keyboard.press('Escape')
  await click('Saved')
  await click('Remove bookmark')
  await page.getByText('No saved ideas yet').waitFor()
  await click('Close')
  await click('Song')
  assert.equal(await page.locator('select').last().inputValue(), 'Auto')
  if (!live) {
    // Keep the edited film in its own workspace, including after a failed request.
    await page.getByText(sample.titles[0], { exact: true }).waitFor()
    await click('Film')
    await topic.fill('Fail')
    await click('Generate ideas')
    await page.getByRole('alert').waitFor()
    await page.getByText('Future Mail | A Short Film').waitFor()

    await click('Edit ideas')
    await page.getByLabel('Title 1', { exact: true }).fill('Long YouTube headline '.repeat(4))
    const description = 'One more scene from the film. '.repeat(34).trim()
    await page.getByRole('textbox', { name: 'Description', exact: true }).fill(description)
    await click('Save changes')
    await click('Read full description')
    await click('Show less')
    await click('Copy description')
    assert.equal(await clipboard(), description)
    await click('Preview')
    await page.getByText('The ending is cut off in this preview.').waitFor()
    await page.getByRole('radio').nth(1).check()
    await page.getByText('The full title fits in this preview.').waitFor()
    await click('Close')

    // Keep the browser, local route and validation real. Stub only the provider.
    const endpoint = 'https://provider.test/v1/chat/completions'
    const custom = mock.method(globalThis, 'fetch', async () =>
      Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] }),
    )
    await page.goto(url + '/Idea-Machine/#custom-api')
    assert.equal(await page.getByLabel('Generation provider').inputValue(), 'custom')
    const key = page.getByLabel('API key')
    await key.fill('old-key')
    await page.getByLabel('API endpoint').fill(endpoint)
    assert.equal(await key.inputValue(), '')
    await page.getByLabel('Model', { exact: true }).fill('test-model')
    await key.fill('test-key')
    await click('Save settings')
    await click('Generate ideas')
    await page.locator('.badge').filter({ hasText: 'Custom API' }).waitFor()
    assert.equal(custom.mock.callCount(), 1)
    const [target, request] = custom.mock.calls[0].arguments
    assert.equal(target, endpoint)
    assert.equal(request.headers.Authorization, 'Bearer test-key')
    assert.equal(JSON.parse(request.body).model, 'test-model')
    assert.ok(request.dispatcher)
    custom.mock.restore()
    assert.equal(await page.locator('ol li span[dir]').first().textContent(), result.titles[0])
    await click('Preview')
    await page.getByAltText('Example thumbnail').waitFor()
    await page.waitForFunction(() =>
      [...document.querySelectorAll('dialog img')].every(
        (img) => img.naturalWidth && img.src.includes('/Idea-Machine/'),
      ),
    )
    await page.reload()
    await click('API settings')
    assert.equal(await page.getByLabel('API endpoint').inputValue(), endpoint)
    assert.equal(await key.inputValue(), '')

    const direct = mock.method(globalThis, 'fetch', async () => Response.json(result))
    await page.getByLabel('API format').selectOption('direct')
    await page.getByLabel('Key header').selectOption('x-api-key')
    await page.getByLabel('API endpoint').fill('https://draft.test/generate')
    assert.equal(await page.getByLabel('Model', { exact: true }).count(), 0)
    await key.fill('direct-key')
    await click('Save settings')
    await click('Generate ideas')
    await page.locator('.badge').filter({ hasText: 'Custom API' }).waitFor()
    const [directUrl, directRequest] = direct.mock.calls[0].arguments
    assert.equal(directUrl, 'https://draft.test/generate')
    assert.equal(directRequest.headers['x-api-key'], 'direct-key')
    assert.deepEqual(JSON.parse(directRequest.body), sample.input)
    direct.mock.restore()
    await page.reload()
    await click('API settings')
    assert.equal(await page.getByLabel('API format').inputValue(), 'direct')
    assert.equal(await page.getByLabel('Key header').inputValue(), 'x-api-key')
    assert.equal(await key.inputValue(), '')

    // Exercise Chromium -> Express -> NVIDIA, replacing only Node's outbound provider request.
    const upstream = mock.method(globalThis, 'fetch', async () =>
      Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] }),
    )
    try {
      await page.goto(url + '/#nvidia')
      const api = page.getByLabel('API endpoint')
      assert.equal(await api.inputValue(), nvidiaQwen.endpoint)
      assert.equal(await page.getByLabel('Model', { exact: true }).inputValue(), nvidiaQwen.model)
      await api.fill('https://build.nvidia.com/qwen/qwen4-35b-a3b')
      await api.blur()
      assert.equal(await api.inputValue(), nvidiaQwen.endpoint)
      await page.getByLabel('NVIDIA API key').fill('nvidia-test-only')
      await click('Save settings')
      await click('Generate ideas')
      await page.locator('.badge').filter({ hasText: 'Custom API' }).waitFor()
      assert.equal(upstream.mock.callCount(), 1)
      const [destination, options] = upstream.mock.calls[0].arguments
      assert.equal(destination, nvidiaQwen.endpoint)
      assert.equal(options.headers.Authorization, 'Bearer nvidia-test-only')
      assert.ok(
        !(await page.evaluate(() => JSON.stringify(localStorage).includes('nvidia-test-only'))),
      )
      await page.reload()
      await click('Generate ideas')
      await page.getByText(/Enter your NVIDIA key/).waitFor()
      assert.equal(upstream.mock.callCount(), 1)
    } finally {
      upstream.mock.restore()
    }

    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage disabled', 'SecurityError')
        },
      })
    })
    await page.reload()
    await click('API settings')
    await click('Save settings')
    await page.getByText(/Storage unavailable/).waitFor()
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
