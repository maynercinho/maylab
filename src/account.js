import { api, session, conflicts, load, save, backup, restore, pending } from './store.js'
import {
  tools,
  form,
  input,
  area,
  select,
  div,
  el,
  sub,
  heading,
  row,
  btn,
  toast,
  download,
  file,
  check,
} from './ui.js'
import { rates } from './convert.js'
export function report(host) {
  host.append(
    sub('No incluyas contraseñas ni información privada. El propietario recibirá tu mensaje.'),
    form(
      { kind: select('Tipo', ['Sugerencia', 'Error']), text: { ...area('Mensaje'), maxLength: 1500 } },
      'Enviar',
      async (d, f) => {
        await api('', { action: 'report', ...d })
        f.reset()
        toast('Mensaje enviado.')
      },
    ),
  )
}
export function space(host) {
  if (session.owner) {
    host.append(
      heading('Propietario'),
      sub('Los registros se sincronizan con Netlify Blobs. Los archivos se procesan localmente.'),
      row(
        btn('Administración', () => (location.hash = 'admin'), 'primary'),
        btn('Cerrar sesión', async () => {
          await api('', { logout: true })
          try {
            localStorage.setItem('maylab-session', crypto.randomUUID())
          } catch {}
          location.reload()
        }),
      ),
    )
  } else {
    host.append(
      heading('Modo visitante'),
      sub(
        'Los registros quedan en este perfil del navegador. En un equipo compartido usa un perfil privado y descarga una copia antes de cerrarlo.',
      ),
      form(
        { key: input('Clave del propietario', '', 'password') },
        'Acceder como propietario',
        async (d) => {
          await api('', d)
          try {
            localStorage.setItem('maylab-session', crypto.randomUUID())
          } catch {}
          location.reload()
        },
      ),
    )
  }
  host.append(
    heading('Copias y recuperación'),
    sub('El JSON contiene datos privados sin cifrar. Guárdalo en un lugar seguro.'),
    row(
      btn('Descargar copia JSON', async () =>
        download('maylab-privado.json', JSON.stringify(await backup()), 'application/json'),
      ),
      btn('Papelera', () => (location.hash = 'trash')),
    ),
    form({ data: file('Restaurar copia de este tipo de espacio', '.json') }, 'Restaurar', async (d) => {
      if (await restore(d.data[0]))
        toast(pending.size ? 'Hay cambios pendientes de sincronización.' : 'Copia restaurada.')
    }),
  )
  for (const m of conflicts)
    host.append(
      heading('Conflicto en ' + m),
      sub('Guarda el contenido local antes de recuperar la versión remota.'),
      row(
        btn('Descargar local', async () => download(m + '.json', JSON.stringify(await load(m)))),
        btn('Usar la nube', async () => {
          if (confirm('¿Descartar la versión local de ' + m + '?')) {
            await load(m, true)
            try {
              localStorage.setItem('maylab-session', crypto.randomUUID())
            } catch {}
            location.reload()
          }
        }),
      ),
    )
}
export async function admin(host, categories) {
  const config = await load('config')
  const list = div()
  const cf = form(
    {
      title: input('Presentación', config.title),
      news: area('Novedades', config.news, true),
      order: input(
        'Orden de categorías (números separados por comas)',
        [...new Set([...config.order.map(Number), ...categories.keys()])].map((i) => i + 1).join(','),
      ),
    },
    'Guardar configuración',
    async (d) => {
      const order = d.order.split(',').map((x) => String(Number(x) - 1))
      check(
        new Set(order).size === 12 && order.length === 12 && order.every((i) => categories[i]),
        'Incluye cada número del 1 al 12 una vez.',
      )
      await save('config', { ...config, ...d, order })
      toast(pending.size ? 'Cambios locales, comprueba la conexión.' : 'Configuración publicada.')
    },
  )
  categories.forEach((name, i) => {
    const group = el('details', 'entry', el('summary', '', i + 1 + '. ' + name))
    for (const t of tools.filter((t) => t.cat === i)) {
      const line = row(el('strong', '', t.name))
      for (const [label, k] of [
        ['Desactivada', 'disabled'],
        ['Destacada', 'featured'],
      ]) {
        const c = el('input')
        c.type = 'checkbox'
        c.checked = config[k].includes(t.id)
        c.onchange = () => {
          config[k] = config[k].filter((x) => x !== t.id)
          if (c.checked) config[k].push(t.id)
        }
        line.append(el('label', 'row', c, label))
      }
      group.append(line)
    }
    list.append(group)
  })
  host.append(
    sub('Estos textos y preferencias son públicos. Guarda después de editar las categorías.'),
    list,
    cf,
    btn('Copias y restauración', () => (location.hash = 'space')),
    heading('Servicios y almacenamiento'),
  )
  const info = await api('info')
  host.append(
    sub(
      'Netlify Blobs conectado · ' +
        info.stored.length +
        ' módulos escritos. Consulta las cuotas del plan en Netlify.',
    ),
    btn('Descargar archivo original v1', async () =>
      download('maylab-v1.json', JSON.stringify(await api('archive'))),
    ),
  )
  try {
    const r = await rates()
    host.append(
      sub('Frankfurter · ' + r.date + (r.stale ? ' · sin conexión' : ' · consulta o caché reciente')),
    )
  } catch (e) {
    host.append(sub(e.message))
  }
  host.append(
    heading('Aperturas registradas'),
    sub('Contadores anónimos de herramientas. No equivalen a visitantes únicos.'),
  )
  for (const t of tools)
    if (info.counts[t.id]) host.append(el('p', '', t.name + ' · ' + info.counts[t.id]))
  host.append(heading('Buzón (' + info.reports.length + ')'))
  for (const r of info.reports.sort((a, b) => b.date.localeCompare(a.date)))
    host.append(el('article', 'entry', r.kind + ' · ' + r.date, sub(r.text)))
}
