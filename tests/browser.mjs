import { chromium } from 'playwright-core'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { BlobsServer } from '@netlify/blobs/server'
import { getStore } from '@netlify/blobs'
import { handler } from '../service.mjs'
import { documentPdf } from '../src/pdf.js'
import QR from 'qrcode'
const directory = await mkdtemp(join(tmpdir(), 'maylab-ui-'))
const server = new BlobsServer({ directory })
const { port } = await server.start()
const db = getStore({
  name: 'test',
  siteID: 'ui',
  apiURL: 'http://localhost:' + port,
  token: 'local',
  consistency: 'strong',
})
const key = randomUUID()
const csp = (await readFile('netlify.toml', 'utf8')).match(/Content-Security-Policy = "(.+)"/)[1]
const vite = await preview({
  preview: { port: 0, host: '127.0.0.1', headers: { 'Content-Security-Policy': csp } },
  plugins: [
    {
      name: 'test-api',
      configurePreviewServer(s) {
        s.middlewares.use('/.netlify/functions/lab', async (req, res) => {
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          const response = await handler(
            new Request('http://' + req.headers.host + req.url, {
              method: req.method,
              headers: req.headers,
              body: chunks.length ? Buffer.concat(chunks) : undefined,
            }),
            () => db,
            key,
          )
          res.writeHead(response.status, Object.fromEntries(response.headers))
          res.end(await response.text())
        })
      },
    },
  ],
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const base = vite.resolvedUrls.local[0],
  p = await browser.newPage({ viewport: { width: 375, height: 812 } })
p.setDefaultTimeout(3500)
const errors = [],
  passed = [],
  failed = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
})
const pdf = {
  name: 'test.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(await documentPdf('Prueba', 'Texto de prueba')),
}
const pdf2 = { ...pdf, buffer: Buffer.from(await documentPdf('Prueba', 'Prueba\n'.repeat(60))) }
const img = {
  name: 'test.png',
  mimeType: 'image/png',
  buffer: await QR.toBuffer('Texto QR', { width: 240 }),
}
const panel = p.locator('main .panel')
async function go(id) {
  await p.evaluate(async (id) => {
    if (location.hash === '#' + id) return
    const ready = new Promise((r) => window.addEventListener('hashchange', () => r(), { once: true }))
    location.hash = id
    await ready
  }, id)
  await p.waitForFunction(
    (id) =>
      location.hash === '#' + id &&
      document.querySelector('main .panel')?.childElementCount > 0 &&
      document.title.startsWith(document.querySelector('main h1')?.textContent),
    id,
  )
}
async function click(label) {
  await panel.getByRole('button', { name: label, exact: true }).first().click()
}
const validWidth = async () =>
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Desborde horizontal',
  )
