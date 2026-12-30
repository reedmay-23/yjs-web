<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  PRESET_THEMES,
  availableThemes,
  activeTheme,
  setActiveTheme,
  state,
  toggleEffect,
  type ThemeEffectKey,
} from "@/themes";
import IconChevronRight from "~icons/tabler/chevron-right";
import IconPalette from "~icons/tabler/palette";
import IconRefresh from "~icons/tabler/refresh";
import IconSettings from "~icons/tabler/settings";
import IconX from "~icons/tabler/x";

const router = useRouter();
const route = useRoute();
const isOpen = ref(false);

watch(() => route.fullPath, () => {
  isOpen.value = false;
});

const quickThemes = computed(() => {
  const builtin = new Set(PRESET_THEMES.map((item) => item.id));
  const extras = availableThemes.value.filter((item) => !builtin.has(item.id) && item.id !== state.activeThemeId);
  // 内置主题置顶，其余自定义/已安装主题随后，最多展示 12 个保证面板紧凑
  return [...PRESET_THEMES, ...extras].slice(0, 12);
});

const effectChips: { key: ThemeEffectKey; label: string }[] = [
  { key: "glass", label: "毛玻璃" },
  { key: "auroraBg", label: "极光底" },
  { key: "glowAccent", label: "光晕" },
  { key: "compactMode", label: "紧凑" },
];

const switchTo = (id: string) => {
  setActiveTheme(id);
};

const cycleNextTheme = () => {
  const list = availableThemes.value;
  if (!list.length) return;
  const index = list.findIndex((item) => item.id === activeTheme.value.id);
  const next = list[(index + 1) % list.length]!;
  setActiveTheme(next.id);
};

const goToThemeSettings = async () => {
  isOpen.value = false;
  await router.push({ name: "documents", query: { section: "settings", focus: "theme" } });
};
</script>

<template>
  <!-- 点击遮罩空白处收起面板 -->
  <div v-if="isOpen" class="fixed inset-0 z-[70]" @click="isOpen = false" />

  <Transition name="theme-pop">
    <div
      v-if="isOpen"
      class="fixed bottom-20 right-5 z-[80] w-80 max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
      role="dialog"
      aria-label="快捷切换主题"
      @click.stop
    >
      <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div class="flex items-center gap-2">
          <IconPalette class="h-4 w-4 text-sky-600" />
          <span class="text-sm font-semibold text-slate-900">快捷切换主题</span>
        </div>
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="grid h-7 w-7 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="切换到下一套主题"
            @click="cycleNextTheme"
          >
            <IconRefresh class="h-4 w-4" />
          </button>
          <button
            type="button"
            class="grid h-7 w-7 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="关闭主题面板"
            @click="isOpen = false"
          >
            <IconX class="h-4 w-4" />
          </button>
        </div>
      </div>

      <div class="max-h-[48vh] overflow-y-auto p-3">
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="theme in quickThemes"
            :key="theme.id"
            type="button"
            :class="[
              'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition',
              activeTheme.id === theme.id
                ? 'border-sky-500 bg-sky-50 font-semibold text-sky-700'
                : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50',
            ]"
            @click="switchTo(theme.id)"
          >
            <span class="flex shrink-0 -space-x-1">
              <span class="h-3.5 w-3.5 rounded-full border border-white" :style="{ backgroundColor: theme.surface }" />
              <span class="h-3.5 w-3.5 rounded-full border border-white" :style="{ backgroundColor: theme.accent }" />
            </span>
            <span class="truncate text-xs font-medium">{{ theme.name }}</span>
          </button>
        </div>

        <div class="mt-3 border-t border-slate-100 pt-3">
          <p class="mb-2 px-0.5 text-[11px] font-medium text-slate-500">快捷特效</p>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="chip in effectChips"
              :key="chip.key"
              type="button"
              :class="[
                'rounded-full px-2.5 py-1 text-xs font-medium transition',
                activeTheme.effects[chip.key] ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              ]"
              @click="toggleEffect(chip.key)"
            >
              {{ chip.label }}
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="flex w-full items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-sky-700"
        @click="goToThemeSettings"
      >
        <span class="inline-flex items-center gap-1.5">
          <IconSettings class="h-4 w-4" />
          主题设置与插件中心
        </span>
        <IconChevronRight class="h-4 w-4" />
      </button>
    </div>
  </Transition>

  <!-- 全局悬浮入口 -->
  <button
    type="button"
    class="fixed bottom-5 right-5 z-[60] flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105 active:scale-95"
    :style="{ backgroundColor: 'var(--app-accent)', boxShadow: '0 8px 24px -6px var(--app-accent)' }"
    :aria-expanded="isOpen"
    aria-label="切换主题"
    title="切换主题"
    @click="isOpen = !isOpen"
  >
    <IconPalette class="h-6 w-6" />
  </button>
</template>

<style scoped>
.theme-pop-enter-active,
.theme-pop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.theme-pop-enter-from,
.theme-pop-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.97);
}
</style>
