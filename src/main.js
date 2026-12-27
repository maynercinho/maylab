import {
  createElement,
  PanelLeft,
  House,
  LayoutGrid,
  Heart,
  Clock3,
  GraduationCap,
  Wallet,
  SquareCheckBig,
  Calculator,
  Files,
  Image,
  CaseSensitive,
  ArrowLeftRight,
  CodeXml,
  BriefcaseBusiness,
  CalendarDays,
  Shapes,
  Search,
  Download,
  Share2,
  Moon,
  Sun,
  Monitor,
  ChevronRight,
  ArrowRight,
  Zap,
  Sparkles,
  Timer,
  UserRound,
  FilePlus2,
  ArrowLeft,
  Megaphone,
} from 'lucide'
import { $, tools, el, div, sub, btn, row, heading, toast, cleanup, share } from './ui.js'
import { session, init, api } from './store.js'
import './calcs.js'
import './convert.js'
import { personalSummary } from './records.js'
import './daily.js'
import './text.js'
import './media.js'
import { space, admin, report } from './account.js'
const categories = [
  'Estudios',
  'Finanzas',
  'Productividad',
  'Matemáticas',
  'Documentos y PDF',
  'Imágenes',
  'Texto y escritura',
  'Conversores',
  'Herramientas digitales',
  'Emprendimiento',
  'Calendario y organización',
  'Utilidades cotidianas',
]
const icons = [
  GraduationCap,
  Wallet,
  SquareCheckBig,
  Calculator,
  Files,
  Image,
  CaseSensitive,
  ArrowLeftRight,
  CodeXml,
  BriefcaseBusiness,
  CalendarDays,
  Shapes,
]
const colors = [
  '#7151ef',
  '#009e83',
  '#347aee',
  '#f09125',
  '#ee5262',
  '#aa51d6',
  '#2795bc',
  '#e07436',
  '#4c60d7',
  '#ba5592',
  '#3972de',
  '#109a9a',
]
const special = { Calculator, Timer, FilePlus2, Wallet }
const icon = (i, size = 20) =>
  createElement(i, { width: size, height: size, 'stroke-width': 1.85, 'aria-hidden': 'true' })
function badge(cat, i) {
  const d = el('span', 'badge', icon(special[i] || icons[cat], 24))
  d.style.setProperty('--tint', colors[cat])
  return d
}
const route = () => location.hash.slice(1) || 'home'
function link(id, cls, ...children) {
  const a = el('a', cls, ...children)
  a.href = '#' + id
  if (route() === id) a.setAttribute('aria-current', 'page')
  return a
}
function button(i, label, run, text = false) {
  const b = btn(icon(i), run, 'iconbtn')
  b.title = label
  b.setAttribute('aria-label', label)
  if (text) b.append(el('span', '', label))
  return b
}
const storage = {
  get(k, v) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? v
    } catch {
      return v
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v))
    } catch {
      toast('No se pudo guardar la preferencia.')
    }
  },
}
const fav = storage.get('favorites', []),
  recent = storage.get('recent', [])
const main = $('main'),
  search = $('#search input'),
  results = $('#results')
let available = [],
  install
