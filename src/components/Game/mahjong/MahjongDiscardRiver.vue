<script setup lang="ts">
/**
 * MahjongDiscardRiver.vue - 牌河：6 张一行的弃牌区，被吃碰杠/待响应的牌高亮
 */
import MahjongTile from './MahjongTile.vue'
import type { Tile } from './types'

const props = defineProps<{
  discards: Tile[]
  /** 等待响应的那张牌（高亮显示），从出牌者牌河末尾判断 */
  pendingTile: Tile | null
  isPendingSeat: boolean
}>()

function isHighlighted(index: number): boolean {
  return (
    props.isPendingSeat &&
    props.pendingTile !== null &&
    index === props.discards.length - 1
  )
}
</script>

<template>
  <div class="grid w-fit max-w-full grid-cols-6 gap-0.5 rounded-lg bg-emerald-900/30 p-1">
    <span v-if="discards.length === 0" class="col-span-6 px-2 py-0.5 text-center text-[10px] text-emerald-400/60">·</span>
    <MahjongTile
      v-for="(tile, i) in discards"
      :key="i"
      :tile="tile"
      size="sm"
      :highlighted="isHighlighted(i)"
    />
  </div>
</template>