try {
  await p.goto(base + '#all')
  await p.waitForSelector('.tile')
  const items = await p
    .locator('.tile')
    .evaluateAll((nodes) => nodes.map((n) => [n.hash.slice(1), n.querySelector('strong').textContent]))
  assert.equal(new Set(items.map((x) => x[0])).size, items.length)
  console.log('Catálogo', items.length)
  for (const [id, title] of items) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue
    try {
      await p.evaluate((id) => (location.hash = id), id)
      await p.waitForFunction(
        (title) =>
          document.querySelector('main h1')?.textContent === title &&
          document.querySelector('main .panel')?.childElementCount > 0,
        title,
      )
      await validWidth()
      if (['speech', 'dictate', 'quick', 'rich', 'markdown', 'notepad'].includes(id)) {
        await panel.locator('textarea').fill('**Prueba** <script>alert(0)</script>')
        if (['rich', 'markdown'].includes(id)) await panel.locator('strong').waitFor()
        if (['rich', 'quick'].includes(id)) {
          await go('average')
          await go(id)
          assert.match(await panel.locator('textarea').inputValue(), /Prueba/)
        }
        if (id === 'notepad') {
          const got = p.waitForEvent('download')
          await click('Descargar')
          assert.equal((await got).suggestedFilename(), 'nota.txt')
        }
        if (['speech', 'dictate'].includes(id)) {
          console.log('Solo disponibilidad', id)
          continue
        }
      } else if (id === 'kanban') {
        await click('Mover a En curso')
        await panel.getByText('Mover a Pendiente').waitFor()
      } else if (id === 'trash') {
        await go('tasks')
        await click('Papelera')
        await panel.locator('article').waitFor({ state: 'detached' })
        await go('trash')
        await click('Recuperar')
      } else {
        const f = panel.locator('form').nth(id === 'finance' ? 1 : 0)
        await f.waitFor()
        if (await f.locator('[type=file]').count())
          await f
            .locator('[type=file]')
            .setInputFiles(
              id === 'merge'
                ? [pdf, pdf]
                : id === 'remove-pages'
                  ? pdf2
                  : id === 'collage'
                    ? [img, img]
                    : (await f.locator('[type=file]').getAttribute('accept')) === 'application/pdf'
                      ? pdf
                      : img,
            )
        const invalid = await f.evaluate((f, id) => {
          const samples = {
            json: '{"a":1}',
            'json-csv': '[{"a":1}]',
            'csv-json': 'a,b\n1,2',
            teams: 'A\nB',
            wheel: 'A\nB',
            raffle: 'A\nB',
          }
          for (const c of f.querySelectorAll('input,textarea')) {
            if (c.value || !c.required) continue
            c.value =
              {
                number: '5',
                email: 'test@example.org',
                tel: '+593987654321',
                time: c.name === 'end' ? '12:00' : '09:00',
                'datetime-local': '2099-01-01T08:00',
              }[c.type] ||
              samples[id] ||
              'Prueba'
          }
          return [...f.querySelectorAll(':invalid')].map((c) => [c.name, c.validationMessage])
        }, id)
        assert.deepEqual(invalid, [])
        const submit = f.locator('button.primary')
        const action = await submit.innerText()
        await submit.evaluate((b) => b.click())
        await p.waitForFunction(() => !document.querySelector('main form button:disabled'), null, {
          timeout: 12000,
        })
        const msg = await panel.locator('.error').allTextContents()
        assert.equal(msg.join(''), '')
        if (action === 'Agregar') {
          await panel.locator('article').first().waitFor()
          if (id === 'habits') {
            await click('Completar hoy')
            await panel.getByText('Racha: 1 días').waitFor()
          }
          if (id === 'quiz' || id === 'cards') {
            await click('Practicar')
            if (id === 'quiz') {
              await panel.locator('input[name=a]').fill('Prueba')
              await click('Comprobar')
            } else await click('Ver respuesta')
            await click('Siguiente')
          }
        } else if (id === 'finance') {
          await panel.getByText('Prueba', { exact: false }).first().waitFor()
          for (const ext of ['CSV', 'Excel', 'PDF']) {
            const evt = p.waitForEvent('download')
            await click(ext)
            const got = await evt
            assert((await readFile(await got.path())).length > 10)
          }
        } else if (id === 'qr-reader') assert.match(await panel.innerText(), /Texto QR/)
        else if (id === 'clock') assert.match(await panel.innerText(), /Guayaquil/)
        else if (action === 'Iniciar') {
          await click('Reiniciar')
          assert.match(await panel.innerText(), /00:00:00/)
        } else {
          const out = panel.locator('[aria-live]')
          assert(
            await out.evaluate(
              (e) =>
                e.childElementCount > 0 &&
                (e.innerText.trim() !== '' || !!e.querySelector('canvas,iframe,img')),
            ),
            'Sin resultado',
          )
          if (id === 'average') assert.match(await out.innerText(), /8 \/ 10/)
          if (id === 'pdf-text') assert.match(await out.innerText(), /Texto de prueba/)
          if (id === 'qr') assert(await out.locator('canvas').count())
        }
      }
      await validWidth()
      passed.push(id)
    } catch (e) {
      failed.push(id)
      console.log(
        'FALLO',
        id,
        e.message.slice(0, 280),
        (await panel.innerText().catch(() => '')).slice(-170),
      )
    }
  }
  console.log('Correctas', passed.length, 'Fallos', failed, 'Errores', errors.slice(0, 15))
  await p.goto(base)
  await p.waitForSelector('.hero')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 850 })
    await validWidth()
    if (process.env.SCREEN)
      await p.screenshot({ path: join(process.env.SCREEN, 'screen-' + width + '.png') })
  }
  await p.locator('#theme').click()
  await p.getByRole('button', { name: 'Oscuro' }).click()
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'oscuro')
  await p.locator('#menu button').click()
  await p.getByRole('button', { name: 'Ver mi resumen' }).click()
  await p.getByText('Hábitos de hoy', { exact: false }).waitFor()
  await p.setViewportSize({ width: 375, height: 812 })
  for (const [q, id] of [
    ['Cuánto necesito para pasar', 'needed'],
    ['Juntar archivos', 'merge'],
    ['Cuánto gano', 'roi'],
    ['Reducir una foto', 'compress'],
    ['Organizar mi semana', 'weekly'],
    ['promedo', 'average'],
  ]) {
    await p.locator('#search input').fill(q)
    assert(
      (
        await p.locator('#results a').evaluateAll((a) => a.slice(0, 4).map((x) => x.hash.slice(1)))
      ).includes(id),
      q,
    )
  }
  await p.keyboard.press('Enter')
  await p.waitForSelector('input[name=grades]')
  await p.locator('main .heart').click()
  await p.goto(base + '#favorites')
  await p.locator('.tile').first().waitFor()
  await go('space')
  const backupEvent = p.waitForEvent('download')
  await click('Descargar copia JSON')
  const copy = await readFile(await (await backupEvent).path())
  assert.equal(JSON.parse(copy).owner, false)
  await go('tasks')
  await panel.locator('input[name=name]').fill('Cambio local')
  await click('Agregar')
  await panel.getByText('Cambio local').waitFor()
  await go('space')
  await panel
    .locator('input[type=file]')
    .setInputFiles({ name: 'backup.json', buffer: copy, mimeType: 'application/json' })
  p.once('dialog', (d) => d.accept())
  await click('Restaurar')
  await p
    .locator('#toast')
    .getByText('Copia restaurada.')
    .or(p.getByText('Copia restaurada.', { exact: true }))
    .first()
    .waitFor()
  await go('tasks')
  assert.doesNotMatch(await panel.innerText(), /Cambio local/)
  await go('space')
  await panel.locator('input[type=password]').fill(key)
  await click('Acceder como propietario')
  await panel.getByText('Propietario', { exact: true }).waitFor()
  await go('admin')
  await panel.getByText('Netlify Blobs conectado', { exact: false }).waitFor()
  await go('tasks')
  assert.equal(await panel.locator('article').count(), 0)
  await panel.locator('input[name=name]').fill('Solo propietario')
  await click('Agregar')
  await panel.locator('article').first().waitFor()
  assert.equal((await db.get('v2/owner/tasks', { type: 'json' }))[0].name, 'Solo propietario')
  await p.context().setOffline(true)
  await panel.locator('input[name=name]').fill('Sin conexión')
  await click('Agregar')
  await p
    .locator('#status')
    .getByText('Pendiente', { exact: false })
    .or(p.getByText('Guardado local · Pendiente', { exact: true }))
    .first()
    .waitFor()
  assert.equal((await db.get('v2/owner/tasks', { type: 'json' })).length, 1)
  await p.context().setOffline(false)
  await p.waitForFunction(() => document.querySelector('#status').textContent === 'Sincronizado')
  assert.equal((await db.get('v2/owner/tasks', { type: 'json' })).length, 2)
  await go('space')
  await click('Cerrar sesión')
  await panel.locator('input[type=password]').waitFor()
  await go('tasks')
  assert.doesNotMatch(await panel.innerText(), /Solo propietario/)
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  const cached = await p.evaluate(async () => {
    const urls = []
    for (const k of await caches.keys())
      for (const a of await (await caches.open(k)).keys()) urls.push(a.url)
    return urls
  })
  assert(cached.length > 5 && !cached.some((a) => a.includes('.netlify/functions')))
  await p.context().setOffline(true)
  await p.reload()
  await panel.locator('article').first().waitFor()
  await go('average')
  await click('Calcular')
  assert.match(await panel.innerText(), /8 \/ 10/)
  console.log('Búsqueda, favoritos, propietario, aislamiento y uso sin conexión correctos.')
  assert.equal(failed.length, 0)
  assert.deepEqual(
    errors.filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED')),
    [],
  )
} finally {
  await browser.close()
  await vite.close()
  await server.stop()
  await rm(directory, { recursive: true, force: true })
}
