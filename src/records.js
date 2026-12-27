import {
  add,
  el,
  btn,
  form,
  div,
  row,
  heading,
  sub,
  select,
  input,
  area,
  num,
  integer,
  date,
  today,
  fmt,
  check,
  toast,
  download,
  interval,
  cleanup,
} from './ui.js'
import { load, save } from './store.js'
import { cents, sum, mean } from './numbers.js'
import { currencies } from './convert.js'
import { exportsFor } from './export.js'
const priority = select('Prioridad', ['Media', 'Alta', 'Baja']),
  status = select('Estado', ['Pendiente', 'En curso', 'Hecha'])
const price = (label = 'Importe') => num(label, undefined, 0, undefined, 0.01)
const due = date('Fecha', true),
  time = input('Hora', '', 'time', true)
const task = { priority, status, date: due, time, subtasks: area('Subtareas (una por línea)', '', true) }
const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const definitions = [
  [0, 'subjects', 'Materias', 'Materia', { teacher: input('Docente o aula', '', 'text', true) }],
  [
    0,
    'grades',
    'Notas por parcial',
    'Materia',
    {
      term: input('Parcial', '1'),
      grade: num('Calificación', undefined, 0),
      scale: num('Escala', 10, 0.01),
    },
  ],
  [
    0,
    'attendance',
    'Registro de asistencia',
    'Materia',
    { date: date('Clase'), state: select('Registro', ['Asistencia', 'Falta']) },
  ],
  [
    0,
    'schedule',
    'Horario semanal',
    'Materia',
    { day: select('Día', days), start: input('Inicio', '', 'time'), end: input('Fin', '', 'time') },
  ],
  [0, 'exams', 'Agenda de exámenes', 'Examen', { date: date('Fecha'), time }],
  [0, 'deliveries', 'Calendario de entregas', 'Entrega', { date: date('Fecha'), time, status }],
  [
    0,
    'study',
    'Planificador de estudios',
    'Tema',
    { date: date('Fecha'), time, duration: integer('Minutos', 30, 1), status },
  ],
  [0, 'cards', 'Flashcards', 'Pregunta', { answer: area('Respuesta') }],
  [0, 'quiz', 'Cuestionarios personalizados', 'Pregunta', { answer: input('Respuesta correcta') }],
  [
    0,
    'notes',
    'Organizador de apuntes',
    'Título',
    { topic: input('Materia o etiqueta'), text: area('Apunte') },
  ],
  [
    1,
    'budget',
    'Presupuesto mensual',
    'Categoría',
    { month: input('Mes', today().slice(0, 7), 'month'), amount: price('Presupuesto') },
  ],
  [
    1,
    'saving',
    'Metas de ahorro',
    'Objetivo',
    { amount: price('Meta'), saved: price('Ahorrado'), date: due },
  ],
  ...[
    ['debts', 'Deudas'],
    ['loans', 'Dinero prestado'],
    ['receivable', 'Cuentas por cobrar'],
    ['payments', 'Recordatorios de pagos'],
  ].map(([k, t]) => [
    1,
    k,
    t,
    'Concepto o persona',
    { amount: price(), date: date('Vencimiento'), time, status },
  ]),
  ...[
    ['recurring', 'Gastos recurrentes'],
    ['subscriptions', 'Suscripciones'],
  ].map(([k, t]) => [
    1,
    k,
    t,
    'Concepto',
    {
      amount: price(),
      cycle: select('Frecuencia', ['Mensual', 'Semanal', 'Anual']),
      date: date('Próximo pago'),
      time,
    },
  ]),
  [2, 'tasks', 'Lista de tareas', 'Tarea', task],
  [
    2,
    'goals',
    'Objetivos personales',
    'Objetivo',
    { date: due, progress: num('Progreso (%)', 0, 0, 100) },
  ],
  [2, 'habits', 'Hábitos y rachas', 'Hábito', {}],
  [2, 'daily', 'Planificador diario', 'Actividad', { date: date('Día'), time, status }],
  [
    2,
    'weekly',
    'Planificador semanal',
    'Actividad',
    { date: date('Día'), time, status },
    'organizar mi semana',
  ],
  [
    2,
    'matrix',
    'Matriz de Eisenhower',
    'Tarea',
    {
      box: select('Importancia y urgencia', [
        'Hacer · urgente e importante',
        'Agendar · importante',
        'Delegar · urgente',
        'Eliminar · ninguna',
      ]),
    },
  ],
  [2, 'reminders', 'Recordatorios', 'Aviso', { date: date('Día'), time: input('Hora', '', 'time') }],
  [10, 'events', 'Calendario', 'Evento', { date: date('Fecha'), time }, 'mensual semanal diario'],
  [
    9,
    'products',
    'Productos e inventario',
    'Producto',
    { amount: price('Precio unitario'), qty: integer('Existencias iniciales', 1) },
  ],
  [
    9,
    'sales',
    'Ventas y reportes',
    'Producto',
    { date: date('Fecha'), qty: integer('Unidades', 1, 1), amount: price('Precio unitario') },
  ],
  ...[
    ['clients', 'Clientes'],
    ['suppliers', 'Proveedores'],
  ].map(([k, t]) => [
    9,
    k,
    t,
    'Nombre',
    { contact: input('Contacto'), detail: input('Dirección o referencia', '', 'text', true) },
  ]),
  [11, 'shopping', 'Lista de compras', 'Artículo', { qty: num('Cantidad', 1, 0.01), status }],
]
const live = (rows) => rows.filter((r) => !r.deleted)
const identifier = () => crypto.randomUUID()
const money = (n, c = 'USD') =>
  new Intl.NumberFormat('es-EC', {
    style: 'currency',
    currency: c,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n / 100)
const when = (d) => new Date(d + 'T12:00:00')
function calendar(root, events) {
  const target = div(),
    start = input('Fecha', today(), 'date'),
    views = ['Mes', 'Semana', 'Día']
  function show({ date, view }) {
    const d = when(date),
      month = d.getMonth(),
      grid = el('div', 'calendar')
    if (view === 'Mes') d.setDate(1)
    const offset = view === 'Día' ? 0 : (d.getDay() + 6) % 7
    const count =
      view === 'Mes'
        ? new Date(d.getFullYear(), month + 1, 0).getDate() + offset
        : view === 'Semana'
          ? 7
          : 1
    d.setDate(d.getDate() - offset)
    grid.style.gridTemplateColumns = 'repeat(' + (count === 1 ? 1 : 7) + ', minmax(0,1fr))'
    for (let j = 0; j < count; j++) {
      const key = today(d),
        items = events.filter((r) => r.date === key)
      const cell = el(
        'div',
        key === today() ? 'day answer' : 'day',
        el('b', '', days[(d.getDay() + 6) % 7].slice(0, 2) + ' ' + d.getDate()),
        ...items.map((r) => sub((r.time || '') + ' ' + r.name)),
      )
      grid.append(cell)
      d.setDate(d.getDate() + 1)
    }
    target.replaceChildren(
      grid,
      grid.querySelector('p') ? sub('') : sub('Sin actividades en este periodo.'),
    )
  }
  root.append(form({ date: start, view: select('Vista', views) }, 'Ver calendario', show), target)
  show({ date: today(), view: 'Mes' })
}
function chart(root, series) {
  const max = Math.max(1, ...series.map(([, n]) => Math.abs(n))),
    detail = sub('Pulsa una barra para ver su total.')
  const graph = div()
  for (const [label, value] of series) {
    const bar = el('progress')
    bar.max = max
    bar.value = Math.abs(value)
    const b = btn(
      label,
      () => {
        detail.textContent = label + ' · ' + money(value)
      },
      'barbtn',
    )
    b.append(bar)
    graph.append(b)
  }
  root.append(graph, detail)
}
const notificationModules = [
  'reminders',
  'payments',
  'subscriptions',
  'recurring',
  'exams',
  'events',
  'tasks',
]
const notifications = new Map()
function monitor(k, rows) {
  notifications.set(k, live(rows))
}
async function enable() {
  check('Notification' in window, 'Este navegador no admite notificaciones. Usa el calendario.')
  check((await Notification.requestPermission()) === 'granted', 'Permiso no concedido.')
  for (const k of notificationModules) monitor(k, await load(k))
  toast('Recordatorios activos en esta pestaña.')
}
const sent = new Set()
if (typeof window !== 'undefined')
  setInterval(async () => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    const d = new Date(),
      now = today(d) + 'T' + d.toTimeString().slice(0, 5)
    for (const records of notifications.values())
      for (const r of records) {
        const k = r.id + now
        if (!sent.has(k) && r.status !== 'Hecha' && now === r.date + 'T' + (r.time || '09:00')) {
          sent.add(k)
          try {
            const sw = await navigator.serviceWorker?.getRegistration()
            if (sw) await sw.showNotification('Mayner Labs', { body: r.name })
            else new Notification('Mayner Labs', { body: r.name })
          } catch {
            toast(r.name)
          }
        }
      }
  }, 10000)
