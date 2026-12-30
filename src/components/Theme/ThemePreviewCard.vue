<script setup lang="ts">
import IconCheck from "~icons/tabler/check";
import type { ThemeConfig } from "@/themes";

defineProps<{
  theme: ThemeConfig;
  active: boolean;
}>();

defineEmits<{
  (event: "select"): void;
}>();
</script>

<template>
  <button
    type="button"
    :class="[
      'group relative w-full overflow-hidden rounded-xl border p-2.5 text-left transition',
      active
        ? 'border-sky-500 bg-sky-50/40 ring-2 ring-sky-200'
        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm',
    ]"
    @click="$emit('select')"
  >
    <!-- 迷你界面预览 -->
    <div
      class="relative h-24 overflow-hidden rounded-lg border p-2 transition group-hover:scale-[1.01]"
      :style="{ backgroundColor: theme.bg, borderColor: theme.surfaceMuted }"
    >
      <div class="flex h-full gap-1.5">
        <!-- 迷你侧栏 -->
        <div
          class="flex w-8 shrink-0 flex-col gap-1 rounded p-1"
          :style="{ backgroundColor: theme.surface, border: `1px solid ${theme.surfaceMuted}` }"
        >
          <span class="h-1.5 w-3.5 rounded-full" :style="{ backgroundColor: theme.accent }" />
          <span class="h-1 w-5 rounded-full" :style="{ backgroundColor: theme.textMuted, opacity: 0.45 }" />
          <span class="h-1 w-4 rounded-full" :style="{ backgroundColor: theme.textMuted, opacity: 0.45 }" />
        </div>
        <!-- 迷你内容区 -->
        <div class="min-w-0 flex-1 space-y-1.5">
          <div
            class="flex items-center justify-between rounded px-2 py-1.5"
            :style="{ backgroundColor: theme.surface }"
          >
            <span class="h-1.5 w-10 rounded-full" :style="{ backgroundColor: theme.text }" />
            <span class="h-3.5 w-8 rounded" :style="{ backgroundColor: theme.accent }" />
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <div
              class="rounded px-2 py-2"
              :style="{ backgroundColor: theme.surface }"
            >
              <span class="block h-1.5 w-8 rounded-full" :style="{ backgroundColor: theme.text }" />
              <span class="mt-1.5 block h-1 w-12 rounded-full" :style="{ backgroundColor: theme.textMuted, opacity: 0.55 }" />
            </div>
            <div
              class="rounded px-2 py-2"
              :style="{ backgroundColor: theme.surface }"
            >
              <span class="block h-1.5 w-6 rounded-full" :style="{ backgroundColor: theme.accentText }" />
              <span class="mt-1.5 block h-1 w-11 rounded-full" :style="{ backgroundColor: theme.textMuted, opacity: 0.55 }" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-2.5 flex items-center justify-between gap-2 px-0.5">
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold text-slate-900">{{ theme.name }}</p>
        <p class="mt-0.5 truncate text-[11px] text-slate-500">{{ theme.mode === 'dark' ? '深色' : '浅色' }} · {{ theme.description }}</p>
      </div>
      <span
        v-if="active"
        class="grid h-6 w-6 shrink-0 place-items-center rounded-full text-white"
        :style="{ backgroundColor: theme.accent }"
      >
        <IconCheck class="h-4 w-4" />
      </span>
      <div v-else class="flex shrink-0 -space-x-1">
        <span class="h-3.5 w-3.5 rounded-full border border-white" :style="{ backgroundColor: theme.bg }" />
        <span class="h-3.5 w-3.5 rounded-full border border-white" :style="{ backgroundColor: theme.surface }" />
        <span class="h-3.5 w-3.5 rounded-full border border-white" :style="{ backgroundColor: theme.accent }" />
      </div>
    </div>
  </button>
</template>
