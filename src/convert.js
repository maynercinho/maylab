import { calc, input, num, select, check, fmt, canvas, el, div, sub } from './ui.js'
import { set, get } from 'idb-keyval'
const units = [
  [
    'length',
    'Longitud',
    { m: 1, km: 1000, cm: 0.01, mm: 0.001, pulgadas: 0.0254, pies: 0.3048, millas: 1609.344 },
  ],
  [
    'mass',
    'Peso y masa',
    { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.028349523125, t: 1000 },
  ],
  ['temperature', 'Temperatura', { '°C': 1, '°F': 5 / 9, K: 1 }],
  ['surface', 'Área', { 'm²': 1, 'km²': 1e6, 'cm²': 0.0001, ha: 10000, 'ft²': 0.09290304 }],
  ['capacity', 'Volumen', { L: 1, mL: 0.001, 'm³': 1000, 'gal US': 3.785411784 }],
  ['time', 'Tiempo', { segundos: 1, minutos: 60, horas: 3600, días: 86400, semanas: 604800 }],
  ['speed', 'Velocidad', { 'km/h': 1, 'm/s': 3.6, mph: 1.609344, nudos: 1.852 }],
  ['energy', 'Energía', { J: 1, kJ: 1000, kcal: 4184, kWh: 3600000 }],
  ['pressure', 'Presión', { Pa: 1, bar: 100000, atm: 101325, psi: 6894.757293, kPa: 1000 }],
  ['power', 'Potencia', { W: 1, kW: 1000, hp: 745.699872 }],
  [
    'bytes',
    'Almacenamiento digital',
    { B: 1, bits: 0.125, kB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 2 ** 20, GiB: 2 ** 30 },
  ],
  ['fuel-rate', 'Consumo de combustible', { 'km/L': 1, 'L/100 km': 1, 'mpg US': 0.425143707 }],
  ['angle', 'Ángulos', { grados: 1, radianes: 180 / Math.PI, vueltas: 360 }],
]
const pair = (keys) => ({ a: select('De', keys), b: select('A', keys, keys[1]) })
for (const [id, title, f] of units)
  calc(
    7,
    id,
    title,
    'Elige las unidades de origen y destino.',
    { v: num('Cantidad', 10), ...pair(Object.keys(f)) },
    ({ a, b, v }) => {
      const off = { '°C': 0, '°F': 32, K: 273.15 }
      let x = (v * f[a]) / f[b]
      if (id === 'temperature') {
        x = (v - off[a]) * f[a]
        check(x >= -273.15, 'Por debajo del cero absoluto.')
        x = x / f[b] + off[b]
      }
      if (id === 'fuel-rate') {
        check(v > 0)
        x = a === 'L/100 km' ? 100 / v : v * f[a]
        x = b === 'L/100 km' ? 100 / x : x / f[b]
      }
      return fmt(v) + ' ' + a + ' = ' + fmt(x) + ' ' + b
    },
    Object.keys(f).join(' '),
    'Convertir',
  )
export const zones = Intl.supportedValuesOf?.('timeZone') || [
  'America/Guayaquil',
  'Europe/Madrid',
  'America/New_York',
  'Asia/Tokyo',
]
export const inZone = (time, timeZone) =>
  new Date(time).toLocaleString('es-EC', { timeZone, dateStyle: 'medium', timeStyle: 'long' })
calc(
  7,
  'zone',
  'Zonas horarias',
  'Selecciona una hora local y una ciudad de destino.',
  {
    t: input(
      'Fecha y hora de este dispositivo',
      new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
      'datetime-local',
    ),
    z: select('Destino', zones, 'Europe/Madrid'),
  },
  (d) => inZone(d.t, d.z),
  'horario',
  'Convertir',
)
export async function rates() {
  const old = await get('rates')
  if (old && Date.now() - old.saved < 3600000) return old
  try {
    const response = await fetch('https://api.frankfurter.dev/v1/latest?base=USD', {
      signal: AbortSignal.timeout(6000),
    })
    const v = await response.json()
    check(
      response.ok &&
        v.base === 'USD' &&
        Number.isFinite(Date.parse(v.date)) &&
        v.rates?.EUR &&
        Object.values(v.rates).every((x) => Number.isFinite(x) && x > 0),
    )
    const r = { saved: Date.now(), date: v.date, rates: { ...v.rates, USD: 1 } }
    await set('rates', r)
    return r
  } catch {
    check(old, 'Frankfurter no disponible y sin tasas guardadas.')
    return { ...old, stale: true }
  }
}
export const currencies =
  'USD EUR GBP JPY MXN BRL CAD CHF CNY AUD INR KRW NOK NZD PLN SEK TRY ZAR'.split(' ')
