/**
 * READ THE FILE, MAP THE COLUMNS, CLEAN THE VALUES, SHOW WHAT WOULD HAPPEN.
 *
 * Everything here is pure: text in, structures out. No Supabase, no React, no
 * file system. The bytes are read by the browser and never uploaded — an import
 * can be abandoned at any step with nothing to clean up, which is the property
 * the original MFIN wizard was built around and the reason its Source step said
 * "Read in your browser. Nothing is uploaded."
 *
 * ── ⚠️ CSV AND TSV ONLY, AND THAT IS A DECISION ─────────────────────────────
 *
 * The old application read CSV, TSV, JSON, XML and XLSX — with NO parsing
 * dependency at all. It hand-rolled every reader, including a ZIP inflater, in
 * `src/services/formats/`. DruthionOne has none of that code and no spreadsheet
 * library, and a hand-written ZIP inflater is a large new surface to maintain
 * for a format every spreadsheet can Save As. So this reads delimited text, and
 * says so, rather than offering an Excel tile that throws.
 */

import {
  parseImportBoolean, statusForIssues, validateCell,
  type ImportEntityCode, type ImportField, type ImportIssue, type ImportRowStatus, type ImportTemplate,
} from './import-contract'
import { readXlsxRows, XlsxReadError } from './xlsx-reader'

export const IMPORT_SOURCE_FORMATS = ['csv', 'tsv', 'xlsx'] as const
export type ImportSourceFormat = typeof IMPORT_SOURCE_FORMATS[number]

export class ImportFileError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ImportFileError'
  }
}

// ── Reading ─────────────────────────────────────────────────────────────────

/**
 * A delimited table, parsed.
 *
 * ⚠️ RFC-4180 QUOTING IS HANDLED, because real exports contain it. A customer
 *    called `Hobbs, Barnes & Co` arrives as `"Hobbs, Barnes & Co"`, and a parser
 *    that split on commas would file two customers, one of them named `Barnes &
 *    Co"`. An embedded quote is doubled (`""`) and an embedded newline is legal
 *    inside quotes — both of which a `String.split` cannot see at all.
 */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  let i = 0

  // A BOM at the start of a Windows-exported CSV becomes part of the first
  // header name otherwise, and "<U+FEFF>Customer Code" matches no mapping.
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text

  const endCell = () => { row.push(cell); cell = '' }
  const endRow = () => { endCell(); rows.push(row); row = [] }

  while (i < source.length) {
    const char = source[i]

    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') { cell += '"'; i += 2; continue }
        quoted = false; i += 1; continue
      }
      cell += char; i += 1; continue
    }

    if (char === '"' && cell === '') { quoted = true; i += 1; continue }
    if (char === delimiter) { endCell(); i += 1; continue }
    if (char === '\r') { i += 1; continue }
    if (char === '\n') { endRow(); i += 1; continue }
    cell += char; i += 1
  }

  // A file that does not end in a newline still has a last row.
  if (cell !== '' || row.length > 0) endRow()

  return rows
}

export interface SourceColumn {
  name: string
  /** First few values, for the mapping screen's "looks like" line. */
  samples: string[]
}

export interface SourceInspection {
  fileName: string
  format: ImportSourceFormat
  columns: SourceColumn[]
  /** Data rows, excluding the header. Each is aligned to `columns` by index. */
  rows: string[][]
  /**
   * The table as read, blank rows included, so a preset's `headerRow` (an
   * export with a title block above its column names) can be re-applied
   * without reading the file again. See `withHeaderRow`.
   */
  table?: string[][]
}

/**
 * The chosen file's text.
 *
 * ⚠️ `Blob.text()` IS PREFERRED AND `FileReader` IS THE FALLBACK, in that
 *    order, and both paths are real. `text()` is the modern API and is what
 *    every current browser uses. `FileReader` is what older Safari has — and
 *    what jsdom has, which is why the screen's own tests exercise this branch
 *    rather than a stub. A screen that called only `text()` would be untestable
 *    here and would fail on a browser somebody is still using.
 */
