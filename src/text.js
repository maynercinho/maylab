import {
  add,
  calc,
  input,
  area,
  num,
  integer,
  select,
  el,
  div,
  row,
  form,
  field,
  btn,
  sub,
  heading,
  copy,
  result,
  check,
  file,
  blob,
  canvas,
  download,
  cleanup,
  toast,
  fmt,
} from './ui.js'
import { random } from './daily.js'
import { load, save } from './store.js'
const text = area('Texto')
const words = (v) => v.trim().split(/\s+/).filter(Boolean).length
calc(
  6,
  'word-count',
  'Contador de palabras',
  'Cuenta caracteres, palabras, párrafos y páginas estimadas.',
  { text, n: integer('Palabras por página', 250, 1) },
  (d) => {
    const n = words(d.text)
    return (
      n +
      ' palabras · ' +
      Array.from(d.text).length +
      ' caracteres · ' +
      d.text.trim().split(/\n\s*\n/).length +
      ' párrafos · ≈ ' +
      fmt(n / d.n) +
      ' páginas'
    )
  },
  'estudios contar',
  'Contar',
)
calc(
  6,
  'reading',
  'Tiempo de lectura',
  'Ajusta el ritmo de lectura en palabras por minuto.',
  { text, n: integer('Palabras por minuto', 200, 1) },
  (d) => Math.ceil((words(d.text) * 60) / d.n) + ' segundos',
  'estudios',
  'Estimar',
)
for (const [id, name, fn] of [
  ['uppercase', 'Mayúsculas', (x) => x.toLocaleUpperCase('es')],
  ['lowercase', 'Minúsculas', (x) => x.toLocaleLowerCase('es')],
  [
    'capitalize',
    'Capitalizar títulos',
    (x) => x.toLocaleLowerCase('es').replace(/(^|\s)\p{L}/gu, (s) => s.toLocaleUpperCase('es')),
  ],
  ['spaces', 'Eliminar espacios duplicados', (x) => x.replace(/[^\S\n]+/g, ' ').trim()],
  ['unique', 'Eliminar líneas repetidas', (x) => [...new Set(x.split('\n'))].join('\n')],
  [
    'sort',
    'Orden alfabético',
    (x) =>
      x
        .split('\n')
        .sort((a, b) => a.localeCompare(b, 'es'))
        .join('\n'),
  ],
])
  calc(
    6,
    id,
    name,
    'Pega el texto que quieres transformar.',
    { text },
    (d) => fn(d.text),
    '',
    'Transformar',
  )
