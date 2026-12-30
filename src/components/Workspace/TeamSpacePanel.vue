<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  addCollaborator,
  getCollaborators,
  getCurrentUser,
  searchUsers,
  type ApiCollaborator,
  type ApiUserSearchItem,
  type CollaboratorRole,
} from "@/services/api";
import {
  getApiErrorMessage,
  mapCollaborator,
  roleClass,
  roleText,
  statusClass,
  statusText,
  toInitials,
  type DocumentItem,
  type DocumentRole,
} from "@/utils/workspace";
import AppDialog from "@/components/Common/AppDialog.vue";
import IconChevronRight from "~icons/tabler/chevron-right";
import IconClock from "~icons/tabler/clock";
import IconFileText from "~icons/tabler/file-text";
import IconFolder from "~icons/tabler/folder";
import IconRefresh from "~icons/tabler/refresh";
import IconSearch from "~icons/tabler/search";
import IconUserPlus from "~icons/tabler/user-plus";

const props = defineProps<{
  documents: DocumentItem[];
  onlineCount: number;
  currentAccount: string;
}>();

const emit = defineEmits<{
  (event: "open-document", document: DocumentItem): void;
}>();

interface MemberDoc {
  docId: string;
  title: string;
  role: DocumentRole;
}

interface TeamMember {
  userId: number;
  name: string;
  account: string;
  isMe: boolean;
  avatarClass: string;
  docs: MemberDoc[];
}

const AVATAR_PALETTE = [
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-cyan-600",
];

type ScopeFilter = "all" | "shared" | "owned";

const scopeFilter = ref<ScopeFilter>("all");
const memberKeyword = ref("");
const isLoadingMembers = ref(false);
const members = ref<TeamMember[]>([]);
const selectedMember = ref<TeamMember | null>(null);
let loadGeneration = 0;

const sharedWithMeCount = computed(() => props.documents.filter((item) => item.role !== "owner").length);
const ownedCount = computed(() => props.documents.filter((item) => item.role === "owner").length);
const openMemberDoc = (docId: string) => {
  const target = props.documents.find((item) => item.id === docId);
  selectedMember.value = null;
  if (target) emit("open-document", target);
};

const ownedDocuments = computed(() => props.documents.filter((item) => item.role === "owner"));
const filteredScopeDocuments = computed(() => {
  if (scopeFilter.value === "shared") return props.documents.filter((item) => item.role !== "owner");
  if (scopeFilter.value === "owned") return props.documents.filter((item) => item.role === "owner");
  return props.documents;
});

const visibleMembers = computed(() => {
  const keyword = memberKeyword.value.trim().toLowerCase();
  if (!keyword) return members.value;

  return members.value.filter((member) => {
    if ([member.name, member.account].join(" ").toLowerCase().includes(keyword)) return true;
    return member.docs.some((doc) => doc.title.toLowerCase().includes(keyword));
  });
});

const memberRoleSummary = (member: TeamMember) => {
  const roles = new Set(member.docs.map((doc) => doc.role));
  return (["editor", "viewer", "owner"] as DocumentRole[]).filter((role) => roles.has(role));
};

const getAccountOfCollaborator = (item: ApiCollaborator, fallbackName: string) => {
  const profile = item.user ?? item.collaborator;
  return String(profile?.account ?? item.account ?? profile?.username ?? item.username ?? fallbackName);
};

