import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import {
  type MemorySignatureName,
  memoryDisplacementOffset,
  memoryScanProtection,
  memorySignatures,
} from '../src'

test('the build ships every signature as JSON', () => {
  const file = JSON.parse(
    readFileSync(join(import.meta.dirname, '..', 'dist', 'signatures.json'), 'utf8'),
  )
  const names = Object.keys(memorySignatures) as MemorySignatureName[]
  expect(file).toEqual({
    schemaVersion: 1,
    signatures: Object.fromEntries(
      names.map((name) => [
        name,
        {
          pattern: memorySignatures[name],
          protection: memoryScanProtection,
          displacementOffset: memoryDisplacementOffset(name),
        },
      ]),
    ),
  })
  expect(Object.keys(file.signatures)).toEqual(names)
})
