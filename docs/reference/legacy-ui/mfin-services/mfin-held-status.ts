/**
 * What "held" means, in one dependency-free place (Sprint 7.5), so a LIST read can say it without pulling in the write paths.
 *
 * ⚠️ HELD EVERYWHERE IN THE UI: `posting_hold` is true AND `status_code` is 'DRAFT'. A held invoice that was voided keeps `posting_hold = true`
 *    but is VOID: it reads as void and is never counted or labelled as held. A posted invoice (any other status) is never held, whatever the
 *    flag says. `isHeld` is the only place this is decided.
 */

/** How a held invoice reads in a list. */
export const HELD_LABEL = 'Draft - not in ledger'

export const isHeld = (statusCode: string | null | undefined, postingHold: boolean | null | undefined): boolean =>
  postingHold === true && statusCode === 'DRAFT'

/**
 * The status word a HELD invoice carries in its render model (print, PDF and the Edit screen's preview). The DRAFT title and watermark follow
 * `invoice.status === 'DRAFT'` (buildInvoiceView), so a held invoice, which the owner sends like any invoice, carries another word and prints
 * as a NORMAL invoice. Only a DRAFT that is not held keeps the draft look. The stored `status_code` is never touched.
 */
export const HELD_RENDER_STATUS = 'HELD'
