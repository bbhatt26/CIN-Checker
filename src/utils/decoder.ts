export type EntityKind = 'Company' | 'LLP' | 'Unknown'
export type CheckStatus = 'valid' | 'invalid'

export const MAX_LINE_LENGTH = 100
export const MAX_BATCH_CHARACTERS = 60000
export const MAX_BATCH_LINES = 500

export function getBatchInputError(text: string, nonEmptyLineCount: number): string | null {
  if (text.length > MAX_BATCH_CHARACTERS) return `Your input is over ${MAX_BATCH_CHARACTERS.toLocaleString()} characters. Please split it into smaller batches.`
  if (nonEmptyLineCount > MAX_BATCH_LINES) return `Please check up to ${MAX_BATCH_LINES} identifiers at a time.`
  return null
}

export interface CheckResult {
  id: string
  input: string
  normalized: string
  kind: EntityKind
  status: CheckStatus
  errors: string[]
  warnings: string[]
  listingStatus?: string
  industryCode?: string
  state?: string
  year?: string
  companyType?: string
  registrationNumber?: string
  note: string
}

export const STATE_CODES: Record<string, string> = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar',
  CH: 'Chandigarh', CG: 'Chhattisgarh', CT: 'Chhattisgarh', DN: 'Dadra and Nagar Haveli', DD: 'Daman and Diu', DL: 'Delhi',
  GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh', JK: 'Jammu and Kashmir', JH: 'Jharkhand',
  KA: 'Karnataka', KL: 'Kerala', LD: 'Lakshadweep', MP: 'Madhya Pradesh', MH: 'Maharashtra', MN: 'Manipur',
  ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland', OD: 'Odisha', OR: 'Odisha (legacy code)', PB: 'Punjab',
  PY: 'Puducherry', RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TS: 'Telangana', TG: 'Telangana (legacy / alternate code)', TR: 'Tripura',
  UP: 'Uttar Pradesh', UK: 'Uttarakhand', UA: 'Uttarakhand (legacy code)', UR: 'Uttarakhand (legacy code)', UT: 'Uttarakhand', WB: 'West Bengal', LA: 'Ladakh',
  // ROC office codes used in newer CINs. These map to the state served by the ROC.
  PN: 'Maharashtra (RoC Pune)', TZ: 'Tamil Nadu (RoC Coimbatore)', LH: 'Recognised code; state / ROC mapping not confirmed',
  DC: 'Delhi (RoC Delhi-II)', UW: 'Uttar Pradesh (RoC Uttar Pradesh-II)', MR: 'Maharashtra (RoC Mumbai-II)',
  ME: 'Maharashtra (RoC Nagpur)', WR: 'West Bengal (RoC Kolkata-II)',
}

const COMPANY_TYPES: Record<string, string> = {
  PLC: 'Public Limited Company', PTC: 'Private Limited Company',
  GOI: 'Union Government Company', SGC: 'State Government Company', FLC: 'Public subsidiary of a foreign company',
  FTC: 'Private subsidiary of a foreign company', OPC: 'One Person Company', NPL: 'Section 25 / Non-profit Company (legacy code)',
  ULL: 'Unlimited Liability — Public', ULT: 'Unlimited Liability — Private',
  GAP: 'Guarantee and Association — Public', GAT: 'Guarantee and Association — Private',
}

const currentYear = new Date().getFullYear()

function resultBase(input: string, normalized: string, kind: EntityKind): CheckResult {
  return { id: `${input}-${Math.random().toString(36).slice(2, 8)}`, input, normalized, kind, status: 'invalid', errors: [], warnings: [], note: '' }
}