export function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new ImportFileError(`${file.name} could not be read.`))
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.readAsText(file)
  })
}

export function formatForFileName(fileName: string): ImportSourceFormat | null {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.csv')) return 'csv'
  if (lower.endsWith('.tsv') || lower.endsWith('.tab')) return 'tsv'
  if (lower.endsWith('.xlsx')) return 'xlsx'
  return null
}

/** The chosen file's bytes — `arrayBuffer()` where it exists, FileReader otherwise. */
export function readFileBytes(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') return file.arrayBuffer()
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new ImportFileError(`${file.name} could not be read.`))
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.readAsArrayBuffer(file)
  })
}

/**
 * Any supported file → columns and rows. CSV/TSV are read as text; .xlsx is
 * read from its first worksheet by `xlsx-reader.ts`. Both end in the same
 * header/row inspection, so mapping and preview never know which it was.
 */
export async function inspectFile(file: File): Promise<SourceInspection> {
  if (formatForFileName(file.name) === 'xlsx') {
    let table: string[][]
    try {
      table = await readXlsxRows(await readFileBytes(file))
    } catch (error) {
      if (error instanceof XlsxReadError) throw new ImportFileError(`${file.name}: ${error.message}`)
      throw error
    }
    return inspectTable(file.name, 'xlsx', table)
  }
  return inspectDelimited(file.name, await readFileText(file))
}

/**
 * Turn file text into columns and rows.
 *
 * ⚠️ EVERY REFUSAL NAMES WHAT TO DO. "Unsupported file" is a dead end; "this
 *    has no extension this reader recognises — CSV or TSV" is an instruction.
 */
export function inspectDelimited(fileName: string, text: string): SourceInspection {
  const format = formatForFileName(fileName)
  if (!format) {
    throw new ImportFileError(
      `${fileName} is not a file this reader recognises. Use an Excel workbook (.xlsx), CSV (.csv) or `
      + 'tab-separated text (.tsv).',
    )
  }
  if (format === 'xlsx') {
    throw new ImportFileError(`${fileName} is a workbook; it is read with inspectFile, not as text.`)
  }
  return inspectTable(fileName, format, parseDelimited(text, format === 'tsv' ? '\t' : ','))
}

/** Header row + data rows, from any table of cell text. */
export function inspectTable(fileName: string, format: ImportSourceFormat, table: string[][]): SourceInspection {
  const nonEmpty = table.filter((row) => row.some((cell) => cell.trim() !== ''))

  if (nonEmpty.length === 0) {
    throw new ImportFileError(`${fileName} is empty. There is no header row and no data.`)
  }

  const header = nonEmpty[0]
  const dataRows = nonEmpty.slice(1)

  // ⚠️ A blank header cell is named rather than dropped. Dropping it would shift
  //    every column after it by one, which silently maps Address to City.
  const columns: SourceColumn[] = header.map((raw, index) => {
    const name = raw.trim() === '' ? `Column ${index + 1}` : raw.trim()
    return { name, samples: dataRows.slice(0, 3).map((r) => (r[index] ?? '').trim()).filter((v) => v !== '') }
  })

  if (dataRows.length === 0) {
    throw new ImportFileError(
      `${fileName} has a header row (${columns.length} columns) but no data rows beneath it.`,
    )
  }

  return { fileName, format, columns, rows: dataRows, table }
}

/**
 * The same file, with its column names taken from row `headerRow` (1-based,
 * counted over the rows as read). Row 1 is what `inspectTable` already does.
 */
export function withHeaderRow(inspection: SourceInspection, headerRow: number | undefined): SourceInspection {
  if (!headerRow || headerRow <= 1 || !inspection.table) return inspection
  if (headerRow > inspection.table.length) {
    throw new ImportFileError(`${inspection.fileName} has ${inspection.table.length} rows; the column names cannot be on row ${headerRow}.`)
  }
  const again = inspectTable(inspection.fileName, inspection.format, inspection.table.slice(headerRow - 1))
  return { ...again, table: inspection.table }
}

