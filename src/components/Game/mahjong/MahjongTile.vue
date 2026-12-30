<script setup lang="ts">
/**
 * MahjongTile.vue - 单张麻将牌
 * faceDown 渲染牌背；clickable 时悬浮上移提示可打。
 * 牌面由 MahjongTileFace（SVG 矢量图）绘制，牌体用 CSS 渐变模拟骨牌侧面。
 */
import { computed } from 'vue'
import { tileLabel } from './types'
import MahjongTileFace from './MahjongTileFace.vue'

const props = withDefaults(
  defineProps<{
    tile: number
    size?: 'xs' | 'sm' | 'md'
    faceDown?: boolean
    highlighted?: boolean
    clickable?: boolean
    disabled?: boolean
  }>(),
  { size: 'md', faceDown: false, highlighted: false, clickable: false, disabled: false },
)

const emit = defineEmits<{ select: [] }>()

const sizeClass = computed(() => {
  switch (props.size) {
    case 'xs':
      return 'h-6 w-[18px] rounded-[3px]'
    case 'sm':
      return 'h-8 w-6 rounded-[3px]'
    default:
      return 'h-14 w-10 rounded-md'
  }
})

function handleClick() {
  if (props.clickable && !props.disabled) emit('select')
}
</script>

<template>
  <button
    type="button"
    :disabled="!clickable || disabled"
    :title="faceDown ? undefined : tileLabel(tile)"
    :class="[
      'relative inline-flex shrink-0 select-none items-center justify-center transition',
      sizeClass,
      faceDown ? 'tile-back' : 'tile-face',
      highlighted ? 'ring-2 ring-amber-400' : '',
      clickable && !disabled ? 'cursor-pointer hover:-translate-y-1.5 hover:shadow-lg' : 'cursor-default',
    ]"
    @click.stop="handleClick"
  >
    <MahjongTileFace v-if="!faceDown" :tile="tile" class="h-full w-full" />
    <span v-else class="tile-back-pattern block h-2/3 w-2/3 rounded-[2px]" />
  </button>
</template>

<style scoped>
/* 骨牌牌体：象牙白面 + 底部两道深色侧棱，模拟立体质感 */
.tile-face {
  background: linear-gradient(180deg, #fffef8 0%, #f7f1e0 62%, #ece2c8 100%);
  border: 1px solid #c6bca2;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 0 -3px 0 #d9cfb4,
    inset 0 -5px 0 #b3a888,
    0 1px 2px rgba(0, 0, 0, 0.35);
}

/* 牌背：墨绿底 + 内框 */
.tile-back {
  background: linear-gradient(180deg, #0a7a5c 0%, #065f46 70%, #05543f 100%);
  border: 1px solid #064e3b;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    inset 0 -3px 0 rgba(0, 0, 0, 0.28),
    0 1px 2px rgba(0, 0, 0, 0.35);
}

.tile-back-pattern {
  border: 1px solid rgba(110, 231, 183, 0.45);
  background:
    repeating-linear-gradient(45deg, rgba(110, 231, 183, 0.14) 0 2px, transparent 2px 5px),
    #047857;
  box-shadow: inset 0 0 0 2px rgba(6, 95, 70, 0.9);
}
</style>
