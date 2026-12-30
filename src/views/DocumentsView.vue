<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  clearAuthTokens,
  createDocument as createDocumentApi,
  deleteDocument as deleteDocumentApi,
  getDocumentList,
  getDocumentStatistics,
} from "@/services/api";
import { clearCurrentAccount, getCurrentAccount } from "@/utils/session";
import { loadPreferences, preferences, savePreferences } from "@/utils/preferences";
import SettingsPanel from "@/components/Workspace/SettingsPanel.vue";
import TeamSpacePanel from "@/components/Workspace/TeamSpacePanel.vue";
import {
  getApiErrorMessage,
  mapDocument,
  roleClass,
  roleText,
  statusClass,
  statusText,
  toInitials,
  type DocumentItem,
} from "@/utils/workspace";
import IconBrandGoogleDrive from "~icons/tabler/brand-google-drive";
import IconClock from "~icons/tabler/clock";
import IconFileText from "~icons/tabler/file-text";
import IconLayoutDashboard from "~icons/tabler/layout-dashboard";
import IconLayoutGrid from "~icons/tabler/layout-grid";
import IconList from "~icons/tabler/list";
import IconLogout from "~icons/tabler/logout";
import IconPlus from "~icons/tabler/plus";
import IconSearch from "~icons/tabler/search";
import IconSettings from "~icons/tabler/settings";
import IconTrash from "~icons/tabler/trash";
import IconUsers from "~icons/tabler/users";
import IconX from "~icons/tabler/x";

type WorkspaceSection = "documents" | "team" | "settings";

const router = useRouter();
const route = useRoute();
const documents = ref<DocumentItem[]>([]);
const searchText = ref("");
const isLoadingDocuments = ref(false);
const isCreatingDocument = ref(false);
const isCreateDialogOpen = ref(false);
const isDeletingDocumentId = ref<string | null>(null);
const errorMessage = ref("");
const currentAccount = ref(getCurrentAccount());
const onlineCount = ref(0);
const todayUpdatedCount = ref(0);
const activeSection = ref<WorkspaceSection>("documents");
const currentAccountInitials = computed(() => toInitials(currentAccount.value));

const createDocumentForm = ref({
  title: "",
});

const headerContent = computed<Record<WorkspaceSection, { eyebrow: string; title: string }>>(() => ({
  documents: { eyebrow: "工作台", title: "文档列表" },
  team: { eyebrow: "团队协作", title: "团队空间" },
  settings: { eyebrow: "偏好与账户", title: "设置" },
}));

const sectionNavItems = computed(() => [
  { key: "documents" as const, label: "文档首页", icon: IconLayoutDashboard },
  { key: "team" as const, label: "团队空间", icon: IconUsers },
  { key: "settings" as const, label: "设置", icon: IconSettings },
]);

const switchSection = (section: WorkspaceSection) => {
  activeSection.value = section;
  errorMessage.value = "";
};

const filteredDocuments = computed(() => {
  const keyword = searchText.value.trim().toLowerCase();
  const matched = keyword
    ? documents.value.filter((document) => {
        return [document.title, document.summary, document.owner]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      })
    : [...documents.value];

  if (preferences.documentSort === "title") {
    matched.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
  }

  return matched;
});

const loadStatistics = async () => {
  try {
    const stats = await getDocumentStatistics();
    onlineCount.value = stats.onlineCollaborators ?? 0;
    todayUpdatedCount.value = stats.todayUpdatedDocuments ?? 0;
  } catch {
    // 统计接口失败时保留前端已知计数，不阻塞列表
    onlineCount.value = 0;
  }
};

const loadDocuments = async () => {
  isLoadingDocuments.value = true;
  errorMessage.value = "";

  try {
    const list = await getDocumentList();
    documents.value = list.map((document, index) => mapDocument(document, index, currentAccount.value));
    void loadStatistics();
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, "获取文档列表失败");
    documents.value = [];
  } finally {
    isLoadingDocuments.value = false;
  }
};

const openCreateDocumentDialog = () => {
  errorMessage.value = "";
  createDocumentForm.value.title = "";
  isCreateDialogOpen.value = true;
};

const closeCreateDocumentDialog = () => {
  if (isCreatingDocument.value) {
    return;
  }

  isCreateDialogOpen.value = false;
  createDocumentForm.value.title = "";
};

