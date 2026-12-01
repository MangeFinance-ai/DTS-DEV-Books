import { dbRpc } from '../../../lib/db'
import { supabase } from '../../../lib/supabase'
import { logSupabaseError } from '../../../lib/supabase-error'
import { describeDbError } from '../ai/services/app-error-codes'
import type {
  DocumentEntityType, DocumentFolderInput, DocumentFolderRecord, DocumentLinkRecord, DocumentRecord,
  DocumentUploadInput, MfinListQuery, MfinPage,
} from './mfin-contracts'

/**
 * Document Vault — the storage half and the metadata half, kept apart on purpose.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️ THE FILE IS STORED FIRST, THEN ITS RECORD IS REGISTERED. IN THAT ORDER.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *   1. The bytes go to the private `mfin-documents` bucket under a path the
 *      browser builds from the organization, the document id and the file name.
 *   2. `fn_mfin_document_register` records the metadata and the object path. It
 *      re-checks the caller's grant on MFIN_DOC_VAULT, the organization and the
 *      password guard, and writes its own audit event.
 *
 *   If step 1 succeeds and step 2 fails, a stored object has no record. The
 *   storage bucket has no DELETE policy for this product, so the browser cannot
 *   clean it up, and the screen says so rather than pretending nothing was
 *   stored. A record is never written first: a record pointing at bytes that
 *   were never stored would be a document the vault claims it has and cannot
 *   return.
 *
 * ⚠️ VALIDATION HERE IS COURTESY. The limits mirror `fn_mfin_document_vault_limits()`
 *    so a user learns about a bad file before uploading it. The bucket's own
 *    file size limit and the register function decide for real.
 *
 * ⚠️ A FAILED READ THROWS. Nothing here resolves to an empty page when the
 *    server could not be asked; "no documents" and "could not load" stay apart.
 */

export const MFIN_DOCUMENT_BUCKET = 'mfin-documents'

/** Mirrors `fn_mfin_document_vault_limits().maxBytes` (25 MB). */
export const MFIN_DOCUMENT_MAX_BYTES = 26_214_400

