import {
  calc,
  num as n,
  integer as i,
  input,
  select as s,
  area,
  check,
  fmt,
  el,
  div,
  sub,
  result,
} from './ui.js'
import { list, sum, mean, div as ratio, weighted, stats, loan, cents } from './numbers.js'
const percent = (l, v = 10) => n(l, v, 0, 100)
const money = (l, v = 100) => n(l, v, 0, undefined, 0.01)
const equation = (label, value) => label + ' = ' + fmt(value)
const scale = n('Escala máxima', 10, 0.01),
  pass = n('Mínimo para aprobar', 7, 0)
const grades = input('Notas separadas por espacios', '8 9 7')
function grade(x, m) {
  check(x >= 0 && x <= m, 'La nota debe estar dentro de la escala.')
  return x
}
function summary(x, m, p) {
  grade(p, m)
  return fmt(x) + ' / ' + fmt(m) + (x >= p ? ' · Aprobado' : ' · Por debajo del mínimo')
}
for (const w of [false, true])
  calc(
    0,
    w ? 'weighted' : 'average',
    w ? 'Promedio ponderado' : 'Promedio de notas',
    w
      ? 'Escribe las notas y sus pesos en el mismo orden.'
      : 'Calcula el promedio simple de tus calificaciones.',
    { grades, ...(w ? { weights: input('Pesos relativos', '30 30 40') } : {}), scale, pass },
    (d) => {
      const v = list(d.grades).map((x) => grade(x, d.scale))
      return (
        (w ? 'Σ(nota × peso) / Σ pesos' : fmt(sum(v)) + ' / ' + v.length) +
        ' = ' +
        summary(w ? weighted(v, list(d.weights)) : mean(v), d.scale, d.pass)
      )
    },
    'estudios media calificaciones escolar',
    'Calcular',
    'Calculator',
  )
calc(
  0,
  'score',
  'Escala de calificaciones',
  'Convierte puntos a una nota sobre 10, 20, 100 u otra escala.',
  { a: n('Puntos obtenidos', 36, 0), b: n('Puntos posibles', 40, 0.01), scale },
  (d) => equation('Puntos / total × escala', (grade(d.a, d.b) / d.b) * d.scale),
)
for (const [id, title] of [
  ['needed', 'Nota necesaria'],
  ['exam', 'Simulador de examen'],
  ['retake', 'Supletorio'],
]) {
  const needed = id === 'needed'
  calc(
    0,
    id,
    title,
    'Configura el peso del examen y el mínimo de aprobación.',
    {
      scale,
      pass,
      a: n('Promedio actual', 8, 0),
      w: n('Peso del examen (%)', 40, 0.01, 100),
      ...(needed ? {} : { b: n('Nota del examen', 7, 0) }),
    },
    (d) => {
      const w = d.w / 100,
        prior = grade(d.a, d.scale) * (1 - w)
      grade(d.pass, d.scale)
      if (!needed)
        return (
          'Actual × (1 − peso) + examen × peso = ' +
          summary(prior + grade(d.b, d.scale) * w, d.scale, d.pass)
        )
      const x = (d.pass - prior) / w
      return (
        equation('(Mínimo − aporte actual) / peso', Math.max(0, x)) +
        (x > d.scale + 1e-9 ? ' · Imposible en esta escala' : x <= 0 ? ' · Ya alcanzaste el mínimo' : '')
      )
    },
    needed ? 'cuánto necesito para pasar aprobar sacar' : '',
  )
}
calc(
  0,
  'attendance-rate',
  'Porcentaje de asistencia',
  'Indica cuántas clases hubo y a cuántas asististe.',
  { a: i('Asistencias', 17), b: i('Clases', 20, 1) },
  (d) => equation('Asistencias / clases × 100', (grade(d.a, d.b) * 100) / d.b) + ' %',
)
calc(
  0,
  'apa',
  'Referencias APA 7',
  'Completa la referencia de un libro o una página web.',
  {
    a: input('Autor (Apellido, Inicial.)'),
    y: input('Fecha de publicación', 's. f.'),
    t: input('Título'),
    p: input('Editorial o sitio'),
    url: input('URL o DOI (opcional)', '', 'url', true),
  },
  (d) =>
    div(
      el('p', 'answer', d.a + ' (' + d.y + '). ', el('em', '', d.t), '. ' + d.p + '. ' + d.url),
      result(d.a + ' (' + d.y + '). *' + d.t + '*. ' + d.p + '. ' + d.url),
    ),
  'bibliografía',
  'Generar',
)
const base = money('Importe'),
  rate = n('Tasa anual (%)', 8, 0),
  years = n('Años', 3, 0)