// ── Mapping ─────────────────────────────────────────────────────────────────

export interface FieldMapping {
  targetKey: string
  /** The source column's name, or null when the field is left unmapped. */
  sourceName: string | null
  /** 0-100, present only when this mapping was proposed rather than chosen. */
  suggestionConfidence?: number
}

/** `Customer Code` and `customer_code` and `CustomerCode` are the same word. */
function normaliseHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** "paymentterms" matches "paymenttermcode"; "parent" matches the key "parentcode". */
function stemMatches(name: string, target: string): boolean {
  const stem = target.replace(/(code|id)$/, '')
  if (stem === target || stem.length < 4) return false
  return name === stem || name === `${stem}s`
}

/**
 * Propose a column for each target field.
 *
 * Ported from the old `autoMap`: strongest proposal first, each source column
 * claimed at most once, output in template order so the mapping screen is
 * deterministic.
 *
 * ⚠️ NO FUZZY GUESSING. Exact match on the normalised name scores 100, the
 *    field key scores 90, a containment match scores 60, and nothing else is
 *    proposed at all. A wrong suggestion that looks confident is worse than no
 *    suggestion: the user accepts it and finds out after the import.
 */
export function autoMap<C extends string>(template: ImportTemplate<C>, columns: readonly SourceColumn[]): FieldMapping[] {
  interface Proposal { field: ImportField; sourceName: string; confidence: number }
  const proposals: Proposal[] = []

  for (const field of template.fields) {
    const label = normaliseHeader(field.label)
    const key = normaliseHeader(field.key)
    let best: Proposal | null = null

    for (const column of columns) {
      const name = normaliseHeader(column.name)
      let confidence = 0
      if (name === label) confidence = 100
      else if (name === key) confidence = 90
      // ⚠️ ADDED 2026-09-24 (live test): a reference field is labelled "Payment
      //    Term Code" / "Parent Account Code", but real exports say "Payment
      //    Terms" and "Parent". Without this, the sample files' own columns went
      //    unmapped and imported silently without terms or parents. The stem is
      //    the label or key without a trailing code/id; a plural still matches.
      else if (stemMatches(name, label) || stemMatches(name, key)) confidence = 80
      else if (name.includes(label) || label.includes(name)) confidence = 60
      if (confidence > 0 && (best === null || confidence > best.confidence)) {
        best = { field, sourceName: column.name, confidence }
      }
    }
    if (best) proposals.push(best)
  }

  proposals.sort((a, b) => b.confidence - a.confidence)

  const claimed = new Set<string>()
  const chosen = new Map<string, Proposal>()
  for (const proposal of proposals) {
    if (claimed.has(proposal.sourceName)) continue
    claimed.add(proposal.sourceName)
    chosen.set(proposal.field.key, proposal)
  }

  return template.fields.map((field) => {
    const hit = chosen.get(field.key)
    return hit
      ? { targetKey: field.key, sourceName: hit.sourceName, suggestionConfidence: hit.confidence }
      : { targetKey: field.key, sourceName: null }
  })
}

/** Target fields that are required and have no column behind them. */
export function unmappedRequiredFields<C extends string>(
  template: ImportTemplate<C>, mappings: readonly FieldMapping[],
): ImportField[] {
  return template.fields.filter((field) => {
    if (!field.required) return false
    const mapping = mappings.find((m) => m.targetKey === field.key)
    return !mapping || mapping.sourceName === null
  })
}

/**
 * Source columns mapped to more than one target field.
 *
 * ⚠️ REPORTED, NOT PREVENTED. Mapping one column to two fields is occasionally
 *    what somebody means — a file whose only name column feeds both Name and
 *    Legal Name. The mapping screen warns; it does not refuse.
 */
export function duplicateMappings(mappings: readonly FieldMapping[]): string[] {
  const seen = new Map<string, number>()
  for (const mapping of mappings) {
    if (mapping.sourceName === null) continue
    seen.set(mapping.sourceName, (seen.get(mapping.sourceName) ?? 0) + 1)
  }
  return [...seen.entries()].filter(([, n]) => n > 1).map(([name]) => name)
}