calc(
  6,
  'replace',
  'Buscar y reemplazar',
  'Sustituye todas las coincidencias exactas.',
  { text, q: input('Buscar'), r: input('Reemplazar por', '', 'text', true) },
  (d) => d.text.split(d.q).join(d.r),
  '',
  'Reemplazar',
)
calc(
  6,
  'compare',
  'Comparar textos',
  'Compara palabras. Los cambios se muestran tachados y subrayados.',
  { a: area('Original'), b: area('Revisión') },
  async (d) => {
    const { diffWords } = await import('diff')
    const parts = diffWords(d.a, d.b, { timeout: 1800 })
    check(parts, 'Reduce los textos y vuelve a intentar.')
    return el(
      'div',
      'answer',
      ...parts.map((p) => el(p.added ? 'ins' : p.removed ? 'del' : 'span', '', p.value)),
    )
  },
  'diferencias',
  'Comparar',
)
calc(
  6,
  'sample',
  'Texto de prueba',
  'Genera párrafos para probar una composición.',
  { n: integer('Párrafos', 3, 1, 1000) },
  (d) =>
    Array(d.n)
      .fill(
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vivamus nec urna sapien. In at nulla eget leo facilisis vestibulum.',
      )
      .join('\n\n'),
  'lorem ipsum',
  'Generar',
)
async function markdown(value) {
  const [{ marked }, { default: purify }] = await Promise.all([import('marked'), import('dompurify')])
  return purify.sanitize(marked.parse(value), {
    ALLOWED_TAGS: [
      'p',
      'strong',
      'em',
      'blockquote',
      'h1',
      'h2',
      'h3',
      'h4',
      'code',
      'pre',
      'ul',
      'ol',
      'li',
      'del',
      'br',
      'hr',
      'table',
      'tr',
      'td',
      'th',
      'tbody',
      'thead',
    ],
    ALLOWED_ATTR: [],
    RETURN_DOM_FRAGMENT: true,
  })
}
for (const [id, title] of [
  ['markdown', 'Editor Markdown'],
  ['notepad', 'Notas descargables'],
  ['rich', 'Bloc enriquecido'],
  ['quick', 'Notas rápidas'],
]) {
  const persist = ['rich', 'quick'].includes(id),
    formatted = ['markdown', 'rich'].includes(id)
  add(
    persist ? 2 : 6,
    id,
    title,
    persist
      ? 'Escribe para guardar automáticamente en tu espacio.'
      : 'Edita el texto y descarga una copia local.',
    async (host) => {
      const rows = persist ? await load('rich') : []
      let active = rows.find((r) => r.name === id && !r.deleted)
      const wrap = field('text', area('Contenido', active?.text || '', true)),
        ta = wrap.querySelector('textarea'),
        preview = div()
      let rev = 0
      const update = async (saveNow = true) => {
        const current = ++rev
        if (persist && saveNow) {
          if (!active) {
            active = { id: crypto.randomUUID(), name: id }
            rows.push(active)
          }
          active.text = ta.value
          await save('rich', rows)
        }
        if (formatted) {
          const content = await markdown(ta.value)
          if (current === rev) preview.replaceChildren(content)
        }
      }
      ta.oninput = () => update().catch((e) => toast(e.message))
      const toolbar = row()
      if (formatted)
        for (const [label, start, end] of [
          ['Negrita', '**', '**'],
          ['Cursiva', '_', '_'],
          ['Título', '\n## ', ''],
          ['Lista', '\n- ', ''],
        ])
          toolbar.append(
            btn(label, () => {
              ta.setRangeText(
                start + (ta.value.slice(ta.selectionStart, ta.selectionEnd) || 'Texto') + end,
              )
              ta.focus()
              ta.oninput()
            }),
          )
      host.append(
        toolbar,
        wrap,
        row(
          btn('Descargar', () => download(formatted ? 'nota.md' : 'nota.txt', ta.value)),
          btn('Copiar', () => copy(ta.value)),
          persist
            ? btn('Papelera', async () => {
                if (active) {
                  active.deleted = true
                  await save('rich', rows)
                  active = null
                  ta.value = ''
                  await update(false)
                }
              })
            : null,
        ),
        preview,
      )
      await update(false)
    },
  )
}
for (const speech of [true, false])
  add(
    6,
    speech ? 'speech' : 'dictate',
    speech ? 'Texto a voz' : 'Dictado por voz',
    speech
      ? 'Escucha el texto con la voz del navegador.'
      : 'El navegador puede enviar audio a su servicio de reconocimiento. Inicia solo si estás de acuerdo.',
    (host) => {
      const wrap = field('text', area('Texto', '', true)),
        ta = wrap.querySelector('textarea')
      host.append(
        wrap,
        btn('Descargar texto', () => download('texto.txt', ta.value)),
      )
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (speech ? !window.speechSynthesis : !Recognition) {
        host.append(
          sub('No disponible aquí. Usa el lector de pantalla o el dictado del teclado del dispositivo.'),
        )
        return
      }
      if (speech) {
        const stop = () => speechSynthesis.cancel()
        cleanup.add(stop)
        host.append(
          row(
            btn('Leer', () => {
              check(ta.value.trim(), 'Escribe primero el texto.')
              stop()
              const voice = new SpeechSynthesisUtterance(ta.value)
              voice.lang = 'es-EC'
              voice.onerror = () => toast('Revisa las voces instaladas.')
              speechSynthesis.speak(voice)
            }),
            btn('Detener', stop),
          ),
        )
      } else {
        const rec = new Recognition()
        rec.lang = 'es-EC'
        rec.onresult = (e) => (ta.value += ' ' + e.results[0][0].transcript)
        rec.onerror = () => toast('No se pudo reconocer audio. Revisa el micrófono o usa el teclado.')
        host.append(
          row(
            btn('Dictar', () => rec.start()),
            btn('Detener', () => rec.stop()),
          ),
        )
        cleanup.add(() => rec.abort())
      }
    },
  )
const chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*+-_'
calc(
  8,
  'password',
  'Contraseña segura',
  'Genera una clave con Web Crypto. No se guarda en tu historial.',
  { n: integer('Longitud', 24, 12, 256) },
  (d) => Array.from({ length: d.n }, () => chars[random(chars.length)]).join(''),
  'seguridad',
  'Generar',
)
calc(
  8,
  'username',
  'Nombre de usuario',
  'Combina un alias con una terminación aleatoria.',
  { s: input('Alias', 'maylab') },
  (d) => d.s.toLowerCase().replace(/\s/g, '') + '_' + random(1000000),
  '',
  'Generar',
)
calc(
  8,
  'uuid',
  'Generador de UUID',
  'Crea un identificador único de versión 4.',
  {},
  () => crypto.randomUUID(),
  '',
  'Generar',
)
calc(
  8,
  'whatsapp',
  'Enlace de WhatsApp',
  'Incluye código de país y número, sin el cero nacional.',
  { phone: input('Teléfono internacional', '', 'tel'), text },
  (d) => {
    const phone = d.phone.replace(/[+\s()-]/g, '')
    check(/^[1-9]\d{6,14}$/.test(phone), 'Revisa el número.')
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(d.text)
  },
  '',
  'Crear enlace',
)
calc(
  8,
  'mailto',
  'Enlace de correo',
  'Completa destinatario, asunto y mensaje.',
  { email: input('Correo', '', 'email'), subject: input('Asunto'), text },
  (d) =>
    'mailto:' +
    encodeURIComponent(d.email).replace('%40', '@') +
    '?subject=' +
    encodeURIComponent(d.subject) +
    '&body=' +
    encodeURIComponent(d.text),
  '',
  'Crear enlace',
)
calc(
  8,
  'email-sign',
  'Firma de correo',
  'Define tus datos y copia la firma para tu correo.',
  {
    name: input('Nombre'),
    role: input('Cargo'),
    company: input('Empresa'),
    email: input('Correo', '', 'email'),
  },
  (d) => d.name + '\n' + d.role + ' · ' + d.company + '\n' + d.email,
  '',
  'Generar',
)
calc(
  8,
  'json',
  'Formatear y validar JSON',
  'Pega el contenido JSON para comprobar su sintaxis.',
  { text },
  (d) => JSON.stringify(JSON.parse(d.text), null, 2),
  '',
  'Validar',
)
for (const csv of [false, true])
  calc(
    8,
    csv ? 'csv-json' : 'json-csv',
    csv ? 'CSV a JSON' : 'JSON a CSV',
    csv ? 'Usa encabezados en la primera fila.' : 'Pega una lista JSON de objetos.',
    { text },
    async (d) => {
      const { default: p } = await import('papaparse')
      if (csv) {
        const r = p.parse(d.text, { header: true, skipEmptyLines: true })
        check(!r.errors.length, r.errors[0]?.message)
        return JSON.stringify(r.data, null, 2)
      }
      const r = JSON.parse(d.text)
      check(
        Array.isArray(r) && r.length && r.every((x) => x && !Array.isArray(x) && typeof x === 'object'),
        'Usa una lista de objetos.',
      )
      return p.unparse(r, { escapeFormulae: true })
    },
    '',
    'Convertir',
  )
for (const url of [true, false])
  calc(
    8,
    url ? 'url' : 'base64',
    url ? 'Codificación URL' : 'Base64',
    'Codifica o decodifica texto UTF-8.',
    { text, mode: select('Operación', ['Codificar', 'Decodificar']) },
    (d) => {
      const encode = d.mode === 'Codificar'
      if (url) return encode ? encodeURIComponent(d.text) : decodeURIComponent(d.text)
      if (!encode)
        return new TextDecoder('utf-8', { fatal: true }).decode(
          Uint8Array.from(atob(d.text), (x) => x.charCodeAt(0)),
        )
      return btoa(Array.from(new TextEncoder().encode(d.text), (x) => String.fromCharCode(x)).join(''))
    },
    '',
    'Procesar',
  )
