<script setup lang="ts">
/**
 * MahjongGame.vue - 麻将主组件
 *
 * 服务端权威架构：本组件只负责连接管理、把裁剪后的视图分发给大厅/牌桌、
 * 展示日志与错误提示。所有游戏规则都在后端 mahjong.room.ts 中裁决。
 */
import { computed, ref } from 'vue'
import { useMahjong } from './useMahjong'
import MahjongLobby from './MahjongLobby.vue'
import MahjongTable from './MahjongTable.vue'

const props = defineProps<{
  /** 文档ID，麻将房间按文档隔离，权限校验与文档一致 */
  documentId: string | number
  userName?: string
  resourceId?: string | number
  canEdit?: boolean
  embedded?: boolean
}>()

const {
  status,
  statusMessage,
  view,
  errorToast,
  isHost,
  isSeated,
  takeSeat,
  leaveSeat,
  setVariant,
  addBot,
  removeBot,
  startGame,
  backToLobby,
  discard,
  claim,
  selfHu,
  selfGang,
  setTrusteeship,
  resign,
  disband,
} = useMahjong({ documentId: props.documentId })

const showTable = computed(() => view.value !== null && view.value.phase !== 'lobby')
const showLog = ref(false)

const statusBadge = computed(() => {
  switch (status.value) {
    case 'connected':
      return null
    case 'connecting':
      return { text: statusMessage.value || '正在连接...', class: 'bg-amber-50 text-amber-700' }
    default:
      return { text: statusMessage.value || '连接已断开', class: 'bg-rose-50 text-rose-700' }
  }
})
</script>

<template>
  <div :class="['mahjong-game relative flex h-full min-h-0 flex-col bg-slate-100', props.embedded ? '' : 'min-h-screen']">
    <!-- 连接状态条 -->
    <div v-if="statusBadge" :class="['shrink-0 px-4 py-1.5 text-center text-xs font-medium', statusBadge.class]">
      {{ statusBadge.text }}
    </div>

    <!-- 操作被拒绝的提示 -->
    <Transition name="toast">
      <div
        v-if="errorToast"
        class="absolute left-1/2 top-3 z-30 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
      >
        {{ errorToast }}
      </div>
    </Transition>

    <template v-if="view">
      <!-- 大厅 -->
      <MahjongLobby
        v-if="!showTable"
        class="min-h-0 flex-1"
        :view="view"
        :is-host="isHost"
        :is-seated="isSeated"
        :can-write="view.canWrite"
        @take-seat="takeSeat"
        @leave-seat="leaveSeat"
        @set-variant="setVariant"
        @add-bot="addBot"
        @remove-bot="removeBot"
        @start="startGame"
        @disband="disband"
      />
      <!-- 牌桌（含结算画面） -->
      <div v-else class="flex min-h-0 flex-1 gap-2 p-2">
        <MahjongTable
          class="min-w-0 flex-1"
          :view="view"
          :is-host="isHost"
          @discard="discard"
          @claim="claim"
          @self-hu="selfHu"
          @self-gang="selfGang"
          @next-round="startGame"
          @back-to-lobby="backToLobby"
          @set-variant="setVariant"
          @toggle-trustee="setTrusteeship"
          @resign="resign"
          @disband="disband"
        />
        <!-- 对局日志 -->
        <aside
          v-if="showLog"
          class="hidden w-44 shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:flex"
        >
          <p class="border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">对局日志</p>
          <div class="flex-1 space-y-1 overflow-auto p-2">
            <p v-for="(entry, i) in [...view.log].reverse()" :key="i" class="text-[11px] leading-4 text-slate-500">
              {{ entry }}
            </p>
          </div>
        </aside>
        <button
          type="button"
          class="absolute right-3 top-3 z-10 hidden rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow hover:bg-white lg:block"
          @click="showLog = !showLog"
        >
          {{ showLog ? '隐藏日志' : '日志' }}
        </button>
      </div>
    </template>

    <!-- 等待首次状态 -->
    <div v-else class="grid min-h-0 flex-1 place-items-center text-sm text-slate-500">
      {{ status === 'connected' ? '正在同步牌桌状态...' : statusMessage }}
    </div>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
}
</style>