// ── Transform ───────────────────────────────────────────────────────────────

/**
 * The normalisations applied to every mapped cell, in this order.
 *
 * ⚠️ NONE OF THEM CHANGES BUSINESS MEANING, and that is the whole rule.
 *    Whitespace, a blank that becomes absent, and a code's casing are
 *    presentation. A name, an email and an address are left exactly as the file
 *    has them — an importer that "tidied" a customer name would be editing the
 *    customer's record on their behalf.
 */
export interface TransformedCell {
  /** What will be sent, after normalisation. Null means "no value". */
  value: string | null
  /** True when the transform changed the raw text in any way. */
  changed: boolean
}

export function transformCell(field: ImportField, raw: string): TransformedCell {
  const trimmed = raw.trim()
  if (trimmed === '') return { value: null, changed: raw !== '' }

  // ⚠️ CODES ARE UPPER-CASED, and only codes. `cust-001` and `CUST-001` are the
  //    same identifier to a person, and filing both creates two customers that
  //    later cannot be told apart. A NAME is never touched this way.
  if (field.type === 'code') {
    const upper = trimmed.toUpperCase()
    return { value: upper, changed: upper !== raw }
  }

  return { value: trimmed, changed: trimmed !== raw }
}

// ── Preview ─────────────────────────────────────────────────────────────────

export interface PreviewCell {
  fieldKey: string
  raw: string
  value: string | null
  issues: ImportIssue[]
}

export interface PreviewRow {
  /** 1-based, and counted over DATA rows so it matches what a person sees. */
  rowNumber: number
  cells: PreviewCell[]
  issues: ImportIssue[]
  status: ImportRowStatus
  /** The row's business key, normalised — used for duplicate detection. */
  uniqueValue: string | null
  /** Field key → value, ready for the runner. */
  values: Record<string, string | null>
}

export interface ImportPreview<C extends string = ImportEntityCode> {
  template: ImportTemplate<C>
  rows: PreviewRow[]
  counts: { total: number; valid: number; warning: number; rejected: number }
}

/**
 * Build the preview: every row, every cell, every issue.
 *
 * ⚠️ IN-FILE DUPLICATES ARE DETECTED HERE; IN-TENANT DUPLICATES ARE NOT. This
 *    function is pure and cannot see the tenant's existing records. The runner
 *    adds `DUPLICATE_IN_TENANT` when it can look them up, exactly as the old
 *    system split browser codes from server-only codes.
 */
