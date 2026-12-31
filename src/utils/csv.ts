/** Prefix Excel-sensitive leading characters so exported cells remain plain text. */
const FORMULA_PREFIX = /^[=+\-@\t\r＝＋－＠]/u

export function escapeSpreadsheetFormula(value: unknown): string {
  const text = String(value ?? '')
  return FORMULA_PREFIX.test(text) ? `'${text}` : text
}

export function serializeCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows]
    .map(row => row
      .map(value => `"${escapeSpreadsheetFormula(value).replace(/"/g, '""')}"`)
      .join(','))
    .join('\r\n')
}
