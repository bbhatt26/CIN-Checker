import { describe, expect, it } from 'vitest'
import { checkIdentifier, getBatchInputError, MAX_BATCH_CHARACTERS, processIdentifiers, STATE_CODES } from './decoder'

describe('identifier classification and validation', () => {
  it('keeps LAA-1234 and UAB1234 on the existing LLPIN validation path', () => {
    for (const value of ['LAA-1234', 'UAB1234']) {
      const result = checkIdentifier(value)
      expect(result.kind).toBe('LLP')
      expect(result.status).toBe('valid')
    }
  })

  it('recognises OPC and labels it as One Person Company', () => {
    const result = checkIdentifier('U62011DL2024OPC123456')
    expect(result.status).toBe('valid')
    expect(result.companyType).toBe('One Person Company')
  })

  it('uses the requested state and ROC aliases without dropping existing codes', () => {
    const requestedCodes = ['CT', 'TG', 'UR', 'UT', 'PN', 'TZ', 'LH', 'DC', 'UW', 'MR', 'ME', 'WR']
    for (const code of requestedCodes) expect(STATE_CODES[code]).toBeTruthy()
    expect(STATE_CODES.MH).toBe('Maharashtra')
    expect(STATE_CODES.DL).toBe('Delhi')
  })

  it('accepts a structurally valid CIN with each requested code', () => {
    const codes = ['CT', 'TG', 'UR', 'UT', 'PN', 'TZ', 'LH', 'DC', 'UW', 'MR', 'ME', 'WR']
    for (const code of codes) {
      const result = checkIdentifier(`U12345${code}2024PTC123456`)
      expect(result.status, code).toBe('valid')
      expect(result.kind, code).toBe('Company')
    }
  })

  it('marks a line over 100 characters invalid and displays only the first 100', () => {
    const longLine = `AAA${'1'.repeat(110)}`
    const result = checkIdentifier(longLine)
    expect(result.status).toBe('invalid')
    expect(result.input).toHaveLength(100)
    expect(result.errors.join(' ')).toMatch(/exceeds 100 characters/i)
  })

  it('rejects a whole input over 60,000 characters with a visible batch error', () => {
    const error = getBatchInputError('x'.repeat(MAX_BATCH_CHARACTERS + 1), 1)
    expect(error).toMatch(/over 60,000 characters/i)
  })

  it('keeps the 500 non-empty identifier batch limit', () => {
    expect(getBatchInputError('x', 501)).toMatch(/up to 500 identifiers/i)
    expect(getBatchInputError('x', 500)).toBeNull()
  })

  it('marks a very long input line invalid when processed in a batch', () => {
    const result = processIdentifiers(`${'A'.repeat(101)}\nAAA-1234`)
    expect(result).toHaveLength(2)
    expect(result[0].status).toBe('invalid')
    expect(result[0].input).toHaveLength(100)
    expect(result[1].status).toBe('valid')
  })

  it('labels foreign company type codes as subsidiaries', () => {
    expect(checkIdentifier('U12345MH2024FTC123456').companyType).toBe('Private subsidiary of a foreign company')
    expect(checkIdentifier('U12345MH2024FLC123456').companyType).toBe('Public subsidiary of a foreign company')
  })
})
