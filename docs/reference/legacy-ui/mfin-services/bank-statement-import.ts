import { parseCsv } from './csv-text'

/**
 * Bank statement import — the pure half. Text in, normalised rows out. No I/O,
 * no database, no React, so every rule here is testable on its own.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ NOTHING IS GUESSED SILENTLY, AND NOTHING IS DROPPED SILENTLY.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * A bank line that vanishes during import is a reconciliation that can never
 * close, and nobody will know why. So:
 *   - a row that cannot be read becomes a named PROBLEM with its row number, and
 *     the screen refuses to import while any problem exists;
 *   - only rows that are plainly not transactions (blank, repeated header,
 *     "closing balance" footers with no date and no amount) are skipped, and the
 *     skip count is shown;
 *   - an ambiguous date such as 03/04/2021 is read in the order the user chose
 *     (day first by default, as Indian banks write it), never guessed per row.
 *
 * ⚠️ THE SERVER STILL DECIDES. `fn_mfin_import_bank_statement` re-validates every
 *    row, rejects what it cannot accept and refuses unknown fields. This module
 *    produces the fields that function accepts — date (YYYY-MM-DD), description,
 *    reference, moneyOut, moneyIn, balance — and nothing else.
 */

export type AmountMode = 'DEBIT_CREDIT' | 'AMOUNT_TYPE' | 'SIGNED'
export type NumericDateOrder = 'DMY' | 'MDY'

/** Column positions, zero-based. `null` means "this file has no such column". */
export interface ColumnMapping {
  mode: AmountMode
  date: number | null
  description: number | null
  reference: number | null
  debit: number | null
  credit: number | null
  amount: number | null
  type: number | null
  balance: number | null
  dateOrder: NumericDateOrder
}

export interface ParsedTable {
  headers: string[]
  rows: string[][]
}

export interface StatementRow {
  /** 1 = the first row under the header. Used in every message about this row. */
  rowNumber: number
  date: string
  description: string | null
  reference: string | null
  moneyOut: number | null
  moneyIn: number | null
  balance: number | null
}

export interface RowProblem {
  rowNumber: number
  message: string
}

export interface NormalizedStatement {
  rows: StatementRow[]
  problems: RowProblem[]
  /** Rows that were plainly not transactions: blank, repeated header, footer. */
  skipped: number
  /** True when the file listed newest first and the rows were put in date order. */
  reversed: boolean
}

export const MAX_IMPORT_ROWS = 5000
export const PREVIEW_ROWS = 10

// ── Amounts ──────────────────────────────────────────────────────────────────

export type AmountParse =
  | { ok: true; value: number | null; suffix: 'DR' | 'CR' | null }
  | { ok: false }

/**
 * Reads an amount as banks write it.
 *
 * Handles Indian grouping (10,18,681.06) and western grouping (1,018,681.06),
 * a leading minus or plus, parentheses as negative, a trailing minus, currency
 * marks (₹, Rs., INR, $) and a trailing Dr / Cr. An empty cell, or a lone dash,
 * is "no amount" (value null), which is different from an unreadable one.
 *
 * ⚠️ NOT SUPPORTED: European style (1.234,56). A comma after a dot is refused as
 *    unreadable rather than read as 1.23456.
 */
export function parseAmount(raw: string): AmountParse {
  let s = raw.trim()
  if (s === '' || /^[-–—]$/.test(s)) return { ok: true, value: null, suffix: null }

  let negative = false
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1).trim() }

  let suffix: 'DR' | 'CR' | null = null
  const sfx = /\s*(dr|cr)\.?$/i.exec(s)
  if (sfx) { suffix = sfx[1].toUpperCase() as 'DR' | 'CR'; s = s.slice(0, sfx.index).trim() }

  s = s.replace(/^(?:₹|rs\.?|inr|usd|\$|€|£)\s*/i, '')
  if (s.startsWith('-')) { negative = !negative; s = s.slice(1).trim() }
  else if (s.startsWith('+')) s = s.slice(1).trim()
  if (s.endsWith('-')) { negative = !negative; s = s.slice(0, -1).trim() }
  s = s.replace(/^(?:₹|rs\.?|inr|usd|\$|€|£)\s*/i, '')

  if (/\.\d*,/.test(s)) return { ok: false }
  s = s.replace(/,/g, '')
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)) return { ok: false }
  const n = Math.round(Number(s) * 100) / 100
  if (!Number.isFinite(n)) return { ok: false }
  return { ok: true, value: negative ? -n : n, suffix }
}

