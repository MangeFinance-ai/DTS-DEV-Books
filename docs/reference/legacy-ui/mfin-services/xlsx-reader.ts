/**
 * A small, dependency-free reader for the FIRST worksheet of an .xlsx file.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ WHY HAND-ROLLED, AND WHY THIS SMALL
 * ─────────────────────────────────────────────────────────────────────────────
 * Customers keep their lists in Excel; "save as CSV first" is the step
 * onboarding most often fails at. The old MFIN app read .xlsx with zero parsing
 * dependencies (its own ZIP inflater), and this repository has no spreadsheet
 * library either. The browser already has both halves: `DecompressionStream`
 * inflates ZIP entries, `DOMParser` reads the XML. What remains is ~200 lines
 * of ZIP directory walking and cell addressing — less risk than a dependency
 * that parses untrusted files with far more surface than an import needs.
 *
 * What it reads: shared strings, inline strings, numbers, booleans, and dates
 * (a numeric cell whose style is a date format becomes YYYY-MM-DD). What it
 * does not: formulas are read as their cached value; merged cells, rich
 * formatting and every sheet but the first are ignored.
 *
 * ⚠️ EVERY FAILURE IS AN `XlsxReadError` WITH A SENTENCE A PERSON CAN ACT ON.
 */

export class XlsxReadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'XlsxReadError'
  }
}

interface ZipEntry { name: string; method: number; compressedSize: number; offset: number }

function u16(view: DataView, at: number): number { return view.getUint16(at, true) }
function u32(view: DataView, at: number): number { return view.getUint32(at, true) }

