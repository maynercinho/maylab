import { row, btn, download } from './ui.js'
export function exportsFor(name, rows) {
  return row(
    ...['CSV', 'Excel', 'PDF'].map((type) =>
      btn(type, async () => {
        if (type === 'CSV') {
          const papa = await import('papaparse')
          download(
            name + '.csv',
            '\ufeff' + papa.default.unparse(rows, { escapeFormulae: true }),
            'text/csv;charset=utf-8',
          )
        } else if (type === 'Excel') {
          const { default: write } = await import('write-excel-file/browser')
          await write(rows.map((r) => r.map((value) => ({ value })))).toFile(name + '.xlsx')
        } else {
          const { documentPdf } = await import('./pdf.js')
          download(
            name + '.pdf',
            await documentPdf(name, rows.map((r) => r.join(' | ')).join('\n')),
            'application/pdf',
          )
        }
      }),
    ),
  )
}
