import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import { XMLBuilder } from 'fast-xml-parser'
import type {
  CsvExportOptions,
  ExcelExportOptions,
  ExportOptions,
  ExportOutput,
  JsonExportOptions,
  MarkdownExportOptions,
  SqlExportOptions,
  TargetFormat,
  TsvExportOptions,
  XmlExportOptions,
} from './types'
import { isPlainObject } from './flatten'

const textEncoder = new TextEncoder()

function getByteSize(str: string, withBom = false): number {
  return textEncoder.encode(str).byteLength + (withBom ? 3 : 0)
}

/**
 * Convert arbitrary cell value to a flat scalar suitable for CSV/TSV/Excel/Markdown.
 */
function toCellValue(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value
  }
  if (value instanceof Date) return value.toISOString()
  return JSON.stringify(value)
}

function toFlatRow(row: Record<string, unknown>, columns: string[]): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {}
  for (const col of columns) {
    out[col] = toCellValue(row[col])
  }
  return out
}

export function serializeJson(
  rows: Record<string, unknown>[],
  options: JsonExportOptions
): ExportOutput {
  const payload = options.singleRowAsObject && rows.length === 1 ? rows[0] : rows
  const text = JSON.stringify(payload, null, options.indent === 0 ? undefined : options.indent)
  return {
    format: 'json',
    text,
    mimeType: 'application/json;charset=utf-8',
    extension: 'json',
    byteSize: getByteSize(text),
  }
}

export function serializeCsv(
  rows: Record<string, unknown>[],
  columns: string[],
  options: CsvExportOptions
): ExportOutput {
  const flatRows = rows.map((row) => toFlatRow(row, columns))
  const text = Papa.unparse(
    {
      fields: columns,
      data: flatRows.map((r) => columns.map((c) => r[c])),
    },
    {
      delimiter: options.delimiter || ',',
      header: options.includeHeader,
      quotes: options.quoteAll,
      newline: '\r\n',
    }
  )

  return {
    format: 'csv',
    text,
    mimeType: 'text/csv;charset=utf-8',
    extension: 'csv',
    prependBom: options.includeBom,
    byteSize: getByteSize(text, options.includeBom),
  }
}

export function serializeTsv(
  rows: Record<string, unknown>[],
  columns: string[],
  options: TsvExportOptions
): ExportOutput {
  const flatRows = rows.map((row) => toFlatRow(row, columns))
  const text = Papa.unparse(
    {
      fields: columns,
      data: flatRows.map((r) => columns.map((c) => r[c])),
    },
    {
      delimiter: '\t',
      header: options.includeHeader,
      quotes: false,
      newline: '\n',
    }
  )

  return {
    format: 'tsv',
    text,
    mimeType: 'text/tab-separated-values;charset=utf-8',
    extension: 'tsv',
    prependBom: options.includeBom,
    byteSize: getByteSize(text, options.includeBom),
  }
}

/**
 * Compute display character width (CJK full-width chars count as 2).
 */
function displayWidth(str: string): number {
  let width = 0
  for (const ch of str) {
    const code = ch.codePointAt(0) ?? 0
    width += code > 0x2e7f ? 2 : 1
  }
  return width
}

export function serializeExcel(
  rows: Record<string, unknown>[],
  columns: string[],
  options: ExcelExportOptions
): ExportOutput {
  const flatRows = rows.map((row) => toFlatRow(row, columns))
  const worksheet = XLSX.utils.json_to_sheet(flatRows, { header: columns })

  if (options.autoWidth && columns.length > 0) {
    worksheet['!cols'] = columns.map((col) => {
      let maxLen = displayWidth(col)
      const sampleCount = Math.min(flatRows.length, 500)
      for (let i = 0; i < sampleCount; i++) {
        const cellStr = String(flatRows[i][col] ?? '')
        const firstLine = cellStr.split(/\r?\n/)[0] ?? ''
        maxLen = Math.max(maxLen, displayWidth(firstLine))
      }
      return { wch: Math.min(Math.max(maxLen + 3, 10), 60) }
    })
  }

  if (options.freezeHeader) {
    // SheetJS view freeze top row
    ;(worksheet as unknown as Record<string, unknown>)['!views'] = [{ state: 'frozen', ySplit: 1 }]
  }

  const workbook = XLSX.utils.book_new()
  const safeSheetName = (options.sheetName.trim() || 'Sheet1').replace(/[\\/?*[\]:]/g, '_').slice(0, 31)
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName)

  const arrayBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  const binary = new Uint8Array(arrayBuffer)

  // Provide a concise text preview summary for Code mode
  const summaryLines = [
    `// Excel (.xlsx) 檔案已準備完成，點擊右上角「下載 .xlsx」即可取得活頁簿`,
    `// 工作表名稱：${safeSheetName}`,
    `// 資料筆數：${rows.length} 筆｜欄位數：${columns.length} 欄｜檔案大小：${(binary.byteLength / 1024).toFixed(1)} KB`,
    `// 建議切換至「表格預覽」分頁直接檢視工作表內容`,
    '',
    JSON.stringify(flatRows.slice(0, 5), null, 2),
    rows.length > 5 ? `\n// ... 尚有 ${rows.length - 5} 筆資料未列出` : '',
  ]

  return {
    format: 'excel',
    text: summaryLines.join('\n'),
    binary,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    extension: 'xlsx',
    byteSize: binary.byteLength,
  }
}

