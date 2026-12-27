import { get, set, keys } from 'idb-keyval'
import { valid, blankConfig, modules } from '../schema.mjs'
export const session = { owner: false, config: blankConfig() }
export const status = (message) => {
  document.querySelector('#status').textContent = message
}
export async function api(module = '', body, method = body ? 'POST' : 'GET') {
  const response = await fetch('/.netlify/functions/lab?module=' + module, {
    method,
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(!body && !module ? 6500 : 18000),
  })
  const result = await response.json()
  if (!response.ok) throw Object.assign(Error(result.error), { status: response.status })
  return result
}
let key,
  chain = Promise.resolve()
let ownerSpace
const namespace = () => (session.owner ? ownerSpace : 'visitor/')
const revisions = new Map()
let noteTimer

const serial = (fn) => {
  const task = chain.then(() => (navigator.locks ? navigator.locks.request('maylab-idb', fn) : fn()))
  chain = task.catch(() => {})
  return task
}
async function read(m) {
  const stored = await get(namespace() + m)
  if (!stored || !session.owner) return stored
  const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: stored.iv }, key, stored.data)
  return JSON.parse(new TextDecoder().decode(bytes))
}
async function persist(m, r) {
  let stored = r
  if (session.owner) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const data = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(r)),
    )
    stored = { iv, data }
  }
  await set(namespace() + m, stored)
}
export const pending = new Set()
export const conflicts = new Set()
function indicate() {
  status(
    !session.owner
      ? 'Solo en este navegador'
      : conflicts.size
        ? 'Conflicto · Mi espacio'
        : pending.size
          ? 'Guardado local · Pendiente'
          : 'Sincronizado',
  )
}
async function sync(m, r) {
  if (!session.owner || !r.dirty) return
  pending.add(m)
  try {
    const { version } = await api(m, { version: r.version, data: r.data }, 'PUT')
    await persist(m, { version, data: r.data, revision: r.revision })
    pending.delete(m)
    conflicts.delete(m)
  } catch (e) {
    if (e.status === 409) conflicts.add(m)
    if (e.status === 401) {
      status('Sesión caducada')
      location.reload()
    }
  }
  indicate()
}
async function retry() {
  for (const m of modules)
    if (await get(namespace() + m))
      await serial(async () => {
        const r = await read(m)
        await sync(m, r)
      })
  indicate()
}
export async function init() {
  try {
    session.config = (await get('public')) || session.config
  } catch {}
  try {
    const result = await api()
    if (result.owner) {
      ownerSpace = 'owner/' + result.localKey.slice(32, 48) + '/'
      key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(result.localKey.slice(0, 32)),
        'AES-GCM',
        false,
        ['encrypt', 'decrypt'],
      )
      setTimeout(() => location.reload(), Math.max(0, result.expiry - Date.now()))
      window.addEventListener('online', () => retry().catch(() => status('Error de sincronización')))
    }
    session.config = result.config
    session.owner = result.owner
    await set('public', session.config)
    if (session.owner) await retry()
    indicate()
  } catch {
    status(session.owner ? 'Revisa el almacenamiento local' : 'Modo local')
  }
}
export function load(m, remote = false) {
  return serial(async () => {
    let r = await read(m)
    if (session.owner && (remote || !r?.dirty)) {
      try {
        const fresh = await api(m)
        fresh.revision = r && !r.dirty && r.version === fresh.version ? r.revision : fresh.version
        r = fresh
        await persist(m, r)
        pending.delete(m)
        conflicts.delete(m)
        indicate()
      } catch (e) {
        if (!r || remote || e.status === 401) throw e
        status('Sin conexión · Copia local')
      }
    }
    revisions.set(m, r?.revision ?? null)
    return r?.data ?? []
  })
}
export function save(m, data) {
  if (!valid(m, data)) throw Error('Revisa el formato o el tamaño de los datos.')
  const next = structuredClone(data)
  return serial(async () => {
    status('Guardando…')
    const current = await read(m)
    if (revisions.has(m) && revisions.get(m) !== (current?.revision ?? null))
      throw Error(
        'Otra pestaña modificó estos datos. Copia tus cambios y vuelve a abrir la herramienta.',
      )
    const r = {
      data: next,
      version: current?.version ?? null,
      dirty: session.owner,
      revision: crypto.randomUUID(),
    }
    await persist(m, r)
    revisions.set(m, r.revision)
    if (m === 'config') {
      session.config = next
      await set('public', next)
    }
    if (m === 'rich' && session.owner) {
      pending.add(m)
      clearTimeout(noteTimer)
      noteTimer = setTimeout(
        () =>
          serial(async () => sync(m, await read(m))).catch(() => status('Guardado local · Pendiente')),
        800,
      )
    } else await sync(m, r)
    indicate()
  }).catch((e) => {
    status('Error de guardado')
    throw e
  })
}
export async function backup() {
  const data = {}
  const local = new Set(await keys())
  for (const m of modules)
    if (m !== 'config' || session.owner) {
      if (local.has(namespace() + m) || session.owner) data[m] = await load(m)
    }
  return {
    format: 'maylab-2',
    owner: session.owner,
    data,
    ...(session.owner ? await api('archive') : {}),
  }
}
export async function restore(file) {
  const b = JSON.parse(await file.text())
  if (
    b.format !== 'maylab-2' ||
    b.owner !== session.owner ||
    !b.data ||
    !Object.entries(b.data).every(([m, d]) => (session.owner || m !== 'config') && valid(m, d))
  )
    throw Error('Copia incompatible con este espacio.')
  if (
    !confirm(
      '¿Sustituir los módulos incluidos? Descarga antes una copia del espacio actual. El archivo histórico v1 se conserva.',
    )
  )
    return
  for (const [m, d] of Object.entries(b.data)) {
    const before = await load(m)
    if (JSON.stringify(before) !== JSON.stringify(d)) await save(m, d)
  }
  return true
}
