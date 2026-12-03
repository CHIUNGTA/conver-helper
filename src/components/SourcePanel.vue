<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  FileSpreadsheet,
  FileText,
  Layers,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-vue-next'
import type {
  ConcreteFormat,
  InputFormat,
  NestedMode,
  ParseOptions,
  TransformOptions,
} from '@/core'

const props = defineProps<{
  rawText: string
  inputFormat: InputFormat
  detectedFormat: ConcreteFormat | null
  uploadedFile: { name: string; size: number; isBinaryExcel: boolean } | null
  sheetNames: string[]
  activeSheet: string | undefined
  wrappableArrayKeys: { key: string; count: number }[]
  parseOptions: ParseOptions
  transformOptions: TransformOptions
  hasNestedData: boolean
  hasFlattenedData: boolean
  rowCount: number
  columnCount: number
}>()

const emit = defineEmits<{
  (e: 'update:rawText', value: string): void
  (e: 'update:inputFormat', value: InputFormat): void
  (e: 'update:parseOptions', value: ParseOptions): void
  (e: 'update:transformOptions', value: TransformOptions): void
  (e: 'file-selected', file: File): void
  (e: 'clear'): void
  (e: 'switch-to-text'): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
let dragCounter = 0

const formatLabels: Record<ConcreteFormat, string> = {
  json: 'JSON',
  csv: 'CSV',
  tsv: 'TSV',
  excel: 'Excel',
  xml: 'XML',
  markdown: 'Markdown',
}

const lineCount = computed(() => {
  if (!props.rawText) return 0
  return props.rawText.split(/\r?\n/).length
})

const charCount = computed(() => props.rawText.length)

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function triggerFilePicker() {
  fileInputRef.value?.click()
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    emit('file-selected', file)
    input.value = ''
  }
}

function onDragEnter(e: DragEvent) {
  e.preventDefault()
  dragCounter++
  isDragging.value = true
}

function onDragOver(e: DragEvent) {
  e.preventDefault()
}

function onDragLeave(e: DragEvent) {
  e.preventDefault()
  dragCounter = Math.max(0, dragCounter - 1)
  if (dragCounter === 0) {
    isDragging.value = false
  }
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  dragCounter = 0
  isDragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) {
    emit('file-selected', file)
  }
}

function onTextareaKeydown(e: KeyboardEvent) {
  if (e.key === 'Tab') {
    e.preventDefault()
    const target = e.target as HTMLTextAreaElement
    const start = target.selectionStart
    const end = target.selectionEnd
    const value = props.rawText
    const next = value.substring(0, start) + '\t' + value.substring(end)
    emit('update:rawText', next)
    requestAnimationFrame(() => {
      target.selectionStart = target.selectionEnd = start + 1
    })
  }
}

function updateParse<K extends keyof ParseOptions>(key: K, value: ParseOptions[K]) {
  emit('update:parseOptions', { ...props.parseOptions, [key]: value })
}

function setNestedMode(mode: NestedMode) {
  emit('update:transformOptions', { ...props.transformOptions, nestedMode: mode })
}

function setFlattenDelimiter(delimiter: '.' | '_') {
  emit('update:transformOptions', { ...props.transformOptions, flattenDelimiter: delimiter })
}
</script>

