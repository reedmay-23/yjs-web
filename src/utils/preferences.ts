import { reactive } from "vue";

export type DefaultSection = "documents" | "team";
export type DocumentViewMode = "grid" | "list";
export type DocumentSortMode = "updatedAt" | "title";
export type EditorPageWidth = "standard" | "wide" | "full";

export interface UserPreferences {
  defaultSection: DefaultSection;
  documentView: DocumentViewMode;
  documentSort: DocumentSortMode;
  editorFontSize: number;
  editorPageWidth: EditorPageWidth;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultSection: "documents",
  documentView: "grid",
  documentSort: "updatedAt",
  editorFontSize: 16,
  editorPageWidth: "standard",
};

export const EDITOR_PAGE_WIDTH_PX: Record<EditorPageWidth, string> = {
  standard: "880px",
  wide: "1080px",
  full: "100%",
};

const STORAGE_PREFIX = "yjs_docs_preferences:";

export const preferences = reactive<UserPreferences>({ ...DEFAULT_PREFERENCES });

let activeAccount = "";

const storageKey = (account: string) => `${STORAGE_PREFIX}${account}`;

const isValidPreference = (value: UserPreferences): UserPreferences => ({
  defaultSection: value.defaultSection === "team" ? "team" : "documents",
  documentView: value.documentView === "list" ? "list" : "grid",
  documentSort: value.documentSort === "title" ? "title" : "updatedAt",
  editorFontSize: [14, 15, 16, 18].includes(Number(value.editorFontSize)) ? Number(value.editorFontSize) : 16,
  editorPageWidth:
    value.editorPageWidth === "wide" || value.editorPageWidth === "full" ? value.editorPageWidth : "standard",
});

export const loadPreferences = (account: string) => {
  activeAccount = account;
  let stored: Partial<UserPreferences> = {};

  try {
    const raw = localStorage.getItem(storageKey(account));
    if (raw) stored = JSON.parse(raw) as Partial<UserPreferences>;
  } catch {
    stored = {};
  }

  Object.assign(preferences, DEFAULT_PREFERENCES, isValidPreference({ ...DEFAULT_PREFERENCES, ...stored }));
};

export const savePreferences = (patch: Partial<UserPreferences>) => {
  Object.assign(preferences, patch);
  Object.assign(preferences, isValidPreference(preferences));

  if (!activeAccount) return;

  try {
    localStorage.setItem(storageKey(activeAccount), JSON.stringify({ ...preferences }));
  } catch {
    // localStorage 不可用时仅保留本次会话内的内存偏好
  }
};

export const resetPreferences = () => {
  savePreferences({ ...DEFAULT_PREFERENCES });
};
