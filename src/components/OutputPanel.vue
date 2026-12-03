<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  SlidersHorizontal,
  Table2,
} from 'lucide-vue-next'
import OutputOptionsPanel from './OutputOptionsPanel.vue'
import DataTablePreview from './DataTablePreview.vue'
import {
  TARGET_FORMATS,
  type ExportOptions,
  type ExportOutput,
  type TargetFormat,
} from '@/core'

const PREVIEW_CHAR_LIMIT = 200_000

const props = defineProps<{
  targetFormat: TargetFormat
  exportOptions: ExportOptions
  output: ExportOutput | null
  rows: Record<string, unknown>[]
  columns: string[]
  error: string | null
  warnings: string[]
  convertMs: number
}>()

const emit = defineEmits<{
  (e: 'update:targetFormat', value: TargetFormat): void
  (e: 'update:exportOptions', value: ExportOptions): void
  (e: 'download'): void
  (e: 'copy'): void
}>()

const viewMode = ref<'code' | 'table'>('code')
const showOptions = ref(true)
const copied = ref(false)

const currentMeta = computed(
  () => TARGET_FORMATS.find((f) => f.id === props.targetFormat) ?? TARGET_FORMATS[0]
)

const isTruncated = computed(() => (props.output?.text.length ?? 0) > PREVIEW_CHAR_LIMIT)

const previewText = computed(() => {
  if (!props.output) return ''
  if (!isTruncated.value) return props.output.text
  return props.output.text.slice(0, PREVIEW_CHAR_LIMIT) + '\n\n...（預覽已截斷，複製與下載皆為完整內容）'
})

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function handleCopy() {
  if (!props.output || props.output.format === 'excel') return
  emit('copy')
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1800)
}
</script>

<template>
  <section
    class="flex h-full min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Target Format Tabs Bar -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800"
    >
      <div class="flex flex-wrap items-center gap-1" role="tablist">
        <button
          v-for="fmt in TARGET_FORMATS"
          :key="fmt.id"
          type="button"
          role="tab"
          :aria-selected="targetFormat === fmt.id"
          :title="fmt.description"
          class="rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
          :class="
            targetFormat === fmt.id
              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
          "
          @click="emit('update:targetFormat', fmt.id)"
        >
          {{ fmt.shortLabel }}
        </button>
      </div>

      <!-- View Switch + Actions -->
      <div class="flex items-center gap-1.5">
        <div
          class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition"
            :class="
              viewMode === 'code'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            "
            @click="viewMode = 'code'"
          >
            <Code2 class="h-3.5 w-3.5" />
            <span>程式碼</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition"
            :class="
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            "
            @click="viewMode = 'table'"
          >
            <Table2 class="h-3.5 w-3.5" />
            <span>表格預覽</span>
          </button>
        </div>

        <button
          type="button"
          class="inline-flex h-7 w-7 items-center justify-center rounded-lg border transition"
          :class="
            showOptions
              ? 'border-indigo-500/40 bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
          "
          title="展開/收合輸出細部設定"
          @click="showOptions = !showOptions"
        >
          <SlidersHorizontal class="h-3.5 w-3.5" />
        </button>

        <button
          v-if="!currentMeta.isBinary"
          type="button"
          :disabled="!output || !!error"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          @click="handleCopy"
        >
          <Check v-if="copied" class="h-3.5 w-3.5 text-emerald-500" />
          <Copy v-else class="h-3.5 w-3.5" />
          <span>{{ copied ? '已複製' : '複製' }}</span>
        </button>

        <button
          type="button"
          :disabled="!output || !!error"
          class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          @click="emit('download')"
        >
          <Download class="h-3.5 w-3.5" />
          <span>下載 .{{ currentMeta.extension }}</span>
        </button>
      </div>
    </div>

    <!-- Collapsible Export Options Panel -->
    <OutputOptionsPanel
      v-if="showOptions"
      :target-format="targetFormat"
      :options="exportOptions"
      :extension="currentMeta.extension"
      @update:options="emit('update:exportOptions', $event)"
    />

    <!-- Warnings Banner -->
    <div
      v-if="warnings.length > 0 && !error"
      class="flex items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-xs text-amber-800 dark:text-amber-200"
    >
      <AlertTriangle class="h-3.5 w-3.5 shrink-0" />
      <span>{{ warnings.join('；') }}</span>
    </div>

    <!-- Main Output Content Area -->
    <div class="relative flex flex-1 flex-col overflow-hidden">
      <!-- Error State -->
      <div
        v-if="error"
        class="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center"
      >
        <div
          class="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500"
        >
          <AlertCircle class="h-6 w-6" />
        </div>
        <div class="max-w-md">
          <p class="text-sm font-semibold text-slate-900 dark:text-white">解析失敗</p>
          <p class="mt-1 break-words font-mono text-xs text-rose-600 dark:text-rose-400">
            {{ error }}
          </p>
        </div>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="!output || rows.length === 0"
        class="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-slate-400 dark:text-slate-500"
      >
        <p class="text-sm font-medium">尚無轉換結果</p>
        <p class="text-xs">請在左側貼上資料、拖曳檔案，或點擊上方「載入範例」</p>
      </div>

      <!-- Table Preview Mode -->
      <DataTablePreview
        v-else-if="viewMode === 'table'"
        :rows="rows"
        :columns="columns"
      />

      <!-- Code Preview Mode -->
      <div v-else class="flex flex-1 flex-col overflow-hidden">
        <div
          v-if="isTruncated"
          class="border-b border-indigo-500/20 bg-indigo-500/10 px-4 py-1.5 text-[11px] text-indigo-700 dark:text-indigo-300"
        >
          檔案較大，畫面僅預覽前 200,000 字元以維持流暢度；點擊「複製」或「下載」皆為完整內容。
        </div>
        <pre
          class="flex-1 overflow-auto p-4 font-mono text-[13px] leading-relaxed text-slate-800 dark:text-slate-100"
        ><code>{{ previewText }}</code></pre>
      </div>
    </div>

    <!-- Footer Status Bar -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/80 px-4 py-1.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400"
    >
      <div class="flex items-center gap-3 font-mono">
        <span class="font-semibold text-indigo-600 dark:text-indigo-400">
          {{ currentMeta.label }}
        </span>
        <span v-if="output && !error">{{ formatBytes(output.byteSize) }}</span>
        <span v-if="output?.prependBom && !error" class="text-emerald-600 dark:text-emerald-400">
          UTF-8 BOM
        </span>
        <span v-if="output && !error && convertMs >= 0">
          {{ convertMs < 1 ? '< 1' : convertMs.toFixed(1) }} ms
        </span>
      </div>
      <span class="hidden text-slate-400 sm:inline">{{ currentMeta.description }}</span>
    </div>
  </section>
</template>