// ── Dates ────────────────────────────────────────────────────────────────────

const MONTHS: Readonly<Record<string, number>> = Object.freeze({
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
})

const pad2 = (n: number): string => String(n).padStart(2, '0')

function ymd(y: number, m: number, d: number): string | null {
  if (y < 1990 || y > 2100) return null
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null
  return `${y}-${pad2(m)}-${pad2(d)}`
}

const fullYear = (y: number, digits: number): number => (digits === 2 ? (y < 70 ? 2000 + y : 1900 + y) : y)

/**
 * Reads a date and returns YYYY-MM-DD, or null when it is not a real date.
 * Unambiguous forms always work: 2021-04-01, 1 Apr 2021, 01-Apr-2021, 1 April 2021.
 * A numeric form like 03/04/2021 is read in `order` (day first by default).
 * A trailing time is ignored. 31 Feb is not a date.
 */
export function parseDate(raw: string, order: NumericDateOrder = 'DMY'): string | null {
  const s = raw.trim().replace(/\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?$/i, '')
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s)
  if (m) return ymd(Number(m[1]), Number(m[2]), Number(m[3]))

  m = /^(\d{1,2})[\s\-/.,]+([A-Za-z]{3,9})[\s\-/.,]+(\d{2}|\d{4})$/.exec(s)
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()]
    if (!month) return null
    return ymd(fullYear(Number(m[3]), m[3].length), month, Number(m[1]))
  }

  m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2}|\d{4})$/.exec(s)
  if (m) {
    const a = Number(m[1])
    const b = Number(m[2])
    const [day, month] = order === 'DMY' ? [a, b] : [b, a]
    return ymd(fullYear(Number(m[3]), m[3].length), month, day)
  }
  return null
}

// ── Reading the table ────────────────────────────────────────────────────────

type HeaderKind = 'date' | 'valueDate' | 'description' | 'reference' | 'debit' | 'credit' | 'amount' | 'type' | 'balance'

/** What a header cell is, by the words banks use. Order matters: the specific before the general. */
export function classifyHeader(cell: string): HeaderKind | null {
  const h = cell.trim().toLowerCase()
  if (h === '') return null
  if (/value\s*date/.test(h)) return 'valueDate'
  if (/(dr\s*\/\s*cr|cr\s*\/\s*dr)/.test(h)) return 'type'
  if (/balance/.test(h)) return 'balance'
  if (/(debit|withdraw|money out|paid out|\bdr\b)/.test(h)) return 'debit'
  if (/(credit|deposit|money in|paid in|\bcr\b)/.test(h)) return 'credit'
  if (/amount/.test(h)) return 'amount'
  if (/(description|narration|particulars|details|remarks)/.test(h)) return 'description'
  if (/(ref|cheque|chq|utr|instrument)/.test(h)) return 'reference'
  if (/date/.test(h)) return 'date'
  if (/(\btype\b|indicator)/.test(h)) return 'type'
  return null
}

function detectDelimiter(lines: string[]): string {
  const candidates = ['\t', ',', ';', '|']
  let best = ','
  let bestCount = -1
  for (const d of candidates) {
    const count = lines.reduce((sum, line) => sum + line.split(d).length - 1, 0)
    if (count > bestCount) { best = d; bestCount = count }
  }
  return best
}

