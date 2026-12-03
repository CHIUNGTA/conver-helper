import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import { XMLParser } from 'fast-xml-parser'
import { detectFormatFromText } from './detect'
import { extractColumns, isPlainObject } from './flatten'
import type { ConcreteFormat, InputFormat, ParsedDataset, ParseOptions } from './types'

function coerceScalar(value: string, dynamicTyping: boolean): unknown {
  if (!dynamicTyping) return value
  const trimmed = value.trim()
  if (trimmed === '') return ''
  if (trimmed === 'null' || trimmed === 'NULL') return null
  if (trimmed === 'true' || trimmed === 'TRUE') return true
  if (trimmed === 'false' || trimmed === 'FALSE') return false
  // Match clean integer/float without leading zeros like "00123" (e.g. postal codes / IDs)
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed)
    if (Number.isFinite(num) && Math.abs(num) <= Number.MAX_SAFE_INTEGER) {
      return num
    }
  }
  return value
}

function normalizeToRows(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) {
    return data.map((item) => {
      if (isPlainObject(item)) return item
      return { value: item }
    })
  }
  if (isPlainObject(data)) {
    return [data]
  }
  return [{ value: data }]
}

/**
 * Parse JSON or NDJSON (JSON Lines).
 */
export function parseJson(rawText: string, options: ParseOptions): ParsedDataset {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim()
  if (!cleaned) {
    return { rows: [], columns: [], detectedFormat: 'json', warnings: [] }
  }

  let parsed: unknown
  const warnings: string[] = []

  try {
    parsed = JSON.parse(cleaned)
  } catch (err) {
    // Try NDJSON (one JSON object per line)
    const lines = cleaned
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
    if (lines.length > 1) {
      try {
        parsed = lines.map((line) => JSON.parse(line))
        warnings.push('已自動以 NDJSON（每行一筆 JSON）格式解析')
      } catch {
        throw new Error(`JSON 語法錯誤：${err instanceof Error ? err.message : String(err)}`)
      }
    } else {
      throw new Error(`JSON 語法錯誤：${err instanceof Error ? err.message : String(err)}`)
    }
  }

  // Detect wrappable array keys on root object (e.g. { status: "ok", data: [...] })
  let wrappableArrayKeys: { key: string; count: number }[] | undefined
  if (isPlainObject(parsed)) {
    const candidates: { key: string; count: number }[] = []
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v) && v.length > 0) {
        candidates.push({ key: k, count: v.length })
      }
    }
    if (candidates.length > 0) {
      wrappableArrayKeys = candidates
      if (options.unwrapArrayKey && Array.isArray(parsed[options.unwrapArrayKey])) {
        parsed = parsed[options.unwrapArrayKey]
      }
    }
  }

  const rows = normalizeToRows(parsed)
  return {
    rows,
    columns: extractColumns(rows),
    detectedFormat: 'json',
    wrappableArrayKeys,
    warnings,
  }
}

/**
 * Parse CSV or TSV using PapaParse.
 */
export function parseDelimited(
  rawText: string,
  format: 'csv' | 'tsv',
  options: ParseOptions
): ParsedDataset {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim()
  if (!cleaned) {
    return { rows: [], columns: [], detectedFormat: format, warnings: [] }
  }

  const delimiter = format === 'tsv' ? '\t' : options.csvDelimiter || undefined
  const warnings: string[] = []

  if (options.hasHeader) {
    const result = Papa.parse<Record<string, unknown>>(cleaned, {
      header: true,
      delimiter,
      skipEmptyLines: 'greedy',
      dynamicTyping: options.dynamicTyping,
    })

    if (result.errors.length > 0) {
      const serious = result.errors.filter((e) => e.type !== 'FieldMismatch' || e.code !== 'TooFewFields')
      if (serious.length > 0 && result.data.length === 0) {
        throw new Error(`${format.toUpperCase()} 解析錯誤：${serious[0].message}`)
      }
      warnings.push(
        `解析時有 ${result.errors.length} 處格式提示（例如第 ${(result.errors[0].row ?? 0) + 1} 列：${result.errors[0].message}）`
      )
    }

    const rows = result.data
    const columns =
      result.meta.fields && result.meta.fields.length > 0 ? result.meta.fields : extractColumns(rows)
    return { rows, columns, detectedFormat: format, warnings }
  } else {
    const result = Papa.parse<unknown[]>(cleaned, {
      header: false,
      delimiter,
      skipEmptyLines: 'greedy',
      dynamicTyping: options.dynamicTyping,
    })

    const maxCols = result.data.reduce((max, row) => Math.max(max, row.length), 0)
    const columns = Array.from({ length: maxCols }, (_, i) => `col_${i + 1}`)
    const rows = result.data.map((arr) => {
      const obj: Record<string, unknown> = {}
      columns.forEach((col, i) => {
        obj[col] = arr[i] ?? ''
      })
      return obj
    })
    return { rows, columns, detectedFormat: format, warnings }
  }
}

/**
 * Parse XML string and intelligently locate the repeating record array.
 */
