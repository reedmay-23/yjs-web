import { computed, reactive } from "vue";

export type ThemeMode = "light" | "dark";
export type ThemeRadius = "sm" | "md" | "lg";
export type ThemeFontFamily = "sans" | "serif" | "mono";

export interface ThemeEffects {
  /** 毛玻璃半透明卡片 */
  glass: boolean;
  /** 极光渐变氛围背景 */
  auroraBg: boolean;
  /** 主按钮彩色光晕 */
  glowAccent: boolean;
  /** 紧凑卡片内边距 */
  compactMode: boolean;
}

export interface ThemeConfig {
  id: string;
  name: string;
  description: string;
  mode: ThemeMode;
  bg: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentText: string;
  radius: ThemeRadius;
  fontFamily: ThemeFontFamily;
  effects: ThemeEffects;
}

export type ThemeEffectKey = keyof ThemeEffects;

export interface ThemePlugin {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  category: "theme" | "effect";
  theme?: ThemeConfig;
  effectKey?: ThemeEffectKey;
}

const NO_EFFECTS: ThemeEffects = {
  glass: false,
  auroraBg: false,
  glowAccent: false,
  compactMode: false,
};

export const PRESET_THEMES: ThemeConfig[] = [
  {
    id: "preset-sky",
    name: "晴空蓝",
    description: "默认经典浅色，清爽通透",
    mode: "light",
    bg: "#f1f5f9",
    surface: "#ffffff",
    surfaceMuted: "#f8fafc",
    text: "#0f172a",
    textSecondary: "#475569",
    textMuted: "#64748b",
    accent: "#0284c7",
    accentHover: "#0369a1",
    accentSoft: "#f0f9ff",
    accentText: "#0369a1",
    radius: "md",
    fontFamily: "sans",
    effects: { ...NO_EFFECTS },
  },
  {
    id: "preset-midnight",
    name: "暗夜黑",
    description: "低亮度深色模式，夜间办公更舒适",
    mode: "dark",
    bg: "#0b1120",
    surface: "#131c2e",
    surfaceMuted: "#1a2538",
    text: "#f1f5f9",
    textSecondary: "#cbd5e1",
    textMuted: "#94a3b8",
    accent: "#0284c7",
    accentHover: "#0369a1",
    accentSoft: "#0c2b44",
    accentText: "#38bdf8",
    radius: "md",
    fontFamily: "sans",
    effects: { ...NO_EFFECTS },
  },
  {
    id: "preset-paper",
    name: "暖纸护眼",
    description: "柔和米白底色配衬线字体，适合长文阅读",
    mode: "light",
    bg: "#f4efe6",
    surface: "#fbf8f1",
    surfaceMuted: "#efe8da",
    text: "#3b3128",
    textSecondary: "#5d5042",
    textMuted: "#857664",
    accent: "#b45309",
    accentHover: "#92400e",
    accentSoft: "#f7ead3",
    accentText: "#92400e",
    radius: "sm",
    fontFamily: "serif",
    effects: { ...NO_EFFECTS },
  },
  {
    id: "preset-mint",
    name: "薄荷清新",
    description: "浅绿底色与青绿强调色，轻快自然",
    mode: "light",
    bg: "#eef7f3",
    surface: "#ffffff",
    surfaceMuted: "#f3faf7",
    text: "#102a22",
    textSecondary: "#3d5f52",
    textMuted: "#68897b",
    accent: "#0d9488",
    accentHover: "#0f766e",
    accentSoft: "#e6f7f3",
    accentText: "#0f766e",
    radius: "lg",
    fontFamily: "sans",
    effects: { ...NO_EFFECTS },
  },
  {
    id: "preset-violet",
    name: "暮山紫",
    description: "紫调浅色界面，柔和又有个性",
    mode: "light",
    bg: "#f3f0fa",
    surface: "#ffffff",
    surfaceMuted: "#f7f5fc",
    text: "#221c38",
    textSecondary: "#51476e",
    textMuted: "#7b7296",
    accent: "#7c3aed",
    accentHover: "#6d28d9",
    accentSoft: "#f1ebfe",
    accentText: "#6d28d9",
    radius: "lg",
    fontFamily: "sans",
    effects: { ...NO_EFFECTS },
  },
  {
    id: "preset-graphite",
    name: "石墨极客",
    description: "深灰底配翠绿终端感强调色",
    mode: "dark",
    bg: "#16181d",
    surface: "#1f232b",
    surfaceMuted: "#272c36",
    text: "#e8ecf2",
    textSecondary: "#b7c0ce",
    textMuted: "#8590a2",
    accent: "#16a34a",
    accentHover: "#15803d",
    accentSoft: "#163322",
    accentText: "#4ade80",
    radius: "sm",
    fontFamily: "mono",
    effects: { ...NO_EFFECTS },
  },
];

