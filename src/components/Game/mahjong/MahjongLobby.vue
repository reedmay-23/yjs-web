<script setup lang="ts">
/**
 * MahjongLobby.vue - 麻将大厅：座位、玩法切换（仅房主）、机器人、开局
 */
import { computed, ref } from 'vue'
import {
  MAHJONG_VARIANT_LIST,
  type MahjongVariantKey,
  type MahjongView,
} from './types'
import IconRobot from '~icons/tabler/robot'
import IconCrown from '~icons/tabler/crown'
import IconX from '~icons/tabler/x'

const props = defineProps<{
  view: MahjongView
  isHost: boolean
  isSeated: boolean
  canWrite: boolean
}>()

const emit = defineEmits<{
  takeSeat: [seat?: number]
  leaveSeat: []
  setVariant: [variant: MahjongVariantKey]
  addBot: []
  removeBot: [seat: number]
  start: []
  disband: []
}>()

const fullSeats = computed(() => props.view.seats.every((seat) => seat !== null))
const emptyCount = computed(
  () => props.view.seats.filter((seat) => seat === null).length,
)
const isEnded = computed(() => props.view.phase === 'ended')

function selectVariant(key: MahjongVariantKey) {
  if (!props.isHost) return
  emit('setVariant', key)
}

/** 解散房间二次确认 */
const disbandConfirm = ref(false)
function clickDisband() {
  if (!disbandConfirm.value) {
    disbandConfirm.value = true
    window.setTimeout(() => (disbandConfirm.value = false), 3000)
    return
  }
  disbandConfirm.value = false
  emit('disband')
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col gap-4 overflow-auto p-4">
    <!-- 玩法选择 -->
    <section class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="mb-2 flex items-center justify-between">
        <h3 class="text-sm font-semibold text-slate-900">玩法</h3>
        <span v-if="!isHost" class="text-xs text-slate-400">仅房主可切换玩法</span>
      </div>
      <div class="grid gap-2 sm:grid-cols-3">
        <button
          v-for="variant in MAHJONG_VARIANT_LIST"
          :key="variant.key"
          type="button"
          :disabled="!isHost"
          :class="[
            'rounded-lg border p-3 text-left transition',
            view.variant === variant.key
              ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
              : 'border-slate-200 bg-white hover:border-slate-300',
            isHost ? 'cursor-pointer' : 'cursor-not-allowed opacity-80',
          ]"
          @click="selectVariant(variant.key)"
        >
          <p class="text-sm font-semibold text-slate-900">{{ variant.name }}</p>
          <p class="mt-1 text-[11px] leading-4 text-slate-500">{{ variant.description }}</p>
        </button>
      </div>
    </section>

    <!-- 座位 -->
    <section class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-sm font-semibold text-slate-900">座位（4 人开局）</h3>
        <div v-if="isHost" class="flex gap-2">
          <button
            type="button"
            :disabled="fullSeats"
            class="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="emit('addBot')"
          >
            <IconRobot class="h-4 w-4" />添加机器人
          </button>
        </div>
      </div>
      <div class="grid gap-2 sm:grid-cols-2">
        <div
          v-for="(seat, index) in view.seats"
          :key="index"
          :class="[
            'flex items-center gap-3 rounded-lg border px-3 py-2.5',
            seat ? 'border-slate-200 bg-slate-50' : 'border-dashed border-slate-300 bg-white',
          ]"
        >
          <template v-if="seat">
            <span
              :class="[
                'grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white',
                seat.isBot ? 'bg-slate-500' : 'bg-emerald-600',
              ]"
            >
              {{ seat.name.slice(0, 1) }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="flex items-center gap-1 truncate text-sm font-medium text-slate-900">
                {{ seat.name }}
                <IconCrown v-if="seat.isHost" class="h-3.5 w-3.5 text-amber-500" />
              </p>
              <p class="text-[11px] text-slate-400">
                {{ seat.isBot ? '机器人' : seat.connected ? '在线' : '离线' }} · 分数 {{ seat.score }}
              </p>
            </div>
            <button
              v-if="isHost && seat.isBot"
              type="button"
              class="grid h-7 w-7 place-items-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              title="移除机器人"
              @click="emit('removeBot', index)"
            >
              <IconX class="h-4 w-4" />
            </button>
          </template>
          <template v-else>
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-300">?</span>
            <span class="flex-1 text-sm text-slate-400">空座位</span>
            <button
              v-if="!isSeated && canWrite"
              type="button"
              class="rounded-lg border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
              @click="emit('takeSeat', index)"
            >
              入座
            </button>
          </template>
        </div>
      </div>
    </section>

    <!-- 操作区 -->
    <section class="flex flex-wrap items-center gap-3">
      <template v-if="!isSeated">
        <button
          v-if="canWrite"
          type="button"
          :disabled="fullSeats"
          class="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          @click="emit('takeSeat')"
        >
          加入牌桌
        </button>
        <p v-else class="text-sm text-slate-500">你是只读权限，可观战但不能入座。</p>
        <p v-if="fullSeats && canWrite" class="text-sm text-slate-500">座位已满，可观战。</p>
      </template>
      <template v-else>
        <button
          v-if="isHost"
          type="button"
          :disabled="!fullSeats"
          class="rounded-xl bg-emerald-600 px-8 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          @click="emit('start')"
        >
          {{ isEnded ? '下一局' : '开始游戏' }}
        </button>
        <button
          type="button"
          class="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          @click="emit('leaveSeat')"
        >
          离开座位
        </button>
        <button
          v-if="isHost"
          type="button"
          :class="[
            'rounded-xl border px-4 py-2.5 text-sm font-medium',
            disbandConfirm
              ? 'border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100'
              : 'border-slate-200 text-slate-400 hover:border-rose-200 hover:text-rose-500',
          ]"
          title="清空座位与分数，所有人回到初始大厅"
          @click="clickDisband"
        >
          {{ disbandConfirm ? '确认解散？' : '解散房间' }}
        </button>
        <p v-if="isHost && !fullSeats" class="text-sm text-slate-500">
          还差 {{ emptyCount }} 人，可以等待好友入座或添加机器人。
        </p>
        <p v-if="!isHost" class="text-sm text-slate-500">等待房主开局…</p>
      </template>
    </section>
  </div>
</template>