/** Mirrors `fn_mfin_document_vault_limits().mimeTypes`. */
export const MFIN_DOCUMENT_MIME_TYPES: readonly string[] = Object.freeze([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/heic',
  'image/tiff',
  'text/csv',
  'text/plain',
  'application/xml',
  'text/xml',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

/** How long a signed download link lives. Short on purpose: it is a bearer token. */
export const MFIN_DOCUMENT_LINK_SECONDS = 300

/**
 * What kind of document this is — the choices the upload form offers.
 *
 * ⚠️ A UI CONVENIENCE, NOT A VOCABULARY THE DATABASE ENFORCES. `fn_mfin_document_register`
 *    checks only that the code looks like `^[A-Z][A-Z0-9_]{1,39}$`; there is no document-type
 *    table. A document stored under a code that is not in this list still displays, as the
 *    raw code. Adding a type is therefore a change to this list and nothing else.
 */
export const MFIN_DOCUMENT_TYPES: readonly { code: string; label: string }[] = Object.freeze([
  { code: 'BANK_STATEMENT', label: 'Bank statement' },
  { code: 'INVOICE', label: 'Invoice' },
  { code: 'CREDIT_NOTE', label: 'Credit note' },
  { code: 'RECEIPT', label: 'Receipt / proof of payment' },
  { code: 'PURCHASE_ORDER', label: 'Purchase order' },
  { code: 'CONTRACT', label: 'Contract / agreement' },
  { code: 'TAX_DOCUMENT', label: 'Tax document' },
  { code: 'RECONCILIATION_SUPPORT', label: 'Reconciliation support' },
  { code: 'OTHER', label: 'Other' },
])

const DOCUMENT_TYPE_CODE = /^[A-Z][A-Z0-9_]{1,39}$/

/** The friendly name for a type code, or the raw code when it is not one this form offers. */
export function documentTypeLabel(code: string | null): string {
  if (!code) return '—'
  return MFIN_DOCUMENT_TYPES.find((t) => t.code === code)?.label ?? code
}

/** What a new folder can be filed as. Same caveat as the document types: the database checks only the code's shape. */
export const MFIN_FOLDER_TYPES: readonly { code: string; label: string }[] = Object.freeze([
  { code: 'GENERAL', label: 'General' },
  { code: 'BANKING', label: 'Banking' },
  { code: 'TAX', label: 'Tax' },
  { code: 'AUDIT', label: 'Audit' },
  { code: 'CONTRACTS', label: 'Contracts' },
])

export class MfinDocumentError extends Error {
  readonly code: string | null
  readonly retryable: boolean

  constructor(message: string, code: string | null = null, retryable = false) {
    super(message)
    this.name = 'MfinDocumentError'
    this.code = code
    this.retryable = retryable
  }
}

/** A message for the user when a file cannot be stored, or null when it can. */
export function validateDocumentFile(file: { name: string; size: number; type: string }): string | null {
  if (file.name.trim() === '') return 'The file has no name.'
  if (file.size <= 0) return 'The file is empty.'
  if (file.size > MFIN_DOCUMENT_MAX_BYTES) {
    return `The file is larger than ${MFIN_DOCUMENT_MAX_BYTES / (1024 * 1024)} MB, which is the vault limit.`
  }
  if (!MFIN_DOCUMENT_MIME_TYPES.includes(file.type)) {
    return `Files of type ${file.type || 'unknown'} cannot be stored in the vault.`
  }
  return null
}

/**
 * A storage-safe file name: the last path segment only, ASCII letters, digits,
 * dot, dash, underscore and space. A name from a user's machine is untrusted
 * text — it must not be able to add path segments to the object key.
 */
export function safeFileName(name: string): string {
  const last = name.split(/[\\/]/).pop() ?? ''
  const cleaned = last
    .normalize('NFKC')
    .replace(/[^A-Za-z0-9._ -]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
  return cleaned.slice(0, 120) || 'document'
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * `<org>/<entityType>/<entityId|none>/<documentId>-<fileName>` — the shape the vault's own
 * registration contract expects. With no linked record that is `<org>/none/none/…`.
 *
 * ⚠️ THE REGISTER FUNCTION RE-DERIVES THIS PATH AND REFUSES A MISMATCH, so the entity in the
 *    path and the entity in the payload must be the same pair. A type without an id, or an id
 *    without a type, is refused here rather than after the file has been stored.
 */
export function buildObjectPath(
  organizationId: number,
  documentId: string,
  fileName: string,
  entityType: DocumentEntityType = 'none',
  entityId: string | null = null,
): string {
  if (!Number.isInteger(organizationId) || organizationId <= 0) {
    throw new MfinDocumentError('No organization is selected, so the file cannot be stored.')
  }
  if (!UUID.test(documentId)) throw new MfinDocumentError('The document id is not a valid identifier.')
  if ((entityType === 'none') !== (entityId === null)) {
    throw new MfinDocumentError('Choose the record the document belongs to, or leave it unlinked.')
  }
  if (entityId !== null && !UUID.test(entityId)) throw new MfinDocumentError('The linked record id is not a valid identifier.')
  return `${organizationId}/${entityType}/${entityId ?? 'none'}/${documentId}-${safeFileName(fileName)}`
}

/** Lower-case hex SHA-256 of the bytes. Recorded as the document's checksum. */
export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

// ── Row mapping ──────────────────────────────────────────────────────────────

type Raw = Record<string, unknown>

const num = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}
const str = (value: unknown): string => (value === null || value === undefined ? '' : String(value))
const strOrNull = (value: unknown): string | null => (value === null || value === undefined || value === '' ? null : String(value))
const numOrNull = (value: unknown): number | null => (value === null || value === undefined ? null : num(value))
const asArray = (value: unknown): Raw[] => (Array.isArray(value) ? (value as Raw[]) : [])

export function toDocumentFolder(raw: Raw): DocumentFolderRecord {
  return {
    id: str(raw.id),
    organizationId: num(raw.organizationId),
    parentFolderId: strOrNull(raw.parentFolderId),
    name: str(raw.name),
    folderTypeCode: strOrNull(raw.folderTypeCode),
    fiscalYearId: strOrNull(raw.fiscalYearId),
    quarterNumber: numOrNull(raw.quarterNumber),
    active: raw.active === true,
    documentCount: num(raw.documentCount),
  }
}

export function toDocumentLink(raw: Raw): DocumentLinkRecord {
  return {
    id: str(raw.id),
    documentId: str(raw.documentId),
    relatedRecordType: str(raw.relatedRecordType),
    relatedRecordId: str(raw.relatedRecordId),
    active: raw.active !== false,
  }
}

export function toDocument(raw: Raw): DocumentRecord {
  return {
    id: str(raw.id),
    organizationId: num(raw.organizationId),
    documentFolderId: strOrNull(raw.documentFolderId),
    objectPath: strOrNull(raw.objectPath),
    name: str(raw.name),
    mimeType: strOrNull(raw.mimeType),
    fileSize: numOrNull(raw.fileSize),
    checksum: strOrNull(raw.checksum),
    documentTypeCode: strOrNull(raw.documentTypeCode),
    documentDate: strOrNull(raw.documentDate),
    uploadedBy: strOrNull(raw.uploadedBy),
    uploadedAt: str(raw.uploadedAt),
    active: raw.active === true,
    links: asArray(raw.links).map(toDocumentLink),
  } as DocumentRecord
}

interface RawPage { rows?: unknown[]; total?: unknown; page?: unknown; pageSize?: unknown }

function pageFrom<T>(raw: RawPage | null, map: (row: Raw) => T, query: MfinListQuery): MfinPage<T> {
  const rows = Array.isArray(raw?.rows) ? raw!.rows : []
  return {
    rows: rows.map((r) => map(r as Raw)),
    total: num(raw?.total),
    page: num(raw?.page ?? query.page ?? 1) || 1,
    pageSize: num(raw?.pageSize ?? query.pageSize ?? 20) || 20,
  }
}

// ── Calls ────────────────────────────────────────────────────────────────────

async function call<T>(fn: string, args: Record<string, unknown>, action: string): Promise<T> {
  const { data, error } = await dbRpc(fn, args)
  if (error) {
    logSupabaseError(action, error)
    const described = describeDbError(error)
    throw new MfinDocumentError(described.message, described.code, described.retryable)
  }
  return data as T
}

/** Drops null and undefined keys so the server sees only what was actually given. */
function compact(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== undefined && value !== '') out[key] = value
  }
  return out
}

/**
 * The document gateway, bound to one organization. Every method either returns
 * what the server said or throws; none of them fabricates a result.
 */
export function createMfinDocumentGateway(organizationId: number | null) {
  return {
    async listDocumentFolders(): Promise<MfinPage<DocumentFolderRecord>> {
      const raw = await call<RawPage | null>('fn_mfin_document_folder_list', { p_query: {} }, 'Listing document folders')
      return pageFrom(raw, toDocumentFolder, {})
    },

    async listDocuments(folderId: string | null, query: MfinListQuery): Promise<MfinPage<DocumentRecord>> {
      const args = compact({
        folderId,
        page: query.page,
        pageSize: query.pageSize,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
      })
      const raw = await call<RawPage | null>('fn_mfin_document_list', { p_query: args }, 'Listing documents')
      return pageFrom(raw, toDocument, query)
    },

    /**
     * Stores the file, then registers it. See the file header for why the order
     * is fixed and what a half-finished upload leaves behind.
     */
    async uploadDocument(input: DocumentUploadInput): Promise<{ documentId: string }> {
      if (organizationId === null) throw new MfinDocumentError('No organization is selected, so the file cannot be stored.')
      const problem = validateDocumentFile(input.file)
      if (problem) throw new MfinDocumentError(problem)
      // Checked BEFORE the bytes are stored: a document with no type cannot be registered,
      // and a stored object with no record cannot be cleaned up from the browser.
      const documentTypeCode = (input.documentTypeCode ?? '').trim().toUpperCase()
      if (!DOCUMENT_TYPE_CODE.test(documentTypeCode)) {
        throw new MfinDocumentError('Choose what kind of document this is.')
      }
      const entityType: DocumentEntityType = input.entityType ?? 'none'
      const entityId = entityType === 'none' ? null : (input.entityId ?? null)

      const documentId = crypto.randomUUID()
      const objectPath = buildObjectPath(organizationId, documentId, input.file.name, entityType, entityId)
      const bytes = await input.file.arrayBuffer()
      const checksum = await sha256Hex(bytes)

      const { error: storeError } = await supabase.storage
        .from(MFIN_DOCUMENT_BUCKET)
        .upload(objectPath, bytes, { contentType: input.file.type, upsert: false })
      if (storeError) {
        logSupabaseError('Storing a document', storeError)
        throw new MfinDocumentError(`The file could not be stored: ${storeError.message}`, null, true)
      }

      try {
        await call('fn_mfin_document_register', {
          p_payload: compact({
            documentId,
            objectPath,
            fileName: safeFileName(input.file.name),
            mimeType: input.file.type,
            fileSize: input.file.size,
            checksum,
            folderId: input.folderId,
            documentTypeCode,
            documentDate: input.documentDate,
            entityType,
            entityId,
          }),
        }, 'Registering a document')
      } catch (err) {
        // The bytes are stored and the record is not. The browser cannot delete
        // the stored object (no DELETE policy), so say exactly that.
        const reason = err instanceof Error ? err.message : 'The record could not be saved.'
        throw new MfinDocumentError(
          `The file was stored, but its record was not saved, so it will not appear in the vault. ${reason} `
          + `(Stored object: ${objectPath})`,
          err instanceof MfinDocumentError ? err.code : null,
          false,
        )
      }
      return { documentId }
    },

    /** A top-level folder. The database re-checks CREATE on the vault, the name and any duplicate. */
    async createDocumentFolder(input: DocumentFolderInput): Promise<{ folderId: string }> {
      const name = input.name.trim()
      if (name === '') throw new MfinDocumentError('Give the folder a name.')
      const raw = await call<Raw | null>('fn_mfin_document_folder_create', {
        p_payload: compact({ folderName: name, folderTypeCode: input.folderTypeCode }),
      }, 'Creating a folder')
      const folderId = strOrNull(raw?.folderId)
      if (folderId === null) throw new MfinDocumentError('The folder was not created: the server returned no folder id.')
      return { folderId }
    },

    /** A short-lived signed link. The database and the bucket policy decide whether one is issued. */
    async createDocumentDownloadUrl(objectPath: string): Promise<string> {
      if (objectPath.trim() === '') throw new MfinDocumentError('This record has no stored file.')
      const { data, error } = await supabase.storage
        .from(MFIN_DOCUMENT_BUCKET)
        .createSignedUrl(objectPath, MFIN_DOCUMENT_LINK_SECONDS)
      if (error || !data?.signedUrl) {
        logSupabaseError('Signing a document link', error)
        throw new MfinDocumentError(`The file could not be opened: ${error?.message ?? 'no link was returned'}`, null, true)
      }
      return data.signedUrl
    },
  }
}