function dialog(...items) {
  $('#popup').replaceChildren(...items)
  $('dialog').showModal()
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  install = e
})
async function installApp() {
  if (install) {
    await install.prompt()
    install = null
    return
  }
  dialog(
    heading('Instalar Mayner Labs'),
    sub(
      'En iPhone o iPad, abre Safari, pulsa Compartir y selecciona Añadir a pantalla de inicio. En Android o escritorio, busca Instalar aplicación o Añadir a pantalla de inicio en el menú del navegador. Si no aparece, guarda un marcador.',
    ),
  )
}
function theme(t) {
  document.documentElement.dataset.theme = t
  storage.set('theme', t)
  const b = button({ claro: Sun, oscuro: Moon, auto: Monitor }[t], 'Tema: ' + t, () =>
    dialog(
      heading('Apariencia'),
      row(
        ...['claro', 'oscuro', 'auto'].map((x) =>
          btn(
            x === 'auto' ? 'Automático' : x === 'claro' ? 'Claro' : 'Oscuro',
            () => {
              theme(x)
              $('dialog').close()
            },
            x === t ? 'primary' : 'btn',
          ),
        ),
      ),
    ),
  )
  b.id = 'theme'
  if ($('#theme')) $('#theme').replaceWith(b)
  else $('#actions').append(b)
}
const menu = [
  ['home', 'Inicio', House],
  ['all', 'Herramientas', LayoutGrid],
  ['favorites', 'Favoritos', Heart],
  ['recent', 'Recientes', Clock3],
]
const user = ['space', 'Mi espacio', UserRound]
function nav([id, label, i]) {
  const a = link(id, 'nav', icon(i, 19), el('span', '', label))
  a.title = label
  a.setAttribute('aria-label', label)
  return a
}
function brand() {
  const img = el('img')
  img.src = '/logo.svg'
  img.alt = 'ML'
  return link('home', 'brand', img, el('span', '', 'Mayner ', el('b', '', 'Labs')))
}
const byIds = (ids) => ids.map((id) => available.find((t) => t.id === id)).filter(Boolean)
const alsoIn = {
  0: ['pomodoro', 'word-count', 'reading'],
  1: ['percent'],
  2: ['events', 'countdown'],
  3: ['percent', 'average'],
  4: ['images-pdf', 'quote', 'receipt', 'proforma', 'cover'],
  5: ['favicon'],
  6: ['apa', 'quick', 'rich'],
  9: ['receivable'],
  10: ['schedule', 'exams', 'deliveries', 'reminders', 'daily', 'weekly', 'countdown'],
  11: ['events'],
}
const inside = (t, i) => t.cat === i || alsoIn[i]?.includes(t.id)
const ordered = () =>
  [...new Set([...session.config.order.map(Number), ...categories.keys()])].filter(
    (i) => categories[i] && available.some((t) => inside(t, i)),
  )
