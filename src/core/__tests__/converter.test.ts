import { describe, expect, it } from 'vitest'
import {
  applyTransform,
  createDefaultExportOptions,
  createDefaultParseOptions,
  detectFormatFromFileName,
  detectFormatFromText,
  flattenObject,
  parseExcelBuffer,
  parseTextInput,
  serializeDataset,
  unflattenObject,
} from '../index'

describe('format auto-detection', () => {
  it('detects formats from filenames', () => {
    expect(detectFormatFromFileName('report.xlsx')).toBe('excel')
    expect(detectFormatFromFileName('legacy.xls')).toBe('excel')
    expect(detectFormatFromFileName('data.csv')).toBe('csv')
    expect(detectFormatFromFileName('metrics.tsv')).toBe('tsv')
    expect(detectFormatFromFileName('orders.json')).toBe('json')
    expect(detectFormatFromFileName('books.xml')).toBe('xml')
    expect(detectFormatFromFileName('README.md')).toBe('markdown')
    expect(detectFormatFromFileName('notes.txt')).toBeNull()
  })

  it('detects formats from pasted text', () => {
    expect(detectFormatFromText('[{"id":1,"name":"Alice"}]')).toBe('json')
    expect(detectFormatFromText('<?xml version="1.0"?><root><item><id>1</id></item></root>')).toBe('xml')
    expect(detectFormatFromText('| a | b |\n| --- | --- |\n| 1 | 2 |')).toBe('markdown')
    expect(detectFormatFromText('a\tb\tc\n1\t2\t3')).toBe('tsv')
    expect(detectFormatFromText('a,b,c\n1,2,3')).toBe('csv')
  })
})

describe('flatten and unflatten', () => {
  it('flattens and unflattens nested objects and arrays symmetrically', () => {
    const nested = {
      id: 1,
      user: { name: '王小明', address: { city: '台北市' } },
      tags: ['vip', 'fast'],
    }
    const flat = flattenObject(nested, '.')
    expect(flat).toEqual({
      id: 1,
      'user.name': '王小明',
      'user.address.city': '台北市',
      'tags.0': 'vip',
      'tags.1': 'fast',
    })

    const restored = unflattenObject(flat, '.')
    expect(restored).toEqual(nested)
  })

  it('supports underscore delimiter for flatten/unflatten', () => {
    const flat = flattenObject({ user: { name: 'Alice' } }, '_')
    expect(flat).toEqual({ user_name: 'Alice' })
    expect(unflattenObject(flat, '_')).toEqual({ user: { name: 'Alice' } })
  })
})