export function parseXml(rawText: string, options: ParseOptions): ParsedDataset {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim()
  if (!cleaned) {
    return { rows: [], columns: [], detectedFormat: 'xml', warnings: [] }
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@',
    parseTagValue: options.dynamicTyping,
    parseAttributeValue: options.dynamicTyping,
    trimValues: true,
  })

  let parsed: unknown
  try {
    parsed = parser.parse(cleaned)
  } catch (err) {
    throw new Error(`XML 解析錯誤：${err instanceof Error ? err.message : String(err)}`)
  }

  if (!isPlainObject(parsed)) {
    throw new Error('XML 內容無法解析為結構化物件')
  }

  // Strip XML declaration key (?xml)
  const rootKeys = Object.keys(parsed).filter((k) => !k.startsWith('?'))
  if (rootKeys.length === 0) {
    throw new Error('找不到有效的 XML 根節點')
  }

  let current: unknown = parsed[rootKeys[0]]

  // Unwrap single root -> repeating child node (e.g. <catalog><book>...</book></catalog>)
  if (isPlainObject(current)) {
    const nonAttrKeys = Object.keys(current).filter((k) => !k.startsWith('@'))
    if (nonAttrKeys.length === 1) {
      const inner = current[nonAttrKeys[0]]
      if (Array.isArray(inner) || isPlainObject(inner)) {
        current = inner
      }
    } else {
      // Look for first array property among direct children
      const arrayKey = nonAttrKeys.find((k) => Array.isArray((current as Record<string, unknown>)[k]))
      if (arrayKey) {
        current = current[arrayKey]
      }
    }
  }

  const rows = normalizeToRows(current)
  return {
    rows,
    columns: extractColumns(rows),
    detectedFormat: 'xml',
    warnings: [],
  }
}

/**
 * Split a Markdown pipe-table row respecting escaped pipes (\|).
 */
function splitMarkdownRow(line: string): string[] {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1)
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1)

  const cells: string[] = []
  let current = ''
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
      current += '|'
      i++
    } else if (trimmed[i] === '|') {
      cells.push(current.trim())
      current = ''
    } else {
      current += trimmed[i]
    }
  }
  cells.push(current.trim())
  return cells
}

/**
 * Parse GFM Markdown table.
 */
export function parseMarkdownTable(rawText: string, options: ParseOptions): ParsedDataset {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length < 2) {
    throw new Error('Markdown 表格至少需要標題列與分隔線（例如 | --- | --- |）')
  }

  // Find separator line
  const sepIndex = lines.findIndex((l) => /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(l))
  if (sepIndex < 1) {
    throw new Error('找不到有效的 Markdown 表格分隔線（如 | --- | --- |）')
  }

  const headers = splitMarkdownRow(lines[sepIndex - 1]).map((h, i) => h || `col_${i + 1}`)
  const dataLines = lines.slice(sepIndex + 1).filter((l) => l.includes('|'))

  const rows: Record<string, unknown>[] = dataLines.map((line) => {
    const cells = splitMarkdownRow(line)
    const row: Record<string, unknown> = {}
    headers.forEach((h, idx) => {
      const rawCell = (cells[idx] ?? '').replace(/<br\s*\/?>/gi, '\n')
      row[h] = coerceScalar(rawCell, options.dynamicTyping)
    })
    return row
  })

  return {
    rows,
    columns: headers,
    detectedFormat: 'markdown',
    warnings: [],
  }
}

/**
 * Parse an Excel (.xlsx / .xls / .ods) ArrayBuffer.
 */
export function parseExcelBuffer(buffer: ArrayBuffer, options: ParseOptions): ParsedDataset {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
  const sheetNames = workbook.SheetNames
  if (sheetNames.length === 0) {
    throw new Error('Excel 檔案中沒有任何工作表')
  }

  const activeSheet =
    options.excelSheet && sheetNames.includes(options.excelSheet)
      ? options.excelSheet
      : sheetNames[0]

  const worksheet = workbook.Sheets[activeSheet]
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: '',
    raw: options.dynamicTyping,
  })

  // Normalize Date objects to ISO strings for clean display/export
  const rows = rawRows.map((row) => {
    const clean: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(row)) {
      clean[k] = v instanceof Date ? v.toISOString() : v
    }
    return clean
  })

  return {
    rows,
    columns: extractColumns(rows),
    detectedFormat: 'excel',
    sheetNames,
    activeSheet,
    warnings: [],
  }
}

/**
 * Unified text parser with auto-detection support.
 */
export function parseTextInput(
  rawText: string,
  inputFormat: InputFormat,
  options: ParseOptions
): ParsedDataset {
  const format: ConcreteFormat =
    inputFormat === 'auto' ? detectFormatFromText(rawText) : inputFormat

  switch (format) {
    case 'json':
      return parseJson(rawText, options)
    case 'csv':
      return parseDelimited(rawText, 'csv', options)
    case 'tsv':
      return parseDelimited(rawText, 'tsv', options)
    case 'xml':
      return parseXml(rawText, options)
    case 'markdown':
      return parseMarkdownTable(rawText, options)
    case 'excel':
      throw new Error('Excel 為二進位檔案，請使用「上傳檔案」或拖曳 .xlsx / .xls 檔案')
  }
}
