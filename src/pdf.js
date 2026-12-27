import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib'
import { check, canvas, blob } from './ui.js'
export async function documentPdf(title, text) {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  let page, y
  function next() {
    page = doc.addPage([595, 842])
    page.drawRectangle({ x: 0, y: 820, width: 595, height: 22, color: rgb(0.38, 0.24, 0.88) })
    page.drawText(title, {
      x: 42,
      y: 760,
      size: 22,
      font: bold,
      color: rgb(0.12, 0.1, 0.32),
      maxWidth: 510,
    })
    y = 710
  }
  next()
  for (const line of text.replaceAll('\t', '    ').split(/\r?\n/)) {
    let buffer = ''
    function flush() {
      if (y < 55) next()
      page.drawText(buffer, { x: 42, y, size: 12, font, color: rgb(0.13, 0.15, 0.24) })
      y -= 19
      buffer = ''
    }
    for (const word of line.split(/(\s+)/)) {
      if (font.widthOfTextAtSize(buffer + word, 12) > 510 && buffer) flush()
      for (const ch of word) {
        if (font.widthOfTextAtSize(buffer + ch, 12) > 510) flush()
        buffer += ch
      }
    }
    flush()
  }
  return doc.save()
}
export async function openPdf(bytes) {
  const lib = await import('pdfjs-dist')
  lib.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const task = lib.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    useSystemFonts: true,
    stopAtErrors: true,
  })
  task.onPassword = () => task.destroy()
  return task.promise
}
export async function raster(doc, n, scale) {
  const page = await doc.getPage(n),
    viewport = page.getViewport({ scale })
  const c = canvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
  await page.render({ canvasContext: c.getContext('2d'), viewport }).promise
  return c
}
export function selection(text, total) {
  const ids = []
  for (const part of text.split(',')) {
    const match = part.trim().match(/^(\d+)(?:-(\d+))?$/)
    check(match, 'Ejemplo de selección: 3,1-2')
    const a = Number(match[1]),
      b = Number(match[2] || a)
    check(a >= 1 && b >= a && b <= total, 'Revisa el rango de páginas.')
    for (let j = a; j <= b; j++) ids.push(j - 1)
  }
  return ids
}
export async function buildPdf(id, d) {
  const dst = await PDFDocument.create()
  for (const f of d.files) {
    const bytes = new Uint8Array(await f.arrayBuffer())
    if (id === 'compress-pdf') {
      const doc = await openPdf(bytes)
      try {
        for (let j = 1; j <= doc.numPages; j++) {
          const c = await raster(doc, j, 1.25)
          const image = await dst.embedJpg(
            await (await blob(c, 'image/jpeg', d.quality / 100)).arrayBuffer(),
          )
          const width = c.width / 1.25,
            height = c.height / 1.25
          dst.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height })
        }
      } finally {
        await doc.loadingTask.destroy()
      }
      continue
    }
    const src = await PDFDocument.load(bytes),
      all = src.getPageIndices()
    const ids = d.pages ? selection(d.pages, all.length) : all
    const keep = id === 'remove-pages' ? all.filter((i) => !ids.includes(i)) : ids
    check(keep.length, 'Conserva al menos una página.')
    if (id === 'order-pages')
      check(
        ids.length === all.length && new Set(ids).size === all.length,
        'Incluye todas las páginas una vez.',
      )
    const pages = await dst.copyPages(src, keep)
    for (const [i, page] of pages.entries()) {
      dst.addPage(page)
      const { width, height } = page.getSize()
      if (id === 'rotate-pdf')
        page.setRotation(degrees((page.getRotation().angle + Number(d.angle)) % 360))
      if (id === 'watermark')
        page.drawText(d.text, {
          x: width * 0.1,
          y: height * 0.35,
          size: Math.min(48, width / d.text.length),
          rotate: degrees(30),
          opacity: 0.3,
        })
      if (id === 'number-pages') page.drawText(String(i + d.start), { x: width / 2, y: 18, size: 11 })
      if (id === 'signature')
        page.drawText(d.text, {
          x: width * 0.58,
          y: height * 0.1,
          font: await dst.embedFont(StandardFonts.TimesRomanItalic),
          size: Math.min(22, (width * 0.42) / d.text.length),
        })
    }
  }
  return dst.save()
}
export async function imagesPdf(images) {
  const doc = await PDFDocument.create()
  for (const c of images) {
    const image = await doc.embedPng(await (await blob(c)).arrayBuffer())
    const scale = Math.min(595 / c.width, 842 / c.height)
    const width = c.width * scale,
      height = c.height * scale
    doc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height })
  }
  return doc.save()
}
export async function split(bytes) {
  const src = await PDFDocument.load(bytes),
    parts = []
  for (const i of src.getPageIndices()) {
    const doc = await PDFDocument.create()
    doc.addPage((await doc.copyPages(src, [i]))[0])
    parts.push(await doc.save())
  }
  return parts
}