calc(
  7,
  'currency',
  'Divisas',
  'Convierte con tasas de referencia del BCE vía Frankfurter.',
  { v: num('Importe', 100), ...pair(currencies) },
  async ({ a, b, v }) => {
    const r = await rates()
    return (
      fmt((v * r.rates[b]) / r.rates[a]) +
      ' ' +
      b +
      '\nFrankfurter · ' +
      r.date +
      ' · hace ' +
      Math.max(0, Math.floor((Date.now() - Date.parse(r.date)) / 86400000)) +
      ' días' +
      (r.stale ? ' · Sin conexión a la fuente, última copia válida' : '')
    )
  },
  'monedas dólares euros',
  'Convertir',
)
for (const [id, name] of [
  ['basic', 'Calculadora básica'],
  ['scientific', 'Calculadora científica'],
  ['derivative', 'Derivadas'],
  ['integral', 'Integrales definidas'],
  ['graph', 'Gráfica de funciones'],
]) {
  const range = ['integral', 'graph'].includes(id)
  calc(
    3,
    id,
    name,
    id === 'basic'
      ? 'Usa +, − (guion), *, / y paréntesis.'
      : (id === 'integral' ? 'Aproximación de Simpson para funciones continuas. ' : '') +
          'Usa x, pi, ^, sin, cos, sqrt y log en radianes.',
    {
      expr: {
        ...input('Expresión', id === 'basic' ? '(20 + 8) / 4' : id === 'graph' ? 'sin(x)' : 'x^2 + 2*x'),
        maxLength: 240,
      },
      ...(range
        ? { a: num('Desde', -5), b: num('Hasta', 5) }
        : id === 'scientific'
          ? { x: num('x', 3) }
          : {}),
    },
    async (d) => {
      if (range) check(d.b > d.a, 'El límite superior debe ser mayor.')
      const worker = new Worker(new URL('./math.worker.js', import.meta.url), { type: 'module' })
      const v = await new Promise((resolve, reject) => {
        const t = setTimeout(() => {
          worker.terminate()
          reject(Error('Tiempo de cálculo agotado.'))
        }, 12000)
        worker.onmessage = ({ data }) => {
          clearTimeout(t)
          worker.terminate()
          data.error ? reject(Error(data.error)) : resolve(data.value)
        }
        worker.onerror = () => {
          clearTimeout(t)
          worker.terminate()
          reject(Error('No se pudo cargar el motor.'))
        }
        worker.postMessage({ ...d, id })
      })
      if (id !== 'graph') return typeof v === 'number' ? fmt(v) : v
      const c = canvas(900, 420),
        ctx = c.getContext('2d'),
        read = el('output'),
        valid = v.filter(Number.isFinite)
      check(valid.length, 'Sin valores reales.')
      const min = Math.min(...valid, 0) - 0.1,
        max = Math.max(...valid, 0) + 0.1,
        y = (n) => 410 - ((n - min) / (max - min)) * 400
      ctx.strokeStyle = '#99a3b9'
      ctx.beginPath()
      ctx.moveTo(0, y(0))
      ctx.lineTo(900, y(0))
      const x0 = (-900 * d.a) / (d.b - d.a)
      ctx.moveTo(x0, 0)
      ctx.lineTo(x0, 420)
      ctx.stroke()
      ctx.strokeStyle = '#7258ec'
      ctx.lineWidth = 4
      ctx.beginPath()
      let gap = true
      v.forEach((n, i) => {
        if (!Number.isFinite(n)) {
          gap = true
          return
        }
        ctx[gap ? 'moveTo' : 'lineTo'](1.8 * i, y(n))
        gap = false
      })
      ctx.stroke()
      const slider = el('input')
      slider.type = 'range'
      slider.max = 500
      slider.value = 250
      slider.setAttribute('aria-label', 'Punto de la gráfica')
      slider.oninput = () => {
        const i = +slider.value
        read.textContent =
          'x = ' +
          fmt(d.a + ((d.b - d.a) * i) / 500) +
          ' · y = ' +
          (Number.isFinite(v[i]) ? fmt(v[i]) : 'indefinido')
      }
      c.onpointermove = (e) => {
        slider.value = Math.round((e.offsetX * 500) / c.clientWidth)
        slider.oninput()
      }
      slider.oninput()
      return div(c, sub('Desliza para explorar los valores.'), slider, read)
    },
  )
}