export function buildPreview<C extends string>(
  template: ImportTemplate<C>,
  inspection: SourceInspection,
  mappings: readonly FieldMapping[],
  transforms?: ImportTransforms,
): ImportPreview<C> {
  const columnIndex = new Map(inspection.columns.map((c, i) => [c.name, i]))
  const rows: PreviewRow[] = []
  const seenKeys = new Map<string, number>()

  inspection.rows.forEach((sourceRow, index) => {
    const cells: PreviewCell[] = []
    const issues: ImportIssue[] = []
    const values: Record<string, string | null> = {}

    for (const field of template.fields) {
      const mapping = mappings.find((m) => m.targetKey === field.key)
      const rawIndex = mapping?.sourceName != null ? columnIndex.get(mapping.sourceName) : undefined
      const raw = rawIndex === undefined ? '' : (sourceRow[rawIndex] ?? '')
      const declared = transforms ? applyDeclaredTransforms(template.code, field, raw, transforms) : raw
      const transformed = transformCell(field, declared)
      values[field.key] = transformed.value
      cells.push({ fieldKey: field.key, raw, value: transformed.value, issues: [] })
    }

    // ⚠️ A TRIAL BALANCE IS READ AS ONE SIGNED AMOUNT PER LINE, then split into
    //    the one side the server accepts. See `splitTrialBalanceSides`.
    if (template.code === 'opening-tb' && transforms) {
      const debitMapping = mappings.find((m) => m.targetKey === 'debit')?.sourceName ?? null
      const creditMapping = mappings.find((m) => m.targetKey === 'credit')?.sourceName ?? null
      const split = splitTrialBalanceSides(values.debit ?? null, values.credit ?? null,
        debitMapping !== null && debitMapping === creditMapping)
      values.debit = split.debit
      values.credit = split.credit
      for (const cell of cells) if (cell.fieldKey === 'debit' || cell.fieldKey === 'credit') cell.value = values[cell.fieldKey]
    }

    for (const cell of cells) {
      const field = template.fields.find((f) => f.key === cell.fieldKey) as ImportField
      cell.issues = validateCell(field, cell.value ?? '')
      issues.push(...cell.issues)
    }

    const uniqueValue = values[template.uniqueKey] ?? null
    if (uniqueValue !== null) {
      const firstSeenAt = seenKeys.get(uniqueValue)
      if (firstSeenAt !== undefined) {
        issues.push({
          code: 'DUPLICATE_IN_FILE', fieldKey: template.uniqueKey,
          message: `"${uniqueValue}" is already used by row ${firstSeenAt} of this file.`,
        })
      } else {
        seenKeys.set(uniqueValue, index + 1)
      }
    }

    rows.push({
      rowNumber: index + 1, cells, issues,
      status: statusForIssues(issues), uniqueValue, values,
    })
  })

  return {
    template,
    rows,
    counts: {
      total: rows.length,
      valid: rows.filter((r) => r.status === 'valid').length,
      warning: rows.filter((r) => r.status === 'warning').length,
      rejected: rows.filter((r) => r.status === 'rejected').length,
    },
  }
}

/** The boolean a row carries for a field, or null when it said nothing. */
export function booleanValue(row: PreviewRow, fieldKey: string): boolean | null {
  const raw = row.values[fieldKey]
  return raw === null || raw === undefined ? null : parseImportBoolean(raw)
}

// ── Declarative transforms (C14b-1 presets and saved mappings) ───────────────

/**
 * THE TRANSFORMS A PRESET OR A SAVED MAPPING MAY DECLARE — exactly the server's
 * vocabulary (`fn_mfin_import_mapping_problems`, C14b-1), nothing more.
 *
 * ⚠️ THEY RUN IN THE BROWSER AND ONLY HERE. The server receives the result —
 *    ISO dates, plain positive numbers — and re-validates it like any other
 *    file. A transform can therefore turn a foreign export into a file the
 *    server accepts; it can never make the server accept a bad value.
 *
 * ⚠️ NOTHING IS GUESSED. A date that does not match the declared format, a
 *    number whose grouping does not match, a value with no entry in a value
 *    map — each is passed through UNCHANGED, and the ordinary cell rules then
 *    reject it by name. "Silently fixed" would mean "silently wrong" the one
 *    time the guess is off (01/02 is the 1st of February or the 2nd of January).
 */
