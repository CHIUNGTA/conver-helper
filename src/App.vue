<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AppHeader from './components/AppHeader.vue'
import SourcePanel from './components/SourcePanel.vue'
import OutputPanel from './components/OutputPanel.vue'
import {
  SAMPLE_DATASETS,
  applyTransform,
  createDefaultExportOptions,
  createDefaultParseOptions,
  createDefaultTransformOptions,
  detectFormatFromFileName,
  downloadOutput,
  getBaseFileName,
  hasFlattenedKeys,
  hasNestedValues,
  parseExcelBuffer,
  parseTextInput,
  serializeDataset,
  type ConcreteFormat,
  type ExportOptions,
  type ExportOutput,
  type InputFormat,
  type ParseOptions,
  type ParsedDataset,
  type SampleDataset,
  type TargetFormat,
  type TransformOptions,
} from '@/core'

// Theme state
const isDark = ref(true)

function applyTheme(dark: boolean) {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
  try {
    localStorage.setItem('conver-helper-theme', dark ? 'dark' : 'light')
  } catch {
    // ignore storage quota errors
  }
}

onMounted(() => {
  try {
    const saved = localStorage.getItem('conver-helper-theme')
    if (saved === 'light') applyTheme(false)
    else applyTheme(true)
  } catch {
    applyTheme(true)
  }
})

// Source state (initialize with rich nested JSON sample so user immediately sees live conversion)
const initialSample = SAMPLE_DATASETS[0]
const rawText = ref(initialSample.content)
const inputFormat = ref<InputFormat>('auto')
const targetFormat = ref<TargetFormat>('csv')

const uploadedFile = ref<{
  name: string
  size: number
  isBinaryExcel: boolean
  buffer?: ArrayBuffer
} | null>(null)

const parseOptions = ref<ParseOptions>(createDefaultParseOptions())
const transformOptions = ref<TransformOptions>({
  ...createDefaultTransformOptions(),
  nestedMode: 'flatten',
})
const exportOptions = ref<ExportOptions>({
  ...createDefaultExportOptions(),
  fileName: initialSample.fileName,
})

// Toast notification
const toastMessage = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 2400)
}

// Parse + Transform + Serialize pipeline
interface PipelineState {
  dataset: ParsedDataset | null
  transformedRows: Record<string, unknown>[]
  transformedColumns: string[]
  output: ExportOutput | null
  error: string | null
  convertMs: number
}

const pipeline = computed<PipelineState>(() => {
  const t0 = performance.now()
  try {
    let dataset: ParsedDataset
    if (uploadedFile.value?.isBinaryExcel && uploadedFile.value.buffer) {
      dataset = parseExcelBuffer(uploadedFile.value.buffer, parseOptions.value)
    } else if (!rawText.value.trim()) {
      return {
        dataset: null,
        transformedRows: [],
        transformedColumns: [],
        output: null,
        error: null,
        convertMs: 0,
      }
    } else {
      dataset = parseTextInput(rawText.value, inputFormat.value, parseOptions.value)
    }

    const { rows, columns } = applyTransform(dataset.rows, transformOptions.value)
    const output =
      rows.length > 0
        ? serializeDataset(rows, columns, targetFormat.value, exportOptions.value)
        : null

    return {
      dataset,
      transformedRows: rows,
      transformedColumns: columns,
      output,
      error: null,
      convertMs: performance.now() - t0,
    }
  } catch (err) {
    return {
      dataset: null,
      transformedRows: [],
      transformedColumns: [],
      output: null,
      error: err instanceof Error ? err.message : String(err),
      convertMs: performance.now() - t0,
    }
  }
})

const detectedFormat = computed<ConcreteFormat | null>(
  () => pipeline.value.dataset?.detectedFormat ?? null
)

const hasNestedData = computed(() =>
  pipeline.value.dataset ? hasNestedValues(pipeline.value.dataset.rows) : false
)

const hasFlattenedData = computed(() =>
  pipeline.value.dataset
    ? hasFlattenedKeys(pipeline.value.dataset.columns, transformOptions.value.flattenDelimiter)
    : false
)

// Reset unwrapArrayKey if source text changes completely
watch(rawText, () => {
  if (parseOptions.value.unwrapArrayKey) {
    parseOptions.value = { ...parseOptions.value, unwrapArrayKey: undefined }
  }
})