for (const [id, name, label, v, formula, fn, cat = 1] of [
  ['discount', 'Descuentos', 'Descuento', 15, 'Precio × (1 − tasa)', (a, r) => a * (1 - r)],
  ['tip', 'Propinas', 'Propina', 10, 'Propina · total = importe + propina', (a, r) => a * (1 + r)],
  ['tax', 'IVA configurable', 'IVA', 15, 'Base + IVA', (a, r) => a * (1 + r)],
  ['percent', 'Porcentajes', 'Porcentaje', 25, 'Importe × porcentaje / 100', (a, r) => a * r],
  [
    'price',
    'Precio de venta',
    'Margen deseado',
    30,
    'Costo / (1 − margen)',
    (a, r) => ratio(a, 1 - r),
    9,
  ],
  ['commission', 'Comisiones', 'Comisión', 5, 'Ventas × tasa', (a, r) => a * r, 9],
])
  calc(
    cat,
    id,
    name,
    'Ingresa el importe base y ajusta el porcentaje.',
    { base, r: percent(label + ' (%)', v) },
    (d) =>
      equation(formula, fn(d.base, d.r / 100)) +
      '\n' +
      equation('Porcentaje del importe', (d.base * d.r) / 100),
  )
for (const compound of [false, true])
  calc(
    1,
    compound ? 'compound' : 'simple',
    compound ? 'Interés compuesto' : 'Interés simple',
    'Calcula capital final e intereses con tasa anual.',
    { base, rate, years, ...(compound ? { k: i('Capitalizaciones por año', 12, 1) } : {}) },
    (d) => {
      const r = d.rate / 100,
        total = d.base * (compound ? (1 + r / d.k) ** (d.k * d.years) : 1 + r * d.years)
      return (
        equation(compound ? 'C × (1 + r/n)^(n×t)' : 'C × (1 + r×t)', total) +
        '\n' +
        equation('Interés', total - d.base)
      )
    },
  )
calc(
  1,
  'save',
  'Calculadora de ahorro',
  'Define tu objetivo y el plazo para ver la aportación necesaria.',
  { a: money('Meta', 1000), b: money('Ahorro actual'), m: i('Meses', 12, 1) },
  (d) =>
    equation('(Meta − ahorro) / meses', Math.ceil(Math.max(0, cents(d.a) - cents(d.b)) / d.m) / 100),
)
calc(
  1,
  'split',
  'Dividir gastos',
  'Distribuye el importe en centavos entre varias personas.',
  { base, k: i('Personas', 3, 1) },
  (d) => {
    const a = cents(d.base),
      r = a % d.k,
      b = Math.floor(a / d.k)
    return d.k - r + ' × ' + fmt(b / 100) + (r ? ' y ' + r + ' × ' + fmt((b + 1) / 100) : '')
  },
)
calc(
  1,
  'loan',
  'Préstamos y cuotas',
  'Simula cuotas fijas mensuales y consulta la tabla de amortización.',
  { base, rate, m: i('Meses', 12, 1, 1200) },
  (d) => {
    const rows = loan(d.base, d.rate, d.m)
    return div(
      result(
        equation('Cuota inicial', rows[0][1]) + ' · ' + equation('Total', sum(rows.map((r) => r[1]))),
      ),
      sub('Mes · Cuota · Capital · Interés · Saldo'),
      el('pre', 'answer', rows.map((r) => r.map(fmt).join('  |  ')).join('\n')),
    )
  },
  'tabla amortización simulador crédito',
)
for (const margin of [true, false])
  calc(
    9,
    margin ? 'margin' : 'roi',
    margin ? 'Margen de ganancia' : 'Rentabilidad',
    'Compara ingresos con el costo total.',
    { a: money('Ingresos', 150), b: money('Costo') },
    (d) =>
      equation('Beneficio', d.a - d.b) +
      '\n' +
      equation(
        'Beneficio / ' + (margin ? 'ingresos' : 'costo') + ' × 100',
        100 * ratio(d.a - d.b, margin ? d.a : d.b),
      ) +
      ' %',
    'cuánto gano utilidad',
  )
