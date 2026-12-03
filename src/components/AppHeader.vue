<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import {
  ArrowLeftRight,
  ChevronDown,
  FlaskConical,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-vue-next'
import { SAMPLE_DATASETS, type SampleDataset } from '@/core'

defineProps<{
  isDark: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-theme'): void
  (e: 'load-sample', sample: SampleDataset): void
}>()

const sampleMenuOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

function selectSample(sample: SampleDataset) {
  emit('load-sample', sample)
  sampleMenuOpen.value = false
}

function handleClickOutside(event: MouseEvent) {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
    sampleMenuOpen.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', handleClickOutside))
onBeforeUnmount(() => document.removeEventListener('mousedown', handleClickOutside))
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/90"
  >
    <div class="mx-auto flex h-14 max-w-[1680px] items-center justify-between px-4 sm:px-6">
      <!-- Brand -->
      <div class="flex items-center gap-3">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/25"
        >
          <ArrowLeftRight class="h-5 w-5" />
        </div>
        <div class="flex flex-col">
          <div class="flex items-center gap-2">
            <h1 class="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              ConverHelper
            </h1>
            <span
              class="hidden items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 sm:inline-flex"
            >
              <ShieldCheck class="h-3 w-3" />
              100% 本地處理・資料不上傳
            </span>
          </div>
          <p class="hidden text-xs text-slate-500 dark:text-slate-400 md:block">
            CSV / JSON / Excel / XML / TSV / SQL / Markdown 即時轉換工作台
          </p>
        </div>
      </div>

      <!-- Right Controls -->
      <div class="flex items-center gap-2">
        <!-- Sample Loader Dropdown -->
        <div ref="dropdownRef" class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/80"
            @click="sampleMenuOpen = !sampleMenuOpen"
          >
            <FlaskConical class="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>載入範例</span>
            <ChevronDown
              class="h-3.5 w-3.5 text-slate-400 transition-transform"
              :class="{ 'rotate-180': sampleMenuOpen }"
            />
          </button>

          <Transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="scale-95 opacity-0"
            enter-to-class="scale-100 opacity-100"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="scale-100 opacity-100"
            leave-to-class="scale-95 opacity-0"
          >
            <div
              v-if="sampleMenuOpen"
              class="absolute right-0 mt-2 w-80 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800"
            >
              <div class="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                快速測試範例資料
              </div>
              <button
                v-for="sample in SAMPLE_DATASETS"
                :key="sample.id"
                type="button"
                class="flex w-full flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                @click="selectSample(sample)"
              >
                <div class="flex w-full items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {{ sample.label }}
                  </span>
                  <span
                    class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  >
                    {{ sample.format }}
                  </span>
                </div>
                <span class="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {{ sample.description }}
                </span>
              </button>
            </div>
          </Transition>
        </div>

        <!-- Theme Toggle -->
        <button
          type="button"
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700/80 dark:hover:text-white"
          :title="isDark ? '切換至淺色模式' : '切換至深色模式'"
          @click="emit('toggle-theme')"
        >
          <Sun v-if="isDark" class="h-4 w-4" />
          <Moon v-else class="h-4 w-4" />
        </button>
      </div>
    </div>
  </header>
</template>
