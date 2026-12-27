import {
  cleanup,
  calc,
  add,
  el,
  div,
  sub,
  btn,
  row,
  heading,
  form,
  input,
  area,
  num,
  integer,
  select,
  file,
  check,
  result,
  canvas,
  blob,
  download,
  fmt,
} from './ui.js'
const pdf = () => import('./pdf.js')
const kb = (n) => fmt(Math.round((n / 1024) * 100) / 100) + ' KB'
const sizes = (start, end) =>
  kb(start) +
  ' → ' +
  kb(end) +
  ' · ' +
  fmt(Math.round((1 - end / start) * 1000) / 10) +
  ' % de reducción'
async function preview(bytes, name = 'documento', original) {
  const { openPdf, raster } = await pdf()
  const doc = await openPdf(bytes)
  let page = 1
  const root = div(),
    image = div(),
    info = sub('')
  const draw = async (n) => {
    page = Math.max(1, Math.min(n, doc.numPages))
    image.replaceChildren(await raster(doc, page, 1))
    info.textContent = 'Página ' + page + ' de ' + doc.numPages
  }
  try {
    await draw(1)
  } finally {
    if (doc.numPages === 1) await doc.loadingTask.destroy()
    else cleanup.add(() => doc.loadingTask.destroy())
  }
  root.append(
    sub(original ? sizes(original, bytes.length) : kb(bytes.length)),
    image,
    row(
      doc.numPages > 1 ? btn('Anterior', () => draw(page - 1)) : null,
      info,
      doc.numPages > 1 ? btn('Siguiente', () => draw(page + 1)) : null,
    ),
    btn('Descargar PDF', () => download(name + '.pdf', bytes, 'application/pdf'), 'primary'),
  )
  return root
}
const quality = integer('Calidad (%)', 80, 1, 100)
const pages = input('Páginas (ej. 1,3-5)', '1')
for (const [id, title, desc, spec] of [
  ['merge', 'Unir PDF', 'Combina varios archivos en un solo PDF.', {}],
  ['split-pdf', 'Dividir PDF', 'Separa el archivo en documentos individuales por página.', {}],
  ['extract', 'Extraer páginas', 'Indica páginas o rangos en el orden deseado.', { pages }],
  ['order-pages', 'Reordenar PDF', 'Escribe todas las páginas en el nuevo orden.', { pages }],
  ['remove-pages', 'Eliminar páginas', 'Indica qué páginas quieres retirar.', { pages }],
  [
    'rotate-pdf',
    'Rotar PDF',
    'Gira todas las páginas en sentido horario.',
    { angle: select('Grados', ['90', '180', '270']) },
  ],
  [
    'compress-pdf',
    'Comprimir PDF',
    'Convierte las páginas en imágenes JPEG. Se pierden texto seleccionable y enlaces. Compara el tamaño final.',
    { quality },
  ],
  ['pdf-pics', 'PDF a imágenes', 'Obtén una imagen PNG por página.', {}],
  ['pdf-text', 'Extraer texto de PDF', 'Extrae la capa de texto seleccionable. No realiza OCR.', {}],
  [
    'watermark',
    'Marca de agua en PDF',
    'Añade texto diagonal a las páginas.',
    { text: input('Texto', 'BORRADOR') },
  ],
  [
    'number-pages',
    'Numerar páginas',
    'Añade numeración al pie del documento.',
    { start: integer('Primer número', 1) },
  ],
  [
    'signature',
    'Firma visual',
    'Escribe tu firma en cursiva al pie de cada página. Sin certificación digital.',
    { text: input('Firma') },
  ],
]) {
  calc(
    4,
    id,
    title,
    desc,
    {
      files: file(
        id === 'merge' ? 'Archivos en orden de selección' : 'Archivo PDF',
        'application/pdf',
        id === 'merge',
      ),
      ...spec,
    },
    async (d) => {
      check(id !== 'merge' || d.files.length > 1, 'Selecciona al menos dos PDF.')
      const { split, openPdf, raster, buildPdf } = await pdf()
      if (id === 'split-pdf') {
        const parts = await split(await d.files[0].arrayBuffer())
        const root = div()
        for (const [i, part] of parts.entries())
          root.append(heading('Página ' + (i + 1)), await preview(part, 'pagina-' + (i + 1)))
        return root
      }
      if (id === 'pdf-pics' || id === 'pdf-text') {
        const doc = await openPdf(new Uint8Array(await d.files[0].arrayBuffer()))
        const root = div(),
          lines = []
        try {
          for (let n = 1; n <= doc.numPages; n++) {
            if (id === 'pdf-text') {
              const content = await (await doc.getPage(n)).getTextContent()
              lines.push(content.items.map((x) => x.str + (x.hasEOL ? '\n' : ' ')).join(''))
            } else {
              const c = await raster(doc, n, 1.5)
              root.append(
                c,
                btn('Descargar página ' + n, async () =>
                  download('pagina-' + n + '.png', await blob(c)),
                ),
              )
            }
          }
        } finally {
          await doc.loadingTask.destroy()
        }
        if (id === 'pdf-text') {
          const value = lines.join('\n')
          check(value.trim(), 'No hay texto seleccionable.')
          root.append(
            result(value),
            btn('Descargar TXT', () => download('texto.txt', value)),
          )
        }
        return root
      }
      return preview(
        await buildPdf(id, d),
        id,
        d.files.reduce((n, x) => n + x.size, 0),
      )
    },
    id === 'merge' ? 'juntar archivos unir documentos' : '',
    'Procesar',
    id === 'merge' ? 'FilePlus2' : undefined,
  )
}
for (const [id, title, fields, cat = 4] of [
  ['text-pdf', 'Texto a PDF', ['Título', 'Contenido']],
  [
    'cover',
    'Portada académica',
    ['Institución', 'Asignatura', 'Título del trabajo', 'Estudiante', 'Docente', 'Lugar y fecha'],
    0,
  ],
  [
    'resume',
    'Currículum',
    ['Nombre', 'Contacto', 'Perfil profesional', 'Experiencia laboral', 'Formación', 'Habilidades'],
  ],
  ['letter', 'Carta formal', ['Lugar y fecha', 'Destinatario', 'Asunto', 'Contenido', 'Firma']],
  [
    'certificate',
    'Certificado',
    ['Institución', 'Beneficiario', 'Motivo', 'Lugar y fecha', 'Responsable'],
  ],
  ['quote', 'Cotización', null, 9],
  ['receipt', 'Recibo', null, 9],
  ['proforma', 'Proforma', null, 9],
]) {
  const spec = fields
    ? Object.fromEntries(
        fields.map((name, i) => [
          'f' + i,
          ['Contenido', 'Experiencia laboral', 'Formación', 'Habilidades'].includes(name)
            ? area(name)
            : input(name),
        ]),
      )
    : {
        issuer: input('Emisor'),
        buyer: input('Cliente'),
        code: input('Referencia'),
        detail: area('Concepto'),
        qty: integer('Cantidad', 1, 1),
        price: num('Precio unitario USD', undefined, 0, undefined, 0.01),
        tax: num('IVA (%)', 0, 0, 100),
      }
  calc(
    cat,
    id,
    title,
    'Completa los campos para generar y revisar el PDF' +
      (fields ? '.' : ' en USD. Sin validez tributaria ante el SRI.'),
    spec,
    async (d) => {
      const { documentPdf } = await pdf()
      const total = Math.round(d.price * 100) * d.qty
      const body = fields
        ? fields
            .map(
              (label, i) =>
                (id === 'text-pdf' || id === 'letter' || id === 'cover'
                  ? ''
                  : label.toUpperCase() + '\n') + d['f' + i],
            )
            .join('\n\n')
        : 'Ecuador · ' +
          new Date().toLocaleDateString('es-EC') +
          ' · Ref. ' +
          d.code +
          '\n\nEmisor: ' +
          d.issuer +
          '\nCliente: ' +
          d.buyer +
          '\n\n' +
          d.detail +
          '\n\n' +
          d.qty +
          ' × USD ' +
          d.price.toFixed(2) +
          '\nSubtotal: USD ' +
          (total / 100).toFixed(2) +
          '\nIVA ' +
          d.tax +
          ' %: USD ' +
          (Math.round((total * d.tax) / 100) / 100).toFixed(2) +
          '\nTotal: USD ' +
          ((total + Math.round((total * d.tax) / 100)) / 100).toFixed(2) +
          '\n\nDocumento comercial informativo. No es factura electrónica autorizada por el SRI.'
      return preview(await documentPdf(title, body), id)
    },
    'documentos pdf',
    'Generar PDF',
  )
}
async function decode(f) {
  check(
    ['image/png', 'image/jpeg', 'image/webp'].includes(f.type),
    'Selecciona una imagen PNG, JPEG o WebP.',
  )
  const img = await createImageBitmap(f)
  try {
    const c = canvas(img.width, img.height)
    c.getContext('2d').drawImage(img, 0, 0)
    return c
  } finally {
    img.close()
  }
}
function place(ctx, img, x, y, w, h) {
  const k = Math.min(w / img.width, h / img.height),
    a = img.width * k,
    b = img.height * k
  ctx.drawImage(img, x + (w - a) / 2, y + (h - b) / 2, a, b)
}
async function output(c, start, format = 'png', q = 90, i = 1) {
  const data = await blob(c, 'image/' + format, q / 100)
  check(data.type === 'image/' + format, 'El navegador no admite este formato de salida.')
  const name = 'maylab-' + i + '.' + (format === 'jpeg' ? 'jpg' : format)
  const img = el('img')
  img.alt = 'Resultado ' + i
  img.src = URL.createObjectURL(data)
  img.onload = () => URL.revokeObjectURL(img.src)
  return div(
    sub(c.width + ' × ' + c.height + ' px · ' + (start ? sizes(start, data.size) : kb(data.size))),
    img,
    btn('Descargar ' + name, () => download(name, data), 'primary'),
  )
}
function transform(id, src, d) {
  const { width: w, height: h } = src
  if (id === 'resize' || id === 'favicon') {
    const c =
        id === 'resize'
          ? canvas(d.width, d.height || Math.round((d.width * h) / w))
          : canvas(+d.size, +d.size),
      ctx = c.getContext('2d')
    if (id === 'resize') ctx.drawImage(src, 0, 0, c.width, c.height)
    else place(ctx, src, 0, 0, c.width, c.height)
    return c
  }
  if (id === 'crop') {
    check(
      d.x + d.width <= w && d.y + d.height <= h,
      'El recorte debe quedar dentro de la imagen de ' + w + ' × ' + h + ' px.',
    )
    const c = canvas(d.width, d.height)
    c.getContext('2d').drawImage(src, d.x, d.y, d.width, d.height, 0, 0, d.width, d.height)
    return c
  }
  if (id === 'rotate') {
    const c = d.angle === '180' ? canvas(w, h) : canvas(h, w),
      ctx = c.getContext('2d')
    ctx.translate(c.width / 2, c.height / 2)
    ctx.rotate((d.angle * Math.PI) / 180)
    ctx.drawImage(src, -w / 2, -h / 2)
    return c
  }
  if (id === 'image-text') {
    const ctx = src.getContext('2d')
    ctx.font = 'bold ' + d.size + 'px sans-serif'
    ctx.fillStyle = d.color
    ctx.globalAlpha = d.opacity / 100
    ctx.shadowColor = '#171522'
    ctx.shadowBlur = 4
    ctx.textAlign = 'center'
    ctx.fillText(d.text, w / 2, h * 0.85, w * 0.9)
  }
  if (d.format === 'jpeg' || ['compress', 'jpg', 'quality'].includes(id)) {
    const ctx = src.getContext('2d')
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, w, h)
  }
  return src
}
function palette(c) {
  const mini = canvas(100, 100),
    ctx = mini.getContext('2d')
  ctx.drawImage(c, 0, 0, 100, 100)
  const bytes = ctx.getImageData(0, 0, 100, 100).data,
    counts = new Map()
  for (let i = 0; i < bytes.length; i += 4) {
    if (bytes[i + 3] < 100) continue
    const hex =
      '#' +
      Array.from(bytes.slice(i, i + 3), (v) =>
        (Math.round(v / 17) * 17).toString(16).padStart(2, '0'),
      ).join('')
    counts.set(hex, (counts.get(hex) || 0) + 1)
  }
  check(counts.size, 'La imagen es transparente.')
  return row(
    ...[...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([hex]) => {
        const chip = div()
        chip.style.background = hex
        chip.style.height = '48px'
        return div(chip, hex)
      }),
  )
}
const width = integer('Ancho (px)', 100, 1),
  height = integer('Alto (px)', 100, 1)