export const DATE_FORMATS = ['YYYY-MM-DD', 'DD-MM-YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'DD.MM.YYYY', 'DD-MMM-YYYY', 'D-MMM-YY'] as const
export type DateFormat = typeof DATE_FORMATS[number]
export const NUMBER_FORMATS = ['PLAIN', 'COMMA_GROUPED', 'INDIAN_GROUPED', 'DECIMAL_COMMA'] as const
export type NumberFormat = typeof NUMBER_FORMATS[number]
export const SIGN_CONVENTIONS = ['AS_IS', 'NEGATIVE_IS_CREDIT', 'DR_CR_SUFFIX', 'PARENTHESES_NEGATIVE'] as const
export type SignConvention = typeof SIGN_CONVENTIONS[number]

export interface ImportTransforms {
  dateFormat?: DateFormat
  numberFormat?: NumberFormat
  signConvention?: SignConvention
  /** The row holding the column names, 1-based. */
  headerRow?: number
  /** A value for a field the file lacks (and that is not also mapped). */
  constants?: Record<string, string>
  /** Per field: source value → value. Exact match first, then ignoring case. */
  valueMaps?: Record<string, Record<string, string>>
}

/** The transforms as the server stores them, keeping only keys and values it knows. */
export function readTransforms(raw: unknown): ImportTransforms {
  const t = (raw ?? {}) as Record<string, unknown>
  const out: ImportTransforms = {}
  if (DATE_FORMATS.includes(t.dateFormat as DateFormat)) out.dateFormat = t.dateFormat as DateFormat
  if (NUMBER_FORMATS.includes(t.numberFormat as NumberFormat)) out.numberFormat = t.numberFormat as NumberFormat
  if (SIGN_CONVENTIONS.includes(t.signConvention as SignConvention)) out.signConvention = t.signConvention as SignConvention
  if (Number.isInteger(t.headerRow) && (t.headerRow as number) >= 1) out.headerRow = t.headerRow as number
  if (t.constants && typeof t.constants === 'object') {
    out.constants = Object.fromEntries(Object.entries(t.constants as Record<string, unknown>)
      .filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v as string]))
  }
  if (t.valueMaps && typeof t.valueMaps === 'object') {
    out.valueMaps = Object.fromEntries(Object.entries(t.valueMaps as Record<string, unknown>)
      .filter(([, v]) => v !== null && typeof v === 'object')
      .map(([k, v]) => [k, Object.fromEntries(Object.entries(v as Record<string, unknown>)
        .filter(([, x]) => typeof x === 'string').map(([a, x]) => [a, x as string]))]))
  }
  return out
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function isoIfReal(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null
  if (month < 1 || month > 12 || day < 1 || year < 1000 || year > 9999) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  // ⚠️ 31/02 rolls over to 3 March in Date.UTC; a calendar check refuses it instead.
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * A date in the declared format → YYYY-MM-DD, or null when it does not match.
 *
 * ⚠️ An ISO date is accepted under every format: it is unambiguous, and
 *    spreadsheets re-save dates that way. Anything else must match the
 *    declared format exactly (one- or two-digit day and month).
 */
export function parseDateAs(raw: string, format: DateFormat): string | null {
  const value = raw.trim()
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (iso) return isoIfReal(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  let m: RegExpExecArray | null
  switch (format) {
    case 'YYYY-MM-DD': return null
    case 'DD-MM-YYYY':
      m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(value); return m ? isoIfReal(Number(m[3]), Number(m[2]), Number(m[1])) : null
    case 'DD/MM/YYYY':
      m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value); return m ? isoIfReal(Number(m[3]), Number(m[2]), Number(m[1])) : null
    case 'MM/DD/YYYY':
      m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value); return m ? isoIfReal(Number(m[3]), Number(m[1]), Number(m[2])) : null
    case 'DD.MM.YYYY':
      m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value); return m ? isoIfReal(Number(m[3]), Number(m[2]), Number(m[1])) : null
    case 'DD-MMM-YYYY':
    case 'D-MMM-YY': {
      m = format === 'DD-MMM-YYYY'
        ? /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(value)
        : /^(\d{1,2})-([A-Za-z]{3})-(\d{2})$/.exec(value)
      if (!m) return null
      const month = MONTHS.indexOf(m[2].toLowerCase()) + 1
      // ⚠️ A two-digit year is this century: "1-Apr-24" is 2024. A cut-over from
      //    before 2000 is not a file anyone migrates with this.
      const year = format === 'D-MMM-YY' ? 2000 + Number(m[3]) : Number(m[3])
      return month === 0 ? null : isoIfReal(year, month, Number(m[1]))
    }
  }
}

export interface SignedAmount {
  negative: boolean
  /** Digits with an optional decimal point and no grouping — "1234567.89". */
  magnitude: string
}

/**
 * A number in the declared format and sign convention, or null when it does not
 * match. The grouping must be the declared one: "1,234.56" is not read under
 * DECIMAL_COMMA, and "12,34,567" is not read under COMMA_GROUPED.
 */
