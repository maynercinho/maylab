import test from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument } from 'pdf-lib'
import { selection, documentPdf, buildPdf, split } from '../src/pdf.js'
test('PDF reales, rangos y división sin cambiar el original', async () => {
  assert.deepEqual(selection('3,1-2', 3), [2, 0, 1])
  assert.throws(() => selection('1-9', 3))
  const pdf = await documentPdf('Prueba', 'Café en Ecuador')
  const f = new File([pdf], 'prueba.pdf')
  const bytes = await buildPdf('merge', { files: [f, f] })
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 2)
  assert.equal((await split(bytes)).length, 2)
  const rotated = await buildPdf('rotate-pdf', { files: [f], angle: 90 })
  assert.equal((await PDFDocument.load(rotated)).getPage(0).getRotation().angle, 90)
  assert.equal((await PDFDocument.load(pdf)).getPage(0).getRotation().angle, 0)
})
