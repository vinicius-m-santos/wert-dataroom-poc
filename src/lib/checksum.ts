function fallbackHash(input: string): string {
  let hashA = 0x811c9dc5
  let hashB = 0x01000193
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index)
    hashA ^= code
    hashA = Math.imul(hashA, 0x01000193)
    hashB = Math.imul(hashB ^ code, 0x85ebca6b)
  }
  const hexA = (hashA >>> 0).toString(16).padStart(8, '0')
  const hexB = (hashB >>> 0).toString(16).padStart(8, '0')
  return `${hexA}${hexB}`.repeat(4).slice(0, 64)
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const bytes = new TextEncoder().encode(input)
      const digest = await crypto.subtle.digest('SHA-256', bytes)
      return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('')
    } catch {
      return fallbackHash(input)
    }
  }
  return fallbackHash(input)
}

export function randomId(prefix: string): string {
  const entropy = Math.random().toString(36).slice(2, 10)
  return `${prefix}-${Date.now().toString(36)}-${entropy}`
}
