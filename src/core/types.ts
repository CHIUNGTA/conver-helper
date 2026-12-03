export type InputFormat = 'auto' | 'json' | 'csv' | 'tsv' | 'excel' | 'xml' | 'markdown'
export type ConcreteFormat = Exclude<InputFormat, 'auto'>
export type TargetFormat = 'json' | 'csv' | 'tsv' | 'excel' | 'xml' | 'sql' | 'markdown'

export type NestedMode = 'keep' | 'flatten' | 'unflatten'

export type SqlQuoteStyle = 'double' | 'backtick' | 'none'
export type MarkdownAlign = 'left' | 'center' | 'right'

export interface ParseOptions {
  /** Parse numeric/boolean literals in CSV/TSV/Markdown */
  dynamicTyping: boolean
  /** Custom delimiter override for CSV (empty = auto-detect) */
  csvDelimiter: string
  /** Whether CSV/TSV first row is header */
  hasHeader: boolean
  /** Selected sheet name when parsing Excel workbooks */
  excelSheet?: string
  /** If JSON root is an object wrapping an array (e.g. { data: [...] }), unwrap that key */
  unwrapArrayKey?: string
}

export interface TransformOptions {
  nestedMode: NestedMode
  flattenDelimiter: '.' | '_'
}

export interface JsonExportOptions {
  indent: 0 | 2 | 4
  singleRowAsObject: boolean
}

export interface CsvExportOptions {
  delimiter: string
  includeBom: boolean
  includeHeader: boolean
  quoteAll: boolean
}

export interface TsvExportOptions {
  includeHeader: boolean
  includeBom: boolean
}

export interface ExcelExportOptions {
  sheetName: string
  autoWidth: boolean
  freezeHeader: boolean
}

export interface XmlExportOptions {
  rootTag: string
  itemTag: string
  indent: 0 | 2 | 4
  includeDeclaration: boolean
}

export interface SqlExportOptions {
  tableName: string
  quoteStyle: SqlQuoteStyle
  batchSize: number
  includeCreateTable: boolean
}

export interface MarkdownExportOptions {
  align: MarkdownAlign
  prettyPad: boolean
}

export interface ExportOptions {
  fileName: string
  json: JsonExportOptions
  csv: CsvExportOptions
  tsv: TsvExportOptions
  excel: ExcelExportOptions
  xml: XmlExportOptions
  sql: SqlExportOptions
  markdown: MarkdownExportOptions
}

export interface ParsedDataset {
  rows: Record<string, unknown>[]
  columns: string[]
  detectedFormat: ConcreteFormat
  /** Available sheet names for Excel files */
  sheetNames?: string[]
  activeSheet?: string
  /** If root JSON object contains an array property that can be unwrapped */
  wrappableArrayKeys?: { key: string; count: number }[]
  warnings: string[]
}

export interface ExportOutput {
  format: TargetFormat
  /** Text representation (for Excel, a human-readable summary / JSON preview) */
  text: string
  /** Binary payload when exporting Excel (.xlsx) */
  binary?: Uint8Array
  mimeType: string
  extension: string
  /** Whether UTF-8 BOM should be prepended on download */
  prependBom?: boolean
  byteSize: number
}

export interface FormatMeta {
  id: TargetFormat
  label: string
  shortLabel: string
  extension: string
  mimeType: string
  isBinary?: boolean
  description: string
}

export const TARGET_FORMATS: FormatMeta[] = [
  {
    id: 'json',
    label: 'JSON',
    shortLabel: 'JSON',
    extension: 'json',
    mimeType: 'application/json;charset=utf-8',
    description: '標準 JSON 陣列或物件，支援格式化與壓縮',
  },
  {
    id: 'csv',
    label: 'CSV',
    shortLabel: 'CSV',
    extension: 'csv',
    mimeType: 'text/csv;charset=utf-8',
    description: '逗號分隔值，支援 UTF-8 BOM 避免 Excel 中文亂碼',
  },
  {
    id: 'excel',
    label: 'Excel (.xlsx)',
    shortLabel: 'Excel',
    extension: 'xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    isBinary: true,
    description: 'Microsoft Excel 活頁簿，支援自動欄寬與凍結標題列',
  },
  {
    id: 'xml',
    label: 'XML',
    shortLabel: 'XML',
    extension: 'xml',
    mimeType: 'application/xml;charset=utf-8',
    description: '可自訂根節點與項目節點標籤的結構化 XML',
  },
  {
    id: 'tsv',
    label: 'TSV',
    shortLabel: 'TSV',
    extension: 'tsv',
    mimeType: 'text/tab-separated-values;charset=utf-8',
    description: 'Tab 分隔格式，可直接複製貼到 Excel 或 Google Sheets',
  },
  {
    id: 'sql',
    label: 'SQL INSERT',
    shortLabel: 'SQL',
    extension: 'sql',
    mimeType: 'application/sql;charset=utf-8',
    description: '產生 SQL INSERT 語句，支援批量插入與自動推斷 CREATE TABLE',
  },
  {
    id: 'markdown',
    label: 'Markdown Table',
    shortLabel: 'Markdown',
    extension: 'md',
    mimeType: 'text/markdown;charset=utf-8',
    description: 'GFM 格式 Markdown 表格，適合文件與 GitHub PR',
  },
]

export function createDefaultParseOptions(): ParseOptions {
  return {
    dynamicTyping: true,
    csvDelimiter: '',
    hasHeader: true,
    excelSheet: undefined,
    unwrapArrayKey: undefined,
  }
}

export function createDefaultTransformOptions(): TransformOptions {
  return {
    nestedMode: 'keep',
    flattenDelimiter: '.',
  }
}

export function createDefaultExportOptions(): ExportOptions {
  return {
    fileName: 'converted',
    json: {
      indent: 2,
      singleRowAsObject: false,
    },
    csv: {
      delimiter: ',',
      includeBom: true,
      includeHeader: true,
      quoteAll: false,
    },
    tsv: {
      includeHeader: true,
      includeBom: false,
    },
    excel: {
      sheetName: 'Sheet1',
      autoWidth: true,
      freezeHeader: true,
    },
    xml: {
      rootTag: 'records',
      itemTag: 'record',
      indent: 2,
      includeDeclaration: true,
    },
    sql: {
      tableName: 'my_table',
      quoteStyle: 'double',
      batchSize: 1,
      includeCreateTable: false,
    },
    markdown: {
      align: 'left',
      prettyPad: true,
    },
  }
}