const loadMembers = async () => {
  const generation = ++loadGeneration;
  isLoadingMembers.value = true;

  try {
    const profile = await getCurrentUser().catch(() => null);
    const meId = profile?.id ?? null;

    const list = props.documents;
    const byUser = new Map<number, Omit<TeamMember, "avatarClass">>();
    let cursor = 0;
    const workerCount = Math.min(6, list.length);

    const worker = async () => {
      while (cursor < list.length) {
        const doc = list[cursor++];
        if (!doc) return;
        const numericId = Number(doc.id);
        if (!Number.isFinite(numericId)) continue;

        try {
          const collaborators = await getCollaborators({ documentId: numericId });
          for (const raw of collaborators) {
            const mapped = mapCollaborator(raw);
            if (!mapped.userId) continue;

            let entry = byUser.get(mapped.userId);
            if (!entry) {
              entry = {
                userId: mapped.userId,
                name: mapped.name,
                account: getAccountOfCollaborator(raw, mapped.name),
                isMe: meId !== null && mapped.userId === meId,
                docs: [],
              };
              byUser.set(mapped.userId, entry);
            }
            if (!entry.docs.some((item) => item.docId === doc.id)) {
              entry.docs.push({ docId: doc.id, title: doc.title, role: mapped.role });
            }
          }
        } catch {
          // 单个文档协作者拉取失败不影响其余成员聚合
        }
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    if (generation !== loadGeneration) return;

    members.value = [...byUser.values()]
      .map((entry, index) => ({
        ...entry,
        // 自己的昵称优先使用当前会话账号，保持与个人视角一致
        name: entry.isMe ? props.currentAccount : entry.name,
        avatarClass: AVATAR_PALETTE[(entry.userId + index) % AVATAR_PALETTE.length] ?? "bg-sky-500",
      }))
      .sort((a, b) => Number(a.isMe) - Number(b.isMe) || b.docs.length - a.docs.length);
  } finally {
    if (generation === loadGeneration) isLoadingMembers.value = false;
  }
};

const documentIdsKey = computed(() => props.documents.map((item) => item.id).join(","));
watch(documentIdsKey, () => {
  void loadMembers();
});

onMounted(loadMembers);

// ── 邀请协作者对话框 ──

const isInviteOpen = ref(false);
const inviteTargetDocId = ref("");
const inviteKeyword = ref("");
const inviteRole = ref<CollaboratorRole>("editor");
const selectedInviteUser = ref<ApiUserSearchItem | null>(null);
const inviteSearchResults = ref<ApiUserSearchItem[]>([]);
const isInviteSearching = ref(false);
const isInviting = ref(false);
const inviteError = ref("");
const inviteSuccess = ref("");
const existingUserIds = ref<Set<number>>(new Set());
let inviteSearchTimer: ReturnType<typeof window.setTimeout> | null = null;
let inviteSearchSeq = 0;

const openInviteDialog = (presetUser?: ApiUserSearchItem, presetDocId?: string) => {
  inviteTargetDocId.value = presetDocId ?? ownedDocuments.value[0]?.id ?? "";
  inviteKeyword.value = "";
  inviteRole.value = "editor";
  selectedInviteUser.value = presetUser ?? null;
  inviteSearchResults.value = presetUser ? [presetUser] : [];
  inviteError.value = "";
  inviteSuccess.value = "";
  isInviteOpen.value = true;
  void loadExistingCollaborators();
};

const inviteUserName = (user: ApiUserSearchItem) => String(user.name ?? user.username ?? user.account ?? "用户");
const inviteUserId = (user: ApiUserSearchItem) => Number(user.id ?? user.userId ?? 0);

const searchInviteUsers = async (keyword: string) => {
  const seq = ++inviteSearchSeq;
  isInviteSearching.value = true;
  try {
    const result = await searchUsers(keyword);
    if (seq === inviteSearchSeq) inviteSearchResults.value = result;
  } catch (error) {
    if (seq === inviteSearchSeq) inviteError.value = getApiErrorMessage(error, "搜索用户失败");
  } finally {
    if (seq === inviteSearchSeq) isInviteSearching.value = false;
  }
};

const loadExistingCollaborators = async () => {
  const docId = Number(inviteTargetDocId.value);
  if (!Number.isFinite(docId)) {
    existingUserIds.value = new Set();
    return;
  }

  try {
    const collaborators = await getCollaborators({ documentId: docId });
    existingUserIds.value = new Set(collaborators.map((item) => mapCollaborator(item).userId));
  } catch {
    existingUserIds.value = new Set();
  }
};

watch(inviteTargetDocId, () => {
  if (isInviteOpen.value) void loadExistingCollaborators();
});

watch(inviteKeyword, (value) => {
  if (!isInviteOpen.value) return;
  if (inviteSearchTimer) window.clearTimeout(inviteSearchTimer);
  if (!value.trim()) {
    inviteSearchResults.value = [];
    inviteSearchSeq += 1;
    isInviteSearching.value = false;
    return;
  }
  inviteSearchTimer = window.setTimeout(() => {
    inviteSearchTimer = null;
    void searchInviteUsers(value);
  }, 280);
});

onBeforeUnmount(() => {
  if (inviteSearchTimer) window.clearTimeout(inviteSearchTimer);
});

const submitInvite = async () => {
  inviteError.value = "";
  inviteSuccess.value = "";

  const docId = Number(inviteTargetDocId.value);
  const user = selectedInviteUser.value;
  if (!inviteTargetDocId.value || !Number.isFinite(docId)) {
    inviteError.value = "请选择一篇你拥有的文档";
    return;
  }
  if (!user) {
    inviteError.value = "请先搜索并选择要邀请的成员";
    return;
  }

  isInviting.value = true;
  try {
    await addCollaborator({ documentId: docId, userId: inviteUserId(user), role: inviteRole.value });
    const docTitle = props.documents.find((item) => item.id === inviteTargetDocId.value)?.title ?? "目标文档";
    inviteSuccess.value = `已将 ${inviteUserName(user)} 以「${roleText[inviteRole.value]}」身份加入《${docTitle}》`;
    await Promise.all([loadExistingCollaborators(), loadMembers()]);
  } catch (error) {
    inviteError.value = getApiErrorMessage(error, "邀请成员失败");
  } finally {
    isInviting.value = false;
  }
};

const inviteFromMemberDetail = (member: TeamMember) => {
  selectedMember.value = null;
  openInviteDialog(
    { id: member.userId, name: member.name, account: member.account, username: member.name },
    ownedDocuments.value[0]?.id,
  );
};
</script>

<template>
  <div class="space-y-6">
    <!-- 团队统计 -->
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm">
        <p class="text-sm text-slate-500">我创建的文档</p>
        <p class="mt-2 text-3xl font-semibold">{{ ownedCount }}</p>
      </div>
      <div class="rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm">
        <p class="text-sm text-slate-500">与我共享的文档</p>
        <p class="mt-2 text-3xl font-semibold">{{ sharedWithMeCount }}</p>
      </div>
      <div class="rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm">
        <p class="text-sm text-slate-500">协作成员</p>
        <p class="mt-2 text-3xl font-semibold">{{ isLoadingMembers && !members.length ? "-" : members.length }}</p>
      </div>
      <div class="rounded-lg border border-slate-200/80 bg-white p-5 shadow-sm">
        <p class="text-sm text-slate-500">当前在线协作者</p>
        <p class="mt-2 text-3xl font-semibold">{{ onlineCount }}</p>
      </div>
    </div>

    <div class="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_380px]">
      <!-- 共享文档区 -->
      <section class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 class="text-base font-semibold text-slate-900">团队文档</h3>
            <p class="mt-0.5 text-xs text-slate-500">查看与我共享以及由我共享给团队的文档</p>
          </div>
          <div class="flex items-center gap-2">
            <div class="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                v-for="tab in ([
                  { key: 'all', label: '全部' },
                  { key: 'shared', label: '与我共享' },
                  { key: 'owned', label: '我创建的' },
                ] as const)"
                :key="tab.key"
                type="button"
                :class="[
                  'h-8 rounded-md px-3 text-xs font-semibold transition',
                  scopeFilter === tab.key ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900',
                ]"
                @click="scopeFilter = tab.key"
              >
                {{ tab.label }}
              </button>
            </div>
            <button
              type="button"
              class="inline-flex h-10 items-center gap-1.5 rounded-lg bg-sky-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="!ownedDocuments.length"
              title="邀请成员加入你创建的文档"
              @click="openInviteDialog()"
            >
              <IconUserPlus class="h-4 w-4" />
              邀请成员
            </button>
          </div>
        </div>

        <div v-if="!filteredScopeDocuments.length" class="px-5 py-12 text-center">
          <IconFolder class="mx-auto h-10 w-10 text-slate-300" />
          <p class="mt-3 text-sm font-medium text-slate-600">
            {{ scopeFilter === 'shared' ? '还没有成员与你共享文档' : '当前分类下暂无文档' }}
          </p>
          <p class="mt-1 text-xs text-slate-400">可以在文档内通过「共享」邀请同事协作</p>
        </div>

        <div v-else class="divide-y divide-slate-100">
          <article
            v-for="document in filteredScopeDocuments"
            :key="document.id"
            class="flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center"
          >
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <div :class="['grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white', document.color]">
                <IconFileText class="h-5 w-5" />
              </div>
              <div class="min-w-0">
                <h4 class="truncate text-sm font-semibold text-slate-900">{{ document.title }}</h4>
                <p class="mt-0.5 truncate text-xs text-slate-500">所有者：{{ document.owner }} · {{ document.summary }}</p>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span :class="['rounded-full px-2.5 py-1 text-xs font-medium ring-1', roleClass[document.role]]">
                {{ roleText[document.role] }}
              </span>
              <span :class="['hidden rounded-full px-2.5 py-1 text-xs font-medium ring-1 sm:inline-block', statusClass[document.status]]">
                {{ statusText[document.status] }}
              </span>
              <span class="hidden items-center gap-1 text-xs text-slate-400 md:inline-flex">
                <IconClock class="h-3.5 w-3.5" />{{ document.updatedAt }}
              </span>
              <button
                type="button"
                class="rounded-md px-3 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50"
                @click="emit('open-document', document)"
              >
                {{ document.role === "viewer" ? "查看" : "打开" }}
              </button>
            </div>
          </article>
        </div>
      </section>

      <!-- 团队成员区 -->
      <aside class="rounded-lg border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 class="text-base font-semibold text-slate-900">协作成员</h3>
            <p class="mt-0.5 text-xs text-slate-500">共同出现在这些文档中的成员</p>
          </div>
          <button
            type="button"
            class="grid h-8 w-8 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="刷新成员列表"
            :disabled="isLoadingMembers"
            @click="loadMembers"
          >
            <IconRefresh :class="['h-4 w-4', isLoadingMembers ? 'animate-spin' : '']" />
          </button>
        </div>

        <div class="px-5 pt-4">
          <div class="relative">
            <IconSearch class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              v-model="memberKeyword"
              type="search"
              class="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
              placeholder="搜索成员或相关文档"
            />
          </div>
        </div>

        <div v-if="isLoadingMembers && !members.length" class="px-5 py-10 text-center text-xs text-slate-500">
          正在汇总团队成员...
        </div>
        <div v-else-if="!visibleMembers.length" class="px-5 py-10 text-center text-xs text-slate-500">
          {{ members.length ? "没有匹配的成员" : "暂无协作成员，邀请成员加入文档后会显示在这里" }}
        </div>
        <div v-else class="mt-3 max-h-[560px] space-y-1 overflow-y-auto px-3 pb-3">
          <button
            v-for="member in visibleMembers"
            :key="member.userId"
            type="button"
            class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition hover:bg-slate-50"
            @click="selectedMember = member"
          >
            <span :class="['grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold text-white', member.avatarClass]">
              {{ toInitials(member.name) }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900">
                {{ member.name }}
                <span v-if="member.isMe" class="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-600">我</span>
              </p>
              <p class="mt-0.5 truncate text-xs text-slate-400">
                {{ member.docs.length }} 篇共同文档 · {{ memberRoleSummary(member).map((role) => roleText[role]).join(" / ") }}
              </p>
            </div>
            <IconChevronRight class="h-4 w-4 shrink-0 text-slate-300" />
          </button>
        </div>
      </aside>
    </div>

    <!-- 成员详情弹窗 -->
    <AppDialog
      :open="Boolean(selectedMember)"
      :title="selectedMember?.name ?? '成员详情'"
      :description="`账号：${selectedMember?.account ?? ''} · 参与 ${selectedMember?.docs.length ?? 0} 篇文档`"
      max-width="md"
      @close="selectedMember = null"
    >
      <template #icon>
        <span :class="['grid h-9 w-9 place-items-center rounded-full text-xs font-semibold text-white', selectedMember?.avatarClass]">
          {{ toInitials(selectedMember?.name ?? "") }}
        </span>
      </template>

      <div v-if="selectedMember" class="space-y-2">
        <button
          v-for="doc in selectedMember.docs"
          :key="doc.docId"
          type="button"
          class="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 px-3.5 py-3 text-left transition hover:border-sky-200 hover:bg-sky-50/40"
          @click="openMemberDoc(doc.docId)"
        >
          <span class="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{{ doc.title }}</span>
          <span :class="['shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1', roleClass[doc.role]]">
            {{ roleText[doc.role] }}
          </span>
        </button>
      </div>

      <template #footer>
        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            @click="selectedMember = null"
          >
            关闭
          </button>
          <button
            v-if="ownedDocuments.length && !selectedMember?.isMe"
            type="button"
            class="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
            @click="selectedMember && inviteFromMemberDetail(selectedMember)"
          >
            邀请加入我的文档
          </button>
        </div>
      </template>
    </AppDialog>

    <!-- 邀请成员弹窗 -->
    <AppDialog
      :open="isInviteOpen"
      title="邀请团队成员"
      description="将你拥有的文档共享给其他成员，可指定协作权限。"
      max-width="md"
      @close="isInviteOpen = false"
    >
      <div class="space-y-4">
        <label class="block">
          <span class="text-sm font-medium text-slate-700">目标文档（仅可选择我创建的文档）</span>
          <select
            v-model="inviteTargetDocId"
            class="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
          >
            <option v-for="doc in ownedDocuments" :key="doc.id" :value="doc.id">{{ doc.title }}</option>
          </select>
        </label>

        <label class="block">
          <span class="text-sm font-medium text-slate-700">协作权限</span>
          <div class="mt-2 grid grid-cols-2 gap-3">
            <button
              v-for="role in (['editor', 'viewer'] as CollaboratorRole[])"
              :key="role"
              type="button"
              :class="[
                'rounded-lg border px-3 py-2.5 text-left transition',
                inviteRole === role ? 'border-sky-500 bg-sky-50 ring-1 ring-sky-200' : 'border-slate-200 hover:border-slate-300',
              ]"
              @click="inviteRole = role"
            >
              <p class="text-sm font-semibold text-slate-800">{{ roleText[role] }}</p>
              <p class="mt-0.5 text-xs text-slate-500">{{ role === 'editor' ? '可编辑正文与协作模块' : '仅可查看文档内容' }}</p>
            </button>
          </div>
        </label>

        <div>
          <span class="text-sm font-medium text-slate-700">选择成员</span>
          <div class="relative mt-2">
            <IconSearch class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              v-model="inviteKeyword"
              type="search"
              class="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
              placeholder="输入账号或用户名搜索"
            />
          </div>

          <div class="mt-2 max-h-52 space-y-1 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/60 p-1.5">
            <p v-if="isInviteSearching" class="py-4 text-center text-xs text-slate-500">搜索中...</p>
            <p v-else-if="!inviteSearchResults.length" class="py-4 text-center text-xs text-slate-500">
              {{ inviteKeyword.trim() ? "未找到匹配用户，换个关键字试试" : "输入账号或用户名关键字即可搜索用户" }}
            </p>
            <button
              v-for="user in inviteSearchResults"
              v-else
              :key="inviteUserId(user)"
              type="button"
              :disabled="existingUserIds.has(inviteUserId(user)) || !inviteUserId(user)"
              :class="[
                'flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition disabled:cursor-not-allowed',
                selectedInviteUser && inviteUserId(selectedInviteUser) === inviteUserId(user)
                  ? 'bg-sky-100 text-sky-800'
                  : 'hover:bg-white',
              ]"
              @click="selectedInviteUser = user"
            >
              <span class="min-w-0">
                <span class="block truncate text-sm font-medium text-slate-900">{{ inviteUserName(user) }}</span>
                <span class="block text-xs text-slate-500">ID {{ inviteUserId(user) }} · {{ user.account }}</span>
              </span>
              <span v-if="existingUserIds.has(inviteUserId(user))" class="shrink-0 text-xs text-slate-400">已在文档中</span>
              <span
                v-else-if="selectedInviteUser && inviteUserId(selectedInviteUser) === inviteUserId(user)"
                class="shrink-0 text-xs font-semibold text-sky-700"
              >
                已选择
              </span>
            </button>
          </div>
        </div>

        <p v-if="inviteError" class="rounded-lg bg-rose-50 px-3 py-2.5 text-xs text-rose-700">{{ inviteError }}</p>
        <p v-if="inviteSuccess" class="rounded-lg bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700">{{ inviteSuccess }}</p>
      </div>

      <template #footer>
        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            @click="isInviteOpen = false"
          >
            完成
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            :disabled="isInviting || !selectedInviteUser || !inviteTargetDocId"
            @click="submitInvite"
          >
            <IconUserPlus class="h-4 w-4" />
            {{ isInviting ? "邀请中..." : "发送邀请" }}
          </button>
        </div>
      </template>
    </AppDialog>
  </div>
</template>
