import {
  calc,
  add,
  num,
  integer,
  input,
  select,
  area,
  date,
  check,
  fmt,
  interval,
  el,
  row,
  btn,
  div,
  sub,
  form,
  heading,
  toast,
  canvas,
} from './ui.js'
import { zones, inZone } from './convert.js'
import { load } from './store.js'
const day = 86400000
function shift(start, count) {
  return new Date(Date.parse(start) + count * day).toISOString().slice(0, 10)
}
const range = { a: date('Inicio'), b: date('Fin') }
calc(
  11,
  'age',
  'Edad exacta',
  'Indica la fecha de nacimiento y la de referencia.',
  { a: input('Nacimiento', '2000-01-01', 'date'), b: date('Referencia') },
  (d) => {
    const a = new Date(d.a),
      b = new Date(d.b)
    check(a <= b, 'Revisa las fechas.')
    function plus(m) {
      const x = new Date(a)
      x.setUTCDate(1)
      x.setUTCMonth(x.getUTCMonth() + m)
      const last = new Date(x)
      last.setUTCMonth(last.getUTCMonth() + 1, 0)
      x.setUTCDate(Math.min(last.getUTCDate(), a.getUTCDate()))
      return x
    }
    let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()
    if (plus(m) > b) m--
    return Math.floor(m / 12) + ' años · ' + (m % 12) + ' meses · ' + (b - plus(m)) / day + ' días'
  },
)
calc(
  11,
  'dates',
  'Diferencia entre fechas',
  'Elige dos fechas para comparar días naturales.',
  range,
  (d) => (Date.parse(d.b) - Date.parse(d.a)) / day + ' días',
)
calc(
  11,
  'add-days',
  'Sumar y restar días',
  'Usa un número negativo para restar días.',
  { a: date('Fecha inicial'), n: integer('Días', 7, -3000000, 3000000) },
  (d) => shift(d.a, d.n),
)
calc(
  11,
  'business',
  'Días hábiles',
  'Cuenta ambos extremos. Lunes = 1 y domingo = 7.',
  {
    ...range,
    days: input('Días laborales', '1 2 3 4 5'),
    holidays: area('Feriados AAAA-MM-DD separados por espacios', '', true),
  },
  (d) => {
    const a = Date.parse(d.a),
      b = Date.parse(d.b),
      days = d.days.split(/\s+/).map(Number),
      h = new Set(d.holidays.split(/\s+/))
    check(b >= a && days.every((x) => x >= 1 && x <= 7), 'Revisa el rango y los días.')
    let n = 0
    for (let i = a; i <= b; i += day) {
      const x = new Date(i)
      if (days.includes(x.getUTCDay() || 7) && !h.has(x.toISOString().slice(0, 10))) n++
    }
    return n + ' días hábiles'
  },
)
add(11, 'clock', 'Reloj mundial', 'Elige una ciudad para ver su hora junto a la local.', (host) => {
  const out = div(),
    selected = new Set([
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      'America/Guayaquil',
      'Europe/Madrid',
      'Asia/Tokyo',
    ])
  const draw = () =>
    out.replaceChildren(...[...selected].map((z) => el('div', 'entry', z, inZone(Date.now(), z))))
  host.append(
    form({ city: select('Ciudad', zones) }, 'Añadir', (d) => {
      selected.add(d.city)
      draw()
    }),
    out,
  )
  draw()
  interval(draw)
})
for (const [id, title] of [
  ['pomodoro', 'Pomodoro'],
  ['timer', 'Temporizador'],
  ['stopwatch', 'Cronómetro'],
  ['countdown', 'Cuenta regresiva'],
]) {
  add(
    id === 'countdown' ? 11 : 2,
    id,
    title,
    id === 'pomodoro'
      ? 'Alterna períodos de enfoque y descansos.'
      : 'Inicia la medición y mantén esta vista abierta.',
    (host) => {
      const out = el('output', 'answer'),
        controls = row(),
        watch = id === 'stopwatch',
        event = id === 'countdown',
        pomo = id === 'pomodoro'
      let start = 0,
        total = 0,
        elapsed = 0,
        rest = false,
        config
      function tick() {
        const ms = elapsed + (start ? Date.now() - start : 0)
        const secs = watch ? Math.floor(ms / 1000) : Math.max(0, Math.ceil((total - ms) / 1000))
        out.textContent =
          (pomo ? (rest ? 'Descanso · ' : 'Enfoque · ') : '') +
          [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
            .map((x) => String(x).padStart(2, '0'))
            .join(':') +
          (watch ? '.' + (Math.floor(ms / 100) % 10) : '')
        if (!watch && start && secs === 0) {
          toast('Tiempo cumplido')
          start = elapsed = 0
          if (pomo) {
            rest = !rest
            total = (rest ? config.rest : config.minutes) * 60000
            start = Date.now()
          } else {
            total = 0
            controls.replaceChildren()
          }
        }
      }
      const toggle = btn('Pausar', () => {
        if (start) {
          elapsed += Date.now() - start
          start = 0
          toggle.textContent = 'Continuar'
        } else {
          start = Date.now()
          toggle.textContent = 'Pausar'
        }
        tick()
      })
      const specs = watch
        ? {}
        : event
          ? { target: input('Fecha y hora', '', 'datetime-local') }
          : {
              minutes: num('Minutos', pomo ? 25 : 5, 0.01),
              ...(pomo ? { rest: num('Descanso en minutos', 5, 0.01) } : {}),
            }
      const f = form(specs, 'Iniciar', (d) => {
        const duration = event ? Date.parse(d.target) - Date.now() : watch ? 0 : d.minutes * 60000
        check(watch || duration > 0, 'El evento debe ser futuro.')
        config = d
        rest = false
        elapsed = 0
        start = Date.now()
        total = duration
        toggle.textContent = 'Pausar'
        controls.replaceChildren(
          ...(event ? [] : [toggle]),
          btn('Reiniciar', () => {
            start = total = elapsed = 0
            controls.replaceChildren()
            tick()
          }),
        )
        tick()
      })
      host.append(out, f, controls)
      tick()
      interval(tick, watch ? 100 : 250)
    },
    'tiempo estudio concentración',
    'Timer',
  )
}
export function random(max) {
  check(Number.isSafeInteger(max) && max > 0 && max <= 2 ** 32, 'Rango inválido.')
  const n = new Uint32Array(1),
    limit = 2 ** 32 - (2 ** 32 % max)
  do crypto.getRandomValues(n)
  while (n[0] >= limit)
  return n[0] % max
}
for (const [id, title] of [
  ['raffle', 'Sorteo de nombres'],
  ['wheel', 'Ruleta aleatoria'],
  ['teams', 'Dividir equipos'],
]) {
  calc(
    11,
    id,
    title,
    'Escribe un nombre por línea.',
    { names: area('Participantes'), ...(id === 'teams' ? { n: integer('Equipos', 2, 1) } : {}) },
    (d) => {
      const names = d.names
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
        l = names.length,
        w = random(l)
      if (id === 'raffle') return names[w]
      if (id === 'wheel') {
        const c = canvas(400, 400),
          ctx = c.getContext('2d'),
          step = (Math.PI * 2) / l
        ctx.translate(200, 200)
        for (let i = 0; i < l; i++) {
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, 190, -step / 2, step / 2)
          ctx.fillStyle = 'hsl(' + (i * 360) / l + ' 65% 43%)'
          ctx.fill()
          ctx.fillStyle = 'white'
          ctx.font = '16px sans-serif'
          ctx.fillText(names[i], 50, 5, 125)
          ctx.rotate(step)
        }
        const end = 1440 - (w * 360) / l
        c.style.transform = 'rotate(' + end + 'deg)'
        if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
          c.animate([{ transform: 'rotate(0)' }, { transform: c.style.transform }], {
            duration: 1400,
            easing: 'ease-out',
          })
        return div(el('div', 'wheel', c), heading('A la derecha · ' + names[w]))
      }
      check(d.n <= l, 'Más equipos que personas.')
      for (let i = l - 1; i > 0; i--) {
        const j = random(i + 1)
        ;[names[i], names[j]] = [names[j], names[i]]
      }
      return Array.from(
        { length: d.n },
        (_, i) => 'Equipo ' + (i + 1) + ': ' + names.filter((_, j) => j % d.n === i).join(', '),
      ).join('\n')
    },
    'azar',
    'Sortear',
  )
}
calc(
  11,
  'random',
  'Número aleatorio',
  'Indica dos límites inclusivos.',
  { a: integer('Mínimo', 1, -1e9, 1e9), b: integer('Máximo', 100, -1e9, 1e9) },
  (d) => d.a + random(d.b - d.a + 1),
  '',
  'Generar',
)
calc(
  11,
  'coin',
  'Cara o cruz',
  'Lanza una moneda al azar.',
  {},
  () => (random(2) ? 'Cara' : 'Cruz'),
  '',
  'Lanzar',
)
calc(
  11,
  'dice',
  'Dados',
  'Elige el número de caras y dados.',
  { n: integer('Dados', 1, 1, 1000), v: integer('Caras', 6, 2) },
  (d) => Array.from({ length: d.n }, () => random(d.v) + 1).join(' · '),
  '',
  'Lanzar',
)
calc(
  11,
  'electric',
  'Consumo eléctrico',
  'Calcula energía y costo para el periodo indicado.',
  { w: num('Vatios', 60, 0), h: num('Horas', 100, 0), r: num('Tarifa por kWh', 0.12, 0) },
  (d) => fmt((d.w * d.h) / 1000) + ' kWh · ' + fmt((d.w * d.h * d.r) / 1000) + ' USD',
)
calc(
  11,
  'fuel',
  'Gasto de combustible',
  'Configura rendimiento y precio por litro.',
  {
    km: num('Distancia (km)', 100, 0),
    r: num('km por litro', 12, 0.01),
    p: num('Precio por litro', 1, 0),
  },
  (d) => fmt(d.km / d.r) + ' L · ' + fmt((d.km / d.r) * d.p) + ' USD',
)
calc(
  11,
  'travel',
  'Distancia y tiempo',
  'Estima el tiempo de viaje a velocidad constante.',
  { km: num('Distancia (km)', 100, 0), v: num('Velocidad (km/h)', 60, 0.01) },
  (d) => fmt((d.km / d.v) * 60) + ' minutos',
)
calc(
  11,
  'sizes',
  'Tallas de calzado',
  'Equivalencia aproximada para adultos. Comprueba la guía de la marca.',
  { a: select('Sistema', ['EU', 'US hombre', 'US mujer', 'UK']), v: num('Talla', 40, 1) },
  (d) => {
    const base = { EU: 33, 'US hombre': 0, 'US mujer': 1.5, UK: -1 },
      x = d.v - base[d.a]
    return Object.entries(base)
      .map(([k, b]) => k + ' ≈ ' + (x + b))
      .join('\n')
  },
)
