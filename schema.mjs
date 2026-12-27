export const modules = [
  'tasks',
  'money',
  'grades',
  'subjects',
  'attendance',
  'schedule',
  'exams',
  'deliveries',
  'study',
  'cards',
  'quiz',
  'notes',
  'rich',
  'goals',
  'habits',
  'events',
  'daily',
  'weekly',
  'matrix',
  'reminders',
  'budget',
  'saving',
  'debts',
  'loans',
  'receivable',
  'payments',
  'recurring',
  'subscriptions',
  'products',
  'sales',
  'clients',
  'suppliers',
  'shopping',
  'prefs',
  'config',
]
export const blankConfig = () => ({
  title: 'Herramientas inteligentes para tu día a día.',
  news: 'Ya puedes trabajar sin conexión con las herramientas locales de Mayner Labs.',
  disabled: [],
  featured: ['average', 'finance', 'merge', 'pomodoro'],
  order: [],
})
const string = (s, n) => typeof s === 'string' && s.length <= n
const dated = [
  'exams',
  'deliveries',
  'study',
  'daily',
  'weekly',
  'events',
  'reminders',
  'payments',
  'attendance',
  'recurring',
  'subscriptions',
  'sales',
  'debts',
  'loans',
  'receivable',
]
const financial = [
  'budget',
  'saving',
  'debts',
  'loans',
  'receivable',
  'payments',
  'recurring',
  'subscriptions',
  'products',
  'sales',
  'money',
]
const isDate = (v) =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v
function validRow(k, r) {
  if (k === 'prefs')
    return r.id === 'currency' && typeof r.currency === 'string' && /^[A-Z]{3}$/.test(r.currency)
  if (!string(r.name, 120) || !r.name.trim()) return false
  if (dated.includes(k) && !isDate(r.date)) return false
  if ('date' in r && r.date !== '' && !isDate(r.date)) return false
  if (financial.includes(k) && (!Number.isSafeInteger(r.cents) || (r.cents < 0 && k !== 'money')))
    return false
  if (k === 'money')
    return (
      string(r.category, 120) &&
      string(r.date, 10) &&
      string(r.currency, 3) &&
      /^[A-Z]{3}$/.test(r.currency)
    )
  if (k === 'grades')
    return (
      Number.isFinite(r.grade) &&
      r.grade >= 0 &&
      Number.isFinite(r.scale) &&
      r.scale > 0 &&
      r.grade <= r.scale
    )
  if (k === 'tasks')
    return (
      ['Pendiente', 'En curso', 'Hecha'].includes(r.status) &&
      (!r.subtasks || string(r.subtasks, 500000))
    )
  if (k === 'rich') return string(r.text, 500000) && ['quick', 'rich'].includes(r.name)
  if (k === 'habits') return !r.dates || string(r.dates, 500000)
  if (k === 'cards' || k === 'quiz') return string(r.answer, 500000)
  if (k === 'saving') return Number.isSafeInteger(r.savedCents) && r.savedCents >= 0
  if (k === 'schedule') return string(r.start, 5) && string(r.end, 5) && r.start < r.end
  if (k === 'products' || k === 'sales')
    return (
      Number.isSafeInteger(r.qty) &&
      r.qty >= (k === 'products' ? 0 : 1) &&
      Number.isSafeInteger(r.qty * r.cents)
    )
  return true
}
export function valid(k, data) {
  if (!modules.includes(k) || !data) return false
  if (k === 'config')
    return (
      Object.keys(data).length === 5 &&
      string(data.title, 140) &&
      string(data.news, 3000) &&
      ['disabled', 'featured', 'order'].every(
        (f) =>
          Array.isArray(data[f]) &&
          data[f].every((id) => typeof id === 'string' && /^[a-z0-9-]{1,48}$/.test(id)),
      )
    )
  return (
    Array.isArray(data) &&
    new Set(data.map((r) => r?.id)).size === data.length &&
    data.every(
      (r) =>
        r &&
        typeof r.id === 'string' &&
        /^[\w-]{1,90}$/.test(r.id) &&
        Object.entries(r).every(
          ([key, v]) =>
            /^[a-z][a-zA-Z0-9]*$/.test(key) &&
            !['constructor', 'prototype'].includes(key) &&
            (string(v, 500000) || typeof v === 'boolean' || Number.isFinite(v)),
        ) &&
        validRow(k, r),
    )
  )
}
export function migrate(k, old) {
  return (old?.[k] || []).map(({ name, value }, i) => ({
    id: 'v1-' + i,
    name,
    ...(k === 'tasks'
      ? { status: value ? 'Hecha' : 'Pendiente', priority: 'Media' }
      : k === 'grades'
        ? { grade: value, scale: 10, term: 'Anterior' }
        : { cents: value, category: 'Anterior', date: '', currency: 'USD' }),
  }))
}
