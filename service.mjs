import { createHmac, timingSafeEqual, createHash, randomUUID } from 'node:crypto'
import { blankConfig, migrate, valid, modules } from './schema.mjs'
const digest = (s) => createHash('sha256').update(s).digest()
const equal = (a, b) => typeof a === 'string' && timingSafeEqual(digest(a), digest(b))
const cookie = (v, ttl) =>
  '__Host-maylab=' + v + '; Max-Age=' + ttl + '; Path=/; Secure; HttpOnly; SameSite=Strict'
const reply = (status, obj, session) =>
  Response.json(obj, {
    status,
    headers: { 'Cache-Control': 'private, no-store', ...(session ? { 'Set-Cookie': session } : {}) },
  })
const error = (status, message) => reply(status, { error: message })
const conflict = () => error(409, 'Hay una versión distinta en la nube.')
const read = (db, key) => db.getWithMetadata(key, { type: 'json' })
const write = (db, key, data, record) =>
  db.setJSON(key, data, record ? { onlyIfMatch: record.etag } : { onlyIfNew: true })
const prefix = 'v2/owner/'
const legacy = ['grades', 'tasks', 'money']
export async function handler(req, store, secret, ip = 'local') {
  try {
    const url = new URL(req.url),
      mod = url.searchParams.get('module'),
      method = req.method
    const sign = (t) =>
      createHmac('sha256', secret)
        .update('maylab-session:' + url.host + ':' + t)
        .digest('hex')
    const [, expiry, signature] =
      req.headers.get('cookie')?.match(/(?:^|; *)__Host-maylab=(\d+)\.([a-f0-9]+)(?:;|$)/) || []
    const enabled = secret?.length >= 20
    const owner = !!enabled && Number(expiry) > Date.now() && equal(signature, sign(expiry))
    const db = store()
    let body
    if (method !== 'GET') {
      if (
        req.headers.get('origin') !== url.origin ||
        req.headers.get('content-type') !== 'application/json'
      )
        return error(403, 'Origen no permitido.')
      const raw = await req.text()
      if (Buffer.byteLength(raw) > (method === 'POST' ? 10000 : 4000000))
        return error(413, 'Datos demasiado grandes para esta operación.')
      body = JSON.parse(raw)
      if (!body || typeof body !== 'object') return error(400, 'Solicitud inválida.')
      if (method === 'POST') {
        if (body.logout) return reply(200, {}, cookie('', 0))
        if (body.action === 'report') {
          if (
            !['Error', 'Sugerencia'].includes(body.kind) ||
            typeof body.text !== 'string' ||
            !body.text.trim() ||
            body.text.length > 1500
          )
            return error(400, 'Revisa el mensaje.')
          await db.setJSON('reports/' + randomUUID(), {
            kind: body.kind,
            text: body.text,
            date: new Date().toISOString(),
          })
          return reply(201, {})
        }
        if (body.action === 'open') {
          if (typeof body.id !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/.test(body.id))
            return error(400, 'Herramienta inválida.')
          const key = 'stats/opens',
            r = await read(db, key),
            counts = new Map(Object.entries(r?.data || {}))
          counts.set(body.id, (counts.get(body.id) || 0) + 1)
          return (await write(db, key, Object.fromEntries(counts), r)).modified
            ? reply(200, {})
            : conflict()
        }
        if (!enabled) return error(503, 'Acceso de propietario sin configurar.')
        const key = 'login/' + sign('ip:' + ip),
          r = await read(db, key),
          now = Date.now()
        const attempts = r?.data.until > now ? r.data : { count: 0, until: now + 600000 }
        if (attempts.count >= 8) return error(429, 'Espera diez minutos antes de volver a intentar.')
        if (!equal(body.key, secret)) {
          await write(db, key, { ...attempts, count: attempts.count + 1 }, r)
          return error(401, 'Clave incorrecta.')
        }
        const exp = String(now + 43200000)
        return reply(200, {}, cookie(exp + '.' + sign(exp), 43200))
      }
    }
    if (!mod && method === 'GET') {
      const r = await read(db, prefix + 'config')
      return reply(200, {
        owner,
        config: r?.data ?? blankConfig(),
        version: r?.etag ?? null,
        ...(owner ? { localKey: sign('offline-v2'), expiry: Number(expiry) } : {}),
      })
    }
    if (!owner) return error(401, 'Ingresa como propietario.')
    if (method === 'GET' && mod === 'archive')
      return reply(200, { archive: (await read(db, 'workspace'))?.data ?? null })
    if (method === 'GET' && mod === 'info') {
      const files = await db.list(),
        blobs = files.blobs.filter((b) => b.key.startsWith('reports/'))
      const reports = await Promise.all(blobs.map((b) => db.get(b.key, { type: 'json' })))
      const counts = await db.get('stats/opens', { type: 'json' })
      return reply(200, {
        reports,
        counts: counts || {},
        stored: files.blobs
          .filter((b) => b.key.startsWith(prefix))
          .map((b) => b.key.slice(prefix.length)),
      })
    }
    if (!modules.includes(mod)) return error(400, 'Módulo inválido.')
    const key = prefix + mod,
      r = await read(db, key)
    if (method === 'GET') {
      // v1 is immutable. Even a deliberately emptied v2 module takes precedence.
      const data =
        r?.data ??
        (legacy.includes(mod)
          ? migrate(mod, (await read(db, 'workspace'))?.data)
          : mod === 'config'
            ? blankConfig()
            : [])
      return reply(200, { data, version: r?.etag ?? null })
    }
    if (method !== 'PUT' || !valid(mod, body.data)) return error(400, 'Formato de datos inválido.')
    if (body.version !== (r?.etag ?? null)) return conflict()
    const saved = await write(db, key, body.data, r)
    return saved.modified ? reply(200, { version: saved.etag }) : conflict()
  } catch (e) {
    return error(e instanceof SyntaxError ? 400 : 503, 'No se pudo confirmar la operación.')
  }
}
