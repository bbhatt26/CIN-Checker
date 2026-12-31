import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkIdentifier } from './decoder'

describe('README regression examples', () => {
  it('keeps the documented examples aligned with the validator', () => {
    const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8')
    const block = readme.match(/<!-- regression-examples:start -->\s*```json\s*([\s\S]*?)\s*```\s*<!-- regression-examples:end -->/)
    expect(block, 'README regression JSON block should exist').not.toBeNull()
    const examples = JSON.parse(block![1]) as Array<{ identifier: string; valid: boolean; kind: string }>
    expect(examples.length).toBeGreaterThan(0)
    for (const example of examples) {
      const result = checkIdentifier(example.identifier)
      expect(result.status === 'valid', example.identifier).toBe(example.valid)
      expect(result.kind, example.identifier).toBe(example.kind)
    }
  })

  it('documents OPC as One Person Company', () => {
    const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8')
    expect(readme).toMatch(/`OPC`\s*\(One Person Company\)/)
  })
})
