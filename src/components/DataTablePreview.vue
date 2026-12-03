<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-vue-next'

const props = defineProps<{
  rows: Record<string, unknown>[]
  columns: string[]
}>()

const searchQuery = ref('')
const sortColumn = ref<string | null>(null)
const sortDirection = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)
const pageSize = 50

watch(
  () => [props.rows, searchQuery.value],
  () => {
    currentPage.value = 1
  }
)

watch(
  () => props.columns,
  (cols) => {
    if (sortColumn.value && !cols.includes(sortColumn.value)) {
      sortColumn.value = null
    }
  }
)

function toggleSort(col: string) {
  if (sortColumn.value !== col) {
    sortColumn.value = col
    sortDirection.value = 'asc'
  } else if (sortDirection.value === 'asc') {
    sortDirection.value = 'desc'
  } else {
    sortColumn.value = null
  }
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

const filteredRows = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return props.rows
  return props.rows.filter((row) =>
    props.columns.some((col) => cellToString(row[col]).toLowerCase().includes(q))
  )
})

const sortedRows = computed(() => {
  if (!sortColumn.value) return filteredRows.value
  const col = sortColumn.value
  const dir = sortDirection.value === 'asc' ? 1 : -1

  return [...filteredRows.value].sort((a, b) => {
    const va = a[col]
    const vb = b[col]
    if (va === vb) return 0
    if (va === null || va === undefined || va === '') return 1
    if (vb === null || vb === undefined || vb === '') return -1
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir
    }
    return cellToString(va).localeCompare(cellToString(vb), undefined, { numeric: true }) * dir
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(sortedRows.value.length / pageSize)))

const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return sortedRows.value.slice(start, start + pageSize)
})

function isComplex(val: unknown): boolean {
  return typeof val === 'object' && val !== null
}
</script>

<template>
  <div class="flex h-full flex-col overflow-hidden">
    <!-- Filter Bar -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/60 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/40"
    >
      <div class="relative flex-1 min-w-[180px] max-w-xs">
        <Search
          class="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜尋表格內容..."
          class="w-full rounded-lg border border-slate-200 bg-white py-1 pl-8 pr-7 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          @click="searchQuery = ''"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <div class="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          顯示
          <strong class="font-mono text-slate-700 dark:text-slate-200">
            {{ sortedRows.length.toLocaleString() }}
          </strong>
          <template v-if="searchQuery"> / {{ rows.length.toLocaleString() }}</template>
          筆資料
        </span>

        <!-- Pagination Controls -->
        <div v-if="totalPages > 1" class="flex items-center gap-1">
          <button
            type="button"
            :disabled="currentPage <= 1"
            class="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            @click="currentPage--"
          >
            <ChevronLeft class="h-3.5 w-3.5" />
          </button>
          <span class="px-1.5 font-mono">
            {{ currentPage }} / {{ totalPages }}
          </span>
          <button
            type="button"
            :disabled="currentPage >= totalPages"
            class="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            @click="currentPage++"
          >
            <ChevronRight class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>

    <!-- Table Scroll Area -->
    <div class="flex-1 overflow-auto">
      <table v-if="columns.length > 0" class="w-full border-collapse text-left text-xs">
        <thead
          class="sticky top-0 z-10 border-b border-slate-200 bg-slate-100/95 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-800/95"
        >
          <tr>
            <th
              class="w-10 border-r border-slate-200/80 px-2.5 py-2 text-center font-mono text-[11px] font-medium text-slate-400 dark:border-slate-700/80"
            >
              #
            </th>
            <th
              v-for="col in columns"
              :key="col"
              class="cursor-pointer select-none whitespace-nowrap border-r border-slate-200/60 px-3 py-2 font-mono text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200/70 dark:border-slate-700/60 dark:text-slate-200 dark:hover:bg-slate-700/70"
              @click="toggleSort(col)"
            >
              <div class="flex items-center justify-between gap-2">
                <span>{{ col }}</span>
                <ArrowUp
                  v-if="sortColumn === col && sortDirection === 'asc'"
                  class="h-3 w-3 shrink-0 text-indigo-500"
                />
                <ArrowDown
                  v-else-if="sortColumn === col && sortDirection === 'desc'"
                  class="h-3 w-3 shrink-0 text-indigo-500"
                />
                <ArrowUpDown v-else class="h-3 w-3 shrink-0 opacity-30" />
              </div>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200/70 dark:divide-slate-800">
          <tr
            v-for="(row, rowIdx) in paginatedRows"
            :key="(currentPage - 1) * pageSize + rowIdx"
            class="transition-colors hover:bg-indigo-50/40 dark:hover:bg-indigo-500/5"
          >
            <td
              class="border-r border-slate-200/60 bg-slate-50/50 px-2.5 py-1.5 text-center font-mono text-[11px] text-slate-400 dark:border-slate-800 dark:bg-slate-900/50"
            >
              {{ (currentPage - 1) * pageSize + rowIdx + 1 }}
            </td>
            <td
              v-for="col in columns"
              :key="col"
              class="max-w-[280px] truncate border-r border-slate-200/50 px-3 py-1.5 font-mono text-[12px] dark:border-slate-800/70"
              :title="cellToString(row[col])"
            >
              <!-- Null / Undefined -->
              <span
                v-if="row[col] === null || row[col] === undefined"
                class="italic text-slate-400 dark:text-slate-500"
              >
                null
              </span>
              <!-- Boolean -->
              <span
                v-else-if="typeof row[col] === 'boolean'"
                class="inline-flex rounded px-1.5 py-0.5 text-[11px] font-medium"
                :class="
                  row[col]
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                "
              >
                {{ row[col] }}
              </span>
              <!-- Number -->
              <span
                v-else-if="typeof row[col] === 'number'"
                class="text-sky-700 dark:text-sky-300"
              >
                {{ row[col] }}
              </span>
              <!-- Nested Object / Array -->
              <span
                v-else-if="isComplex(row[col])"
                class="inline-block max-w-full truncate rounded bg-amber-500/10 px-1.5 py-0.5 text-[11px] text-amber-700 dark:text-amber-300"
              >
                {{ JSON.stringify(row[col]) }}
              </span>
              <!-- String -->
              <span v-else class="text-slate-700 dark:text-slate-200">
                {{ row[col] }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <div
        v-if="sortedRows.length === 0"
        class="flex h-48 items-center justify-center text-xs text-slate-400 dark:text-slate-500"
      >
        {{ searchQuery ? '找不到符合關鍵字的資料列' : '目前沒有可預覽的資料' }}
      </div>
    </div>
  </div>
</template>
