<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  changePassword,
  getAccessToken,
  getCurrentUser,
  getRefreshToken,
  updateProfile,
  type CurrentUserProfile,
} from "@/services/api";
import { getApiErrorMessage, toInitials } from "@/utils/workspace";
import ThemeSettingsSection from "@/components/Theme/ThemeSettingsSection.vue";
import {
  EDITOR_PAGE_WIDTH_PX,
  preferences,
  resetPreferences,
  savePreferences,
  type DocumentSortMode,
  type DocumentViewMode,
  type EditorPageWidth,
} from "@/utils/preferences";
import IconCheck from "~icons/tabler/check";
import IconDeviceDesktop from "~icons/tabler/device-desktop";
import IconEye from "~icons/tabler/eye";
import IconEyeOff from "~icons/tabler/eye-off";
import IconLayoutGrid from "~icons/tabler/layout-grid";
import IconList from "~icons/tabler/list";
import IconLock from "~icons/tabler/lock";
import IconLogout from "~icons/tabler/logout";
import IconRefresh from "~icons/tabler/refresh";
import IconShieldCheck from "~icons/tabler/shield-check";
import IconUser from "~icons/tabler/user";

const props = defineProps<{
  currentAccount: string;
  focusTheme?: boolean;
}>();

const themeSectionRef = ref<HTMLElement | null>(null);

const scrollToThemeIfNeeded = async (shouldScroll?: boolean) => {
  if (!shouldScroll) return;
  await nextTick();
  themeSectionRef.value?.scrollIntoView({ behavior: "smooth", block: "start" });
};

onMounted(() => {
  void scrollToThemeIfNeeded(props.focusTheme);
});

watch(() => props.focusTheme, (value) => {
  if (value) void scrollToThemeIfNeeded(value);
});

const emit = defineEmits<{
  (event: "logout"): void;
}>();

// ── 个人资料 ──

const profile = ref<CurrentUserProfile | null>(null);
const profileLoading = ref(true);
const usernameDraft = ref("");
const isSavingProfile = ref(false);
const profileFeedback = ref<{ type: "success" | "error"; text: string } | null>(null);

const loadProfile = async () => {
  profileLoading.value = true;
  try {
    const me = await getCurrentUser();
    profile.value = me;
    usernameDraft.value = me.username;
  } catch (error) {
    profileFeedback.value = { type: "error", text: getApiErrorMessage(error, "获取用户信息失败") };
  } finally {
    profileLoading.value = false;
  }
};

const saveProfile = async () => {
  profileFeedback.value = null;
  const username = usernameDraft.value.trim();
  if (!username) {
    profileFeedback.value = { type: "error", text: "用户名不能为空" };
    return;
  }
  if (username.length > 50) {
    profileFeedback.value = { type: "error", text: "用户名最多 50 个字符" };
    return;
  }

  isSavingProfile.value = true;
  try {
    const updated = await updateProfile({ username });
    profile.value = updated;
    usernameDraft.value = updated.username;
    profileFeedback.value = { type: "success", text: "个人资料已保存" };
  } catch (error) {
    profileFeedback.value = { type: "error", text: getApiErrorMessage(error, "保存失败，请稍后重试") };
  } finally {
    isSavingProfile.value = false;
  }
};

onMounted(loadProfile);

// ── 修改密码 ──

const passwordForm = ref({ currentPassword: "", newPassword: "", confirmPassword: "" });
const showPasswords = ref(false);
const isChangingPassword = ref(false);
const passwordFeedback = ref<{ type: "success" | "error"; text: string } | null>(null);
let logoutTimer: ReturnType<typeof window.setTimeout> | null = null;

const clearPasswordFeedbackTimer = () => {
  if (logoutTimer) {
    window.clearTimeout(logoutTimer);
    logoutTimer = null;
  }
};

const submitPasswordChange = async () => {
  passwordFeedback.value = null;
  const { currentPassword, newPassword, confirmPassword } = passwordForm.value;

  if (!currentPassword) {
    passwordFeedback.value = { type: "error", text: "请输入当前密码" };
    return;
  }
  if (newPassword.length < 6 || newPassword.length > 20) {
    passwordFeedback.value = { type: "error", text: "新密码长度需为 6-20 个字符" };
    return;
  }
  if (newPassword === currentPassword) {
    passwordFeedback.value = { type: "error", text: "新密码不能与当前密码相同" };
    return;
  }
  if (newPassword !== confirmPassword) {
    passwordFeedback.value = { type: "error", text: "两次输入的新密码不一致" };
    return;
  }

  isChangingPassword.value = true;
  try {
    await changePassword({ currentPassword, newPassword });
    passwordForm.value = { currentPassword: "", newPassword: "", confirmPassword: "" };
    passwordFeedback.value = { type: "success", text: "密码修改成功，正在退出登录，请使用新密码重新登录..." };
    logoutTimer = window.setTimeout(() => emit("logout"), 1800);
  } catch (error) {
    passwordFeedback.value = { type: "error", text: getApiErrorMessage(error, "修改密码失败") };
  } finally {
    isChangingPassword.value = false;
  }
};

