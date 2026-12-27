import { check, fmt } from './ui.js'
export const sum = (xs) => xs.reduce((s, x) => s + x, 0)
export const mean = (xs) => sum(xs) / xs.length
export function list(text) {
  const values = text
    .trim()
    .split(/[;,\s]+/)
    .map((x) => (x === '' ? NaN : Number(x)))
  check(
    values.length && values.every(Number.isFinite),
    'Separa los números con espacios y usa punto decimal.',
  )
  return values
}
export const div = (a, b) => {
  check(b !== 0, 'No se puede dividir entre cero.')
  return a / b
}
export function cents(v) {
  const m = String(v).match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/)
  check(m, 'Usa como máximo dos decimales.')
  const n = Number(m[2] + (m[3] || '').padEnd(2, '0')) * (m[1] ? -1 : 1)
  check(Number.isSafeInteger(n), 'Importe fuera de rango.')
  return n
}
export function weighted(values, weights) {
  check(
    values.length === weights.length && weights.every((x) => x >= 0) && sum(weights) > 0,
    'Usa un peso no negativo por nota y un total mayor que cero.',
  )
  return sum(values.map((v, i) => v * weights[i])) / sum(weights)
}
export function loan(amount, rate, months) {
  const principal = cents(amount),
    i = rate / 1200
  const payment = i
    ? Math.round((principal * i) / (1 - (1 + i) ** -months))
    : Math.round(principal / months)
  let balance = principal
  const rows = []
  for (let n = 1; n <= months; n++) {
    const interest = Math.round(balance * i)
    const capital = n === months ? balance : Math.min(balance, payment - interest)
    balance -= capital
    rows.push([n, (capital + interest) / 100, capital / 100, interest / 100, balance / 100])
  }
  return rows
}
export function stats(v) {
  const sorted = [...v].sort((a, b) => a - b),
    n = v.length,
    m = mean(v),
    counts = new Map()
  for (const x of v) counts.set(x, (counts.get(x) || 0) + 1)
  const max = [...counts.values()].reduce((a, b) => Math.max(a, b))
  return {
    media: m,
    mediana: (sorted[Math.floor(n / 2)] + sorted[Math.floor((n - 1) / 2)]) / 2,
    moda:
      max === 1
        ? 'Sin repeticiones'
        : [...counts]
            .filter((x) => x[1] === max)
            .map((x) => fmt(x[0]))
            .join(', '),
    varianza: mean(v.map((x) => (x - m) ** 2)),
  }
}