async function handleFileSelected(file: File) {
  const detectedByExt = detectFormatFromFileName(file.name)
  const baseName = getBaseFileName(file.name)
  exportOptions.value = {
    ...exportOptions.value,
    fileName: baseName,
    sql: {
      ...exportOptions.value.sql,
      tableName: baseName.replace(/[^A-Za-z0-9_]/g, '_') || 'my_table',
    },
  }

  if (detectedByExt === 'excel') {
    try {
      const buffer = await file.arrayBuffer()
      uploadedFile.value = {
        name: file.name,
        size: file.size,
        isBinaryExcel: true,
        buffer,
      }
      rawText.value = ''
      inputFormat.value = 'excel'
      parseOptions.value = { ...parseOptions.value, excelSheet: undefined }
      // If user had Excel selected as target, switch to JSON so conversion is immediately useful
      if (targetFormat.value === 'excel') {
        targetFormat.value = 'json'
      }
      showToast(`已載入 Excel 檔案：${file.name}`)
    } catch {
      showToast('讀取 Excel 檔案失敗，請確認檔案未損毀')
    }
    return
  }

  try {
    const text = await file.text()
    uploadedFile.value = {
      name: file.name,
      size: file.size,
      isBinaryExcel: false,
    }
    rawText.value = text
    inputFormat.value = detectedByExt ?? 'auto'
    showToast(`已載入檔案：${file.name}`)
  } catch {
    showToast('讀取文字檔案失敗')
  }
}

function handleLoadSample(sample: SampleDataset) {
  uploadedFile.value = null
  rawText.value = sample.content
  inputFormat.value = 'auto'
  parseOptions.value = createDefaultParseOptions()
  exportOptions.value = {
    ...exportOptions.value,
    fileName: sample.fileName,
    sql: {
      ...exportOptions.value.sql,
      tableName: sample.fileName,
    },
  }

  if (sample.id === 'nested-json') {
    transformOptions.value = { nestedMode: 'flatten', flattenDelimiter: '.' }
    targetFormat.value = 'csv'
  } else if (sample.id === 'flat-csv-unflatten') {
    transformOptions.value = { nestedMode: 'unflatten', flattenDelimiter: '.' }
    targetFormat.value = 'json'
  } else {
    transformOptions.value = { nestedMode: 'keep', flattenDelimiter: '.' }
    if (sample.format === targetFormat.value) {
      targetFormat.value = sample.format === 'json' ? 'csv' : 'json'
    }
  }

  showToast(`已載入範例：${sample.label}`)
}

function handleClear() {
  rawText.value = ''
  uploadedFile.value = null
  inputFormat.value = 'auto'
  parseOptions.value = createDefaultParseOptions()
}

function handleSwitchToText() {
  uploadedFile.value = null
  inputFormat.value = 'auto'
}

async function handleCopy() {
  if (!pipeline.value.output) return
  try {
    await navigator.clipboard.writeText(pipeline.value.output.text)
    showToast('已複製轉換結果至剪貼簿')
  } catch {
    showToast('複製失敗，請手動選取內容複製')
  }
}

function handleDownload() {
  if (!pipeline.value.output) return
  downloadOutput(pipeline.value.output, exportOptions.value.fileName)
  showToast(`已開始下載 ${exportOptions.value.fileName || 'converted'}.${pipeline.value.output.extension}`)
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-100/70 dark:bg-slate-950">
    <AppHeader
      :is-dark="isDark"
      @toggle-theme="applyTheme(!isDark)"
      @load-sample="handleLoadSample"
    />

    <!-- Main Split Workbench -->
    <main class="mx-auto flex w-full max-w-[1680px] flex-1 flex-col p-3 sm:p-5">
      <div class="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        <SourcePanel
          v-model:raw-text="rawText"
          v-model:input-format="inputFormat"
          v-model:parse-options="parseOptions"
          v-model:transform-options="transformOptions"
          :detected-format="detectedFormat"
          :uploaded-file="uploadedFile"
          :sheet-names="pipeline.dataset?.sheetNames ?? []"
          :active-sheet="pipeline.dataset?.activeSheet"
          :wrappable-array-keys="pipeline.dataset?.wrappableArrayKeys ?? []"
          :has-nested-data="hasNestedData"
          :has-flattened-data="hasFlattenedData"
          :row-count="pipeline.transformedRows.length"
          :column-count="pipeline.transformedColumns.length"
          @file-selected="handleFileSelected"
          @clear="handleClear"
          @switch-to-text="handleSwitchToText"
        />

        <OutputPanel
          v-model:target-format="targetFormat"
          v-model:export-options="exportOptions"
          :output="pipeline.output"
          :rows="pipeline.transformedRows"
          :columns="pipeline.transformedColumns"
          :error="pipeline.error"
          :warnings="pipeline.dataset?.warnings ?? []"
          :convert-ms="pipeline.convertMs"
          @copy="handleCopy"
          @download="handleDownload"
        />
      </div>
    </main>

    <!-- Toast Notification -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="toastMessage"
        class="fixed bottom-5 right-5 z-50 rounded-xl border border-slate-700/60 bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-800"
      >
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>
