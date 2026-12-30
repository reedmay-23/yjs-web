<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from "vue";
import AppDialog from "@/components/Common/AppDialog.vue";
import ThemePreviewCard from "@/components/Theme/ThemePreviewCard.vue";
import {
  PRESET_THEMES,
  PLUGIN_CATALOG,
  applyThemeToDom,
  activeTheme,
  deleteCustomTheme,
  exportCurrentAsPluginJson,
  importPluginFromJson,
  installPlugin,
  isPluginInstalled,
  mixColors,
  saveCustomTheme,
  setActiveTheme,
  state,
  uninstallPlugin,
  type ThemeConfig,
  type ThemeEffectKey,
  type ThemeMode,
} from "@/themes";
import IconBrush from "~icons/tabler/brush";
import IconCheck from "~icons/tabler/check";
import IconDownload from "~icons/tabler/download";
import IconPuzzle from "~icons/tabler/puzzle";
import IconTrash from "~icons/tabler/trash";
import IconUpload from "~icons/tabler/upload";

const effectLabels: Record<ThemeEffectKey, { label: string; hint: string }> = {
  glass: { label: "毛玻璃卡片", hint: "半透明磨砂质感" },
  auroraBg: { label: "极光背景", hint: "柔和渐变氛围底" },
  glowAccent: { label: "按钮光晕", hint: "主按钮同色发光" },
  compactMode: { label: "紧凑密度", hint: "缩小卡片内边距" },
};

// ── 主题切换反馈 ──

const actionMessage = ref("");
let messageTimer: ReturnType<typeof window.setTimeout> | null = null;
const showMessage = (text: string) => {
  actionMessage.value = text;
  if (messageTimer) window.clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => {
    actionMessage.value = "";
    messageTimer = null;
  }, 2600);
};

onBeforeUnmount(() => {
  if (messageTimer) window.clearTimeout(messageTimer);
  if (draftPreviewing.value) applyThemeToDom(activeTheme.value);
});

const selectTheme = (id: string) => {
  draftPreviewing.value = false;
  setActiveTheme(id);
  showMessage(`已切换主题为「${activeTheme.value.name}」`);
};

const handleDeleteCustom = (theme: ThemeConfig) => {
  deleteCustomTheme(theme.id);
  showMessage(`已删除自定义主题「${theme.name}」`);
};

const installedPluginThemes = computed(() =>
  PLUGIN_CATALOG.filter(
    (plugin) => plugin.category === "theme" && plugin.theme && state.installedPluginIds.includes(plugin.id),
  ).map((plugin) => plugin.theme!),
);

// ── 自定义主题编辑器 ──

const cloneThemeAsDraft = (source: ThemeConfig, name?: string): ThemeConfig => ({
  ...source,
  id: source.id.startsWith("custom-") ? source.id : `custom-${Date.now()}`,
  name: name ?? source.name,
  effects: { ...source.effects },
});

const draft = reactive<ThemeConfig>(cloneThemeAsDraft(activeTheme.value, `${activeTheme.value.name} 自定义`));
const draftPreviewing = ref(false);
const customFeedback = ref<{ type: "success" | "error"; text: string } | null>(null);

const syncDerived = () => {
  draft.textSecondary = mixColors(draft.text, draft.surface, 0.22);
  draft.textMuted = mixColors(draft.text, draft.surface, 0.42);
  draft.accentHover = mixColors(draft.accent, "#000000", 0.16);
  draft.accentSoft = mixColors(draft.accent, draft.surface, draft.mode === "dark" ? 0.78 : 0.9);
};

const previewDraft = () => {
  syncDerived();
  draftPreviewing.value = true;
  applyThemeToDom({ ...draft, effects: { ...draft.effects } });
};

const restorePreview = () => {
  draftPreviewing.value = false;
  applyThemeToDom(activeTheme.value);
  showMessage("已还原为当前应用的主题");
};

const setDraftMode = (mode: ThemeMode) => {
  draft.mode = mode;
  const base = PRESET_THEMES.find((item) => item.mode === mode)!;
  draft.bg = base.bg;
  draft.surface = base.surface;
  draft.surfaceMuted = base.surfaceMuted;
  draft.text = base.text;
  previewDraft();
};

