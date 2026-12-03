import type { ConcreteFormat } from './types'

export function detectFormatFromFileName(fileName: string): ConcreteFormat | null {
  const lower = fileName.toLowerCase().trim()
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.ods')) return 'excel'
  if (lower.endsWith('.json') || lower.endsWith('.jsonl') || lower.endsWith('.ndjson')) return 'json'
  if (lower.endsWith('.csv')) return 'csv'
  if (lower.endsWith('.tsv') || lower.endsWith('.tab')) return 'tsv'
  if (lower.endsWith('.xml')) return 'xml'
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'markdown'
  return null
}

/**
 * Strip extension from a filename for default export naming.
 */
export function getBaseFileName(fileName: string): string {
  const trimmed = fileName.trim()
  const idx = trimmed.lastIndexOf('.')
  if (idx <= 0) return trimmed || 'converted'
  return trimmed.slice(0, idx)
}

/**
 * Detect data format from raw text content using ordered heuristics.
 */
export function detectFormatFromText(rawText: string): ConcreteFormat {
  const text = rawText.replace(/^\uFEFF/, '').trim()
  if (!text) return 'csv'

  // 1. JSON detection (object or array)
  if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
    try {
      JSON.parse(text)
      return 'json'
    } catch {
      // Check if it's NDJSON (multiple JSON objects separated by newlines)
      const firstLine = text.split(/\r?\n/)[0]?.trim()
      if (firstLine && firstLine.startsWith('{') && firstLine.endsWith('}')) {
        try {
          JSON.parse(firstLine)
          return 'json'
        } catch {
          // continue heuristics
        }
      }
    }
  }

  // 2. XML detection
  if (text.startsWith('<?xml') || (/^<[A-Za-z_][\w:.-]*(\s[^>]*)?>/.test(text) && text.endsWith('>'))) {
    return 'xml'
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  // 3. Markdown pipe table detection
  if (lines.length >= 2) {
    const separatorLine = lines[1]
    if (/^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(separatorLine)) {
      return 'markdown'
    }
  }

  // 4. TSV vs CSV detection on first 5 lines
  const sampleLines = lines.slice(0, 5)
  const tabCounts = sampleLines.map((l) => (l.match(/\t/g) || []).length)
  const commaCounts = sampleLines.map((l) => (l.match(/,/g) || []).length)

  const avgTabs = tabCounts.reduce((a, b) => a + b, 0) / sampleLines.length
  const avgCommas = commaCounts.reduce((a, b) => a + b, 0) / sampleLines.length

  if (avgTabs >= 1 && avgTabs >= avgCommas) {
    return 'tsv'
  }

  return 'csv'
}
