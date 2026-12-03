<script setup lang="ts">
import type { ExportOptions, TargetFormat } from '@/core'

const props = defineProps<{
  targetFormat: TargetFormat
  options: ExportOptions
  extension: string
}>()

const emit = defineEmits<{
  (e: 'update:options', value: ExportOptions): void
}>()

function updateFileName(fileName: string) {
  emit('update:options', { ...props.options, fileName })
}

function updateJson<K extends keyof ExportOptions['json']>(
  key: K,
  value: ExportOptions['json'][K]
) {
  emit('update:options', {
    ...props.options,
    json: { ...props.options.json, [key]: value },
  })
}

function updateCsv<K extends keyof ExportOptions['csv']>(
  key: K,
  value: ExportOptions['csv'][K]
) {
  emit('update:options', {
    ...props.options,
    csv: { ...props.options.csv, [key]: value },
  })
}

function updateTsv<K extends keyof ExportOptions['tsv']>(
  key: K,
  value: ExportOptions['tsv'][K]
) {
  emit('update:options', {
    ...props.options,
    tsv: { ...props.options.tsv, [key]: value },
  })
}

function updateExcel<K extends keyof ExportOptions['excel']>(
  key: K,
  value: ExportOptions['excel'][K]
) {
  emit('update:options', {
    ...props.options,
    excel: { ...props.options.excel, [key]: value },
  })
}

function updateXml<K extends keyof ExportOptions['xml']>(
  key: K,
  value: ExportOptions['xml'][K]
) {
  emit('update:options', {
    ...props.options,
    xml: { ...props.options.xml, [key]: value },
  })
}

function updateSql<K extends keyof ExportOptions['sql']>(
  key: K,
  value: ExportOptions['sql'][K]
) {
  emit('update:options', {
    ...props.options,
    sql: { ...props.options.sql, [key]: value },
  })
}

function updateMarkdown<K extends keyof ExportOptions['markdown']>(
  key: K,
  value: ExportOptions['markdown'][K]
) {
  emit('update:options', {
    ...props.options,
    markdown: { ...props.options.markdown, [key]: value },
  })
}
</script>