function sanitizeXmlTag(name: string, fallback = 'field'): string {
  const trimmed = name.trim()
  if (!trimmed) return fallback
  let safe = trimmed.replace(/[^A-Za-z0-9_\-.]/g, '_')
  if (/^[^A-Za-z_]/.test(safe)) {
    safe = `_${safe}`
  }
  return safe
}

function sanitizeXmlNode(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((v) => sanitizeXmlNode(v))
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('@')) {
        out[k] = v
      } else {
        out[sanitizeXmlTag(k)] = sanitizeXmlNode(v)
      }
    }
    return out
  }
  if (value === null || value === undefined) return ''
  return value
}

export function serializeXml(
  rows: Record<string, unknown>[],
  options: XmlExportOptions
): ExportOutput {
  const rootTag = sanitizeXmlTag(options.rootTag, 'records')
  const itemTag = sanitizeXmlTag(options.itemTag, 'record')

  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: '@',
    format: options.indent > 0,
    indentBy: ' '.repeat(options.indent),
    suppressEmptyNode: false,
  })

  const sanitizedRows = rows.map((row) => sanitizeXmlNode(row))
  const body = builder.build({
    [rootTag]: {
      [itemTag]: sanitizedRows,
    },
  })

  const declaration = options.includeDeclaration ? '<?xml version="1.0" encoding="UTF-8"?>\n' : ''
  const text = `${declaration}${body.trim()}`

  return {
    format: 'xml',
    text,
    mimeType: 'application/xml;charset=utf-8',
    extension: 'xml',
    byteSize: getByteSize(text),
  }
}

function quoteSqlIdentifier(name: string, style: SqlExportOptions['quoteStyle']): string {
  if (style === 'double') return `"${name.replace(/"/g, '""')}"`
  if (style === 'backtick') return `\`${name.replace(/`/g, '``')}\``
  return name.replace(/[^A-Za-z0-9_]/g, '_')
}

function formatSqlValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'NULL'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL'
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE'
  const str = typeof value === 'string' ? value : JSON.stringify(value)
  return `'${str.replace(/'/g, "''")}'`
}

function inferSqlType(rows: Record<string, unknown>[], col: string): string {
  let hasInt = false
  let hasFloat = false
  let hasBool = false
  let hasText = false

  const sample = Math.min(rows.length, 300)
  for (let i = 0; i < sample; i++) {
    const val = rows[i][col]
    if (val === null || val === undefined || val === '') continue
    if (typeof val === 'boolean') {
      hasBool = true
    } else if (typeof val === 'number') {
      if (Number.isInteger(val)) hasInt = true
      else hasFloat = true
    } else {
      hasText = true
      break
    }
  }

  if (hasText) return 'TEXT'
  if (hasBool && !hasInt && !hasFloat) return 'BOOLEAN'
  if (hasFloat) return 'DOUBLE PRECISION'
  if (hasInt) return 'INTEGER'
  return 'TEXT'
}

export function serializeSql(
  rows: Record<string, unknown>[],
  columns: string[],
  options: SqlExportOptions
): ExportOutput {
  const tableName = quoteSqlIdentifier(options.tableName.trim() || 'my_table', options.quoteStyle)
  const quotedCols = columns.map((c) => quoteSqlIdentifier(c, options.quoteStyle))
  const statements: string[] = []

  if (options.includeCreateTable && columns.length > 0) {
    const colDefs = columns.map((col, idx) => `  ${quotedCols[idx]} ${inferSqlType(rows, col)}`)
    statements.push(`CREATE TABLE ${tableName} (\n${colDefs.join(',\n')}\n);`)
  }

  const batchSize = Math.max(1, Math.floor(options.batchSize || 1))
  if (rows.length > 0 && columns.length > 0) {
    for (let i = 0; i < rows.length; i += batchSize) {
      const chunk = rows.slice(i, i + batchSize)
      const valueTuples = chunk.map((row) => {
        const vals = columns.map((col) => formatSqlValue(row[col]))
        return `(${vals.join(', ')})`
      })
      if (batchSize === 1) {
        statements.push(`INSERT INTO ${tableName} (${quotedCols.join(', ')}) VALUES ${valueTuples[0]};`)
      } else {
        statements.push(
          `INSERT INTO ${tableName} (${quotedCols.join(', ')}) VALUES\n  ${valueTuples.join(',\n  ')};`
        )
      }
    }
  }

  const text = statements.join('\n\n')
  return {
    format: 'sql',
    text,
    mimeType: 'application/sql;charset=utf-8',
    extension: 'sql',
    byteSize: getByteSize(text),
  }
}

