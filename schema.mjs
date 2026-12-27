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
        (!('cents' in r) || Number.isSafeInteger(r.cents)) &&
        (k !== 'money' ||
          (Number.isSafeInteger(r.cents) && string(r.date, 10) && string(r.category, 120))),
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