<template>
  <div
    class="border-b border-slate-200 bg-slate-50/90 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/70"
  >
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2.5">
      <!-- Common: File Name -->
      <label class="flex items-center gap-2">
        <span class="font-medium text-slate-600 dark:text-slate-400">下載檔名</span>
        <div
          class="flex items-center overflow-hidden rounded-md border border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
        >
          <input
            type="text"
            :value="options.fileName"
            placeholder="converted"
            class="w-32 bg-transparent px-2 py-1 font-mono text-xs text-slate-800 outline-none dark:text-slate-100"
            @input="updateFileName(($event.target as HTMLInputElement).value)"
          />
          <span
            class="border-l border-slate-200 bg-slate-100 px-1.5 py-1 font-mono text-[11px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
          >
            .{{ extension }}
          </span>
        </div>
      </label>

      <!-- JSON Options -->
      <template v-if="targetFormat === 'json'">
        <label class="flex items-center gap-2">
          <span class="font-medium text-slate-600 dark:text-slate-400">縮排</span>
          <select
            :value="options.json.indent"
            class="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @change="updateJson('indent', Number(($event.target as HTMLSelectElement).value) as 0 | 2 | 4)"
          >
            <option :value="2">2 空格</option>
            <option :value="4">4 空格</option>
            <option :value="0">壓縮（Minified）</option>
          </select>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.json.singleRowAsObject"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateJson('singleRowAsObject', ($event.target as HTMLInputElement).checked)"
          />
          <span>僅單筆時輸出物件而非陣列</span>
        </label>
      </template>

      <!-- CSV Options -->
      <template v-else-if="targetFormat === 'csv'">
        <label class="flex items-center gap-2">
          <span class="font-medium text-slate-600 dark:text-slate-400">分隔符</span>
          <select
            :value="options.csv.delimiter"
            class="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @change="updateCsv('delimiter', ($event.target as HTMLSelectElement).value)"
          >
            <option value=",">逗號 ( , )</option>
            <option value=";">分號 ( ; )</option>
            <option value="|">直線 ( | )</option>
            <option value="	">Tab ( \t )</option>
          </select>
        </label>
        <label
          class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300"
          title="在檔案開頭加入 UTF-8 BOM 位元組，確保 Microsoft Excel 開啟中文不亂碼"
        >
          <input
            type="checkbox"
            :checked="options.csv.includeBom"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateCsv('includeBom', ($event.target as HTMLInputElement).checked)"
          />
          <span>UTF-8 BOM（防 Excel 中文亂碼）</span>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.csv.includeHeader"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateCsv('includeHeader', ($event.target as HTMLInputElement).checked)"
          />
          <span>包含標題列</span>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.csv.quoteAll"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateCsv('quoteAll', ($event.target as HTMLInputElement).checked)"
          />
          <span>全部加上引號</span>
        </label>
      </template>

      <!-- TSV Options -->
      <template v-else-if="targetFormat === 'tsv'">
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.tsv.includeHeader"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateTsv('includeHeader', ($event.target as HTMLInputElement).checked)"
          />
          <span>包含標題列</span>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.tsv.includeBom"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateTsv('includeBom', ($event.target as HTMLInputElement).checked)"
          />
          <span>加入 UTF-8 BOM</span>
        </label>
      </template>

      <!-- Excel Options -->
      <template v-else-if="targetFormat === 'excel'">
        <label class="flex items-center gap-2">
          <span class="font-medium text-slate-600 dark:text-slate-400">工作表名稱</span>
          <input
            type="text"
            :value="options.excel.sheetName"
            placeholder="Sheet1"
            class="w-28 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @input="updateExcel('sheetName', ($event.target as HTMLInputElement).value)"
          />
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.excel.autoWidth"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateExcel('autoWidth', ($event.target as HTMLInputElement).checked)"
          />
          <span>自動調整欄寬</span>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.excel.freezeHeader"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateExcel('freezeHeader', ($event.target as HTMLInputElement).checked)"
          />
          <span>凍結標題列</span>
        </label>
      </template>

      <!-- XML Options -->
      <template v-else-if="targetFormat === 'xml'">
        <label class="flex items-center gap-1.5">
          <span class="font-medium text-slate-600 dark:text-slate-400">根節點</span>
          <input
            type="text"
            :value="options.xml.rootTag"
            placeholder="records"
            class="w-24 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @input="updateXml('rootTag', ($event.target as HTMLInputElement).value)"
          />
        </label>
        <label class="flex items-center gap-1.5">
          <span class="font-medium text-slate-600 dark:text-slate-400">項目節點</span>
          <input
            type="text"
            :value="options.xml.itemTag"
            placeholder="record"
            class="w-24 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @input="updateXml('itemTag', ($event.target as HTMLInputElement).value)"
          />
        </label>
        <label class="flex items-center gap-1.5">
          <span class="font-medium text-slate-600 dark:text-slate-400">縮排</span>
          <select
            :value="options.xml.indent"
            class="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @change="updateXml('indent', Number(($event.target as HTMLSelectElement).value) as 0 | 2 | 4)"
          >
            <option :value="2">2 空格</option>
            <option :value="4">4 空格</option>
            <option :value="0">壓縮</option>
          </select>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.xml.includeDeclaration"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateXml('includeDeclaration', ($event.target as HTMLInputElement).checked)"
          />
          <span>XML 宣告</span>
        </label>
      </template>

      <!-- SQL INSERT Options -->
      <template v-else-if="targetFormat === 'sql'">
        <label class="flex items-center gap-1.5">
          <span class="font-medium text-slate-600 dark:text-slate-400">資料表名</span>
          <input
            type="text"
            :value="options.sql.tableName"
            placeholder="my_table"
            class="w-28 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @input="updateSql('tableName', ($event.target as HTMLInputElement).value)"
          />
        </label>
        <label class="flex items-center gap-1.5">
          <span class="font-medium text-slate-600 dark:text-slate-400">識別字引號</span>
          <select
            :value="options.sql.quoteStyle"
            class="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @change="updateSql('quoteStyle', ($event.target as HTMLSelectElement).value as ExportOptions['sql']['quoteStyle'])"
          >
            <option value="double">標準雙引號 ("col")</option>
            <option value="backtick">MySQL 反引號 (`col`)</option>
            <option value="none">不加引號 (col)</option>
          </select>
        </label>
        <label class="flex items-center gap-1.5">
          <span class="font-medium text-slate-600 dark:text-slate-400">每批筆數</span>
          <select
            :value="options.sql.batchSize"
            class="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @change="updateSql('batchSize', Number(($event.target as HTMLSelectElement).value))"
          >
            <option :value="1">逐筆 (1)</option>
            <option :value="50">批量 (50)</option>
            <option :value="100">批量 (100)</option>
            <option :value="500">批量 (500)</option>
          </select>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.sql.includeCreateTable"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateSql('includeCreateTable', ($event.target as HTMLInputElement).checked)"
          />
          <span>附帶 CREATE TABLE</span>
        </label>
      </template>

      <!-- Markdown Options -->
      <template v-else-if="targetFormat === 'markdown'">
        <label class="flex items-center gap-1.5">
          <span class="font-medium text-slate-600 dark:text-slate-400">對齊方式</span>
          <select
            :value="options.markdown.align"
            class="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @change="updateMarkdown('align', ($event.target as HTMLSelectElement).value as ExportOptions['markdown']['align'])"
          >
            <option value="left">靠左 (---)</option>
            <option value="center">置中 (:---:)</option>
            <option value="right">靠右 (---:)</option>
          </select>
        </label>
        <label class="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            :checked="options.markdown.prettyPad"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateMarkdown('prettyPad', ($event.target as HTMLInputElement).checked)"
          />
          <span>自動對齊欄寬</span>
        </label>
      </template>
    </div>
  </div>
</template>