/** 可在插件中心安装的内置插件目录（主题包 + 外观特效） */
export const PLUGIN_CATALOG: ThemePlugin[] = [
  {
    id: "plugin-cyber-neon",
    name: "赛博霓虹主题包",
    version: "1.0.0",
    author: "Yjs Lab",
    description: "深紫蓝底 + 霓虹青强调色，自带按钮光晕特效",
    category: "theme",
    theme: {
      id: "plugin-cyber-neon",
      name: "赛博霓虹",
      description: "赛博霓虹主题包提供",
      mode: "dark",
      bg: "#0d0a1f",
      surface: "#171233",
      surfaceMuted: "#211a48",
      text: "#f2eeff",
      textSecondary: "#c8bef5",
      textMuted: "#9488c4",
      accent: "#0891b2",
      accentHover: "#0e7490",
      accentSoft: "#1b284c",
      accentText: "#22d3ee",
      radius: "md",
      fontFamily: "mono",
      effects: { glass: false, auroraBg: true, glowAccent: true, compactMode: false },
    },
  },
  {
    id: "plugin-sakura",
    name: "樱花物语主题包",
    version: "1.1.0",
    author: "Yjs Lab",
    description: "粉白柔雾底色配樱花粉强调色，圆润可爱",
    category: "theme",
    theme: {
      id: "plugin-sakura",
      name: "樱花物语",
      description: "樱花物语主题包提供",
      mode: "light",
      bg: "#fdf2f6",
      surface: "#ffffff",
      surfaceMuted: "#fdf5f8",
      text: "#3f1f2d",
      textSecondary: "#6e475a",
      textMuted: "#9c7b8b",
      accent: "#e11d48",
      accentHover: "#be123c",
      accentSoft: "#ffe4ee",
      accentText: "#be123c",
      radius: "lg",
      fontFamily: "sans",
      effects: { glass: false, auroraBg: false, glowAccent: false, compactMode: false },
    },
  },
  {
    id: "plugin-forest",
    name: "森野深林主题包",
    version: "1.0.2",
    author: "DesignKit",
    description: "墨绿暗色背景配青苔绿，沉静护眼",
    category: "theme",
    theme: {
      id: "plugin-forest",
      name: "森野深林",
      description: "森野深林主题包提供",
      mode: "dark",
      bg: "#0d1915",
      surface: "#15261f",
      surfaceMuted: "#1c3229",
      text: "#e5f3ec",
      textSecondary: "#b5d1c2",
      textMuted: "#82a692",
      accent: "#059669",
      accentHover: "#047857",
      accentSoft: "#123c2c",
      accentText: "#34d399",
      radius: "md",
      fontFamily: "sans",
      effects: { glass: false, auroraBg: false, glowAccent: false, compactMode: false },
    },
  },
  {
    id: "plugin-nordic",
    name: "北欧雪原主题包",
    version: "1.0.0",
    author: "DesignKit",
    description: "冷灰白极简配色、锐利边角，适合专注写作",
    category: "theme",
    theme: {
      id: "plugin-nordic",
      name: "北欧雪原",
      description: "北欧雪原主题包提供",
      mode: "light",
      bg: "#eceff3",
      surface: "#ffffff",
      surfaceMuted: "#f4f6f9",
      text: "#1b2430",
      textSecondary: "#3e4c59",
      textMuted: "#6b7885",
      accent: "#334155",
      accentHover: "#1e293b",
      accentSoft: "#e2e8f0",
      accentText: "#1e293b",
      radius: "sm",
      fontFamily: "sans",
      effects: { glass: false, auroraBg: false, glowAccent: false, compactMode: true },
    },
  },
  {
    id: "plugin-glass",
    name: "毛玻璃拟态插件",
    version: "1.0.0",
    author: "EffectHub",
    description: "为卡片与面板叠加半透明模糊质感，可与任意主题搭配",
    category: "effect",
    effectKey: "glass",
  },
  {
    id: "plugin-aurora",
    name: "极光氛围背景插件",
    version: "1.0.0",
    author: "EffectHub",
    description: "在页面背景叠加柔和的极光渐变光斑，随主题色变化",
    category: "effect",
    effectKey: "auroraBg",
  },
  {
    id: "plugin-glow",
    name: "主按钮霓虹光晕插件",
    version: "1.0.0",
    author: "EffectHub",
    description: "让主要操作按钮带上一层柔和的同色光晕",
    category: "effect",
    effectKey: "glowAccent",
  },
  {
    id: "plugin-compact",
    name: "紧凑信息密度插件",
    version: "1.0.0",
    author: "EffectHub",
    description: "收紧卡片内边距，让一屏展示更多内容",
    category: "effect",
    effectKey: "compactMode",
  },
];