const imageFiles = file('Imágenes', 'image/png,image/jpeg,image/webp', true)
for (const [id, title, desc, spec = {}, format = 'png', cat = 5] of [
  [
    'compress',
    'Comprimir imágenes',
    'Ajusta la calidad JPEG y compara el peso final.',
    { quality },
    'jpeg',
  ],
  [
    'resize',
    'Redimensionar imágenes',
    'Deja el alto vacío para conservar la proporción.',
    { width: { ...width, value: 800 }, height: { ...height, value: '', optional: true } },
  ],
  [
    'crop',
    'Recortar imágenes',
    'Define el origen superior izquierdo y las dimensiones.',
    { x: integer('X', 0), y: integer('Y', 0), width, height },
  ],
  [
    'rotate',
    'Rotar imágenes',
    'Gira las fotos en sentido horario.',
    { angle: select('Grados', ['90', '180', '270']) },
  ],
  [
    'quality',
    'Cambiar calidad',
    'Ajusta la calidad de salida JPEG o WebP.',
    { format: select('Formato', ['jpeg', 'webp']), quality },
    'jpeg',
  ],
  ['png', 'JPG o WebP a PNG', 'Convierte varias imágenes a PNG.'],
  ['jpg', 'PNG o WebP a JPG', 'Convierte a JPEG con fondo blanco.', { quality }, 'jpeg'],
  ['webp', 'Convertir a WebP', 'Elige el nivel de calidad para tus archivos.', { quality }, 'webp'],
  ['images-pdf', 'Imágenes a PDF', 'Crea un PDF con una imagen por página.'],
  [
    'collage',
    'Crear collage',
    'Coloca las fotos en una cuadrícula.',
    { cols: integer('Columnas', 2, 1, 12) },
  ],
  [
    'image-text',
    'Texto y marca de agua',
    'Añade un texto centrado al pie de la imagen.',
    {
      text: input('Texto'),
      size: integer('Tamaño (px)', 36, 1, 500),
      color: input('Color', '#ffffff', 'color'),
      opacity: integer('Opacidad (%)', 90, 1, 100),
    },
  ],
  ['palette', 'Paleta de colores', 'Extrae los tonos más frecuentes de cada imagen.'],
  ['metadata', 'Eliminar metadatos', 'Reconstruye los píxeles como PNG sin copiar EXIF.'],
  [
    'favicon',
    'Generador de favicon',
    'Convierte las imágenes en iconos PNG cuadrados.',
    { size: select('Tamaño en px', ['32', '64', '180', '512']) },
    'png',
    8,
  ],
]) {
  calc(
    cat,
    id,
    title,
    desc,
    { files: imageFiles, ...spec },
    async (d) => {
      const root = div(),
        files = d.files
      if (id === 'images-pdf') {
        const { imagesPdf } = await pdf()
        const images = []
        for (const f of files) images.push(await decode(f))
        return preview(await imagesPdf(images), id)
      }
      if (id === 'collage') {
        const c = canvas(d.cols * 400, Math.ceil(files.length / d.cols) * 400),
          ctx = c.getContext('2d')
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, c.width, c.height)
        for (const [i, f] of files.entries())
          place(ctx, await decode(f), (i % d.cols) * 400 + 5, Math.floor(i / d.cols) * 400 + 5, 390, 390)
        return output(
          c,
          files.reduce((x, f) => x + f.size, 0),
        )
      }
      for (const [i, f] of files.entries()) {
        const c = await decode(f)
        root.append(
          heading(f.name),
          id === 'palette'
            ? palette(c)
            : await output(transform(id, c, d), f.size, d.format || format, d.quality, i + 1),
        )
      }
      return root
    },
    id === 'compress' ? 'reducir una foto tamaño peso' : '',
    'Procesar',
  )
}
calc(
  5,
  'post',
  'Diseñar publicación',
  'Selecciona la plantilla y escribe el mensaje.',
  {
    style: select('Plantilla', ['Cuadrado violeta', 'Historia tropical', 'Banner nocturno']),
    title: input('Título'),
    text: input('Subtítulo'),
  },
  (d) => {
    const c = canvas(
        1080,
        [1080, 1920, 565][['Cuadrado violeta', 'Historia tropical', 'Banner nocturno'].indexOf(d.style)],
      ),
      ctx = c.getContext('2d'),
      g = ctx.createLinearGradient(0, 0, c.width, c.height)
    g.addColorStop(0, d.style.startsWith('Historia') ? '#007267' : '#482bb0')
    g.addColorStop(1, d.style.startsWith('Banner') ? '#051030' : '#228eb6')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.strokeStyle = '#ffffff40'
    ctx.lineWidth = 6
    for (let i = 0; i < 9; i++) {
      ctx.beginPath()
      ctx.arc(980, 40, 120 + i * 25, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 96px sans-serif'
    ctx.fillText(d.title, 80, c.height / 2, 920)
    ctx.font = '46px sans-serif'
    ctx.fillText(d.text, 80, c.height / 2 + 90, 920)
    return output(c)
  },
  'plantillas redes sociales',
  'Crear',
)