const createDocument = async () => {
  const title = createDocumentForm.value.title.trim();

  if (!title) {
    errorMessage.value = "请输入文档名称";
    return;
  }

  isCreatingDocument.value = true;
  errorMessage.value = "";

  try {
    const response = await createDocumentApi({ title });
    const newDocument = mapDocument(response, documents.value.length, currentAccount.value);

    documents.value.unshift(newDocument);
    isCreateDialogOpen.value = false;
    createDocumentForm.value.title = "";
    await router.push({ name: "document-editor", params: { id: newDocument.id } });
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, "创建文档失败");
  } finally {
    isCreatingDocument.value = false;
  }
};

const openDocument = async (document: DocumentItem) => {
  await router.push({ name: "document-editor", params: { id: document.id } });
};

const removeDocument = async (document: DocumentItem) => {
  isDeletingDocumentId.value = document.id;
  errorMessage.value = "";

  try {
    await deleteDocumentApi(document.id);
    documents.value = documents.value.filter((item) => item.id !== document.id);
    void loadStatistics();
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, "删除文档失败");
  } finally {
    isDeletingDocumentId.value = null;
  }
};

const logout = async () => {
  clearAuthTokens();
  clearCurrentAccount();
  documents.value = [];
  await router.replace({ name: "login" });
};

const applySectionQuery = () => {
  const section = route.query.section;
  if (section === "documents" || section === "team" || section === "settings") {
    switchSection(section);
  }
};

watch(() => route.query.section, applySectionQuery);

onMounted(() => {
  loadPreferences(currentAccount.value);
  if (preferences.defaultSection === "team") {
    activeSection.value = "team";
  }
  applySectionQuery();
  void loadDocuments();
});
</script>