const STORAGE_ACTIVE_ID = "yjs_docs_theme_active_id";
const STORAGE_CUSTOM = "yjs_docs_theme_custom";
const STORAGE_INSTALLED = "yjs_docs_theme_plugins_installed";
const STORAGE_IMPORTED = "yjs_docs_theme_plugins_imported";
const STORAGE_EFFECT_OVERRIDES = "yjs_docs_theme_effect_overrides";

const FONT_STACKS: Record<ThemeFontFamily, string> = {
  sans: 'Inter, "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  serif: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
  mono: '"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", monospace',
};

const RADIUS_VALUES: Record<ThemeRadius, { base: string; lg: string }> = {
  sm: { base: "4px", lg: "6px" },
  md: { base: "8px", lg: "12px" },
  lg: { base: "14px", lg: "18px" },
};

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** 两个 hex 颜色按 weight 比例混合（0~1），避免依赖浏览器 color-mix 兼容性 */
export const mixColors = (hexA: string, hexB: string, weight: number) => {
  if (!HEX_PATTERN.test(hexA) || !HEX_PATTERN.test(hexB)) return hexA;
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = parse(hexA);
  const b = parse(hexB);
  const channels = a.map((value, index) => Math.round(value + (b[index]! - value) * weight));
  return `#${channels.map((channel) => Math.max(0, Math.min(255, channel)).toString(16).padStart(2, "0")).join("")}`;
};