calc(
  9,
  'break-even',
  'Punto de equilibrio',
  'Calcula las unidades necesarias para cubrir tus costos.',
  { a: money('Costos fijos'), b: money('Precio unitario', 10), c: money('Costo variable unitario', 6) },
  (d) => {
    check(d.b > d.c, 'El precio debe superar el costo variable.')
    return equation(
      'Costos fijos / aporte unitario (redondeado hacia arriba)',
      Math.ceil(cents(d.a) / (cents(d.b) - cents(d.c))),
    )
  },
)
calc(
  9,
  'cost',
  'Costos de producción',
  'Suma materiales, mano de obra y costos indirectos.',
  { a: base, b: money('Mano de obra', 40), c: money('Otros costos', 25), q: i('Unidades', 20, 1) },
  (d) => equation('Costo unitario', (d.a + d.b + d.c) / d.q),
)
const a = n('A', 12),
  b = n('B', 4),
  c = n('C', 8)
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
for (const lcm of [true, false])
  calc(
    3,
    lcm ? 'lcm' : 'gcd',
    lcm ? 'Mínimo común múltiplo' : 'Máximo común divisor',
    'Introduce enteros positivos separados por espacios.',
    { v: input('Enteros', '12 18 24') },
    (d) =>
      list(d.v)
        .map((x) => {
          check(Number.isSafeInteger(x) && x > 0)
          return BigInt(x)
        })
        .reduce((a, b) => {
          const g = (x, y) => (y ? g(y, x % y) : x)
          return lcm ? (a / g(a, b)) * b : g(a, b)
        })
        .toString(),
    lcm ? 'mcm' : 'mcd',
  )
calc(
  3,
  'fraction',
  'Fracciones',
  'Escribe dos fracciones para simplificar el resultado.',
  {
    a: i('Numerador 1', 1, -1000000, 1000000),
    b: i('Denominador 1', 2, 1, 1000000),
    op: s('Operación', ['+', '−', '×', '÷']),
    c: i('Numerador 2', 1, -1000000, 1000000),
    d: i('Denominador 2', 3, 1, 1000000),
  },
  ({ a, b, op, c, d }) => {
    const [x, y] = {
        '+': [a * d + c * b, b * d],
        '−': [a * d - c * b, b * d],
        '×': [a * c, b * d],
        '÷': [a * d, b * c],
      }[op],
      g = gcd(x, y)
    return (x / g) * Math.sign(y) + ' / ' + Math.abs(y / g) + ' = ' + fmt(ratio(x, y))
  },
)
for (const compound of [false, true])
  calc(
    3,
    compound ? 'rule2' : 'rule',
    compound ? 'Regla de tres compuesta' : 'Regla de tres simple',
    'Si A produce B, calcula el resultado para C.' + (compound ? ' Ajusta además el factor D a E.' : ''),
    {
      a,
      b,
      c,
      r: s('A → C', ['Directa', 'Inversa']),
      ...(compound ? { d: n('D', 2), e: n('E', 5), q: s('D → E', ['Directa', 'Inversa']) } : {}),
    },
    (x) =>
      equation(
        'B × razón' + (compound ? ' × segunda razón' : ''),
        x.b *
          (x.r === 'Directa' ? ratio(x.c, x.a) : ratio(x.a, x.c)) *
          (compound ? (x.q === 'Directa' ? ratio(x.e, x.d) : ratio(x.d, x.e)) : 1),
      ),
  )
