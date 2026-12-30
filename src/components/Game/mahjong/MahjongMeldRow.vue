<script setup lang="ts">
/**
 * MahjongMeldRow.vue - 副露（吃碰杠）与花牌展示
 * 暗杠中间两张盖着展示，符合真实麻将习惯。
 */
import MahjongTile from './MahjongTile.vue'
import type { MahjongMeld, Tile } from './types'

withDefaults(
  defineProps<{
    melds: MahjongMeld[]
    flowers: Tile[]
    size?: 'xs' | 'sm'
  }>(),
  { size: 'xs' },
)
</script>

<template>
  <div v-if="melds.length > 0 || flowers.length > 0" class="flex flex-wrap items-center justify-center gap-1">
    <div
      v-for="(meld, i) in melds"
      :key="`meld-${i}`"
      class="flex items-center gap-0.5 rounded bg-emerald-900/40 p-0.5"
    >
      <MahjongTile
        v-for="(tile, j) in meld.tiles"
        :key="j"
        :tile="tile"
        :size="size"
        :face-down="meld.type === 'gang_an' && (j === 1 || j === 2)"
      />
    </div>
    <div v-if="flowers.length > 0" class="flex items-center gap-0.5 rounded bg-violet-900/40 p-0.5" title="花牌">
      <MahjongTile v-for="(tile, j) in flowers" :key="j" :tile="tile" :size="size" />
    </div>
  </div>
</template>