<template>
  <main class="min-h-screen bg-[#f6f7fb] text-slate-950">
    <section class="flex h-screen overflow-hidden bg-slate-100">
      <aside class="hidden h-screen w-64 shrink-0 border-r border-slate-200/80 bg-white/95 px-4 py-5 shadow-sm lg:flex lg:flex-col">
        <div class="mb-8 flex items-center gap-3 px-2">
          <div class="grid h-10 w-10 place-items-center rounded-lg bg-slate-950 text-white">
            <IconBrandGoogleDrive class="h-6 w-6" />
          </div>
          <div>
            <p class="font-semibold leading-none">Yjs Docs</p>
            <p class="mt-1 text-xs text-slate-500">协同文档空间</p>
          </div>
        </div>

        <nav class="space-y-1">
          <button
            v-for="item in sectionNavItems"
            :key="item.key"
            type="button"
            :class="[
              'flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition',
              activeSection === item.key
                ? 'font-semibold text-sky-700 bg-sky-50 ring-1 ring-sky-100'
                : 'font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900',
            ]"
            @click="switchSection(item.key)"
          >
            <component :is="item.icon" class="h-5 w-5" />
            {{ item.label }}
          </button>
        </nav>

        <div class="mt-auto pt-6">
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="mb-3 text-xs font-medium text-slate-500">当前用户</p>
            <div class="flex min-w-0 items-center gap-3">
              <div class="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-950 text-sm font-semibold text-white">
                {{ currentAccountInitials }}
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-slate-950">{{ currentAccount }}</p>
                <p class="mt-0.5 text-xs text-slate-500">已登录</p>
              </div>
              <button
                type="button"
                class="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-white hover:text-rose-600"
                title="退出登录"
                @click="logout"
              >
                <IconLogout class="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="z-20 border-b border-slate-200/80 bg-white/90 px-5 py-4 shadow-sm backdrop-blur md:px-8">
          <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p class="text-sm text-slate-500">{{ headerContent[activeSection].eyebrow }}</p>
              <h2 class="mt-1 text-2xl font-semibold tracking-normal">{{ headerContent[activeSection].title }}</h2>
            </div>

            <div v-if="activeSection === 'documents'" class="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div class="relative">
                <IconSearch class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  v-model="searchText"
                  class="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100 sm:w-72"
                  placeholder="搜索文档、成员或摘要"
                  type="search"
                />
              </div>

              <div class="inline-flex h-10 shrink-0 rounded-lg border border-slate-200 bg-white p-1" role="group" aria-label="文档展示方式">
                <button
                  type="button"
                  :class="[
                    'grid h-8 w-8 place-items-center rounded-md transition',
                    preferences.documentView === 'grid' ? 'bg-slate-100 text-sky-700' : 'text-slate-400 hover:text-slate-700',
                  ]"
                  title="卡片视图"
                  aria-label="卡片视图"
                  @click="savePreferences({ documentView: 'grid' })"
                >
                  <IconLayoutGrid class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  :class="[
                    'grid h-8 w-8 place-items-center rounded-md transition',
                    preferences.documentView === 'list' ? 'bg-slate-100 text-sky-700' : 'text-slate-400 hover:text-slate-700',
                  ]"
                  title="紧凑列表"
                  aria-label="紧凑列表"
                  @click="savePreferences({ documentView: 'list' })"
                >
                  <IconList class="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white shadow-sm shadow-sky-600/20 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:shadow-none"
                :disabled="isCreatingDocument"
                @click="openCreateDocumentDialog"
              >
                <IconPlus class="h-4 w-4" />
                {{ isCreatingDocument ? "创建中" : "新建文档" }}
              </button>
            </div>
          </div>

          <!-- 中小屏下的视图切换 -->
          <div class="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 lg:hidden">
            <button
              v-for="item in sectionNavItems"
              :key="item.key"
              type="button"
              :class="[
                'flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition',
                activeSection === item.key ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500',
              ]"
              @click="switchSection(item.key)"
            >
              <component :is="item.icon" class="h-4 w-4" />
              {{ item.label }}
            </button>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto px-5 py-6 md:px-8">
          <template v-if="activeSection === 'documents'">
            <p v-if="errorMessage" class="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {{ errorMessage }}
            </p>

            <div class="mb-6 grid gap-4 md:grid-cols-3">
              <div class="rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm">
                <p class="text-sm text-slate-500">协作文档</p>
                <p class="mt-2 text-3xl font-semibold">{{ documents.length }}</p>
              </div>
              <div class="rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm">
                <p class="text-sm text-slate-500">在线协作者</p>
                <p class="mt-2 text-3xl font-semibold">{{ onlineCount }}</p>
              </div>
              <div class="rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm">
                <p class="text-sm text-slate-500">今日更新</p>
                <p class="mt-2 text-3xl font-semibold">{{ todayUpdatedCount }}</p>
              </div>
            </div>

            <div v-if="isLoadingDocuments" class="rounded-lg border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">
              正在加载文档...
            </div>

            <div v-else-if="!filteredDocuments.length" class="rounded-lg border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">
              {{ searchText.trim() ? "没有匹配的文档" : "暂无文档，点击右上角新建文档开始协作" }}
            </div>

            <div v-else-if="preferences.documentView === 'grid'" class="grid gap-4 xl:grid-cols-3">
              <article
                v-for="document in filteredDocuments"
                :key="document.id"
                class="group rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md hover:shadow-slate-200/80"
              >
                <div class="mb-5 flex items-start justify-between gap-4">
                  <div class="flex min-w-0 items-center gap-3">
                    <div :class="['grid h-11 w-11 shrink-0 place-items-center rounded-lg text-white', document.color]">
                      <IconFileText class="h-6 w-6" />
                    </div>
                    <div class="min-w-0">
                      <h3 class="truncate text-base font-semibold">{{ document.title }}</h3>
                      <p class="mt-1 text-xs text-slate-500">所有者：{{ document.owner }}</p>
                    </div>
                  </div>
                  <button
                    v-if="document.role === 'owner'"
                    type="button"
                    class="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                    :disabled="isDeletingDocumentId === document.id"
                    title="删除文档"
                    @click="removeDocument(document)"
                  >
                    <IconTrash class="h-4 w-4" />
                  </button>
                </div>

                <p class="min-h-12 text-sm leading-6 text-slate-600">{{ document.summary }}</p>

                <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div class="flex -space-x-2">
                    <span
                      v-for="collaborator in document.collaborators"
                      :key="collaborator"
                      class="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-slate-100 text-[11px] font-semibold text-slate-700"
                    >
                      {{ collaborator }}
                    </span>
                  </div>
                  <span :class="['rounded-full px-2.5 py-1 text-xs font-medium ring-1', statusClass[document.status]]">
                    {{ statusText[document.status] }}
                  </span>
                  <span :class="['rounded-full px-2.5 py-1 text-xs font-medium ring-1', roleClass[document.role]]">
                    {{ roleText[document.role] }}
                  </span>
                </div>

                <div class="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <p class="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <IconClock class="h-4 w-4" />
                    {{ document.updatedAt }}
                  </p>
                  <button
                    type="button"
                    class="rounded-md px-3 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50"
                    @click="openDocument(document)"
                  >
                    {{ document.role === "viewer" ? "查看" : "打开" }}
                  </button>
                </div>
              </article>
            </div>

            <!-- 紧凑列表视图 -->
            <div v-else class="overflow-hidden rounded-lg border border-slate-200/80 bg-white shadow-sm">
              <div class="hidden grid-cols-[minmax(0,1fr)_140px_110px_150px_80px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-medium text-slate-500 md:grid">
                <span>文档名称</span>
                <span>所有者</span>
                <span>我的权限</span>
                <span>最近更新</span>
                <span class="text-right">操作</span>
              </div>
              <div class="divide-y divide-slate-100">
                <div
                  v-for="document in filteredDocuments"
                  :key="document.id"
                  class="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/80 md:grid md:grid-cols-[minmax(0,1fr)_140px_110px_150px_112px] md:items-center md:gap-4"
                >
                  <div class="flex min-w-0 items-center gap-3">
                    <div :class="['grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white', document.color]">
                      <IconFileText class="h-4 w-4" />
                    </div>
                    <div class="min-w-0">
                      <p class="truncate text-sm font-semibold text-slate-900">{{ document.title }}</p>
                      <p class="truncate text-xs text-slate-400">{{ document.summary }}</p>
                    </div>
                  </div>
                  <span class="truncate text-xs text-slate-600">{{ document.owner }}</span>
                  <span :class="['w-fit rounded-full px-2.5 py-1 text-xs font-medium ring-1', roleClass[document.role]]">
                    {{ roleText[document.role] }}
                  </span>
                  <span class="text-xs text-slate-500">{{ document.updatedAt }}</span>
                  <div class="flex items-center gap-1 md:justify-end">
                    <button
                      type="button"
                      class="whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50"
                      @click="openDocument(document)"
                    >
                      {{ document.role === "viewer" ? "查看" : "打开" }}
                    </button>
                    <button
                      v-if="document.role === 'owner'"
                      type="button"
                      class="grid h-8 w-8 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      :disabled="isDeletingDocumentId === document.id"
                      title="删除文档"
                      @click="removeDocument(document)"
                    >
                      <IconTrash class="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <TeamSpacePanel
            v-else-if="activeSection === 'team'"
            :documents="documents"
            :online-count="onlineCount"
            :current-account="currentAccount"
            @open-document="openDocument"
          />

          <SettingsPanel
            v-else
            :current-account="currentAccount"
            :focus-theme="route.query.focus === 'theme'"
            @logout="logout"
          />
        </div>
      </div>
    </section>

    <div
      v-if="isCreateDialogOpen"
      class="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm"
      @click.self="closeCreateDocumentDialog"
    >
      <form
        class="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl"
        @submit.prevent="createDocument"
      >
        <div class="mb-5 flex items-start justify-between gap-4">
          <div>
            <h3 class="text-lg font-semibold text-slate-950">创建文档</h3>
            <p class="mt-1 text-sm text-slate-500">先填写基础信息，确认后创建文档。</p>
          </div>
          <button
            type="button"
            class="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            title="关闭"
            :disabled="isCreatingDocument"
            @click="closeCreateDocumentDialog"
          >
            <IconX class="h-5 w-5" />
          </button>
        </div>

        <label class="block">
          <span class="text-sm font-medium text-slate-700">文档名称</span>
          <input
            v-model="createDocumentForm.title"
            class="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
            maxlength="60"
            placeholder="请输入文档名称"
            type="text"
            autofocus
            required
          />
        </label>

        <p v-if="errorMessage" class="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {{ errorMessage }}
        </p>

        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            class="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="isCreatingDocument"
            @click="closeCreateDocumentDialog"
          >
            取消
          </button>
          <button
            type="submit"
            class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white shadow-sm shadow-sky-600/20 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:shadow-none"
            :disabled="isCreatingDocument"
          >
            <IconPlus class="h-4 w-4" />
            {{ isCreatingDocument ? "创建中" : "确定创建" }}
          </button>
        </div>
      </form>
    </div>
  </main>
</template>
