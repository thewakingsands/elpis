import {
  type MemoryAddresses,
  type MemorySignatureName,
  memoryDisplacementOffset,
  memoryScanProtection,
  memorySignatures,
  optionalMemorySignatures,
} from './signatures'

/** Which sections of the game executable to scan. */
export interface MemoryScanOptions {
  protection?: 'executable' | 'readable' | 'writable'
}

/** The means of reading a process's memory. */
export interface MemorySource {
  /** `length` bytes at `address`; throws unless every byte could be read. */
  read(address: number, length: number): Buffer
  /** Addresses of the matches of `pattern` in the image of the game executable, in ascending order. */
  scan(pattern: string, options?: MemoryScanOptions): Promise<number[]>
}

/**
 * Resolves the signed RIP-relative displacement at the configured operand position.
 * Only the code of the game executable is searched.
 */
export async function resolveSignature(
  source: MemorySource,
  name: MemorySignatureName,
): Promise<number> {
  const pattern = memorySignatures[name]
  const operand = memoryDisplacementOffset(name)
  const matches = await source.scan(pattern, {
    protection: memoryScanProtection,
  })

  const targets = new Set(
    matches.map((match) => {
      const displacement = match + operand
      return displacement + 4 + source.read(displacement, 4).readInt32LE(0)
    }),
  )
  if (targets.size !== 1) {
    const problem = targets.size
      ? `points at ${targets.size} different addresses`
      : 'was not found'
    throw new Error(`memory signature '${name}' ${problem}`)
  }
  return [...targets][0]
}

/**
 * Resolve every signature in the order of {@link memorySignatures}, rejecting at the first required one that fails.
 * The {@link optionalMemorySignatures} that fail are left out.
 */
export async function resolveSignatures(
  source: MemorySource,
): Promise<MemoryAddresses> {
  const addresses = {} as Record<MemorySignatureName, number>
  for (const name of Object.keys(memorySignatures) as MemorySignatureName[]) {
    try {
      addresses[name] = await resolveSignature(source, name)
    } catch (error) {
      if (!optionalMemorySignatures.includes(name)) throw error
    }
  }
  return addresses
}