function practice(root, rows, quiz) {
  let pos = 0,
    score = 0
  const view = div()
  function next() {
    const r = rows[pos]
    if (!r) {
      view.replaceChildren(sub(quiz ? 'Aciertos: ' + score + ' / ' + rows.length : 'Repaso terminado.'))
      return
    }
    const answer = div()
    const reveal = () =>
      answer.replaceChildren(
        el('output', 'answer', r.answer),
        btn('Siguiente', () => {
          pos++
          next()
        }),
      )
    view.replaceChildren(
      heading(r.name),
      quiz
        ? form({ a: input('Tu respuesta') }, 'Comprobar', (d, f) => {
            const match = d.a.trim().toLowerCase() === r.answer.trim().toLowerCase()
            if (match) score++
            f.remove()
            reveal()
            answer.prepend(sub(match ? 'Correcto' : 'Revisa la respuesta.'))
          })
        : btn('Ver respuesta', reveal),
      answer,
    )
  }
  root.append(btn('Practicar', next), view)
}
function streak(dates) {
  const d = new Date()
  let n = 0
  if (!dates.includes(today(d))) d.setDate(d.getDate() - 1)
  while (dates.includes(today(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
async function records(host, k, label, spec) {
  let rows = await load(k)
  const fields = { name: { ...input(label), maxLength: 120 }, ...spec }
  const moneyRows = k === 'budget' ? live(await load('money')) : [],
    sales = k === 'products' ? live(await load('sales')) : []
  const events = ['events', 'deliveries'].includes(k)
    ? (
        await Promise.all(
          ['events', 'deliveries', 'exams', 'study', 'daily', 'weekly', 'tasks']
            .filter((x) => x !== k)
            .map((x) => load(x)),
        )
      )
        .flat()
        .filter((r) => !r.deleted)
    : []
  async function commit(next) {
    await save(k, next)
    rows = next
    draw()
  }
  function change(r, patch) {
    return commit(rows.map((x) => (x === r ? { ...x, ...patch } : x)))
  }
  function draw(edit) {
    const items = live(rows)
    host.replaceChildren()
    if (notificationModules.includes(k)) {
      monitor(k, rows)
      host.append(
        row(
          btn('Activar avisos', enable),
          sub(
            'Con permiso y esta pestaña activa. Al cerrar o suspender el navegador pueden perderse avisos. Sin hora, a las 09:00.',
          ),
        ),
      )
    }
    const f = form(
      fields,
      edit ? 'Guardar cambios' : 'Agregar',
      async (d) => {
        d.name = d.name.trim()
        if (k === 'products')
          check(!items.some((r) => r !== edit && r.name === d.name), 'Ese producto ya existe.')
        if (d.cycle) d.anchor = when(d.date).getDate()
        if (k === 'grades') check(d.grade <= d.scale, 'La nota supera la escala.')
        if (k === 'schedule') check(d.start < d.end, 'Revisa el intervalo.')
        if ('amount' in d) {
          d.cents = cents(d.amount)
          delete d.amount
        }
        if ('saved' in d) {
          d.savedCents = cents(d.saved)
          delete d.saved
        }
        if (k === 'sales') check(Number.isSafeInteger(d.cents * d.qty), 'Total fuera de rango.')
        if (edit) await change(edit, d)
        else await commit([{ id: identifier(), ...d }, ...rows])
      },
      edit ? { ...edit, amount: edit.cents / 100, saved: edit.savedCents / 100 } : {},
    )
    host.append(f)
    if (edit) {
      f.elements[0].focus()
      host.append(btn('Cancelar', () => draw()))
    }
    if (['deliveries', 'events'].includes(k)) calendar(host, [...items, ...events])
    if (!items.length) {
      host.append(sub('Aún no hay registros.'))
      return
    }
    if (['cards', 'quiz'].includes(k)) practice(host, items, k === 'quiz')
    if (k === 'grades')
      host.append(
        sub(
          'Promedio simple normalizado: ' + fmt(mean(items.map((r) => r.grade / r.scale)) * 100) + ' %',
        ),
      )
    if (k === 'attendance')
      for (const subject of new Set(items.map((x) => x.name))) {
        const all = items.filter((x) => x.name === subject)
        host.append(
          sub(
            subject +
              ' · ' +
              fmt((all.filter((x) => x.state === 'Asistencia').length * 100) / all.length) +
              ' %',
          ),
        )
      }
    if (k === 'sales') {
      const total = (rs) => sum(rs.map((x) => x.qty * x.cents)),
        months = [...new Set(items.map((x) => x.date.slice(0, 7)))].sort()
      host.append(
        heading('Hoy · ' + money(total(items.filter((x) => x.date === today())))),
        heading('Mes · ' + money(total(items.filter((x) => x.date.startsWith(today().slice(0, 7)))))),
        exportsFor('Ventas', [
          ['Fecha', 'Producto', 'Unidades', 'Total USD'],
          ...items.map((r) => [r.date, r.name, r.qty, (r.qty * r.cents) / 100]),
        ]),
      )
      chart(
        host,
        months.map((m) => [m, total(items.filter((x) => x.date.startsWith(m)))]),
      )
    }
    if (k === 'tasks')
      host.append(
        sub('Completadas: ' + items.filter((r) => r.status === 'Hecha').length + ' / ' + items.length),
        btn('Tablero Kanban', () => (location.hash = 'kanban')),
      )
    if (k === 'schedule')
      items.sort((a, b) => days.indexOf(a.day) - days.indexOf(b.day) || a.start.localeCompare(b.start))
    if (spec.date) items.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    const groups =
      k === 'matrix'
        ? spec.box.list
        : k === 'weekly'
          ? [
              ...new Set(
                items.map((r) => {
                  const d = when(r.date)
                  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
                  return today(d)
                }),
              ),
            ]
          : ['']
    const target = el('div', k === 'matrix' ? 'grid' : 'stack')
    for (const group of groups) {
      const block = div()
      if (group) block.append(heading(k === 'weekly' ? 'Semana del ' + group : group))
      for (const r of items) {
        if (k === 'matrix' && group !== r.box) continue
        if (
          k === 'weekly' &&
          (when(r.date) < when(group) || when(r.date) - when(group) > 6.5 * 86400000)
        )
          continue
        const details = Object.entries(spec)
          .filter(
            ([a]) =>
              !['subtasks', 'answer', 'amount', 'saved'].includes(a) && r[a] != null && r[a] !== '',
          )
          .map(([a, s]) => s.label + ': ' + r[a])
        if ('cents' in r) details.push(money(r.cents))
        if (k === 'saving') details.push('Ahorrado: ' + money(r.savedCents))
        if (k === 'budget')
          details.push(
            'Disponible USD: ' +
              money(
                r.cents +
                  sum(
                    moneyRows
                      .filter(
                        (x) =>
                          x.currency === 'USD' &&
                          x.category === r.name &&
                          x.date.startsWith(r.month) &&
                          x.cents < 0,
                      )
                      .map((x) => x.cents),
                  ),
              ),
          )
        if (k === 'products')
          details.push(
            'Stock tras ventas por nombre: ' +
              (r.qty - sum(sales.filter((x) => x.name === r.name).map((x) => x.qty))),
          )
        const entry = el('article', 'entry', el('strong', '', r.name), sub(details.join(' · ')))
        if (r.cycle)
          entry.append(
            btn('Avanzar al próximo vencimiento', () => {
              const d = when(r.date),
                anchor = r.anchor || d.getDate()
              if (r.cycle === 'Semanal') d.setDate(d.getDate() + 7)
              else {
                d.setDate(1)
                d.setMonth(d.getMonth() + (r.cycle === 'Anual' ? 12 : 1))
                const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
                d.setDate(Math.min(anchor, last))
              }
              return change(r, { date: today(d), anchor })
            }),
          )
        if (r.subtasks)
          r.subtasks.split('\n').forEach((text, i, list) => {
            const c = el('input')
            c.type = 'checkbox'
            c.checked = text.startsWith('[x] ')
            c.onchange = () => {
              list[i] = c.checked ? '[x] ' + text : text.slice(4)
              change(r, { subtasks: list.join('\n') }).catch((e) => toast(e.message))
            }
            entry.append(el('label', 'row', c, text.replace(/^\[x\] /, '')))
          })
        if (k === 'habits') {
          const dates = (r.dates || '').split(',').filter(Boolean),
            done = dates.includes(today())
          entry.append(
            sub('Racha: ' + streak(dates) + ' días'),
            btn(done ? 'Desmarcar hoy' : 'Completar hoy', () =>
              change(r, {
                dates: (done ? dates.filter((x) => x !== today()) : [...dates, today()]).join(','),
              }),
            ),
          )
        }
        entry.append(
          row(
            r.status
              ? btn(r.status === 'Hecha' ? 'Reabrir' : 'Completar', () =>
                  change(r, { status: r.status === 'Hecha' ? 'Pendiente' : 'Hecha' }),
                )
              : null,
            btn('Editar', () => draw(r)),
            btn('Papelera', () => change(r, { deleted: true })),
          ),
        )
        block.append(entry)
      }
      target.append(block)
    }
    host.append(target)
  }
  draw()
}
for (const [cat, k, title, label, spec, keywords] of definitions)
  add(
    cat,
    k,
    title,
    k === 'products'
      ? 'Usa un nombre único por producto. Las ventas con el mismo nombre descuentan stock.'
      : k === 'budget'
        ? 'Usa la categoría exacta de tus gastos en USD.'
        : 'Agrega y edita registros de ' + title.toLowerCase() + '.',
    (host) => records(host, k, label, spec),
    keywords,
  )
add(
  2,
  'kanban',
  'Tablero Kanban',
  'Cambia el estado de cada tarea para moverla entre columnas.',
  async (host) => {
    const rows = await load('tasks')
    function draw() {
      const grid = el('div', 'kanban')
      for (const state of status.list) {
        const col = div(heading(state))
        for (const r of live(rows).filter((r) => r.status === state))
          col.append(
            el(
              'div',
              'entry',
              r.name,
              ...status.list
                .filter((x) => x !== state)
                .map((x) =>
                  btn('Mover a ' + x, async () => {
                    r.status = x
                    await save('tasks', rows)
                    draw()
                  }),
                ),
            ),
          )
        grid.append(col)
      }
      host.replaceChildren(
        btn('Gestionar tareas', () => (location.hash = 'tasks')),
        grid,
      )
    }
    draw()
  },
)
add(2, 'trash', 'Papelera', 'Recupera registros eliminados de tus módulos personales.', async (host) => {
  for (const k of [...definitions.map((d) => d[1]), 'money', 'rich']) {
    const rows = await load(k)
    for (const r of rows.filter((x) => x.deleted)) {
      const entry = el(
        'div',
        'entry',
        r.name,
        btn('Recuperar', async () => {
          r.deleted = false
          await save(k, rows)
          entry.remove()
        }),
      )
      host.append(entry)
    }
  }
  if (!host.children.length) host.append(sub('La papelera está vacía.'))
})
add(
  1,
  'finance',
  'Control de gastos',
  'Registra tus ingresos, gastos y balance mensual.',
  async (host) => {
    let rows = await load('money'),
      prefs = await load('prefs'),
      currency = prefs[0]?.currency || 'USD'
    let filter = { from: '', to: '', category: '' }
    const paint = (edit) => {
      const history = div(),
        items = live(rows).filter((x) => x.currency === currency)
      const display = (n) => money(n, currency)
      const balance = (rs) => sum(rs.map((x) => x.cents))
      function list() {
        const visible = items.filter(
          (x) =>
            (!filter.from || x.date >= filter.from) &&
            (!filter.to || (x.date && x.date <= filter.to)) &&
            (!filter.category || x.category === filter.category),
        )
        history.replaceChildren(
          heading('Balance filtrado · ' + display(balance(visible))),
          sub(
            'Ingresos ' +
              display(balance(visible.filter((r) => r.cents >= 0))) +
              ' · Gastos ' +
              display(-balance(visible.filter((r) => r.cents < 0))),
          ),
        )
        const totals = new Map()
        for (const item of visible) {
          const month = item.date.slice(0, 7)
          totals.set(month, (totals.get(month) || 0) + item.cents)
        }
        const months = [...totals.keys()].sort(),
          max = months.reduce((prev, m) => Math.max(prev, Math.abs(totals.get(m))), 1)
        for (const m of months) {
          const total = totals.get(m),
            bar = el('progress')
          bar.max = max
          bar.value = Math.abs(total)
          bar.style.accentColor = total < 0 ? '#e45568' : '#008e77'
          const b = btn(
            (m || 'Anterior') + ' · ' + display(total),
            () => {
              filter.from = m ? m + '-01' : ''
              filter.to = m ? today(new Date(+m.slice(0, 4), +m.slice(5), 0)) : ''
              paint()
            },
            'barbtn',
          )
          b.append(bar)
          history.append(b)
        }
        history.append(
          exportsFor('Movimientos', [
            ['Fecha', 'Concepto', 'Categoría', currency],
            ...visible.map((r) => [r.date, r.name, r.category, r.cents / 100]),
          ]),
        )
        for (const r of visible.sort((a, b) => b.date.localeCompare(a.date)))
          history.append(
            el(
              'div',
              'entry',
              el('strong', '', r.name + ' · ' + display(r.cents)),
              sub((r.date || 'Sin fecha') + ' · ' + r.category),
              row(
                btn('Editar', () => paint(r)),
                btn('Papelera', async () => {
                  await persist(rows.map((x) => (x === r ? { ...x, deleted: true } : x)))
                }),
              ),
            ),
          )
      }
      async function persist(next) {
        await save('money', next)
        rows = next
        paint()
      }
      const f = form(
        {
          name: { ...input('Concepto'), maxLength: 120 },
          amount: price('Importe en ' + currency),
          kind: select('Tipo', ['Gasto', 'Ingreso']),
          category: { ...input('Categoría', 'General'), maxLength: 120 },
          date: date('Fecha'),
        },
        edit ? 'Actualizar' : 'Guardar movimiento',
        (d) => {
          const item = {
            name: d.name,
            date: d.date,
            category: d.category,
            currency,
            cents: cents(d.amount) * (d.kind === 'Gasto' ? -1 : 1),
            id: edit?.id || identifier(),
          }
          return persist(edit ? rows.map((x) => (x === edit ? item : x)) : [item, ...rows])
        },
        edit
          ? {
              ...edit,
              date: edit.date || today(),
              amount: Math.abs(edit.cents) / 100,
              kind: edit.cents < 0 ? 'Gasto' : 'Ingreso',
            }
          : {},
      )
      const categories = el('datalist')
      categories.id = 'categories'
      for (const label of new Set(items.map((r) => r.category)))
        categories.append(new Option(label, label))
      f.elements.namedItem('category').setAttribute('list', 'categories')
      host.replaceChildren(
        categories,
        heading('Balance disponible · ' + display(balance(items))),
        form(
          { currency: select('Moneda (saldos separados)', currencies, currency) },
          'Cambiar',
          async (d) => {
            await save('prefs', [{ id: 'currency', currency: d.currency }])
            currency = d.currency
            filter = {}
            paint()
          },
        ),
        f,
        edit ? btn('Cancelar edición', () => paint()) : null,
        heading('Historial de movimientos'),
        form(
          {
            from: date('Desde', true),
            to: date('Hasta', true),
            category: input('Categoría exacta', '', 'text', true),
          },
          'Filtrar',
          (d) => {
            filter = d
            list()
          },
          filter,
        ),
        history,
      )
      host.querySelector('input[name=category]:not([list])').setAttribute('list', 'categories')
      if (edit) f.elements[0].focus()
      list()
    }
    paint()
  },
  'finanzas presupuesto dinero panel financiero',
  'Wallet',
)

export async function personalSummary(host) {
  const tasks = live(await load('tasks')),
    habits = live(await load('habits'))
  const done = tasks.filter((x) => x.status === 'Hecha').length
  const late = tasks.filter((x) => x.date && x.date < today() && x.status !== 'Hecha').length
  const active = habits.filter((x) => x.dates?.split(',').includes(today())).length
  const progress = el('progress')
  progress.max = tasks.length || 1
  progress.value = done
  progress.setAttribute('aria-label', 'Tareas completadas')
  host.replaceChildren(
    el(
      'div',
      'entry',
      heading('Mi resumen'),
      sub(done + ' de ' + tasks.length + ' tareas completadas · ' + late + ' vencidas'),
      progress,
      sub('Hábitos de hoy: ' + active + ' de ' + habits.length),
    ),
  )
}