<template>
  <section
    class="relative flex h-full min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    @dragenter="onDragEnter"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <!-- Hidden File Input -->
    <input
      ref="fileInputRef"
      type="file"
      class="hidden"
      accept=".xlsx,.xls,.ods,.csv,.tsv,.tab,.json,.jsonl,.ndjson,.xml,.md,.markdown,.txt"
      @change="onFileChange"
    />

    <!-- Full-pane Drag Overlay -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isDragging"
        class="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/90 backdrop-blur-sm dark:bg-indigo-950/85"
      >
        <div
          class="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-lg"
        >
          <Upload class="h-7 w-7" />
        </div>
        <div class="text-center">
          <p class="text-sm font-semibold text-indigo-900 dark:text-indigo-100">
            放開滑鼠即可匯入檔案
          </p>
          <p class="mt-0.5 text-xs text-indigo-700/80 dark:text-indigo-300/80">
            支援 .xlsx / .xls / .csv / .tsv / .json / .xml / .md
          </p>
        </div>
      </div>
    </Transition>

    <!-- Header Bar -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800"
    >
      <div class="flex items-center gap-2">
        <span class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          來源資料
        </span>
        <select
          :value="inputFormat"
          class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          @change="emit('update:inputFormat', ($event.target as HTMLSelectElement).value as InputFormat)"
        >
          <option value="auto">自動偵測 (Auto)</option>
          <option value="json">JSON / NDJSON</option>
          <option value="csv">CSV</option>
          <option value="tsv">TSV (Tab)</option>
          <option value="excel">Excel (.xlsx / .xls)</option>
          <option value="xml">XML</option>
          <option value="markdown">Markdown Table</option>
        </select>

        <span
          v-if="inputFormat === 'auto' && detectedFormat"
          class="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300"
        >
          <Sparkles class="h-3 w-3" />
          偵測為 {{ formatLabels[detectedFormat] }}
        </span>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
          @click="triggerFilePicker"
        >
          <Upload class="h-3.5 w-3.5" />
          <span>上傳檔案</span>
        </button>

        <button
          v-if="rawText || uploadedFile"
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
          title="清空來源資料"
          @click="emit('clear')"
        >
          <Trash2 class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">清空</span>
        </button>
      </div>
    </div>

    <!-- Parse & Nested Transform Controls -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-2 text-xs dark:border-slate-800/80 dark:bg-slate-900/50"
    >
      <!-- Nested JSON Flatten / Unflatten Switch -->
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
          <Layers class="h-3.5 w-3.5" />
          巢狀處理
        </span>
        <div
          class="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            class="rounded-md px-2 py-0.5 text-[11px] font-medium transition"
            :class="
              transformOptions.nestedMode === 'keep'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            "
            @click="setNestedMode('keep')"
          >
            保持原樣
          </button>
          <button
            type="button"
            class="relative rounded-md px-2 py-0.5 text-[11px] font-medium transition"
            :class="
              transformOptions.nestedMode === 'flatten'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            "
            title="將巢狀物件攤平為 user.address.city 欄位，適合輸出 CSV / Excel"
            @click="setNestedMode('flatten')"
          >
            扁平化 Flatten
            <span
              v-if="hasNestedData && transformOptions.nestedMode !== 'flatten'"
              class="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle"
              title="偵測到巢狀物件，建議啟用扁平化"
            />
          </button>
          <button
            type="button"
            class="relative rounded-md px-2 py-0.5 text-[11px] font-medium transition"
            :class="
              transformOptions.nestedMode === 'unflatten'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            "
            title="將點分隔欄位（如 user.name）還原為階層式巢狀 JSON"
            @click="setNestedMode('unflatten')"
          >
            還原巢狀 Unflatten
            <span
              v-if="hasFlattenedData && transformOptions.nestedMode !== 'unflatten'"
              class="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 align-middle"
              title="偵測到點分隔欄位，可還原為巢狀 JSON"
            />
          </button>
        </div>

        <select
          v-if="transformOptions.nestedMode !== 'keep'"
          :value="transformOptions.flattenDelimiter"
          class="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          title="扁平化路徑分隔符號"
          @change="setFlattenDelimiter(($event.target as HTMLSelectElement).value as '.' | '_')"
        >
          <option value=".">分隔符 .</option>
          <option value="_">分隔符 _</option>
        </select>
      </div>

      <!-- Parse Options -->
      <div class="flex flex-wrap items-center gap-3">
        <label
          class="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"
          title="自動將數字與 true/false 字串轉換為實際型別"
        >
          <input
            type="checkbox"
            :checked="parseOptions.dynamicTyping"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateParse('dynamicTyping', ($event.target as HTMLInputElement).checked)"
          />
          <span>自動推斷型別</span>
        </label>

        <label
          v-if="detectedFormat === 'csv' || detectedFormat === 'tsv'"
          class="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"
        >
          <input
            type="checkbox"
            :checked="parseOptions.hasHeader"
            class="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            @change="updateParse('hasHeader', ($event.target as HTMLInputElement).checked)"
          />
          <span>首列為標題</span>
        </label>
      </div>
    </div>

    <!-- JSON Wrappable Array Hint Banner -->
    <div
      v-if="wrappableArrayKeys.length > 0"
      class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-200"
    >
      <span>偵測到 JSON 物件內含陣列欄位，要展開為資料列嗎？</span>
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          class="rounded-md px-2 py-0.5 text-[11px] font-medium transition"
          :class="
            !parseOptions.unwrapArrayKey
              ? 'bg-amber-600 text-white'
              : 'bg-white/70 text-amber-900 hover:bg-white dark:bg-slate-800 dark:text-amber-200'
          "
          @click="updateParse('unwrapArrayKey', undefined)"
        >
          保持外層物件
        </button>
        <button
          v-for="item in wrappableArrayKeys"
          :key="item.key"
          type="button"
          class="rounded-md px-2 py-0.5 font-mono text-[11px] font-medium transition"
          :class="
            parseOptions.unwrapArrayKey === item.key
              ? 'bg-amber-600 text-white'
              : 'bg-white/70 text-amber-900 hover:bg-white dark:bg-slate-800 dark:text-amber-200'
          "
          @click="updateParse('unwrapArrayKey', item.key)"
        >
          展開 {{ item.key }} ({{ item.count }} 筆)
        </button>
      </div>
    </div>

    <!-- Uploaded Text File Pill -->
    <div
      v-if="uploadedFile && !uploadedFile.isBinaryExcel"
      class="flex items-center justify-between border-b border-slate-200 bg-indigo-50/50 px-4 py-1.5 text-xs dark:border-slate-800 dark:bg-indigo-500/10"
    >
      <div class="flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
        <FileText class="h-3.5 w-3.5" />
        <span class="font-mono font-medium">{{ uploadedFile.name }}</span>
        <span class="text-indigo-600/70 dark:text-indigo-300/70">
          ({{ formatFileSize(uploadedFile.size) }})
        </span>
      </div>
      <span class="text-[11px] text-slate-500 dark:text-slate-400">
        可直接於下方編輯內容
      </span>
    </div>

    <!-- Body: Binary Excel File Mode OR Text Editor -->
    <div v-if="uploadedFile?.isBinaryExcel" class="flex flex-1 flex-col items-center justify-center p-6">
      <div
        class="w-full max-w-md rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center dark:bg-emerald-500/10"
      >
        <div
          class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        >
          <FileSpreadsheet class="h-7 w-7" />
        </div>
        <h3 class="mt-3 font-mono text-sm font-semibold text-slate-900 dark:text-white">
          {{ uploadedFile.name }}
        </h3>
        <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {{ formatFileSize(uploadedFile.size) }} ・ 共 {{ rowCount }} 筆資料・{{ columnCount }} 個欄位
        </p>

        <!-- Sheet Selector -->
        <div v-if="sheetNames.length > 0" class="mt-5 text-left">
          <label class="block text-xs font-medium text-slate-600 dark:text-slate-300">
            選擇工作表（共 {{ sheetNames.length }} 個）
          </label>
          <select
            :value="activeSheet"
            class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @change="updateParse('excelSheet', ($event.target as HTMLSelectElement).value)"
          >
            <option v-for="sheet in sheetNames" :key="sheet" :value="sheet">
              {{ sheet }}
            </option>
          </select>
        </div>

        <div class="mt-5 flex items-center justify-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            @click="triggerFilePicker"
          >
            <Upload class="h-3.5 w-3.5" />
            更換檔案
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            @click="emit('switch-to-text')"
          >
            <X class="h-3.5 w-3.5" />
            切回貼上文字
          </button>
        </div>
      </div>
    </div>

    <div v-else class="relative flex flex-1 flex-col">
      <textarea
        :value="rawText"
        spellcheck="false"
        placeholder="直接貼上 JSON、CSV、TSV、XML 或 Markdown Table 內容，&#10;或將檔案（含 Excel .xlsx / .xls）拖曳至此處..."
        class="flex-1 resize-none bg-transparent p-4 font-mono text-[13px] leading-relaxed text-slate-800 placeholder-slate-400 outline-none dark:text-slate-100 dark:placeholder-slate-500"
        @input="emit('update:rawText', ($event.target as HTMLTextAreaElement).value)"
        @keydown="onTextareaKeydown"
      />
    </div>

    <!-- Footer Status Bar -->
    <div
      class="flex items-center justify-between border-t border-slate-200 bg-slate-50/80 px-4 py-1.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400"
    >
      <div class="flex items-center gap-3 font-mono">
        <span v-if="!uploadedFile?.isBinaryExcel">{{ lineCount }} 行</span>
        <span v-if="!uploadedFile?.isBinaryExcel">{{ charCount.toLocaleString() }} 字元</span>
        <span v-if="rowCount > 0" class="text-emerald-600 dark:text-emerald-400">
          {{ rowCount.toLocaleString() }} 筆 × {{ columnCount }} 欄
        </span>
      </div>
      <span class="hidden text-slate-400 sm:inline">支援拖曳檔案或 Ctrl/Cmd + V 貼上</span>
    </div>
  </section>
</template>