const resetDraftFromActive = () => {
  const next = cloneThemeAsDraft(activeTheme.value, `${activeTheme.value.name} 自定义`);
  Object.assign(draft, next);
  draft.effects = { ...next.effects };
  draftPreviewing.value = false;
  previewDraft();
};

const loadCustomToEditor = (theme: ThemeConfig) => {
  Object.assign(draft, cloneThemeAsDraft(theme, theme.name));
  draft.effects = { ...theme.effects };
  previewDraft();
  document.getElementById("custom-theme-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const saveDraft = () => {
  customFeedback.value = null;
  const name = draft.name.trim();
  if (!name) {
    customFeedback.value = { type: "error", text: "请给自定义主题起个名字" };
    return;
  }
  draft.name = name;
  const id = saveCustomTheme({ ...draft, effects: { ...draft.effects } });
  draft.id = id;
  draftPreviewing.value = false;
  customFeedback.value = { type: "success", text: `主题「${name}」已保存并应用` };
  showMessage(`已保存自定义主题「${name}」`);
};

// ── 插件安装与导入导出 ──

const handleInstall = (pluginId: string) => {
  try {
    installPlugin(pluginId);
    const plugin = PLUGIN_CATALOG.find((item) => item.id === pluginId) ?? state.importedPlugins.find((item) => item.id === pluginId);
    showMessage(`已安装插件「${plugin?.name ?? ""}」${plugin?.category === "theme" ? "并应用主题" : ""}`);
  } catch (error) {
    showMessage(error instanceof Error ? error.message : "安装失败");
  }
};

const handleUninstall = (pluginId: string) => {
  uninstallPlugin(pluginId);
  draftPreviewing.value = false;
  showMessage("插件已卸载");
};

const downloadTextFile = (filename: string, content: string) => {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const exportCurrentTheme = () => {
  downloadTextFile(`yjs-theme-${activeTheme.value.id}.json`, exportCurrentAsPluginJson());
  showMessage("已导出当前主题为插件文件");
};

const fileInputRef = ref<HTMLInputElement | null>(null);

const triggerFileImport = () => {
  fileInputRef.value?.click();
};

const handleFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const plugin = importPluginFromJson(text);
    draftPreviewing.value = false;
    showMessage(`已导入并安装插件「${plugin.name}」`);
  } catch (error) {
    showMessage(error instanceof Error ? error.message : "导入插件失败");
  } finally {
    input.value = "";
  }
};

const isPasteDialogOpen = ref(false);
const pasteJsonText = ref("");
const pasteError = ref("");

const submitPasteImport = () => {
  pasteError.value = "";
  try {
    const plugin = importPluginFromJson(pasteJsonText.value);
    pasteJsonText.value = "";
    isPasteDialogOpen.value = false;
    draftPreviewing.value = false;
    showMessage(`已导入并安装插件「${plugin.name}」`);
  } catch (error) {
    pasteError.value = error instanceof Error ? error.message : "导入失败";
  }
};
</script>

