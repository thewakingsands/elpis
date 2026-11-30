// Writes dist/signatures.json: every memory signature in the format of a Mojo
// parsing profile's memory component, for consumers that cannot run this package.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = join(import.meta.dirname, '..', 'dist')
const { memoryDisplacementOffset, memoryScanProtection, memorySignatures } =
  await import(pathToFileURL(join(dist, 'index.mjs')).href)

const signatures = Object.fromEntries(
  Object.entries(memorySignatures).map(([name, pattern]) => [
    name,
    {
      pattern,
      protection: memoryScanProtection,
      displacementOffset: memoryDisplacementOffset(name),
    },
  ]),
)
writeFileSync(
  join(dist, 'signatures.json'),
  `${JSON.stringify({ schemaVersion: 1, signatures }, null, 2)}\n`,
)
