import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { handler } from './service.mjs'
import { BlobsServer } from '@netlify/blobs/server'
import { getStore } from '@netlify/blobs'
test('Acceso, migración v1, aislamiento, concurrencia y administración', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'maylab-'))
  const server = new BlobsServer({ directory })
  const { port } = await server.start()
  try {
    const db = getStore({
      name: 'test',
      siteID: 'local',
      apiURL: 'http://localhost:' + port,
      token: 'local',
      consistency: 'strong',
    })
    const key = randomUUID(),
      origin = 'https://example.org'
    const call = (method, body, cookie = '', mod = '', source = origin) =>
      handler(
        new Request(origin + '/lab?module=' + mod, {
          method,
          body: JSON.stringify(body),
          headers: { origin: source, cookie, 'content-type': 'application/json' },
        }),
        () => db,
        key,
      )
    const old = {
      prompts: [{ shared: true, body: 'Retirado' }],
      grades: [{ name: 'A', value: 9 }],
      tasks: [{ name: 'T', value: true }],
      money: [{ name: 'Privado', value: -123 }],
    }
    await db.setJSON('workspace', old)
    assert.equal((await call('POST', { key }, '', '', 'https://other.test')).status, 403)
    assert.equal((await call('POST', { key: 'wrong' })).status, 401)
    const header = (await call('POST', { key })).headers.get('set-cookie')
    assert.match(header, /Secure; HttpOnly; SameSite=Strict/)
    const cookie = header.split(';')[0],
      get = async (mod) => (await call('GET', undefined, cookie, mod)).json()
    for (const mod of ['money', 'info', 'archive', 'tasks', 'grades']) {
      assert.equal((await call('GET', undefined, '', mod)).status, 401)
      assert.equal((await call('PUT', { data: [], version: null }, '', mod)).status, 401)
    }
    assert.equal((await get('money')).data[0].cents, -123)
    assert.equal((await get('grades')).data[0].grade, 9)
    assert.equal((await get('tasks')).data[0].status, 'Hecha')
    const save = (version) => call('PUT', { data: [], version }, cookie, 'money')
    const { version } = await (await save(null)).json()
    assert.ok(version)
    assert.equal((await save(null)).status, 409)
    assert.equal((await save(version)).status, 200)
    assert.deepEqual((await get('money')).data, [])
    assert.deepEqual((await get('archive')).archive, old)
    assert.equal(
      (await call('PUT', { data: [{ id: 'a', cents: 1.1 }], version }, cookie, 'money')).status,
      400,
    )
    await call('POST', { action: 'report', text: 'Privado', kind: 'Error' })
    await call('POST', { action: 'open', id: 'average' })
    const info = await get('info')
    assert.equal(info.reports[0].text, 'Privado')
    assert.equal(info.counts.average, 1)
    assert.deepEqual(info.stored, ['money'])
    assert.doesNotMatch(await (await call('GET')).text(), /Privado|Retirado|localKey/)
    for (let i = 0; i < 7; i++) await call('POST', { key: 'x' })
    assert.equal((await call('POST', { key })).status, 429)
  } finally {
    await server.stop()
    await rm(directory, { recursive: true, force: true })
  }
})