function navigation() {
  const list = el(
    'nav',
    'side',
    ...menu.map(nav),
    el('h3', '', 'Categorías'),
    ...ordered().map((i) => nav(['cat-' + i, categories[i], icons[i]])),
  )
  $('aside').replaceChildren(brand(), list, nav(user))
  $('#bottom').replaceChildren(...[...menu, user].map(nav))
}
function heart(id) {
  const on = fav.includes(id),
    b = button(Heart, on ? 'Quitar de favoritos' : 'Añadir a favoritos', () => {
      if (on) fav.splice(fav.indexOf(id), 1)
      else fav.unshift(id)
      storage.set('favorites', fav)
      if (['home', 'favorites'].includes(route())) render()
      else b.replaceWith(heart(id))
    })
  b.classList.add('heart')
  b.setAttribute('aria-pressed', on)
  return b
}
function cards(list) {
  return el(
    'div',
    'cards',
    ...list.map((t) =>
      el(
        'article',
        'card',
        link(t.id, 'tile', badge(t.cat, t.icon), el('strong', '', t.name), sub(t.desc)),
        heart(t.id),
      ),
    ),
  )
}
function section(title, i, more, ...body) {
  return el(
    'section',
    '',
    el(
      'div',
      'section-head',
      el('h2', '', icon(i, 22), title),
      more ? link(more, 'accent', 'Ver todas', icon(ArrowRight, 16)) : null,
    ),
    ...body,
  )
}
function categoryGrid() {
  return el(
    'div',
    'cats',
    ...ordered().map((i) =>
      link(
        'cat-' + i,
        'category',
        badge(i),
        div(
          el('strong', '', categories[i]),
          sub(available.filter((t) => inside(t, i)).length + ' herramientas'),
        ),
        icon(ChevronRight, 17),
      ),
    ),
  )
}
function tick() {
  const d = new Date(),
    h = d.getHours()
  if ($('#greeting')) {
    $('#greeting').textContent =
      h < 5 || h >= 19 ? '¡Buenas noches!' : h < 12 ? '¡Buenos días!' : '¡Buenas tardes!'
    $('#date').textContent =
      d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' }) +
      '  ·  ' +
      d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false })
  }
}
setInterval(tick, 10000)
function home() {
  const date = el('span'),
    greeting = el('h1')
  date.id = 'date'
  greeting.id = 'greeting'
  main.append(
    el(
      'div',
      'hero',
      row(icon(CalendarDays, 17), date),
      greeting,
      el('p', '', session.config.title),
      link('all', 'primary', 'Explorar herramientas', icon(ArrowRight, 17)),
    ),
  )
  tick()
  const featured = byIds(session.config.featured)
  if (featured.length) main.append(section('Herramientas destacadas', Sparkles, 'all', cards(featured)))
  main.append(section('Categorías', LayoutGrid, null, categoryGrid()))
  const summary = div()
  const toggle = btn('Ver mi resumen', async () => {
    if (summary.children.length) {
      summary.replaceChildren()
      toggle.textContent = 'Ver mi resumen'
      return
    }
    await personalSummary(summary)
    toggle.textContent = 'Ocultar resumen'
  })
  main.append(
    section(
      'Accesos rápidos',
      Zap,
      null,
      row(
        ...byIds(['tasks', 'quick', 'qr', 'events', 'currency']).map((t) =>
          link(t.id, 'btn', icon(icons[t.cat], 17), t.name),
        ),
        toggle,
      ),
      summary,
    ),
  )
  for (const [id, label, i, ids] of [
    ['favorites', 'Favoritos', Heart, fav],
    ['recent', 'Recientes', Clock3, recent],
  ]) {
    const list = byIds(ids)
    main.append(
      section(
        label,
        i,
        id,
        list.length
          ? cards(list.slice(0, 4))
          : sub(
              id === 'recent'
                ? 'Las herramientas que abras aparecerán aquí.'
                : 'Pulsa el corazón de una herramienta para tenerla a mano.',
            ),
      ),
    )
  }
  if (session.config.news)
    main.append(section('Novedades', Megaphone, null, el('p', 'panel', session.config.news)))
  main.append(
    row(
      btn('Instalar aplicación', installApp),
      btn('Compartir Mayner Labs', () => share(location.origin)),
      link('report', 'btn', 'Enviar opinión'),
    ),
  )
}
let current
async function render() {
  cleanup.forEach((f) => f())
  cleanup.clear()
  const id = route()
  available = tools.filter((t) => !session.config.disabled.includes(t.id))
  navigation()
  results.hidden = true
  search.value = ''
  main.replaceChildren()
  document.title = 'Mayner Labs'
  if (id === 'home') return home()
  if (id === 'all' || id === 'favorites' || id === 'recent' || /^cat-\d+$/.test(id)) {
    const cat = Number(id.slice(4)),
      list =
        id === 'all'
          ? available
          : id === 'favorites'
            ? byIds(fav)
            : id === 'recent'
              ? byIds(recent)
              : available.filter((t) => inside(t, cat))
    const title = menu.find((x) => x[0] === id)?.[1] || categories[cat] || 'Categoría'
    main.append(
      el('h1', '', title),
      sub(list.length + ' herramientas'),
      list.length ? cards(list) : link('all', 'accent', 'Explorar herramientas'),
    )
    return
  }
  const tool = available.find((t) => t.id === id)
  const view = { space, admin: session.owner ? admin : null, report }[id]
  if (!tool && (!Object.hasOwn({ space, admin, report }, id) || !view)) {
    main.append(heading('Acceso no disponible'), link('space', 'accent', 'Ir a mi espacio'))
    return
  }
  const name =
    tool?.name || { space: 'Mi espacio', admin: 'Administración', report: 'Enviar opinión' }[id]
  document.title = name + ' · Mayner Labs'
  const host = div()
  host.classList.add('panel')
  main.append(
    link(
      tool ? 'cat-' + tool.cat : 'home',
      'accent',
      icon(ArrowLeft, 16),
      tool ? categories[tool.cat] : 'Inicio',
    ),
    row(
      tool ? badge(tool.cat, tool.icon) : null,
      el('h1', '', name),
      tool ? heart(id) : null,
      button(Share2, 'Compartir enlace', () => share(location.href)),
    ),
    tool ? sub(tool.desc) : null,
    host,
  )
  try {
    if (tool) {
      if (current !== id && navigator.onLine) api('', { action: 'open', id }).catch(() => {})
      current = id
      recent.splice(0, recent.length, ...[id, ...recent.filter((x) => x !== id)].slice(0, 30))
      storage.set('recent', recent)
      await tool.render(host)
    } else await view(host, categories)
  } catch (e) {
    host.append(sub(e.message || 'No se pudo cargar este módulo.'))
  }
}
const normalize = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
function close(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  )
}
let selected = -1
search.oninput = () => {
  const q = normalize(search.value.trim()),
    parts = q.split(/\s+/).filter((w) => !['de', 'la', 'el', 'un', 'una', 'mi', 'para'].includes(w))
  selected = -1
  results.hidden = !q
  if (!q) return
  const items = available
    .map((t) => {
      const title = normalize(t.name),
        words = normalize([t.name, t.keywords, t.desc, categories[t.cat]].join(' ')).split(/\W+/)
      const score = parts.reduce(
        (a, p) =>
          a +
          (title.includes(p)
            ? 10
            : words.some((w) => w.includes(p))
              ? 5
              : words.some((w) => close(p, w))
                ? 2
                : -1000),
        0,
      )
      return { t, score: score + (normalize(t.keywords).includes(q) ? 100 : 0) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
  results.replaceChildren(...items.map(({ t }) => link(t.id, 'nav', icon(icons[t.cat]), t.name)))
  if (!items.length) results.append(sub('Sin coincidencias. Prueba con otra palabra.'))
}
search.onkeydown = (e) => {
  const links = [...results.querySelectorAll('a')]
  if (e.key === 'Escape') results.hidden = true
  if (!links.length || results.hidden) return
  if (e.key === 'Enter') {
    links[Math.max(0, selected)].click()
    search.blur()
  }
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length
    links.forEach((x, i) => x.classList.toggle('active', i === selected))
    links[selected].scrollIntoView({ block: 'nearest' })
  }
}
document.addEventListener('click', (e) => {
  if (!search.contains(e.target)) results.hidden = true
})
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault()
    search.focus()
  }
})
search.onfocus = search.oninput
$('#search').prepend(icon(Search))
$('#menu').append(
  button(PanelLeft, 'Contraer o expandir menú', () => {
    document.body.classList.toggle('compact')
    storage.set('compact', document.body.classList.contains('compact'))
  }),
  brand(),
)
document.body.classList.toggle('compact', storage.get('compact', false))
$('#actions').append(
  button(Download, 'Instalar', installApp, true),
  button(Share2, 'Compartir', () => share(location.href)),
)
theme(storage.get('theme', 'auto'))
$('#actions').append(link('space', 'avatar', icon(UserRound, 19)))
$('.avatar').setAttribute('aria-label', 'Mi espacio')
window.addEventListener('storage', (e) => {
  if (e.key === 'maylab-session') location.reload()
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted && session.owner) location.reload()
})
main.append(sub('Cargando herramientas…'))
await init()
window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0)
  current = null
  render()
  main.focus({ preventScroll: true })
})
render()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('/sw.js')
    .then((r) => {
      const update = () => {
        if (r.waiting && navigator.serviceWorker.controller)
          dialog(
            heading('Nueva versión disponible'),
            btn('Actualizar ahora', () => {
              navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
                once: true,
              })
              r.waiting.postMessage('activate')
            }),
          )
      }
      update()
      r.onupdatefound = () => r.installing?.addEventListener('statechange', update)
    })
    .catch(() => toast('Sin instalación para uso offline.'))
}
