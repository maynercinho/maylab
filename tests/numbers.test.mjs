import test from 'node:test'
import assert from 'node:assert/strict'
import { weighted, cents, stats, loan, list, div } from '../src/numbers.js'
test('Notas, operaciones inválidas y estadística', () => {
  assert.equal(weighted([8, 10], [70, 30]), 8.6)
  assert.throws(() => weighted([2], [0]))
  assert.throws(() => list('3 hola'))
  assert.throws(() => div(4, 0))
  assert.deepEqual(stats([1, 3, 2, 2]), { media: 2, mediana: 2, moda: '2', varianza: 0.5 })
})
test('Centavos, amortización y ajuste de última cuota', () => {
  assert.equal(cents(-1.15), -115)
  assert.throws(() => cents(1.009))
  for (const rate of [0, 8, 12]) {
    const table = loan(100.07, rate, 12)
    assert.equal(table.at(-1)[4], 0)
    assert.equal(
      table.reduce((a, r) => a + cents(r[2]), 0),
      10007,
    )
  }
})
