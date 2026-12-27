export const tools = []
export const add = (cat, id, name, desc, render, keywords = '', icon) =>
  tools.push({ cat, id, name, desc, render, keywords, icon })
export const $ = (s) => document.querySelector(s)
export function el(tag, cls = '', ...children) {
  const element = document.createElement(tag)
  element.className = cls
  element.append(...children.filter((x) => x != null))
  return element
}
export const div = (...a) => el('div', 'stack', ...a)
export const row = (...a) => el('div', 'row', ...a)
export const sub = (text) => el('p', 'muted', text)
export const heading = (text) => el('h2', '', text)
export function btn(label, run, cls = 'btn') {
  const b = el('button', cls, label)
  b.type = 'button'
  b.onclick = async (e) => {
    try {
      await run(e)
    } catch (e) {
      toast(e.message || 'Revisa los datos.')
    }
  }
  return b
}
let timer
export function toast(text) {
  const s = $('#toast')
  s.textContent = text
  s.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (s.hidden = true), 4800)
}
export function download(name, data, type = 'text/plain;charset=utf-8') {
  const a = el('a')
  a.download = name
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Copiado')
  } catch {
    prompt('Copia este texto', text)
  }
}
export async function share(text) {
  try {
    if (navigator.share) await navigator.share({ text })
    else await copy(text)
  } catch (e) {
    if (e.name !== 'AbortError') await copy(text)
  }
}
export const fmt = (n) => {
  check(Number.isFinite(n), 'El resultado no es un número finito.')
  return new Intl.NumberFormat('es-EC', { maximumFractionDigits: 8 }).format(n)
}
export function check(test, msg = 'Revisa los valores.') {
  if (!test) throw Error(msg)
}
export const num = (label, value, min, max, step = 'any') => ({
  type: 'number',
  label,
  value,
  min,
  max,
  step,
})
export const integer = (l, v, min = 0, max) => num(l, v, min, max, 1)
export const select = (label, list, value) => ({ type: 'select', label, list, value })
export const input = (label, value = '', type = 'text', optional = false) => ({
  label,
  value,
  type,
  optional,
})
export const area = (label, value = '', optional = false) => input(label, value, 'textarea', optional)
export const date = (label, optional = false) => input(label, optional ? '' : today(), 'date', optional)
export function today(d = new Date()) {
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export function field(k, s, v) {
  const c = el(['select', 'textarea'].includes(s.type) ? s.type : 'input')
  if (c.tagName === 'INPUT') c.type = s.type
  if (s.list) for (const opt of s.list) c.add(new Option(opt, opt))
  for (const p of ['min', 'max', 'step', 'accept', 'multiple', 'maxLength'])
    if (s[p] != null) c[p] = s[p]
  c.name = k
  c.required = !s.optional
  if (s.type !== 'file' && (v ?? s.value) != null) c.value = v ?? s.value
  const wrapper = el('label', s.type === 'textarea' || s.type === 'file' ? 'wide' : '', s.label, c)
  if (s.type === 'file') {
    wrapper.classList.add('drop')
    wrapper.append(sub('Selecciona o arrastra aquí'))
    wrapper.ondragover = (e) => e.preventDefault()
    wrapper.ondrop = (e) => {
      e.preventDefault()
      c.files = e.dataTransfer.files
      c.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }
  return wrapper
}
export function form(spec, action, run, values = {}) {
  const f = el('form', 'fields')
  for (const [key, s] of Object.entries(spec)) f.append(field(key, s, values[key]))
  const b = el('button', 'primary', action),
    msg = el('span', 'error')
  msg.role = 'alert'
  f.append(row(b, msg))
  f.lastChild.classList.add('wide')
  f.onsubmit = async (e) => {
    e.preventDefault()
    if (b.disabled) return
    b.disabled = true
    msg.textContent = ''
    try {
      const data = {}
      for (const [k, s] of Object.entries(spec)) {
        const c = f.elements.namedItem(k)
        data[k] =
          s.type === 'file'
            ? [...c.files]
            : s.type === 'number' && c.value !== ''
              ? c.valueAsNumber
              : c.value
        if (!s.optional && typeof data[k] === 'string')
          check(data[k].trim(), s.label + ': campo obligatorio.')
      }
      await run(data, f)
    } catch (e) {
      msg.textContent = e.message || 'No se pudo procesar.'
    } finally {
      b.disabled = false
    }
  }
  return f
}
export function result(value) {
  if (value instanceof Node) return value
  const text = String(value)
  return div(
    el('output', 'answer', text),
    row(
      btn('Copiar', () => copy(text)),
      btn('Compartir', () => share(text)),
    ),
  )
}
export function calc(cat, id, name, desc, spec, compute, keywords = '', action = 'Calcular', icon) {
  add(
    cat,
    id,
    name,
    desc,
    (host) => {
      const out = div()
      out.setAttribute('aria-live', 'polite')
      const f = form(spec, action, async (data, f) => {
        out.replaceChildren()
        const val = await compute(data, f)
        out.append(result(val))
      })
      host.append(f, out)
    },
    keywords,
    icon,
  )
}
export const cleanup = new Set()
export function interval(fn, ms = 1000) {
  const t = setInterval(fn, ms)
  cleanup.add(() => clearInterval(t))
  return t
}
export const file = (label, accept, multiple = false, optional = false) => ({
  label,
  accept,
  multiple,
  optional,
  type: 'file',
})
export const canvas = (width, height) => {
  check(
    width >= 1 && height >= 1 && width <= 16384 && height <= 16384 && width * height <= 30000000,
    'Reduce las dimensiones de la imagen.',
  )
  const c = el('canvas')
  c.width = width
  c.height = height
  return c
}
export function blob(c, type = 'image/png', quality = 0.85) {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(Error('Formato no disponible.'))), type, quality),
  )
}
