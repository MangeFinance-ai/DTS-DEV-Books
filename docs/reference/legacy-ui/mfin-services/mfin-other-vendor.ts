/**
 * The organization's "Other" vendor, for bills from one-time suppliers (20261109110000).
 * Its own module so screens can import these without pulling in (or depending on a test double of) the options loader.
 */
/** The Other vendor's code in mfin.vendor. */
export const OTHER_VENDOR_CODE = 'OTHER'
/** The id the bill form offers before the organization's Other vendor exists; saving creates it. */
export const OTHER_VENDOR_KEY = 'other-vendor:create-on-save'
