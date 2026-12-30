<script setup lang="ts">
/**
 * MahjongSeatBadge.vue - 座位铭牌：风向 + 名字 + 分数 + 状态标记
 */
import type { MahjongSeatView } from './types'
import IconCrown from '~icons/tabler/crown'
import IconRobot from '~icons/tabler/robot'

defineProps<{
  seat: MahjongSeatView | null
  wind?: string
  active?: boolean
}>()
</script>

<template>
  <div
    v-if="seat"
    :class="[
      'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] shadow-sm',
      active ? 'bg-amber-400 text-amber-950' : 'bg-emerald-950/70 text-emerald-50',
    ]"
  >
    <span
      v-if="wind"
      :class="[
        'grid h-4 w-4 place-items-center rounded-full text-[9px] font-bold',
        seat.isDealer ? 'bg-rose-500 text-white' : 'bg-emerald-700 text-emerald-100',
      ]"
    >{{ wind }}</span>
    <span class="max-w-24 truncate font-semibold">{{ seat.name }}</span>
    <IconCrown v-if="seat.isHost" class="h-3 w-3 text-amber-300" />
    <IconRobot v-if="seat.isBot" class="h-3 w-3 opacity-70" />
    <span class="opacity-80">{{ seat.score }}分</span>
    <span v-if="!seat.isBot && !seat.connected" class="rounded bg-slate-500/60 px-1 text-[9px]">离线</span>
    <span v-else-if="!seat.isBot && seat.trusteeship" class="rounded bg-sky-500/80 px-1 text-[9px]">托管</span>
  </div>
  <div v-else class="text-[11px] text-emerald-300">空位</div>
</template>