function validateCIN(input: string, normalized: string): CheckResult {
  const result = resultBase(input, normalized, 'Company')
  if (normalized.length !== 21) result.errors.push(`Incorrect length: expected 21 characters, received ${normalized.length}.`)
  if (normalized.length >= 1 && !/^[LU]$/.test(normalized[0])) result.errors.push('Invalid listing indicator: the first character must be L (listed) or U (unlisted).')
  if (normalized.length >= 6 && !/^\d{5}$/.test(normalized.slice(1, 6))) result.errors.push('Invalid industry code: characters 2–6 must be five digits.')
  if (normalized.length >= 8 && !STATE_CODES[normalized.slice(6, 8)]) result.errors.push(`Unrecognised state / jurisdiction code: “${normalized.slice(6, 8)}”.`)
  if (normalized.length >= 12) {
    const yearText = normalized.slice(8, 12)
    if (!/^\d{4}$/.test(yearText)) result.errors.push('Invalid incorporation year: characters 9–12 must be four digits.')
    else if (Number(yearText) < 1857 || Number(yearText) > currentYear) result.errors.push(`Implausible incorporation year: ${yearText}. Enter a year between 1857 and ${currentYear}.`)
  }
  if (normalized.length >= 15 && !COMPANY_TYPES[normalized.slice(12, 15)]) result.errors.push(`Unrecognised company type code: “${normalized.slice(12, 15)}”.`)
  if (normalized.length >= 21 && !/^\d{6}$/.test(normalized.slice(15, 21))) result.errors.push('Invalid ROC registration number: the final six characters must be digits.')

  if (normalized.length === 21) {
    result.listingStatus = normalized[0] === 'L' ? 'Listed' : 'Unlisted'
    result.industryCode = normalized.slice(1, 6)
    result.state = STATE_CODES[normalized.slice(6, 8)]
    if (normalized.slice(6, 8) === 'LH') result.warnings.push('LH is accepted as a requested jurisdiction code, but its state / ROC mapping could not be confirmed from an authoritative MCA code list.')
    result.year = normalized.slice(8, 12)
    result.companyType = COMPANY_TYPES[normalized.slice(12, 15)]
    result.registrationNumber = normalized.slice(15, 21)
  }
  if (!result.errors.length) {
    result.status = 'valid'
    result.note = 'The identifier matches the supported CIN structure. This is a format check, not confirmation of an active MCA registration.'
  } else {
    result.note = 'One or more format or code checks failed. Review the specific issues below.'
  }
  return result
}

function validateLLPIN(input: string, normalized: string): CheckResult {
  const result = resultBase(input, normalized, 'LLP')
  if (!/^[A-Z]{3}-?\d{4}$/.test(normalized)) {
    if (!/^[A-Z]{3}/.test(normalized)) result.errors.push('Invalid LLPIN prefix: the first three characters must be letters A–Z.')
    else if (!/^([A-Z]{3}-?\d*)$/.test(normalized)) result.errors.push('Invalid LLPIN characters: use three letters, an optional hyphen, then four digits.')
    if (!result.errors.length) result.errors.push(`Incorrect LLPIN format: expected 3 letters, an optional hyphen, and 4 digits (for example AAA-1234); received ${normalized.length} characters.`)
    result.note = 'Check the LLPIN structure and try again.'
  } else {
    result.status = 'valid'
    result.note = 'The identifier matches the supported LLPIN structure. LLPIN characters do not encode listing status, state or incorporation year.'
    result.warnings.push('State and incorporation details are not encoded in the LLPIN. Official LLP master data is required to retrieve them.')
  }
  return result
}

export function checkIdentifier(raw: string): CheckResult {
  const trimmed = raw.trim()
  const displayInput = raw.slice(0, MAX_LINE_LENGTH).trim()
  const normalized = trimmed.toUpperCase().replace(/\s+/g, '')

  if (raw.length > MAX_LINE_LENGTH) {
    const result = resultBase(displayInput, normalized.slice(0, MAX_LINE_LENGTH), 'Unknown')
    result.errors.push(`This line exceeds ${MAX_LINE_LENGTH} characters. Only the first ${MAX_LINE_LENGTH} characters are shown.`)
    result.note = 'Shorten this line to 100 characters or fewer, then check it again.'
    return result
  }

  // Classify an entry as a CIN only when it is exactly 21 characters and
  // begins with L or U followed by a digit (the start of the industry code).
  // Everything else is passed to the existing LLPIN validator so malformed
  // CIN-like values are not accidentally decoded as CINs.
  const isCIN = normalized.length === 21 && /^[LU]\d/.test(normalized)
  if (isCIN) return validateCIN(raw, normalized)

  return validateLLPIN(raw, normalized)
}

export function processIdentifiers(text: string): CheckResult[] {
  const lines = text.split(/\r?\n/).filter(line => line.trim())
  return lines.map(checkIdentifier)
}

export const SAMPLE_INPUT = [
  'L17110MH1973PLC019786',
  'U74999DL2020PTC123456',
  'AAA-1234',
  'INVALID123',
].join('\n')
