/**
 * CSV text, with no dependency and no I/O. Pure functions only, so the same
 * rules serve the report export and the bank-statement import.
 *
 * ⚠️ FORMULA INJECTION. A text cell that begins with = + - @ or a tab or
 *    carriage return is read as a formula by a spreadsheet. A payee name or a
 *    memo typed by someone else must not become a formula on the auditor's
 *    screen, so `toCsv` prefixes such text with an apostrophe. Numbers are
 *    never prefixed: a negative amount stays a negative amount.
 *
 * ⚠️ LINE ENDINGS. Output uses CRLF, which is what the spreadsheet and bank
 *    tools in use expect. Input accepts CRLF, LF and a leading byte-order mark.
 */

export interface CsvColumn {
  key: string
  label: string
}

const NEEDS_QUOTES = /[",\r\n]/
const FORMULA_START = /^[=+\-@\t\r]/

export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  let text: string
  if (typeof value === 'number') {
    text = Number.isFinite(value) ? String(value) : ''
  } else if (typeof value === 'boolean') {
    text = value ? 'TRUE' : 'FALSE'
  } else {
    text = String(value)
    if (FORMULA_START.test(text)) text = `'${text}`
  }
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Header row from the column labels, then one line per row, keyed by column key. */
export function toCsv(columns: readonly CsvColumn[], rows: readonly Record<string, unknown>[]): string {
  const header = columns.map((c) => csvCell(c.label)).join(',')
  const body = rows.map((row) => columns.map((c) => csvCell(row[c.key])).join(','))
  return [header, ...body].join('\r\n') + '\r\n'
}

/**
 * Parses delimited text into rows of strings (comma by default; pass a tab, semicolon
 * or pipe for text pasted from a spreadsheet). Quoted fields may hold the delimiter, line
 * breaks and doubled quotes. Blank lines are dropped. An unterminated quote
 * is an error, not a silently truncated file.
 */
export function parseCsv(text: string, delimiter = ','): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0

  const endField = () => { row.push(field); field = '' }
  const endRow = () => {
    endField()
    if (!(row.length === 1 && row[0] === '')) rows.push(row)
    row = []
  }

  while (i < src.length) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 2; continue }
        inQuotes = false
        i += 1
        continue
      }
      field += ch
      i += 1
      continue
    }
    if (ch === '"' && field === '') { inQuotes = true; i += 1; continue }
    if (ch === delimiter) { endField(); i += 1; continue }
    if (ch === '\r') { endRow(); i += src[i + 1] === '\n' ? 2 : 1; continue }
    if (ch === '\n') { endRow(); i += 1; continue }
    field += ch
    i += 1
  }
  if (inQuotes) throw new Error('The file has a quoted field that is never closed.')
  if (field !== '' || row.length > 0) endRow()
  return rows
}