const withAlpha = (hex: string, alphaPercent: number) => {
  const alpha = Math.round((alphaPercent / 100) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${alpha}`;
};

export const state = reactive({
  activeThemeId: "preset-sky",
  customThemes: [] as ThemeConfig[],
  installedPluginIds: [] as string[],
  importedPlugins: [] as ThemePlugin[],
  effectOverrides: {} as Partial<Record<ThemeEffectKey, boolean>>,
  themeVersion: 0,
});

const allBuiltinIds = new Set(PLUGIN_CATALOG.map((item) => item.id));

/** 所有当前可用（已安装插件或用户自建）的主题 */
export const availableThemes = computed<ThemeConfig[]>(() => {
  const installedThemes = PLUGIN_CATALOG.filter(
    (plugin) => plugin.category === "theme" && plugin.theme && state.installedPluginIds.includes(plugin.id),
  ).map((plugin) => plugin.theme!);
  const importedThemes = state.importedPlugins
    .filter((plugin) => plugin.category === "theme" && plugin.theme)
    .map((plugin) => plugin.theme!);

  return [...PRESET_THEMES, ...state.customThemes, ...installedThemes, ...importedThemes];
});

export const activeTheme = computed<ThemeConfig>(() => {
  const found = availableThemes.value.find((item) => item.id === state.activeThemeId);
  const base = found ?? PRESET_THEMES[0]!;
  return {
    ...base,
    effects: { ...base.effects, ...state.effectOverrides },
  };
});

export const isEffectEnabled = (key: ThemeEffectKey) => activeTheme.value.effects[key];

const persist = () => {
  try {
    localStorage.setItem(STORAGE_ACTIVE_ID, state.activeThemeId);
    localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(state.customThemes));
    localStorage.setItem(STORAGE_INSTALLED, JSON.stringify(state.installedPluginIds));
    localStorage.setItem(STORAGE_IMPORTED, JSON.stringify(state.importedPlugins));
    localStorage.setItem(STORAGE_EFFECT_OVERRIDES, JSON.stringify(state.effectOverrides));
  } catch {
    // 存储不可用时仅保留本次会话内的主题状态
  }
};

export const applyThemeToDom = (theme: ThemeConfig) => {
  const root = document.documentElement;
  const isDark = theme.mode === "dark";
  const styles: Record<string, string> = {
    "--app-bg": theme.bg,
    "--app-surface": theme.surface,
    "--app-surface-muted": theme.surfaceMuted,
    "--app-surface-glass": withAlpha(theme.surface, 76),
    "--app-surface-hover": mixColors(theme.surface, theme.text, isDark ? 0.1 : 0.06),
    "--app-border": mixColors(theme.surface, theme.text, isDark ? 0.16 : 0.13),
    "--app-text": theme.text,
    "--app-text-secondary": theme.textSecondary,
    "--app-text-muted": theme.textMuted,
    "--app-accent": theme.accent,
    "--app-accent-hover": theme.accentHover,
    "--app-accent-soft": theme.accentSoft,
    "--app-accent-text": theme.accentText,
    "--app-accent-glow": withAlpha(theme.accent, 32),
    "--app-solid-dark": isDark ? "#334155" : "#0f172a",
    "--app-radius": RADIUS_VALUES[theme.radius].base,
    "--app-radius-lg": RADIUS_VALUES[theme.radius].lg,
    "--app-font-family": FONT_STACKS[theme.fontFamily],
    "--app-aurora-bg": `radial-gradient(circle at 15% 10%, ${withAlpha(theme.accent, isDark ? 22 : 14)} 0, transparent 38%), radial-gradient(circle at 88% 12%, ${withAlpha(theme.accentText, isDark ? 14 : 10)} 0, transparent 32%), radial-gradient(circle at 50% 92%, ${withAlpha(theme.accent, isDark ? 14 : 8)} 0, transparent 36%), ${theme.bg}`,
  };

  for (const [key, value] of Object.entries(styles)) {
    root.style.setProperty(key, value);
  }
  root.style.colorScheme = theme.mode;
  root.dataset.themeMode = theme.mode;
  root.dataset.themeId = theme.id;
  root.dataset.themeReady = "true";
  root.dataset.effectGlass = String(theme.effects.glass);
  root.dataset.effectAurora = String(theme.effects.auroraBg);
  root.dataset.effectGlow = String(theme.effects.glowAccent);
  root.dataset.effectCompact = String(theme.effects.compactMode);
};

const applyCurrent = () => {
  applyThemeToDom(activeTheme.value);
  state.themeVersion += 1;
  persist();
};

export const setActiveTheme = (themeId: string) => {
  state.activeThemeId = themeId;
  // 切换基础主题时清空上一主题遗留的独立特效覆盖
  state.effectOverrides = {};
  applyCurrent();
};

export const toggleEffect = (key: ThemeEffectKey) => {
  const baseTheme = availableThemes.value.find((item) => item.id === state.activeThemeId);
  const baseValue = baseTheme?.effects[key] ?? false;
  const currentValue = state.effectOverrides[key] ?? baseValue;
  state.effectOverrides = { ...state.effectOverrides, [key]: !currentValue };
  applyCurrent();
};

export const installPlugin = (pluginId: string) => {
  const plugin = state.importedPlugins.find((item) => item.id === pluginId)
    ?? PLUGIN_CATALOG.find((item) => item.id === pluginId);
  if (!plugin) throw new Error("插件不存在");

  if (plugin.category === "theme" && plugin.theme) {
    if (!state.installedPluginIds.includes(plugin.id) && !state.importedPlugins.some((item) => item.id === plugin.id)) {
      state.installedPluginIds = [...state.installedPluginIds, plugin.id];
    }
    // 安装主题包插件后直接应用该主题
    setActiveTheme(plugin.id);
    return;
  }

  if (plugin.category === "effect" && plugin.effectKey) {
    if (!state.installedPluginIds.includes(plugin.id)) {
      state.installedPluginIds = [...state.installedPluginIds, plugin.id];
    }
    state.effectOverrides = { ...state.effectOverrides, [plugin.effectKey]: true };
    applyCurrent();
  }
};

export const uninstallPlugin = (pluginId: string) => {
  state.installedPluginIds = state.installedPluginIds.filter((id) => id !== pluginId);
  const imported = state.importedPlugins.find((item) => item.id === pluginId);
  state.importedPlugins = state.importedPlugins.filter((item) => item.id !== pluginId);

  const catalogPlugin = PLUGIN_CATALOG.find((item) => item.id === pluginId);
  const effectKey = catalogPlugin?.effectKey ?? imported?.effectKey;
  if (effectKey) {
    const next = { ...state.effectOverrides };
    delete next[effectKey];
    state.effectOverrides = next;
  }

  const stillAvailable = availableThemes.value.some((item) => item.id === state.activeThemeId);
  if (!stillAvailable) {
    state.activeThemeId = "preset-sky";
  }
  applyCurrent();
};

export const isPluginInstalled = (pluginId: string) => {
  const imported = state.importedPlugins.some((item) => item.id === pluginId);
  if (imported) return true;
  return state.installedPluginIds.includes(pluginId);
};

export const saveCustomTheme = (config: ThemeConfig) => {
  const id = config.id.startsWith("custom-") ? config.id : `custom-${Date.now()}`;
  const theme: ThemeConfig = { ...config, id, effects: { ...config.effects } };
  const index = state.customThemes.findIndex((item) => item.id === id);
  if (index >= 0) {
    state.customThemes.splice(index, 1, theme);
  } else {
    state.customThemes.push(theme);
  }
  state.effectOverrides = {};
  state.activeThemeId = id;
  applyCurrent();
  return id;
};

export const deleteCustomTheme = (themeId: string) => {
  state.customThemes = state.customThemes.filter((item) => item.id !== themeId);
  if (state.activeThemeId === themeId) {
    state.activeThemeId = "preset-sky";
  }
  applyCurrent();
};

const sanitizeHex = (value: unknown, fallback: string) =>
  typeof value === "string" && HEX_PATTERN.test(value) ? value : fallback;

const sanitizeString = (value: unknown, fallback: string, maxLen = 40) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, maxLen) : fallback;

/** 白名单校验外部导入或存储的主题数据，杜绝任意 CSS/脚本注入 */
const sanitizeTheme = (raw: unknown, fallbackId?: string, fallbackName?: string): ThemeConfig => {
  if (!raw || typeof raw !== "object") throw new Error("主题数据格式不正确");
  const obj = raw as Record<string, unknown>;
  const fallback = PRESET_THEMES[0]!;
  const effectsObj = (obj.effects && typeof obj.effects === "object" ? obj.effects : {}) as Record<string, unknown>;

  return {
    id: fallbackId ?? sanitizeString(obj.id, `imported-${Date.now()}`, 40),
    name: sanitizeString(obj.name, fallbackName ?? "自定义主题", 24),
    description: sanitizeString(obj.description, "导入的主题", 80),
    mode: obj.mode === "dark" ? "dark" : "light",
    bg: sanitizeHex(obj.bg, fallback.bg),
    surface: sanitizeHex(obj.surface, fallback.surface),
    surfaceMuted: sanitizeHex(obj.surfaceMuted, fallback.surfaceMuted),
    text: sanitizeHex(obj.text, fallback.text),
    textSecondary: sanitizeHex(obj.textSecondary, fallback.textSecondary),
    textMuted: sanitizeHex(obj.textMuted, fallback.textMuted),
    accent: sanitizeHex(obj.accent, fallback.accent),
    accentHover: sanitizeHex(obj.accentHover, fallback.accentHover),
    accentSoft: sanitizeHex(obj.accentSoft, fallback.accentSoft),
    accentText: sanitizeHex(obj.accentText, fallback.accentText),
    radius: obj.radius === "sm" || obj.radius === "lg" ? obj.radius : "md",
    fontFamily: obj.fontFamily === "serif" || obj.fontFamily === "mono" ? obj.fontFamily : "sans",
    effects: {
      glass: Boolean(effectsObj.glass),
      auroraBg: Boolean(effectsObj.auroraBg),
      glowAccent: Boolean(effectsObj.glowAccent),
      compactMode: Boolean(effectsObj.compactMode),
    },
  };
};

export const exportCurrentAsPluginJson = () => {
  const current = activeTheme.value;
  const plugin: ThemePlugin = {
    id: `plugin-imported-${Date.now().toString(36)}`,
    name: `${current.name} 主题包`,
    version: "1.0.0",
    author: "Local Export",
    description: current.description || "导出自定义主题包",
    category: "theme",
    theme: { ...current, id: `plugin-imported-${Date.now().toString(36)}` },
  };
  return JSON.stringify(
    {
      format: "yjs-docs-theme-plugin",
      schemaVersion: 1,
      plugin,
    },
    null,
    2,
  );
};

export const importPluginFromJson = (rawText: string) => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("JSON 格式有误，请检查文件内容");
  }

  const root = (parsed ?? {}) as Record<string, unknown>;
  const body = (root.plugin && typeof root.plugin === "object" ? root.plugin : root) as Record<string, unknown>;
  if (!body || typeof body !== "object") throw new Error("不是有效的插件描述文件");

  const category = body.category === "effect" ? "effect" : body.category === "theme" ? "theme" : body.theme ? "theme" : body.effectKey ? "effect" : null;
  if (!category) throw new Error("缺少插件类型 category（theme 或 effect）");

  const baseId = sanitizeString(body.id, `imported-${Date.now().toString(36)}`, 40).replace(/[^a-zA-Z0-9_-]/g, "_");
  // 避免与目录内置 id 或已有导入冲突
  let uniqueId = baseId.startsWith("plugin-") && allBuiltinIds.has(baseId) ? `imported-${baseId.slice(7)}` : baseId;
  if (uniqueId === "preset-sky" || uniqueId.startsWith("preset-") || state.importedPlugins.some((p) => p.id === uniqueId)) {
    uniqueId = `${uniqueId}-${Date.now().toString(36).slice(-4)}`;
  }

  let plugin: ThemePlugin;
  if (category === "theme") {
    const pluginName = sanitizeString(body.name, "导入的主题", 24);
    const theme = sanitizeTheme(body.theme ?? body, uniqueId, pluginName);
    theme.id = uniqueId;
    if (typeof (body.theme as Record<string, unknown> | undefined)?.description !== "string" && typeof body.description === "string") {
      theme.description = sanitizeString(body.description, theme.description, 80);
    }
    plugin = {
      id: uniqueId,
      name: sanitizeString(body.name, `${theme.name} 主题包`, 30),
      version: sanitizeString(body.version, "1.0.0", 16),
      author: sanitizeString(body.author, "Community", 24),
      description: sanitizeString(body.description, "外部导入的主题插件", 100),
      category: "theme",
      theme,
    };
  } else {
    const allowedEffects: ThemeEffectKey[] = ["glass", "auroraBg", "glowAccent", "compactMode"];
    const effectKey = allowedEffects.includes(body.effectKey as ThemeEffectKey)
      ? (body.effectKey as ThemeEffectKey)
      : null;
    if (!effectKey) throw new Error("特效插件缺少合法的 effectKey");
    plugin = {
      id: uniqueId,
      name: sanitizeString(body.name, "自定义外观特效插件", 30),
      version: sanitizeString(body.version, "1.0.0", 16),
      author: sanitizeString(body.author, "Community", 24),
      description: sanitizeString(body.description, "外部导入的外观特效插件", 100),
      category: "effect",
      effectKey,
    };
  }

  state.importedPlugins.push(plugin);
  installPlugin(plugin.id);
  persist();
  return plugin;
};

export const initTheme = () => {
  try {
    const rawCustom = localStorage.getItem(STORAGE_CUSTOM);
    if (rawCustom) {
      const parsed = JSON.parse(rawCustom) as unknown[];
      if (Array.isArray(parsed)) {
        state.customThemes = parsed.map((item) => {
          try {
            return sanitizeTheme(item);
          } catch {
            return null;
          }
        }).filter((item): item is ThemeConfig => item !== null);
      }
    }

    const rawInstalled = localStorage.getItem(STORAGE_INSTALLED);
    if (rawInstalled) {
      const parsed = JSON.parse(rawInstalled);
      if (Array.isArray(parsed)) state.installedPluginIds = parsed.filter((id) => typeof id === "string");
    }

    const rawImported = localStorage.getItem(STORAGE_IMPORTED);
    if (rawImported) {
      const parsed = JSON.parse(rawImported) as unknown[];
      if (Array.isArray(parsed)) {
        const validPlugins: ThemePlugin[] = [];
        for (const item of parsed) {
          try {
            // 复用单条导入校验并去掉副作用：先临时摘除再恢复
            const root = item as Record<string, unknown>;
            if (root && (root.category === "theme" || root.category === "effect")) {
              validPlugins.push(item as ThemePlugin);
            }
          } catch {
            // 忽略非法记录
          }
        }
        state.importedPlugins = validPlugins
          .map((item) => {
            try {
              if (item.category === "theme" && item.theme) {
                const theme = sanitizeTheme(item.theme, item.id);
                theme.id = item.id;
                return { ...item, theme };
              }
              if (item.category === "effect" && item.effectKey) return item;
            } catch {
              // ignore
            }
            return null;
          })
          .filter((item): item is ThemePlugin => item !== null);
      }
    }

    const rawEffects = localStorage.getItem(STORAGE_EFFECT_OVERRIDES);
    if (rawEffects) {
      const parsed = JSON.parse(rawEffects) as Record<string, unknown>;
      const clean: Partial<Record<ThemeEffectKey, boolean>> = {};
      for (const key of ["glass", "auroraBg", "glowAccent", "compactMode"] as ThemeEffectKey[]) {
        if (typeof parsed[key] === "boolean") clean[key] = parsed[key] as boolean;
      }
      state.effectOverrides = clean;
    }

    state.activeThemeId = localStorage.getItem(STORAGE_ACTIVE_ID) || "preset-sky";
  } catch {
    state.activeThemeId = "preset-sky";
  }

  applyCurrent();
};