function zipEntries(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (u32(view, i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new XlsxReadError('This is not an Excel workbook (.xlsx). Save it from Excel as .xlsx, or as CSV.')
  const count = u16(view, eocd + 10)
  let at = u32(view, eocd + 16)
  const decoder = new TextDecoder()
  const entries = new Map<string, ZipEntry>()
  for (let n = 0; n < count; n++) {
    if (u32(view, at) !== 0x02014b50) throw new XlsxReadError('The workbook is damaged (its file index is unreadable).')
    const method = u16(view, at + 10)
    const compressedSize = u32(view, at + 20)
    const nameLength = u16(view, at + 28)
    const extraLength = u16(view, at + 30)
    const commentLength = u16(view, at + 32)
    const offset = u32(view, at + 42)
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength))
    entries.set(name, { name, method, compressedSize, offset })
    at += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

async function entryText(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (u32(view, entry.offset) !== 0x04034b50) throw new XlsxReadError('The workbook is damaged (a part is unreadable).')
  const start = entry.offset + 30 + u16(view, entry.offset + 26) + u16(view, entry.offset + 28)
  const data = bytes.slice(start, start + entry.compressedSize)
  if (entry.method === 0) return new TextDecoder().decode(data)
  if (entry.method !== 8) throw new XlsxReadError('The workbook uses a compression this reader does not support. Save it as CSV.')
  if (typeof DecompressionStream === 'undefined') {
    throw new XlsxReadError('This browser cannot open .xlsx files. Save the sheet as CSV and try again.')
  }
  const body = new Response(data).body
  if (!body) throw new XlsxReadError('The workbook is damaged (an empty part).')
  return await new Response(body.pipeThrough(new DecompressionStream('deflate-raw'))).text()
}

function parseXml(text: string): Document {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0) throw new XlsxReadError('The workbook is damaged (unreadable XML).')
  return doc
}

/** Elements by local name, whatever namespace prefix the writer used. */
function byName(node: Document | Element, local: string): Element[] {
  return Array.from(node.getElementsByTagNameNS('*', local))
}

function columnIndex(ref: string): number {
  const letters = /^[A-Z]+/.exec(ref.toUpperCase())?.[0] ?? ''
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

const BUILTIN_DATE_FORMATS = new Set([14, 15, 16, 17, 22, 27, 30, 36, 45, 46, 47, 50, 57])

/** Excel serial day → YYYY-MM-DD (1900 date system, with its leap-year quirk). */
export function excelSerialToIso(serial: number): string {
  const ms = Math.round((serial - 25569) * 86400000)
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/** Number text without float noise: 0.1+0.2 stored as 0.30000000000000004 reads 0.3. */
function numberText(raw: string): string {
  const n = Number(raw)
  if (!Number.isFinite(n)) return raw
  return String(Number(n.toPrecision(15)))
}

/**
 * The first worksheet as rows of cell text, header row included. Blank cells
 * between filled ones are '' so every row stays aligned by column.
 */
export async function readXlsxRows(buffer: ArrayBuffer): Promise<string[][]> {
  const bytes = new Uint8Array(buffer)
  const entries = zipEntries(bytes)
  const part = async (name: string) => {
    const entry = entries.get(name)
    return entry ? entryText(bytes, entry) : null
  }

  const workbookText = await part('xl/workbook.xml')
  if (!workbookText) throw new XlsxReadError('This file is not an Excel workbook (.xlsx). Save it from Excel as .xlsx, or as CSV.')
  const workbook = parseXml(workbookText)
  const firstSheet = byName(workbook, 'sheet')[0]
  if (!firstSheet) throw new XlsxReadError('The workbook has no worksheets.')
  const relId = firstSheet.getAttribute('r:id')
    ?? Array.from(firstSheet.attributes).find(a => a.localName === 'id')?.value ?? ''

  let sheetPath = 'xl/worksheets/sheet1.xml'
  const relsText = await part('xl/_rels/workbook.xml.rels')
  if (relsText) {
    const rel = byName(parseXml(relsText), 'Relationship').find(r => r.getAttribute('Id') === relId)
    const target = rel?.getAttribute('Target')
    if (target) sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`
  }

  const shared: string[] = []
  const sharedText = await part('xl/sharedStrings.xml')
  if (sharedText) {
    for (const si of byName(parseXml(sharedText), 'si')) {
      shared.push(byName(si, 't').map(t => t.textContent ?? '').join(''))
    }
  }

  const dateStyles = new Set<number>()
  const stylesText = await part('xl/styles.xml')
  if (stylesText) {
    const styles = parseXml(stylesText)
    const customDate = new Set<number>()
    for (const fmt of byName(styles, 'numFmt')) {
      const code = (fmt.getAttribute('formatCode') ?? '').replace(/"[^"]*"|\[[^\]]*\]/g, '').toLowerCase()
      if (/[dy]/.test(code) || /m{1,4}.*[dy]|[dy].*m/.test(code)) customDate.add(Number(fmt.getAttribute('numFmtId')))
    }
    const cellXfs = byName(styles, 'cellXfs')[0]
    if (cellXfs) {
      byName(cellXfs, 'xf').forEach((xf, index) => {
        const id = Number(xf.getAttribute('numFmtId') ?? '0')
        if (BUILTIN_DATE_FORMATS.has(id) || customDate.has(id)) dateStyles.add(index)
      })
    }
  }

  const sheetText = await part(sheetPath)
  if (!sheetText) throw new XlsxReadError('The first worksheet could not be found in the workbook.')
  const rows: string[][] = []
  for (const row of byName(parseXml(sheetText), 'row')) {
    const rowIndex = Number(row.getAttribute('r') ?? rows.length + 1) - 1
    const cells: string[] = []
    let next = 0
    for (const c of byName(row, 'c')) {
      const ref = c.getAttribute('r')
      const col = ref ? columnIndex(ref) : next
      next = col + 1
      const type = c.getAttribute('t') ?? 'n'
      const v = byName(c, 'v')[0]?.textContent ?? ''
      let value: string
      if (type === 's') value = shared[Number(v)] ?? ''
      else if (type === 'inlineStr') value = byName(c, 't').map(t => t.textContent ?? '').join('')
      else if (type === 'b') value = v === '1' ? 'TRUE' : 'FALSE'
      else if (type === 'str' || type === 'e') value = v
      else if (v === '') value = ''
      else if (dateStyles.has(Number(c.getAttribute('s') ?? '-1'))) value = excelSerialToIso(Number(v))
      else value = numberText(v)
      while (cells.length < col) cells.push('')
      cells[col] = value
    }
    while (rows.length < rowIndex) rows.push([])
    rows[rowIndex] = cells
  }
  return rows
}