calc(
  3,
  'powers',
  'Potencias y raíces',
  'Elige una operación e indica el exponente o índice.',
  { a, b: i('Exponente o índice', 2, -1000, 1000), op: s('Operación', ['Potencia', 'Raíz']) },
  (d) =>
    fmt(
      d.op === 'Potencia'
        ? d.a ** d.b
        : d.a < 0 && d.b % 2
          ? -((-d.a) ** ratio(1, d.b))
          : d.a ** ratio(1, d.b),
    ),
)
calc(
  3,
  'equation',
  'Ecuaciones de primer y segundo grado',
  'Resuelve ax² + bx + c = 0 en los reales. Usa a = 0 para primer grado.',
  { a: n('a', 1), b: n('b', -5), c: n('c', 6) },
  ({ a, b, c }) => {
    if (!a) return b ? equation('x = −c / b', -c / b) : c ? 'Sin solución' : 'Infinitas soluciones'
    const D = b * b - 4 * a * c
    return D < 0
      ? 'Discriminante negativo · Sin raíces reales'
      : 'x = (−b ± √Δ) / 2a\n' + [1, -1].map((k) => fmt((-b + k * Math.sqrt(D)) / (2 * a))).join(' y ')
  },
)
calc(
  3,
  'system',
  'Sistemas de ecuaciones',
  'Para ax + by = c y dx + ey = f, introduce sus coeficientes.',
  { a, b, c, d: n('D', 2), e: n('E', 1), f: n('F', 3) },
  ({ a, b, c, d, e, f }) => {
    const det = a * e - b * d
    check(det !== 0, 'Determinante nulo. No hay solución única.')
    return equation('x', (c * e - b * f) / det) + ' · ' + equation('y', (a * f - c * d) / det)
  },
)
calc(
  3,
  'matrices',
  'Matrices',
  'Separa las filas con saltos de línea y las columnas con espacios.',
  {
    a: area('Matriz A', '1 2\n3 4'),
    b: area('Matriz B', '1 0\n0 1'),
    op: s('Operación', ['A × B', 'A + B', 'A − B']),
  },
  (d) => {
    const [A, B] = [d.a, d.b].map((t) => t.trim().split('\n').map(list))
    for (const M of [A, B])
      check(
        M.every((r) => r.length === M[0].length) && M.length * M[0].length <= 10000,
        'Revisa el tamaño y las filas.',
      )
    const mult = d.op === 'A × B'
    check(
      mult ? A[0].length === B.length : A.length === B.length && A[0].length === B[0].length,
      'Dimensiones incompatibles.',
    )
    check(A.length * B[0].length <= 10000, 'Reduce las dimensiones del resultado.')
    return A.map((r, i) =>
      B[0]
        .map((_, j) =>
          fmt(mult ? sum(r.map((x, k) => x * B[k][j])) : r[j] + (d.op === 'A + B' ? 1 : -1) * B[i][j]),
        )
        .join('   '),
    ).join('\n')
  },
)
calc(
  3,
  'stats',
  'Estadística descriptiva',
  'Calcula medidas poblacionales de una serie de números.',
  { v: input('Datos separados por espacios', '4 6 6 8 10') },
  (d) => {
    const t = stats(list(d.v))
    return Object.entries({ ...t, 'desviación estándar': Math.sqrt(t.varianza) })
      .map(([k, v]) => k + ' = ' + (typeof v === 'number' ? fmt(v) : v))
      .join('\n')
  },
  'media mediana moda varianza desviación estándar',
)
calc(
  3,
  'probability',
  'Probabilidad básica',
  'Indica casos equiprobables y favorables.',
  { a: i('Favorables', 1), b: i('Posibles', 6, 1) },
  (d) => equation('Favorables / posibles × 100', (grade(d.a, d.b) * 100) / d.b) + ' %',
)
for (const f of [true, false])
  calc(
    3,
    f ? 'factorial' : 'combination',
    f ? 'Factorial' : 'Combinaciones y permutaciones',
    'Introduce números enteros no negativos.',
    { a: i('n', 6, 0, 5000), ...(f ? {} : { b: i('r', 2, 0, 5000) }) },
    (d) => {
      const fac = (n) => {
        let x = 1n
        for (let j = 2; j <= n; j++) x *= BigInt(j)
        return x
      }
      if (f) return 'n! = ' + fac(d.a)
      check(d.a >= d.b, 'r no puede superar n.')
      const p = fac(d.a) / fac(d.a - d.b)
      return 'P = n! / (n−r)! = ' + p + '\nC = P / r! = ' + p / fac(d.b)
    },
  )