/**
 * Splits pasted or uploaded text into cells. Accepts comma, tab, semicolon or
 * pipe separated text, and a markdown table (the form an AI assistant often
 * answers in), whose separator row (|---|---|) is dropped.
 */
export function splitTable(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '')
  const lines = clean.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lines.length === 0) return []
  const pipeLines = lines.filter((l) => l.trim().startsWith('|'))
  if (pipeLines.length >= 2 && pipeLines.length * 2 >= lines.length) {
    return pipeLines
      .map((l) => {
        const cells = l.trim().split('|').map((c) => c.trim())
        if (cells[0] === '') cells.shift()
        if (cells.length > 0 && cells[cells.length - 1] === '') cells.pop()
        return cells
      })
      .filter((cells) => !cells.every((c) => /^:?-{2,}:?$/.test(c)))
  }
  return parseCsv(clean, detectDelimiter(lines.slice(0, 10)))
}

/**
 * Finds the header row — bank exports often put the account name, address and
 * period above it — and returns it with the rows beneath. The header row is the
 * first one naming at least three kinds of column, including a date.
 */
export function parseStatementText(text: string): ParsedTable {
  const all = splitTable(text)
  if (all.length === 0) throw new Error('There is nothing to read. Paste the rows or choose a file.')
  const limit = Math.min(all.length, 60)
  for (let i = 0; i < limit; i += 1) {
    const kinds = new Set<string>()
    for (const cell of all[i]) {
      const kind = classifyHeader(cell)
      if (kind) kinds.add(kind === 'valueDate' ? 'date' : kind)
    }
    if (kinds.size >= 3 && kinds.has('date')) {
      return { headers: all[i].map((c) => c.trim()), rows: all.slice(i + 1) }
    }
  }
  throw new Error(
    'No header row was found. The first line of the table needs column names such as Date, Description, Debit, Credit and Balance.',
  )
}

/** The best guess at which column is which, from the header names. The user can change every choice. */
export function suggestMapping(headers: string[]): ColumnMapping {
  const first = (kind: HeaderKind): number | null => {
    const i = headers.findIndex((h) => classifyHeader(h) === kind)
    return i === -1 ? null : i
  }
  const date = first('date') ?? first('valueDate')
  const debit = first('debit')
  const credit = first('credit')
  const amount = first('amount')
  const type = first('type')
  const mode: AmountMode = debit !== null && credit !== null
    ? 'DEBIT_CREDIT'
    : amount !== null && type !== null ? 'AMOUNT_TYPE' : amount !== null ? 'SIGNED' : 'DEBIT_CREDIT'
  return {
    mode, date, description: first('description'), reference: first('reference'),
    debit, credit, amount, type, balance: first('balance'), dateOrder: 'DMY',
  }
}

// ── Normalising rows ─────────────────────────────────────────────────────────

const cellAt = (row: string[], index: number | null): string => (index === null ? '' : (row[index] ?? '').trim())

function isRepeatedHeader(row: string[], headers: string[]): boolean {
  let same = 0
  headers.forEach((h, i) => { if (h !== '' && cellAt(row, i).toLowerCase() === h.toLowerCase()) same += 1 })
  return same >= 3
}

function directionOfType(raw: string): 'OUT' | 'IN' | null {
  const t = raw.trim().toLowerCase()
  if (/^(dr|debit|withdrawal|w\/d|out)\b/.test(t)) return 'OUT'
  if (/^(cr|credit|deposit|in)\b/.test(t)) return 'IN'
  return null
}

