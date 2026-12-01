import { dbFrom, dbRpc } from '../../../lib/db'
import { describeDbError } from '../ai/services/app-error-codes'

/**
 * Who an organization's emails come from, per legal entity and per scenario.
 *
 * ⚠️ CONFIGURATION ONLY. Nothing here sends email — no mail provider exists in the backend. The
 *    routing function answers "from whom, to whom" so the screen can show it; a send action
 *    arrives with a provider.
 * ⚠️ Writes take one jsonb `p_payload` and the server rejects unknown keys, so the payload is
 *    built by `buildSenderPayload` and nothing spreads a form into it.
 */

export const EMAIL_SCENARIOS = [
  { code: 'INVOICE', label: 'Invoice delivery' },
  { code: 'PAYMENT_REMINDER', label: 'Payment reminders' },
  { code: 'RECEIPT', label: 'Receipts / payment confirmations' },
  { code: 'STATEMENT', label: 'Statements' },
  { code: 'GENERAL', label: 'General' },
] as const
export type EmailScenario = (typeof EMAIL_SCENARIOS)[number]['code']
export const scenarioLabel = (code: string): string => EMAIL_SCENARIOS.find((s) => s.code === code)?.label ?? code

export interface EmailSender {
  id: string
  legalEntityId: string
  senderEmail: string
  displayName: string
  replyToEmail: string | null
  scenarios: string[]
  isDefault: boolean
  verificationStatus: string
}

type Row = Record<string, unknown>
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v))

export async function listEmailSenders(legalEntityId: string): Promise<EmailSender[]> {
  const { data, error } = await dbFrom('legal_entity_email_sender').select('*')
    .eq('legal_entity_id', legalEntityId).eq('status', 'ACTIVE')
    .order('is_default', { ascending: false }).order('sender_email')
  // ⚠️ A refused read is an error the modal shows, never "no senders".
  if (error) throw new Error(describeDbError(error).message)
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: s(r.id), legalEntityId: s(r.legal_entity_id), senderEmail: s(r.sender_email), displayName: s(r.display_name),
    replyToEmail: s(r.reply_to_email) || null, scenarios: Array.isArray(r.scenarios) ? r.scenarios.map(String) : [],
    isDefault: r.is_default === true, verificationStatus: s(r.verification_status) || 'UNVERIFIED',
  }))
}

export interface SenderForm {
  id?: string
  legalEntityId: string
  senderEmail: string
  displayName: string
  replyToEmail: string
  scenarios: string[]
  isDefault: boolean
}

export function buildSenderPayload(f: SenderForm): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    legalEntityId: f.legalEntityId,
    senderEmail: f.senderEmail.trim(),
    displayName: f.displayName.trim(),
    scenarios: EMAIL_SCENARIOS.map((x) => x.code).filter((c) => f.scenarios.includes(c)),
  }
  if (f.id) payload.id = f.id
  if (f.replyToEmail.trim()) payload.replyToEmail = f.replyToEmail.trim()
  if (f.isDefault) payload.isDefault = true
  return payload
}

async function write(fn: string, payload: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await dbRpc(fn, { p_payload: payload })
  if (error) throw new Error(describeDbError(error).message)
  return data
}

export const saveEmailSender = (f: SenderForm) => write('fn_mfin_save_legal_entity_email_sender', buildSenderPayload(f))
export const deactivateEmailSender = (id: string) => write('fn_mfin_deactivate_legal_entity_email_sender', { id })

export interface EmailRouting {
  from: string | null
  replyTo: string | null
  to: string | null
  cc: string[]
  warnings: string[]
}

const address = (v: unknown, name?: unknown): string | null => {
  if (v && typeof v === 'object') { const o = v as Row; return address(o.email ?? o.address, o.name ?? o.displayName) }
  const email = s(v)
  return email ? (s(name) ? `${s(name)} <${email}>` : email) : null
}

/** The routing function's jsonb, tolerant of `from` as a string, an object, or `fromEmail`/`fromName`. */
export function normalizeRouting(raw: unknown): EmailRouting {
  const r = (raw ?? {}) as Row
  const list = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => address(x)).filter((x): x is string => !!x) : [])
  return {
    from: address(r.from ?? r.fromEmail, r.fromName),
    replyTo: address(r.replyTo ?? r.replyToEmail),
    to: address(r.to ?? r.toEmail) ?? list(r.to)[0] ?? null,
    cc: list(r.cc),
    warnings: Array.isArray(r.warnings) ? r.warnings.map(String) : [],
  }
}

export async function getEmailRouting(scenario: EmailScenario, arInvoiceId: string): Promise<EmailRouting> {
  return normalizeRouting(await write('fn_mfin_email_routing', { scenario, arInvoiceId }))
}