<template>
  <div class="space-y-6">
    <!-- 头部 -->
    <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3">
          <div class="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-sky-600">
            <IconBrush class="h-5 w-5" />
          </div>
          <div>
            <h3 class="text-base font-semibold text-slate-900">主题设置</h3>
            <p class="text-xs text-slate-500">全站生效（含登录页、编辑器与协作空间），右下角悬浮按钮可随时快捷切换</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
            当前：{{ activeTheme.name }}
          </span>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            title="将当前主题导出为可分享的插件 JSON 文件"
            @click="exportCurrentTheme"
          >
            <IconDownload class="h-4 w-4" />
            导出当前主题
          </button>
        </div>
      </div>

      <Transition name="theme-fade">
        <div v-if="actionMessage" class="mx-6 mb-4 rounded-lg bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {{ actionMessage }}
        </div>
      </Transition>
    </section>

    <!-- 内置预设 -->
    <section class="rounded-lg border border-slate-200/80 bg-white p-6 shadow-sm">
      <div class="mb-4 flex items-center justify-between">
        <div>
          <h4 class="text-sm font-semibold text-slate-900">主题预设（{{ PRESET_THEMES.length }} 套）</h4>
          <p class="mt-0.5 text-xs text-slate-500">点击任意主题立即应用到整个应用</p>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ThemePreviewCard
          v-for="theme in PRESET_THEMES"
          :key="theme.id"
          :theme="theme"
          :active="activeTheme.id === theme.id"
          @select="selectTheme(theme.id)"
        />
      </div>
    </section>

    <!-- 自定义与插件主题 -->
    <section v-if="state.customThemes.length || installedPluginThemes.length" class="rounded-lg border border-slate-200/80 bg-white p-6 shadow-sm">
      <h4 class="text-sm font-semibold text-slate-900">我的主题</h4>
      <p class="mt-0.5 text-xs text-slate-500">包含你保存的自定义主题和已安装的主题包插件</p>

      <div class="mt-4 space-y-5">
        <div v-if="state.customThemes.length">
          <p class="mb-2.5 text-xs font-medium text-slate-500">自定义主题</p>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="theme in state.customThemes" :key="theme.id">
              <ThemePreviewCard
                :theme="theme"
                :active="activeTheme.id === theme.id"
                @select="selectTheme(theme.id)"
              />
              <div class="mt-1.5 flex justify-end gap-2 px-1">
                <button type="button" class="text-xs text-sky-700 hover:underline" @click="loadCustomToEditor(theme)">编辑</button>
                <button type="button" class="text-xs text-slate-400 hover:text-rose-600" @click="handleDeleteCustom(theme)">删除</button>
              </div>
            </div>
          </div>
        </div>

        <div v-if="installedPluginThemes.length">
          <p class="mb-2.5 text-xs font-medium text-slate-500">已安装的主题包</p>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ThemePreviewCard
              v-for="theme in installedPluginThemes"
              :key="theme.id"
              :theme="theme"
              :active="activeTheme.id === theme.id"
              @select="selectTheme(theme.id)"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 自定义主题编辑器 -->
    <section id="custom-theme-editor" class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div>
          <h4 class="text-sm font-semibold text-slate-900">自定义主题</h4>
          <p class="mt-0.5 text-xs text-slate-500">自定义配色、圆角与字体，修改时右侧可实时预览，确认后保存为主题</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            @click="resetDraftFromActive"
          >
            复制当前主题为草稿
          </button>
          <button
            v-if="draftPreviewing"
            type="button"
            class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            @click="restorePreview"
          >
            还原预览
          </button>
        </div>
      </div>

      <div class="grid items-start gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div class="space-y-5">
          <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label class="block">
              <span class="text-xs font-medium text-slate-600">主题名称</span>
              <input
                v-model="draft.name"
                type="text"
                maxlength="20"
                class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                @input="previewDraft"
              />
            </label>
            <div>
              <span class="text-xs font-medium text-slate-600">基础色调</span>
              <div class="mt-1.5 inline-flex h-10 rounded-lg bg-slate-100 p-1">
                <button
                  v-for="mode in (['light', 'dark'] as ThemeMode[])"
                  :key="mode"
                  type="button"
                  :class="[
                    'rounded-md px-4 text-xs font-semibold transition',
                    draft.mode === mode ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500',
                  ]"
                  @click="setDraftMode(mode)"
                >
                  {{ mode === 'light' ? '浅色底' : '深色底' }}
                </button>
              </div>
            </div>
          </div>

          <div>
            <p class="text-xs font-medium text-slate-600">主题配色（文字层级与悬浮色自动协调）</p>
            <div class="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <label
                v-for="item in ([
                  { key: 'bg', label: '页面背景' },
                  { key: 'surface', label: '卡片背景' },
                  { key: 'surfaceMuted', label: '次级底色' },
                  { key: 'text', label: '主要文字' },
                  { key: 'accent', label: '品牌强调色' },
                  { key: 'accentText', label: '强调文字色' },
                ] as const)"
                :key="item.key"
                class="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 transition focus-within:border-sky-400"
              >
                <input
                  v-model="draft[item.key]"
                  type="color"
                  class="h-8 w-8 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                  @input="previewDraft"
                />
                <span class="min-w-0">
                  <span class="block text-xs font-medium text-slate-700">{{ item.label }}</span>
                  <span class="block font-mono text-[11px] uppercase text-slate-400">{{ draft[item.key] }}</span>
                </span>
              </label>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <p class="text-xs font-medium text-slate-600">圆角风格</p>
              <div class="mt-2 grid grid-cols-3 gap-2">
                <button
                  v-for="option in ([
                    { value: 'sm', label: '利落微圆' },
                    { value: 'md', label: '标准圆角' },
                    { value: 'lg', label: '圆润柔和' },
                  ] as const)"
                  :key="option.value"
                  type="button"
                  :class="[
                    'h-9 rounded-lg border text-xs font-medium transition',
                    draft.radius === option.value ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-slate-200 text-slate-600 hover:border-slate-300',
                  ]"
                  @click="draft.radius = option.value; previewDraft()"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-600">界面字体</p>
              <div class="mt-2 grid grid-cols-3 gap-2">
                <button
                  v-for="option in ([
                    { value: 'sans', label: '无衬线' },
                    { value: 'serif', label: '衬线阅读' },
                    { value: 'mono', label: '等宽极客' },
                  ] as const)"
                  :key="option.value"
                  type="button"
                  :class="[
                    'h-9 rounded-lg border text-xs font-medium transition',
                    draft.fontFamily === option.value ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-slate-200 text-slate-600 hover:border-slate-300',
                  ]"
                  @click="draft.fontFamily = option.value; previewDraft()"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>
          </div>

          <div>
            <p class="text-xs font-medium text-slate-600">主题特效</p>
            <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                v-for="(meta, key) in effectLabels"
                :key="key"
                type="button"
                :class="[
                  'rounded-lg border px-3 py-2.5 text-left transition',
                  draft.effects[key] ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-slate-200 text-slate-700 hover:border-slate-300',
                ]"
                @click="draft.effects[key] = !draft.effects[key]; previewDraft()"
              >
                <span class="block text-xs font-semibold">{{ meta.label }}</span>
                <span class="mt-0.5 block text-[10px] opacity-75">{{ meta.hint }}</span>
              </button>
            </div>
          </div>

          <p v-if="customFeedback" :class="['rounded-lg px-3 py-2 text-xs', customFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700']">
            {{ customFeedback.text }}
          </p>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              class="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
              @click="saveDraft"
            >
              保存并应用主题
            </button>
          </div>
        </div>

        <!-- 独立效果预览栏 -->
        <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p class="mb-3 text-xs font-semibold text-slate-500">草稿预览（保存前临时生效）</p>
          <ThemePreviewCard :theme="{ ...draft, effects: { ...draft.effects } }" :active="draftPreviewing" @select="previewDraft" />
          <p class="mt-3 text-[11px] leading-5 text-slate-400">
            编辑配色或特效时会先在整个应用上实时预览；切换预设主题或卸载页面会自动恢复为已保存的主题。
          </p>
          <button
            v-if="draftPreviewing"
            type="button"
            class="mt-2 w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            @click="restorePreview"
          >
            恢复为已保存的主题
          </button>
        </div>
      </div>
    </section>

    <!-- 插件中心 -->
    <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3">
          <div class="grid h-9 w-9 place-items-center rounded-lg bg-violet-50 text-violet-600">
            <IconPuzzle class="h-5 w-5" />
          </div>
          <div>
            <h4 class="text-sm font-semibold text-slate-900">外观插件中心</h4>
            <p class="text-xs text-slate-500">安装主题包与特效插件，也可导入第三方 JSON 主题插件</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input ref="fileInputRef" type="file" accept=".json,application/json" class="hidden" @change="handleFileChange" />
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            @click="triggerFileImport"
          >
            <IconUpload class="h-4 w-4" />
            导入插件文件
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            @click="isPasteDialogOpen = true"
          >
            粘贴 JSON 导入
          </button>
        </div>
      </div>

      <div class="p-6">
        <p class="mb-4 text-xs text-slate-400">
          插件仅声明配色与外观特效参数（白名单校验，不执行任何外部脚本），安装后可随时卸载。导出当前主题生成的 JSON 可直接分享给他人安装。
        </p>

        <div class="grid gap-4 md:grid-cols-2">
          <article
            v-for="plugin in PLUGIN_CATALOG"
            :key="plugin.id"
            class="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-slate-300"
          >
            <div>
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <h5 class="text-sm font-semibold text-slate-900">{{ plugin.name }}</h5>
                    <span :class="['rounded-full px-2 py-0.5 text-[10px] font-medium', plugin.category === 'theme' ? 'bg-sky-50 text-sky-700' : 'bg-violet-50 text-violet-700']">
                      {{ plugin.category === "theme" ? "主题包" : "特效插件" }}
                    </span>
                  </div>
                  <p class="mt-1 text-[11px] text-slate-400">v{{ plugin.version }} · {{ plugin.author }}</p>
                </div>

                <!-- 色板预览 -->
                <div v-if="plugin.theme" class="flex shrink-0 -space-x-1.5">
                  <span class="h-5 w-5 rounded-full border-2 border-white" :style="{ backgroundColor: plugin.theme.bg }" />
                  <span class="h-5 w-5 rounded-full border-2 border-white" :style="{ backgroundColor: plugin.theme.surface }" />
                  <span class="h-5 w-5 rounded-full border-2 border-white" :style="{ backgroundColor: plugin.theme.accent }" />
                </div>
              </div>
              <p class="mt-2.5 text-xs leading-5 text-slate-600">{{ plugin.description }}</p>
            </div>

            <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span v-if="isPluginInstalled(plugin.id)" class="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <IconCheck class="h-3.5 w-3.5" />已安装
              </span>
              <span v-else class="text-xs text-slate-400">未安装</span>

              <div class="flex items-center gap-2">
                <button
                  v-if="isPluginInstalled(plugin.id)"
                  type="button"
                  class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
                  @click="handleUninstall(plugin.id)"
                >
                  卸载
                </button>
                <button
                  v-else
                  type="button"
                  class="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
                  @click="handleInstall(plugin.id)"
                >
                  安装
                </button>
              </div>
            </div>
          </article>
        </div>

        <!-- 外部导入的插件 -->
        <div v-if="state.importedPlugins.length" class="mt-6 border-t border-slate-100 pt-5">
          <p class="mb-3 text-xs font-semibold text-slate-700">已导入的外部插件（{{ state.importedPlugins.length }}）</p>
          <div class="grid gap-3 md:grid-cols-2">
            <div
              v-for="plugin in state.importedPlugins"
              :key="plugin.id"
              class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"
            >
              <div class="min-w-0">
                <p class="truncate text-xs font-semibold text-slate-900">{{ plugin.name }}</p>
                <p class="mt-0.5 text-[11px] text-slate-400">
                  {{ plugin.category === "theme" ? "主题包" : "特效插件" }} · {{ plugin.author }}
                </p>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <button
                  v-if="plugin.theme"
                  type="button"
                  class="rounded-md px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50"
                  @click="selectTheme(plugin.theme.id)"
                >
                  应用
                </button>
                <button
                  type="button"
                  class="grid h-7 w-7 place-items-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="卸载并移除该插件"
                  @click="handleUninstall(plugin.id)"
                >
                  <IconTrash class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 粘贴 JSON 导入弹窗 -->
    <AppDialog
      :open="isPasteDialogOpen"
      title="粘贴 JSON 安装主题插件"
      description="支持本页面「导出当前主题」生成的 JSON 文件内容，也兼容包含 theme / category 字段的插件对象。"
      max-width="lg"
      @close="isPasteDialogOpen = false"
    >
      <textarea
        v-model="pasteJsonText"
        rows="10"
        class="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
        placeholder='{"format":"yjs-docs-theme-plugin","plugin":{...}}'
      />
      <p v-if="pasteError" class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ pasteError }}</p>
      <template #footer>
        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            @click="isPasteDialogOpen = false"
          >
            取消
          </button>
          <button
            type="button"
            class="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            :disabled="!pasteJsonText.trim()"
            @click="submitPasteImport"
          >
            校验并安装
          </button>
        </div>
      </template>
    </AppDialog>
  </div>
</template>

<style scoped>
.theme-fade-enter-active,
.theme-fade-leave-active {
  transition: opacity 0.2s ease;
}
.theme-fade-enter-from,
.theme-fade-leave-to {
  opacity: 0;
}
</style>