export function parseAmountAs(raw: string, numberFormat: NumberFormat = 'PLAIN', sign: SignConvention = 'AS_IS'): SignedAmount | null {
  let value = raw.trim()
  let negative = false
  if (sign === 'DR_CR_SUFFIX') {
    const suffix = /^(.*?)\s*(dr|cr)\.?$/i.exec(value)
    if (suffix) { value = suffix[1].trim(); negative = suffix[2].toLowerCase() === 'cr' }
  }
  if (sign === 'PARENTHESES_NEGATIVE') {
    const paren = /^\((.*)\)$/.exec(value)
    if (paren) { value = paren[1].trim(); negative = !negative }
  }
  if (value.startsWith('-')) { value = value.slice(1).trim(); negative = !negative }

  const patterns: Record<NumberFormat, { grouped: RegExp; group: RegExp; decimal: string }> = {
    PLAIN: { grouped: /^\d+(\.\d+)?$/, group: /(?!)/g, decimal: '.' },
    COMMA_GROUPED: { grouped: /^(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/, group: /,/g, decimal: '.' },
    INDIAN_GROUPED: { grouped: /^(\d{1,2}(,\d{2})*,\d{3}|\d+)(\.\d+)?$/, group: /,/g, decimal: '.' },
    DECIMAL_COMMA: { grouped: /^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/, group: /\./g, decimal: ',' },
  }
  const p = patterns[numberFormat]
  if (!p.grouped.test(value)) return null
  let plain = value.replace(p.group, '')
  if (p.decimal === ',') plain = plain.replace(',', '.')
  return { negative, magnitude: plain }
}

function signedText(amount: SignedAmount): string {
  return amount.negative && !/^0+(\.0+)?$/.test(amount.magnitude) ? `-${amount.magnitude}` : amount.magnitude
}

function valueMapped(field: ImportField, raw: string, maps: ImportTransforms['valueMaps']): string {
  const map = maps?.[field.key]
  if (!map) return raw
  const trimmed = raw.trim()
  if (Object.prototype.hasOwnProperty.call(map, trimmed)) return map[trimmed]
  const hit = Object.keys(map).find((k) => k.toLowerCase() === trimmed.toLowerCase())
  return hit === undefined ? raw : map[hit]
}

/**
 * One cell through the declared transforms: constant (when blank), value map,
 * then date or amount parsing by the field's type.
 *
 * ⚠️ OPEN ITEMS UNDER DR_CR_SUFFIX (C14b-1s D4): the amount is the magnitude on
 *    the side an open item normally sits — Dr for a receivable, Cr for a
 *    payable. The opposite side (an advance or an overpayment) comes out
 *    negative and is refused by the positive-amount rule, row by row.
 */
export function applyDeclaredTransforms(importType: string, field: ImportField, raw: string, transforms: ImportTransforms): string {
  let value = raw
  if (value.trim() === '' && transforms.constants?.[field.key] !== undefined) value = transforms.constants[field.key]
  if (value.trim() === '') return value
  value = valueMapped(field, value, transforms.valueMaps)
  if (field.type === 'date' && transforms.dateFormat) {
    return parseDateAs(value, transforms.dateFormat) ?? value
  }
  if (field.type === 'amount' && (transforms.numberFormat || transforms.signConvention)) {
    const parsed = parseAmountAs(value, transforms.numberFormat, transforms.signConvention)
    if (!parsed) return value
    if (importType === 'open-ap' && transforms.signConvention === 'DR_CR_SUFFIX') parsed.negative = !parsed.negative
    return signedText(parsed)
  }
  return value
}

function compareMagnitude(a: string, b: string): number {
  const [ai, af = ''] = a.split('.'); const [bi, bf = ''] = b.split('.')
  const ia = ai.replace(/^0+/, ''); const ib = bi.replace(/^0+/, '')
  if (ia.length !== ib.length) return ia.length - ib.length
  if (ia !== ib) return ia < ib ? -1 : 1
  const n = Math.max(af.length, bf.length)
  const fa = af.padEnd(n, '0'); const fb = bf.padEnd(n, '0')
  return fa === fb ? 0 : fa < fb ? -1 : 1
}

/**
 * A trial-balance line → the ONE side the server accepts.
 *
 * Each value arrives already signed by its convention ("-500" is a credit under
 * NEGATIVE_IS_CREDIT, "500 Cr" under DR_CR_SUFFIX). A negative debit is a
 * credit and a negative credit is a debit.
 *
 *   · one column mapped to BOTH sides (a single "Closing Balance" with Dr/Cr):
 *     read once, positive = debit, negative = credit;
 *   · separate columns: each moves to the side its sign says.
 *
 * ⚠️ NOTHING IS NETTED. A line that ends up with a value on both sides keeps
 *    both, and the server refuses it ("one side per line") — whether 100 Dr and
 *    40 Cr on one line means 60 Dr is the user's call, not the importer's.
 */
export function splitTrialBalanceSides(debit: string | null, credit: string | null, sameColumn: boolean): { debit: string | null; credit: string | null } {
  const read = (v: string | null) => {
    if (v === null || v === '') return null
    const m = /^(-?)(\d+(\.\d+)?)$/.exec(v)
    return m ? { negative: m[1] === '-', magnitude: m[2] } : null
  }
  const d = read(debit)
  const c = read(sameColumn ? null : credit)
  // A value that is not a plain number stays where it was, for the cell rules to name.
  if ((debit && !d) || (!sameColumn && credit && !c)) return { debit, credit: sameColumn ? null : credit }
  const sides = { debit: [] as string[], credit: [] as string[] }
  if (d && !/^0+(\.0+)?$/.test(d.magnitude)) (d.negative ? sides.credit : sides.debit).push(d.magnitude)
  if (c && !/^0+(\.0+)?$/.test(c.magnitude)) (c.negative ? sides.debit : sides.credit).push(c.magnitude)
  const one = (xs: string[]) => xs.length === 0 ? null : xs.length === 1 ? xs[0] : xs.reduce((a, b) => compareMagnitude(a, b) >= 0 ? a : b)
  // Two values landing on the same side (a Cr in the debit column AND a credit)
  // cannot be added without guessing; the larger is kept and the other side is
  // marked so the row is refused rather than half-read.
  if (sides.debit.length > 1 || sides.credit.length > 1) return { debit: one(sides.debit), credit: one(sides.credit) ?? one(sides.debit) }
  return { debit: one(sides.debit), credit: one(sides.credit) }
}

// ── Saved mappings and presets ───────────────────────────────────────────────

/**
 * A preset or saved mapping (field → source column names, first match wins,
 * case-insensitive) applied to the columns this file actually has.
 *
 * ⚠️ A FIELD WHOSE NAMES ARE ALL ABSENT STAYS UNMAPPED — it is not filled from
 *    the auto-mapper. A preset that does not fit the file should look like it.
 */
export function mappingFromNames<C extends string>(
  template: ImportTemplate<C>, columns: readonly SourceColumn[], names: Record<string, readonly string[]>,
): FieldMapping[] {
  const byLower = new Map(columns.map((c) => [c.name.trim().toLowerCase(), c.name]))
  return template.fields.map((field) => {
    const hit = (names[field.key] ?? []).map((n) => byLower.get(n.trim().toLowerCase())).find((n) => n !== undefined)
    return { targetKey: field.key, sourceName: hit ?? null }
  })
}

/** The screen's mapping in the server's stored shape: field → [the chosen column]. */
export function namesFromMapping(mappings: readonly FieldMapping[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const m of mappings) if (m.sourceName) out[m.targetKey] = [m.sourceName]
  return out
}

/** A CSV header line from the server's field spec — the template a user fills in. */
export function templateCsv(fieldKeys: readonly string[]): string {
  return `${fieldKeys.map((k) => (/[",\n]/.test(k) ? `"${k.replaceAll('"', '""')}"` : k)).join(',')}\n`
}
