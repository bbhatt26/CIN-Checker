import { describe, expect, it } from 'vitest'
import { escapeSpreadsheetFormula, serializeCsv } from './csv'

describe('CSV spreadsheet formula protection', () => {
  it.each(['=1+1', '+1+1', '-1+1', '@SUM(A1:A2)', '\t=1+1', '\r=1+1', '＝1＋1', '＋1', '－1', '＠SUM(A1:A2)'])('prefixes a leading spreadsheet-sensitive character in %j', value => {
    expect(escapeSpreadsheetFormula(value)).toBe(`'${value}`)
  })

  it('leaves ordinary values unchanged', () => {
    expect(escapeSpreadsheetFormula('L17110MH1973PLC019786')).toBe('L17110MH1973PLC019786')
    expect(escapeSpreadsheetFormula('')).toBe('')
  })

  it('escapes dangerous values before CSV quoting', () => {
    const csv = serializeCsv(['Identifier'], [['=HYPERLINK("https://example.com")']])
    expect(csv).toContain("'=" )
    expect(csv).toBe('\"Identifier\"\r\n\"\'=HYPERLINK(\"\"https://example.com\"\")\"')
  })
})