onBeforeUnmount(clearPasswordFeedbackTimer);

// ── 偏好设置 ──

const preferenceNotice = ref("");
let noticeTimer: ReturnType<typeof window.setTimeout> | null = null;

const notifyPreferenceSaved = (text = "偏好已自动保存并立即生效") => {
  preferenceNotice.value = text;
  if (noticeTimer) window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    preferenceNotice.value = "";
    noticeTimer = null;
  }, 2200);
};

onBeforeUnmount(() => {
  if (noticeTimer) window.clearTimeout(noticeTimer);
});

const setDefaultSection = (value: "documents" | "team") => {
  savePreferences({ defaultSection: value });
  notifyPreferenceSaved();
};
const setDocumentView = (value: DocumentViewMode) => {
  savePreferences({ documentView: value });
  notifyPreferenceSaved();
};
const setDocumentSort = (value: DocumentSortMode) => {
  savePreferences({ documentSort: value });
  notifyPreferenceSaved();
};
const setEditorFontSize = (value: number) => {
  savePreferences({ editorFontSize: value });
  notifyPreferenceSaved();
};
const setEditorPageWidth = (value: EditorPageWidth) => {
  savePreferences({ editorPageWidth: value });
  notifyPreferenceSaved();
};
const handleResetPreferences = () => {
  resetPreferences();
  notifyPreferenceSaved("已恢复默认偏好");
};

// ── 会话信息 ──

