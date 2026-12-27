import { parse, derivative } from 'mathjs'
const functions = new Map(
  [
    'abs',
    'sqrt',
    'sin',
    'cos',
    'tan',
    'asin',
    'acos',
    'atan',
    'log',
    'log10',
    'exp',
    'round',
    'floor',
    'ceil',
  ].map((k) => [k, Math[k]]),
)
function build(node) {
  if (node.isConstantNode && typeof node.value === 'number') return () => node.value
  if (node.isParenthesisNode) return build(node.content)
  if (node.isSymbolNode && ['x', 'pi', 'e'].includes(node.name))
    return (x) => (node.name === 'x' ? x : node.name === 'pi' ? Math.PI : Math.E)
  if (node.isOperatorNode) {
    const fn = new Map([
      ['+', (a, b = 0) => a + b],
      ['-', (a, b) => (b == null ? -a : a - b)],
      ['*', (a, b) => a * b],
      ['/', (a, b) => a / b],
      ['^', (a, b) => a ** b],
    ]).get(node.op)
    if (fn) {
      const args = node.args.map(build)
      return (x) => fn(...args.map((f) => f(x)))
    }
  }
  if (
    node.isFunctionNode &&
    node.fn.isSymbolNode &&
    functions.has(node.name) &&
    node.args.length === 1
  ) {
    const f = build(node.args[0])
    return (x) => functions.get(node.name)(f(x))
  }
  throw Error('Expresión no admitida. Usa números, x y funciones matemáticas.')
}
self.onmessage = ({ data: { id, expr, x, a, b } }) => {
  try {
    const tree = parse(expr),
      f = build(tree)
    if (id === 'derivative') return postMessage({ value: derivative(tree, 'x').toString() })
    if (id === 'graph')
      return postMessage({ value: Array.from({ length: 501 }, (_, i) => f(a + (i * (b - a)) / 500)) })
    let value = f(x)
    if (id === 'integral') {
      let s = f(a) + f(b)
      for (let i = 1; i < 4000; i++) s += (i % 2 ? 4 : 2) * f(a + (i * (b - a)) / 4000)
      value = (s * (b - a)) / 12000
    }
    if (!Number.isFinite(value)) throw Error('Revisa el dominio y las divisiones por cero.')
    postMessage({ value })
  } catch (e) {
    postMessage({ error: e.message })
  }
}