calc(
  3,
  'area',
  'Áreas y perímetros',
  'Usa A como radio o base y B como altura.',
  {
    shape: s('Figura', ['Rectángulo', 'Círculo', 'Triángulo rectángulo']),
    a: n('A', 5, 0),
    b: n('B', 3, 0),
  },
  ({ shape, a, b }) => {
    const [x, y] =
      shape === 'Círculo'
        ? [Math.PI * a * a, 2 * Math.PI * a]
        : shape === 'Rectángulo'
          ? [a * b, 2 * (a + b)]
          : [(a * b) / 2, a + b + Math.hypot(a, b)]
    return equation('Área', x) + ' · ' + equation('Perímetro', y)
  },
)
calc(
  3,
  'volume',
  'Volúmenes',
  'Usa A como radio o ancho, B como altura y C como profundidad.',
  { shape: s('Sólido', ['Esfera', 'Cilindro', 'Prisma rectangular']), a, b, c },
  ({ shape, a, b, c }) => {
    check(Math.min(a, b, c) >= 0)
    return equation(
      'Volumen',
      shape === 'Esfera'
        ? (4 * Math.PI * a ** 3) / 3
        : shape === 'Cilindro'
          ? Math.PI * a * a * b
          : a * b * c,
    )
  },
)
calc(
  3,
  'pythagoras',
  'Teorema de Pitágoras',
  'Introduce las longitudes de los catetos.',
  { a: n('Cateto A', 3, 0.000001), b: n('Cateto B', 4, 0.000001) },
  (d) => equation('√(A² + B²)', Math.hypot(d.a, d.b)),
)
calc(3, 'trig', 'Trigonometría', 'Introduce un ángulo en grados.', { x: n('Grados', 45) }, (d) =>
  ['sin', 'cos', 'tan']
    .map(
      (k) =>
        k +
        ' = ' +
        (k === 'tan' && Math.abs(d.x % 180) === 90 ? 'indefinida' : fmt(Math[k]((d.x * Math.PI) / 180))),
    )
    .join('\n'),
)
calc(
  3,
  'bases',
  'Bases numéricas',
  'Convierte un entero sin signo a cuatro bases.',
  { v: input('Número', '42'), base: s('Base de origen', ['10', '2', '8', '16']) },
  (d) => {
    check(/^[\da-f]+$/i.test(d.v), 'Número inválido.')
    const x = BigInt({ 2: '0b', 8: '0o', 10: '', 16: '0x' }[d.base] + d.v)
    return [2, 8, 10, 16].map((b) => 'Base ' + b + ' = ' + x.toString(b).toUpperCase()).join('\n')
  },
  'binaria octal hexadecimal decimal',
)