function escapeMarkdownCell(value: unknown): string {
  const str = String(toCellValue(value))
  return str.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')
}

export function serializeMarkdown(
  rows: Record<string, unknown>[],
  columns: string[],
  options: MarkdownExportOptions
): ExportOutput {
  if (columns.length === 0) {
    return {
      format: 'markdown',
      text: '',
      mimeType: 'text/markdown;charset=utf-8',
      extension: 'md',
      byteSize: 0,
    }
  }

  const headerCells = columns.map((c) => escapeMarkdownCell(c))
  const bodyMatrix = rows.map((row) => columns.map((col) => escapeMarkdownCell(row[col])))

  const colWidths = columns.map((_, colIdx) => {
    if (!options.prettyPad) return 3
    let maxW = Math.max(3, displayWidth(headerCells[colIdx]))
    for (const r of bodyMatrix) {
      maxW = Math.max(maxW, displayWidth(r[colIdx]))
    }
    return Math.min(maxW, 60)
  })

  const padCell = (text: string, width: number): string => {
    if (!options.prettyPad) return text
    const diff = width - displayWidth(text)
    if (diff <= 0) return text
    if (options.align === 'right') return ' '.repeat(diff) + text
    if (options.align === 'center') {
      const left = Math.floor(diff / 2)
      return ' '.repeat(left) + text + ' '.repeat(diff - left)
    }
    return text + ' '.repeat(diff)
  }

  const sepCell = (width: number): string => {
    const dashes = '-'.repeat(Math.max(3, width))
    if (options.align === 'center') return `:${'-'.repeat(Math.max(1, width - 2))}:`
    if (options.align === 'right') return `${'-'.repeat(Math.max(2, width - 1))}:`
    return dashes
  }

  const lines: string[] = [
    `| ${headerCells.map((c, i) => padCell(c, colWidths[i])).join(' | ')} |`,
    `| ${colWidths.map((w) => sepCell(w)).join(' | ')} |`,
    ...bodyMatrix.map((r) => `| ${r.map((c, i) => padCell(c, colWidths[i])).join(' | ')} |`),
  ]

  const text = lines.join('\n')
  return {
    format: 'markdown',
    text,
    mimeType: 'text/markdown;charset=utf-8',
    extension: 'md',
    byteSize: getByteSize(text),
  }
}

export function serializeDataset(
  rows: Record<string, unknown>[],
  columns: string[],
  targetFormat: TargetFormat,
  options: ExportOptions
): ExportOutput {
  switch (targetFormat) {
    case 'json':
      return serializeJson(rows, options.json)
    case 'csv':
      return serializeCsv(rows, columns, options.csv)
    case 'tsv':
      return serializeTsv(rows, columns, options.tsv)
    case 'excel':
      return serializeExcel(rows, columns, options.excel)
    case 'xml':
      return serializeXml(rows, options.xml)
    case 'sql':
      return serializeSql(rows, columns, options.sql)
    case 'markdown':
      return serializeMarkdown(rows, columns, options.markdown)
  }
}

/**
 * Trigger browser file download for an ExportOutput.
 */
export function downloadOutput(output: ExportOutput, baseFileName: string): void {
  const safeBase = (baseFileName.trim() || 'converted').replace(/[\\/:*?"<>|]/g, '_')
  const fullName = safeBase.toLowerCase().endsWith(`.${output.extension}`)
    ? safeBase
    : `${safeBase}.${output.extension}`

  let blob: Blob
  if (output.binary) {
    const buffer = output.binary.buffer.slice(
      output.binary.byteOffset,
      output.binary.byteOffset + output.binary.byteLength
    ) as ArrayBuffer
    blob = new Blob([buffer], { type: output.mimeType })
  } else {
    const parts: BlobPart[] = output.prependBom ? ['\uFEFF', output.text] : [output.text]
    blob = new Blob(parts, { type: output.mimeType })
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fullName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