function colors(r, g, b) {
  const a = [r, g, b],
    hex = '#' + a.map((x) => x.toString(16).padStart(2, '0')).join('')
  const max = Math.max(...a),
    min = Math.min(...a),
    l = (max + min) / 510,
    delta = max - min
  const s = delta ? delta / 255 / (1 - Math.abs(2 * l - 1)) : 0
  const h = delta
    ? ((max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta) * 60 +
        360) %
      360
    : 0
  return (
    hex +
    ' · rgb(' +
    a.join(', ') +
    ') · hsl(' +
    Math.round(h) +
    ', ' +
    Math.round(s * 100) +
    '%, ' +
    Math.round(l * 100) +
    '%)'
  )
}
export function colorSample(v) {
  const c = canvas(500, 75),
    ctx = c.getContext('2d')
  check(
    /^(#[a-f0-9]{6}|(rgb|hsl)\([\d., %]+\))$/i.test(v) && CSS.supports('color', v),
    'Usa #6242ee, rgb(0, 0, 0) o hsl(0, 0%, 0%).',
  )
  ctx.fillStyle = v
  ctx.fillRect(0, 0, 500, 75)
  return div(c, result(colors(...ctx.getImageData(1, 1, 1, 1).data)))
}
calc(
  8,
  'colors',
  'HEX, RGB y HSL',
  'Introduce un color en formato CSS.',
  { v: input('Color', '#6242ee') },
  (d) => colorSample(d.v),
  '',
  'Convertir',
)
const color = (label, v) => input(label, v, 'color')
calc(
  5,
  'picker',
  'Selector de colores',
  'Elige un color para obtener sus códigos.',
  { v: color('Color', '#6242ee') },
  (d) => colorSample(d.v),
  '',
  'Obtener códigos',
)
calc(
  8,
  'gradient',
  'Degradados CSS',
  'Selecciona dos colores y un ángulo.',
  { a: color('Inicio', '#6644ee'), b: color('Final', '#00bba5'), angle: num('Grados', 120) },
  (d) => {
    const preview = div(),
      value = 'linear-gradient(' + d.angle + 'deg, ' + d.a + ', ' + d.b + ')'
    preview.style.background = value
    preview.style.height = '140px'
    return div(preview, result('background: ' + value + ';'))
  },
  '',
  'Generar',
)
calc(
  8,
  'html',
  'Vista HTML y CSS',
  'Previsualiza fragmentos sin scripts ni recursos externos.',
  { html: area('HTML', '<h1>Mayner Labs</h1>'), css: area('CSS', 'h1 {color: slateblue}') },
  async (d) => {
    const { default: purify } = await import('dompurify')
    const frame = el('iframe')
    frame.title = 'Vista aislada'
    frame.setAttribute('sandbox', '')
    const html = purify.sanitize(d.html, {
      FORBID_TAGS: [
        'a',
        'form',
        'base',
        'meta',
        'link',
        'iframe',
        'img',
        'svg',
        'audio',
        'video',
        'object',
        'embed',
        'script',
        'style',
      ],
      FORBID_ATTR: ['src', 'href', 'srcset'],
    })
    frame.srcdoc =
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>' +
      d.css.replaceAll('<', '') +
      '</style>' +
      html
    return frame
  },
  '',
  'Previsualizar',
)
calc(
  8,
  'qr',
  'Generador QR',
  'Introduce un enlace o un texto.',
  { text },
  async (d) => {
    const qr = await import('qrcode'),
      c = await qr.default.toCanvas(d.text, { width: 360 })
    return div(
      c,
      btn('Descargar QR', async () => download('qr.png', await blob(c))),
    )
  },
  'código',
  'Generar',
)
add(
  8,
  'qr-reader',
  'Lector QR',
  'Sube una imagen o activa la cámara. El contenido no se abre automáticamente.',
  (host) => {
    const video = el('video'),
      out = div()
    let stream, t
    function stop() {
      stream?.getTracks().forEach((track) => track.stop())
      clearInterval(t)
      video.srcObject = null
      video.hidden = true
    }
    cleanup.add(stop)
    stop()
    async function scan(img, w, h) {
      const { default: decode } = await import('jsqr')
      const c = canvas(w, h),
        ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const code = decode(ctx.getImageData(0, 0, w, h).data, w, h)
      if (code) {
        out.replaceChildren(result(code.data))
        stop()
      }
      return code
    }
    host.append(
      form({ f: file('Foto', 'image/png,image/jpeg,image/webp') }, 'Leer', async (d) => {
        const img = await createImageBitmap(d.f[0])
        try {
          check(await scan(img, img.width, img.height), 'Código no detectado.')
        } finally {
          img.close()
        }
      }),
    )
    if (navigator.mediaDevices?.getUserMedia)
      host.append(
        row(
          btn('Usar cámara', async () => {
            stop()
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
            if (!host.isConnected) return stop()
            video.hidden = false
            video.srcObject = stream
            video.playsInline = true
            await video.play()
            t = setInterval(() => scan(video, video.videoWidth, video.videoHeight).catch(stop), 500)
          }),
          btn('Detener', stop),
        ),
        video,
      )
    host.append(out)
  },
)