/** Why a mapping cannot be used yet, or null when it can. */
export function mappingProblem(mapping: ColumnMapping): string | null {
  if (mapping.date === null) return 'Choose the date column.'
  if (mapping.mode === 'DEBIT_CREDIT' && (mapping.debit === null || mapping.credit === null)) {
    return 'Choose both the debit and the credit column, or switch to a single amount column.'
  }
  if (mapping.mode === 'AMOUNT_TYPE' && (mapping.amount === null || mapping.type === null)) {
    return 'Choose the amount column and the column that says debit or credit.'
  }
  if (mapping.mode === 'SIGNED' && mapping.amount === null) return 'Choose the amount column.'
  return null
}

export function normalizeRows(table: ParsedTable, mapping: ColumnMapping): NormalizedStatement {
  const rows: StatementRow[] = []
  const problems: RowProblem[] = []
  let skipped = 0

  table.rows.forEach((raw, index) => {
    const rowNumber = index + 1
    const problem = (message: string) => problems.push({ rowNumber, message })

    if (raw.every((c) => c.trim() === '') || isRepeatedHeader(raw, table.headers)) { skipped += 1; return }

    const dateText = cellAt(raw, mapping.date)
    const debitText = cellAt(raw, mapping.debit)
    const creditText = cellAt(raw, mapping.credit)
    const amountText = cellAt(raw, mapping.amount)
    const typeText = cellAt(raw, mapping.type)
    const balanceText = cellAt(raw, mapping.balance)

    const hasMoney = [debitText, creditText, amountText, balanceText].some((t) => t !== '' && !/^[-–—]$/.test(t))
    // A footer such as "Closing balance" has no date and no figures at all.
    if (dateText === '' && !hasMoney) { skipped += 1; return }
    if (dateText === '') { problem('This row has an amount but no date.'); return }

    const date = parseDate(dateText, mapping.dateOrder)
    if (!date) {
      // ⚠️ A FOOTER WITH WORDS IN THE DATE COLUMN IS NOT A BAD DATE. Bank files end with lines such as
      //    "Closing Balance :" or "This is a computer generated statement" in the first column. They carry
      //    no debit, credit or amount, so there is nothing to import and nothing that could be lost by
      //    skipping them — whereas reporting each one as a problem would block the whole import over a
      //    line that is not a transaction. A row with an unreadable date AND an amount is still a problem:
      //    that is money the user must look at, not a footer.
      const hasAmount = [debitText, creditText, amountText].some((t) => t !== '' && !/^[-–—]$/.test(t))
      if (!hasAmount) { skipped += 1; return }
      problem(`"${dateText}" is not a date this import can read.`)
      return
    }

    let moneyOut: number | null = null
    let moneyIn: number | null = null

    if (mapping.mode === 'DEBIT_CREDIT') {
      const d = parseAmount(debitText)
      const c = parseAmount(creditText)
      if (!d.ok) { problem(`"${debitText}" is not an amount in the debit column.`); return }
      if (!c.ok) { problem(`"${creditText}" is not an amount in the credit column.`); return }
      if ((d.value ?? 0) < 0 || (c.value ?? 0) < 0) { problem('A debit or credit is negative. Use the single signed amount option for this file.'); return }
      moneyOut = d.value && d.value > 0 ? d.value : null
      moneyIn = c.value && c.value > 0 ? c.value : null
      if (moneyOut !== null && moneyIn !== null) { problem('This row has both a debit and a credit.'); return }
    } else {
      const a = parseAmount(amountText)
      if (!a.ok) { problem(`"${amountText}" is not an amount.`); return }
      if (a.value === null || a.value === 0) { problem('This row has no amount.'); return }
      if (mapping.mode === 'SIGNED') {
        if (a.value < 0) moneyOut = -a.value
        else moneyIn = a.value
      } else {
        const direction = directionOfType(typeText) ?? (a.suffix === 'DR' ? 'OUT' : a.suffix === 'CR' ? 'IN' : null)
        if (!direction) { problem(`"${typeText}" does not say debit or credit.`); return }
        if (direction === 'OUT') moneyOut = Math.abs(a.value)
        else moneyIn = Math.abs(a.value)
      }
    }
    if (moneyOut === null && moneyIn === null) { problem('This row has no debit or credit.'); return }

    let balance: number | null = null
    if (balanceText !== '') {
      const b = parseAmount(balanceText)
      if (!b.ok) { problem(`"${balanceText}" is not an amount in the balance column.`); return }
      // A trailing Dr on a balance means overdrawn.
      balance = b.value === null ? null : b.suffix === 'DR' ? -Math.abs(b.value) : b.value
    }

    const description = cellAt(raw, mapping.description)
    const reference = cellAt(raw, mapping.reference)
    rows.push({
      rowNumber, date,
      description: description === '' ? null : description,
      reference: reference === '' ? null : reference,
      moneyOut, moneyIn, balance,
    })
  })

  // A file that lists newest first is turned round so running balances read forwards.
  let reversed = false
  if (rows.length > 1 && rows[0].date > rows[rows.length - 1].date) {
    rows.reverse()
    reversed = true
  }
  return { rows, problems, skipped, reversed }
}

