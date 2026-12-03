import type { TransformOptions } from './types'

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)
}

/**
 * Flatten a nested object or array into a single-level key/value map.
 * Example: { user: { name: 'Alice', roles: ['admin', 'dev'] } }
 *   => { 'user.name': 'Alice', 'user.roles.0': 'admin', 'user.roles.1': 'dev' }
 */
export function flattenObject(
  input: Record<string, unknown>,
  delimiter = '.'
): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  const recurse = (current: unknown, prefix: string) => {
    if (isPlainObject(current)) {
      const keys = Object.keys(current)
      if (keys.length === 0) {
        if (prefix) result[prefix] = {}
        return
      }
      for (const key of keys) {
        const nextKey = prefix ? `${prefix}${delimiter}${key}` : key
        recurse(current[key], nextKey)
      }
    } else if (Array.isArray(current)) {
      if (current.length === 0) {
        if (prefix) result[prefix] = []
        return
      }
      current.forEach((item, index) => {
        const nextKey = prefix ? `${prefix}${delimiter}${index}` : String(index)
        recurse(item, nextKey)
      })
    } else {
      if (prefix) {
        result[prefix] = current instanceof Date ? current.toISOString() : current
      }
    }
  }

  recurse(input, '')
  return result
}

const isNonNegativeInteger = (segment: string): boolean => /^\d+$/.test(segment)

/**
 * Unflatten a flat key/value object back into nested objects & arrays.
 * Example: { 'user.name': 'Alice', 'user.roles.0': 'admin', 'user.roles.1': 'dev' }
 *   => { user: { name: 'Alice', roles: ['admin', 'dev'] } }
 */
export function unflattenObject(
  input: Record<string, unknown>,
  delimiter = '.'
): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  for (const [flatKey, value] of Object.entries(input)) {
    const parts = flatKey.split(delimiter).filter((p) => p.length > 0)
    if (parts.length === 0) continue

    // Prevent prototype pollution
    if (parts.some((p) => p === '__proto__' || p === 'constructor' || p === 'prototype')) {
      result[flatKey] = value
      continue
    }

    let cursor: Record<string, unknown> | unknown[] = result
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      const isLast = i === parts.length - 1
      const nextPart = parts[i + 1]
      const nextIsArrayIndex = nextPart !== undefined && isNonNegativeInteger(nextPart)

      if (isLast) {
        if (Array.isArray(cursor) && isNonNegativeInteger(part)) {
          cursor[Number(part)] = value
        } else {
          ;(cursor as Record<string, unknown>)[part] = value
        }
      } else {
        const currentVal = Array.isArray(cursor)
          ? cursor[Number(part)]
          : (cursor as Record<string, unknown>)[part]

        if (currentVal === undefined || currentVal === null || typeof currentVal !== 'object') {
          const nextContainer: Record<string, unknown> | unknown[] = nextIsArrayIndex ? [] : {}
          if (Array.isArray(cursor) && isNonNegativeInteger(part)) {
            cursor[Number(part)] = nextContainer
          } else {
            ;(cursor as Record<string, unknown>)[part] = nextContainer
          }
          cursor = nextContainer
        } else {
          cursor = currentVal as Record<string, unknown> | unknown[]
        }
      }
    }
  }

  return result
}

/**
 * Check if any row contains nested plain objects or arrays.
 */
export function hasNestedValues(rows: Record<string, unknown>[]): boolean {
  for (let i = 0; i < Math.min(rows.length, 50); i++) {
    const row = rows[i]
    for (const val of Object.values(row)) {
      if (isPlainObject(val) || Array.isArray(val)) return true
    }
  }
  return false
}

/**
 * Check if any column header looks flattened (contains delimiter).
 */
export function hasFlattenedKeys(columns: string[], delimiter = '.'): boolean {
  return columns.some((col) => col.includes(delimiter))
}

/**
 * Extract ordered unique column names across all rows.
 */
export function extractColumns(rows: Record<string, unknown>[]): string[] {
  const seen = new Set<string>()
  const columns: string[] = []
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key)
        columns.push(key)
      }
    }
  }
  return columns
}

/**
 * Apply nested transformation (keep / flatten / unflatten) to rows.
 */
export function applyTransform(
  rows: Record<string, unknown>[],
  options: TransformOptions
): { rows: Record<string, unknown>[]; columns: string[] } {
  if (options.nestedMode === 'flatten') {
    const flattened = rows.map((row) => flattenObject(row, options.flattenDelimiter))
    return { rows: flattened, columns: extractColumns(flattened) }
  }
  if (options.nestedMode === 'unflatten') {
    const unflattened = rows.map((row) => unflattenObject(row, options.flattenDelimiter))
    return { rows: unflattened, columns: extractColumns(unflattened) }
  }
  return { rows, columns: extractColumns(rows) }
}