const decodeJwtExp = (token: string | null): number | null => {
  if (!token) return null;
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(window.atob(base64)) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

const formatTimestamp = (timestamp: number | null) => {
  if (!timestamp) return "未知";
  return new Date(timestamp).toLocaleString("zh-CN", { hour12: false });
};

const accessTokenExpiry = computed(() => formatTimestamp(decodeJwtExp(getAccessToken())));
const refreshTokenExpiry = computed(() => formatTimestamp(decodeJwtExp(getRefreshToken())));
const displayAccount = computed(() => profile.value?.account ?? props.currentAccount);
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-6">
    <div ref="themeSectionRef" class="scroll-mt-6">
      <ThemeSettingsSection />
    </div>
    <Transition name="fade">
      <div
        v-if="preferenceNotice"
        class="sticky top-0 z-20 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 shadow-sm"
      >
        <IconCheck class="h-4 w-4" />
        {{ preferenceNotice }}
      </div>
    </Transition>

    <!-- 个人资料 -->
    <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
      <div class="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
        <div class="grid h-9 w-9 place-items-center rounded-lg bg-sky-50 text-sky-600">
          <IconUser class="h-5 w-5" />
        </div>
        <div>
          <h3 class="text-base font-semibold text-slate-900">个人资料</h3>
          <p class="text-xs text-slate-500">查看登录账号并修改你的展示用户名</p>
        </div>
      </div>

      <div class="p-6">
        <div class="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div class="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-slate-950 text-xl font-semibold text-white">
            {{ toInitials(displayAccount) }}
          </div>

          <form class="min-w-0 flex-1 space-y-4" @submit.prevent="saveProfile">
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block">
                <span class="text-xs font-medium text-slate-500">登录账号</span>
                <input
                  :value="displayAccount"
                  disabled
                  class="mt-1.5 h-10 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
                />
              </label>
              <label class="block">
                <span class="text-xs font-medium text-slate-500">展示用户名</span>
                <input
                  v-model="usernameDraft"
                  :disabled="profileLoading || isSavingProfile"
                  maxlength="50"
                  placeholder="用于搜索与成员列表展示"
                  class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100 disabled:bg-slate-50"
                />
              </label>
            </div>
            <p class="text-xs text-slate-400">
              用户 ID：{{ profile?.id ?? "-" }} · 登录账号用于身份认证不可修改；展示用户名可在成员搜索中被检索。
            </p>

            <p
              v-if="profileFeedback"
              :class="['rounded-lg px-3 py-2 text-xs', profileFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700']"
            >
              {{ profileFeedback.text }}
            </p>

            <div class="flex justify-end">
              <button
                type="submit"
                class="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                :disabled="profileLoading || isSavingProfile"
              >
                {{ isSavingProfile ? "保存中..." : "保存资料" }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>

    <div class="grid items-start gap-6 xl:grid-cols-2">
      <!-- 账户安全 -->
      <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div class="grid h-9 w-9 place-items-center rounded-lg bg-amber-50 text-amber-600">
            <IconLock class="h-5 w-5" />
          </div>
          <div>
            <h3 class="text-base font-semibold text-slate-900">账户安全</h3>
            <p class="text-xs text-slate-500">定期更换密码以保护账号安全</p>
          </div>
        </div>

        <form class="space-y-4 p-6" @submit.prevent="submitPasswordChange">
          <label class="block">
            <span class="text-xs font-medium text-slate-500">当前密码</span>
            <div class="relative mt-1.5">
              <input
                v-model="passwordForm.currentPassword"
                :type="showPasswords ? 'text' : 'password'"
                autocomplete="current-password"
                class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-3 pr-10 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                placeholder="输入当前登录密码"
              />
            </div>
          </label>

          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="text-xs font-medium text-slate-500">新密码</span>
              <input
                v-model="passwordForm.newPassword"
                :type="showPasswords ? 'text' : 'password'"
                autocomplete="new-password"
                maxlength="20"
                class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                placeholder="6-20 位"
              />
            </label>
            <label class="block">
              <span class="text-xs font-medium text-slate-500">确认新密码</span>
              <input
                v-model="passwordForm.confirmPassword"
                :type="showPasswords ? 'text' : 'password'"
                autocomplete="new-password"
                maxlength="20"
                class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                placeholder="再次输入新密码"
              />
            </label>
          </div>

          <div class="flex items-center justify-between">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-800"
              @click="showPasswords = !showPasswords"
            >
              <component :is="showPasswords ? IconEyeOff : IconEye" class="h-4 w-4" />
              {{ showPasswords ? "隐藏密码" : "显示密码" }}
            </button>
            <span class="text-[11px] text-slate-400">修改后需重新登录</span>
          </div>

          <p
            v-if="passwordFeedback"
            :class="['rounded-lg px-3 py-2 text-xs leading-5', passwordFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700']"
          >
            {{ passwordFeedback.text }}
          </p>

          <div class="flex justify-end">
            <button
              type="submit"
              class="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              :disabled="isChangingPassword"
            >
              {{ isChangingPassword ? "提交中..." : "修改密码" }}
            </button>
          </div>
        </form>
      </section>

      <!-- 当前会话 -->
      <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div class="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
            <IconShieldCheck class="h-5 w-5" />
          </div>
          <div>
            <h3 class="text-base font-semibold text-slate-900">登录会话</h3>
            <p class="text-xs text-slate-500">当前浏览器标签页的令牌状态</p>
          </div>
        </div>

        <div class="space-y-3 p-6 text-sm">
          <div class="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-4 py-3">
            <span class="text-slate-500">登录状态</span>
            <span class="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span class="h-2 w-2 rounded-full bg-emerald-500" />已登录
            </span>
          </div>
          <div class="flex items-center justify-between gap-4 px-4">
            <span class="text-slate-500">访问令牌有效期至</span>
            <span class="text-xs font-medium text-slate-800">{{ accessTokenExpiry }}</span>
          </div>
          <div class="flex items-center justify-between gap-4 px-4">
            <span class="text-slate-500">刷新令牌有效期至</span>
            <span class="text-xs font-medium text-slate-800">{{ refreshTokenExpiry }}</span>
          </div>
          <p class="px-4 text-xs leading-5 text-slate-400">
            访问令牌过期时会自动静默刷新；关闭浏览器标签页后登录态不会保留。
          </p>

          <div class="flex justify-end pt-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
              @click="emit('logout')"
            >
              <IconLogout class="h-4 w-4" />
              退出当前账号
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- 界面与文档偏好 -->
    <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
      <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div class="flex items-center gap-3">
          <div class="grid h-9 w-9 place-items-center rounded-lg bg-sky-50 text-sky-600">
            <IconDeviceDesktop class="h-5 w-5" />
          </div>
          <div>
            <h3 class="text-base font-semibold text-slate-900">界面与文档偏好</h3>
            <p class="text-xs text-slate-500">保存在当前浏览器中，按账号独立记录</p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          @click="handleResetPreferences"
        >
          <IconRefresh class="h-3.5 w-3.5" />
          恢复默认
        </button>
      </div>

      <div class="grid gap-6 p-6 md:grid-cols-3">
        <div>
          <p class="text-sm font-medium text-slate-800">默认首页</p>
          <p class="mt-0.5 text-xs text-slate-400">进入工作台时首先展示的页面</p>
          <div class="mt-3 space-y-2">
            <button
              v-for="option in ([
                { value: 'documents', label: '文档首页' },
                { value: 'team', label: '团队空间' },
              ] as const)"
              :key="option.value"
              type="button"
              :class="[
                'flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm transition',
                preferences.defaultSection === option.value ? 'border-sky-500 bg-sky-50 font-semibold text-sky-700' : 'border-slate-200 text-slate-700 hover:border-slate-300',
              ]"
              @click="setDefaultSection(option.value)"
            >
              {{ option.label }}
              <IconCheck v-if="preferences.defaultSection === option.value" class="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <p class="text-sm font-medium text-slate-800">文档展示方式</p>
          <p class="mt-0.5 text-xs text-slate-400">文档列表的默认排版</p>
          <div class="mt-3 space-y-2">
            <button
              v-for="option in ([
                { value: 'grid', label: '卡片视图' },
                { value: 'list', label: '紧凑列表' },
              ] as const)"
              :key="option.value"
              type="button"
              :class="[
                'flex w-full items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition',
                preferences.documentView === option.value ? 'border-sky-500 bg-sky-50 font-semibold text-sky-700' : 'border-slate-200 text-slate-700 hover:border-slate-300',
              ]"
              @click="setDocumentView(option.value)"
            >
              <component :is="option.value === 'grid' ? IconLayoutGrid : IconList" class="h-4 w-4" />
              <span class="flex-1 text-left">{{ option.label }}</span>
              <IconCheck v-if="preferences.documentView === option.value" class="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <p class="text-sm font-medium text-slate-800">默认排序</p>
          <p class="mt-0.5 text-xs text-slate-400">文档首页列表的排列顺序</p>
          <div class="mt-3 space-y-2">
            <button
              v-for="option in ([
                { value: 'updatedAt', label: '最近更新优先' },
                { value: 'title', label: '按文档名称' },
              ] as const)"
              :key="option.value"
              type="button"
              :class="[
                'flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm transition',
                preferences.documentSort === option.value ? 'border-sky-500 bg-sky-50 font-semibold text-sky-700' : 'border-slate-200 text-slate-700 hover:border-slate-300',
              ]"
              @click="setDocumentSort(option.value)"
            >
              {{ option.label }}
              <IconCheck v-if="preferences.documentSort === option.value" class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 编辑器偏好 -->
    <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
      <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div>
          <h3 class="text-base font-semibold text-slate-900">编辑器外观</h3>
          <p class="text-xs text-slate-500">调整正文阅读字号与页面宽度，打开文档时立即生效</p>
        </div>
      </div>

      <div class="grid items-start gap-6 p-6 lg:grid-cols-2">
        <div class="space-y-5">
          <div>
            <p class="text-sm font-medium text-slate-800">正文字号</p>
            <div class="mt-2.5 flex flex-wrap gap-2">
              <button
                v-for="size in [14, 15, 16, 18]"
                :key="size"
                type="button"
                :class="[
                  'h-9 rounded-lg border px-4 text-sm font-medium transition',
                  preferences.editorFontSize === size ? 'border-sky-500 bg-sky-50 text-sky-700 ring-1 ring-sky-200' : 'border-slate-200 text-slate-700 hover:border-slate-300',
                ]"
                @click="setEditorFontSize(size)"
              >
                {{ size }}px
              </button>
            </div>
          </div>

          <div>
            <p class="text-sm font-medium text-slate-800">页面宽度</p>
            <div class="mt-2.5 grid grid-cols-3 gap-2">
              <button
                v-for="option in ([
                  { value: 'standard', label: '标准宽度' },
                  { value: 'wide', label: '宽幅页面' },
                  { value: 'full', label: '通栏显示' },
                ] as const)"
                :key="option.value"
                type="button"
                :class="[
                  'h-9 rounded-lg border px-2 text-xs font-medium transition',
                  preferences.editorPageWidth === option.value ? 'border-sky-500 bg-sky-50 text-sky-700 ring-1 ring-sky-200' : 'border-slate-200 text-slate-700 hover:border-slate-300',
                ]"
                @click="setEditorPageWidth(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200 bg-slate-100/70 p-4">
          <p class="mb-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">实时预览</p>
          <div class="overflow-hidden rounded-lg bg-white p-3 shadow-sm">
            <div
              class="mx-auto rounded border border-slate-100 px-4 py-3 text-slate-700 transition-all"
              :style="{
                fontSize: `${preferences.editorFontSize}px`,
                maxWidth: EDITOR_PAGE_WIDTH_PX[preferences.editorPageWidth],
              }"
            >
              <p class="font-semibold text-slate-900">协同编辑让想法汇聚</p>
              <p class="mt-1.5 leading-relaxed text-slate-600">
                多人实时协作时，每一段文字、每一条批注都会通过 Yjs 自动同步到团队成员的屏幕上。
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