// ── Sanity checks on the running balance ─────────────────────────────────────

export interface BalanceCheck {
  /** How many consecutive pairs of rows could be compared. */
  checked: number
  /** Row numbers whose balance is not the previous balance plus money in minus money out. */
  breaks: number[]
  opening: number | null
  closing: number | null
}

/**
 * Compares each row's balance with the one before it. A file that is complete
 * and in order has no breaks; a break means a missing, duplicated or reordered
 * line. This is a warning for the user, not a rule — banks round differently
 * and some files carry no balance.
 */
export function checkRunningBalance(rows: StatementRow[]): BalanceCheck {
  const breaks: number[] = []
  let checked = 0
  for (let i = 1; i < rows.length; i += 1) {
    const prev = rows[i - 1].balance
    const cur = rows[i].balance
    if (prev === null || cur === null) continue
    checked += 1
    const expected = prev + (rows[i].moneyIn ?? 0) - (rows[i].moneyOut ?? 0)
    if (Math.abs(expected - cur) > 0.005) breaks.push(rows[i].rowNumber)
  }
  const first = rows[0]
  const last = rows[rows.length - 1]
  const opening = first && first.balance !== null
    ? Math.round((first.balance + (first.moneyOut ?? 0) - (first.moneyIn ?? 0)) * 100) / 100
    : null
  const closing = last && last.balance !== null ? last.balance : null
  return { checked, breaks, opening, closing }
}

// ── What the server accepts ──────────────────────────────────────────────────

export interface ServerStatementRow {
  date: string
  description?: string
  reference?: string
  moneyOut?: number
  moneyIn?: number
  balance?: number
}

/** Only the fields `fn_mfin_import_bank_statement` accepts, and only those with a value. */
export function toServerRows(rows: StatementRow[]): ServerStatementRow[] {
  return rows.map((r) => {
    const out: ServerStatementRow = { date: r.date }
    if (r.description !== null) out.description = r.description
    if (r.reference !== null) out.reference = r.reference
    if (r.moneyOut !== null) out.moneyOut = r.moneyOut
    if (r.moneyIn !== null) out.moneyIn = r.moneyIn
    if (r.balance !== null) out.balance = r.balance
    return out
  })
}

/**
 * A prompt the user can give an AI assistant to turn a PDF statement into rows
 * this screen accepts. Plain text, so it can be copied from the page.
 */
export const AI_CONVERSION_PROMPT = [
  'Convert the transactions in the attached bank statement into a CSV table.',
  'Use exactly these columns, in this order: Date, Description, Reference, Debit, Credit, Balance.',
  'Write dates as YYYY-MM-DD. Write amounts as plain numbers with no currency symbol and no thousands separators.',
  'Leave Debit empty for money in and Credit empty for money out. Keep the rows in the order they appear.',
  'Include every transaction and nothing else: no account details, no totals, no commentary.',
].join(' ')