describe('parsers and serializers', () => {
  const defaultParse = createDefaultParseOptions()
  const defaultExport = createDefaultExportOptions()

  it('parses NDJSON and converts to CSV with UTF-8 BOM', () => {
    const ndjson = '{"id":1,"name":"王小明"}\n{"id":2,"name":"陳怡君"}'
    const parsed = parseTextInput(ndjson, 'auto', defaultParse)
    expect(parsed.detectedFormat).toBe('json')
    expect(parsed.rows).toHaveLength(2)

    const csvOut = serializeDataset(parsed.rows, parsed.columns, 'csv', defaultExport)
    expect(csvOut.prependBom).toBe(true)
    expect(csvOut.text).toContain('id,name')
    expect(csvOut.text).toContain('1,王小明')
  })

  it('unwraps wrapped JSON array property when configured', () => {
    const wrapped = JSON.stringify({
      status: 'ok',
      data: [
        { id: 1, title: 'A' },
        { id: 2, title: 'B' },
      ],
    })
    const firstPass = parseTextInput(wrapped, 'json', defaultParse)
    expect(firstPass.wrappableArrayKeys).toEqual([{ key: 'data', count: 2 }])

    const unwrapped = parseTextInput(wrapped, 'json', { ...defaultParse, unwrapArrayKey: 'data' })
    expect(unwrapped.rows).toHaveLength(2)
    expect(unwrapped.columns).toEqual(['id', 'title'])
  })

  it('round-trips Excel (.xlsx) binary export and import', () => {
    const rows = [
      { id: 1, name: '張雅婷', salary: 95000, active: true },
      { id: 2, name: '李冠宇', salary: 108000, active: false },
    ]
    const columns = ['id', 'name', 'salary', 'active']

    const excelOut = serializeDataset(rows, columns, 'excel', {
      ...defaultExport,
      excel: { sheetName: '員工清單', autoWidth: true, freezeHeader: true },
    })
    expect(excelOut.binary).toBeInstanceOf(Uint8Array)
    expect(excelOut.binary!.byteLength).toBeGreaterThan(0)

    const buffer = excelOut.binary!.buffer.slice(
      excelOut.binary!.byteOffset,
      excelOut.binary!.byteOffset + excelOut.binary!.byteLength
    ) as ArrayBuffer
    const reParsed = parseExcelBuffer(buffer, defaultParse)
    expect(reParsed.sheetNames).toEqual(['員工清單'])
    expect(reParsed.rows).toEqual(rows)
  })

  it('parses XML and serializes back to valid XML with custom tags', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<catalog>
  <book><id>1</id><title>Clean Code</title></book>
  <book><id>2</id><title>DDIA</title></book>
</catalog>`
    const parsed = parseTextInput(xml, 'auto', defaultParse)
    expect(parsed.detectedFormat).toBe('xml')
    expect(parsed.rows).toHaveLength(2)

    const out = serializeDataset(parsed.rows, parsed.columns, 'xml', {
      ...defaultExport,
      xml: { rootTag: 'library', itemTag: 'item', indent: 2, includeDeclaration: true },
    })
    expect(out.text).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(out.text).toContain('<library>')
    expect(out.text).toContain('<item>')
    expect(out.text).toContain('<title>Clean Code</title>')
  })

  it('generates SQL INSERT with CREATE TABLE, batching, and quote escaping', () => {
    const rows = [
      { id: 1, name: "O'Reilly", price: 49.5, active: true },
      { id: 2, name: 'Pragmatic', price: 39, active: false },
    ]
    const out = serializeDataset(rows, ['id', 'name', 'price', 'active'], 'sql', {
      ...defaultExport,
      sql: {
        tableName: 'books',
        quoteStyle: 'backtick',
        batchSize: 50,
        includeCreateTable: true,
      },
    })
    expect(out.text).toContain('CREATE TABLE `books`')
    expect(out.text).toContain('`id` INTEGER')
    expect(out.text).toContain('`price` DOUBLE PRECISION')
    expect(out.text).toContain('`active` BOOLEAN')
    expect(out.text).toContain("'O''Reilly'")
    expect(out.text).toContain('INSERT INTO `books` (`id`, `name`, `price`, `active`) VALUES')
  })

  it('parses and serializes Markdown tables with pipe escaping', () => {
    const md = `| name | expr |
| --- | --- |
| demo | a \\| b |`
    const parsed = parseTextInput(md, 'auto', defaultParse)
    expect(parsed.detectedFormat).toBe('markdown')
    expect(parsed.rows).toEqual([{ name: 'demo', expr: 'a | b' }])

    const out = serializeDataset(parsed.rows, parsed.columns, 'markdown', {
      ...defaultExport,
      markdown: { align: 'right', prettyPad: true },
    })
    expect(out.text).toContain('a \\| b')
    expect(out.text).toContain('--:')
  })

  it('converts flat CSV into nested JSON via applyTransform(unflatten)', () => {
    const csv = 'id,user.name,tags.0,tags.1\n1,Alice,vue,ts'
    const parsed = parseTextInput(csv, 'csv', defaultParse)
    const transformed = applyTransform(parsed.rows, { nestedMode: 'unflatten', flattenDelimiter: '.' })
    expect(transformed.rows).toEqual([
      { id: 1, user: { name: 'Alice' }, tags: ['vue', 'ts'] },
    ])
  })
})
