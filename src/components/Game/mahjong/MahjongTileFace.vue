<script setup lang="ts">
/**
 * MahjongTileFace.vue - 仿真麻将牌面（SVG 矢量绘制）
 *
 * 筒 = 同心圆饼，条 = 竹竿（一条为孔雀），万 = 蓝色中文数字 + 红色「萬」，
 * 字牌 = 楷体大字（白板为蓝色边框），花牌 = 紫色楷体 + 装饰。
 * viewBox 40×56，与 md 尺寸牌 40×56px 一一对应，任意尺寸等比缩放。
 */
import { computed } from 'vue'

const props = defineProps<{ tile: number }>()

const FONT = `'KaiTi','STKaiti','Kaiti SC','AR PL KaitiM GB',serif`

type Pip = { x: number; y: number }

const DOT_LAYOUTS: Pip[][] = [
  [{ x: 20, y: 28 }],
  [
    { x: 12, y: 14 },
    { x: 28, y: 42 },
  ],
  [
    { x: 12, y: 14 },
    { x: 20, y: 28 },
    { x: 28, y: 42 },
  ],
  [
    { x: 12, y: 14 },
    { x: 28, y: 14 },
    { x: 12, y: 42 },
    { x: 28, y: 42 },
  ],
  [
    { x: 12, y: 14 },
    { x: 28, y: 14 },
    { x: 20, y: 28 },
    { x: 12, y: 42 },
    { x: 28, y: 42 },
  ],
  [
    { x: 12, y: 14 },
    { x: 12, y: 28 },
    { x: 12, y: 42 },
    { x: 28, y: 14 },
    { x: 28, y: 28 },
    { x: 28, y: 42 },
  ],
  [
    { x: 12, y: 14 },
    { x: 12, y: 28 },
    { x: 12, y: 42 },
    { x: 28, y: 14 },
    { x: 28, y: 28 },
    { x: 28, y: 42 },
    { x: 20, y: 10 },
  ],
  [
    { x: 12, y: 10 },
    { x: 12, y: 20 },
    { x: 12, y: 30 },
    { x: 12, y: 40 },
    { x: 28, y: 10 },
    { x: 28, y: 20 },
    { x: 28, y: 30 },
    { x: 28, y: 40 },
  ],
  [
    { x: 12, y: 14 },
    { x: 20, y: 14 },
    { x: 28, y: 14 },
    { x: 12, y: 28 },
    { x: 20, y: 28 },
    { x: 28, y: 28 },
    { x: 12, y: 42 },
    { x: 20, y: 42 },
    { x: 28, y: 42 },
  ],
]

/** 筒子配色：红 / 蓝 / 绿循环（仿传统牌配色） */
const DOT_COLORS = ['#b91c1c', '#1d4ed8', '#0f766e']

const kind = computed<'wan' | 'tong' | 'tiao' | 'honor' | 'flower'>(() => {
  const t = props.tile
  if (t >= 0 && t < 9) return 'wan'
  if (t >= 9 && t < 18) return 'tong'
  if (t >= 18 && t < 27) return 'tiao'
  if (t >= 27 && t < 34) return 'honor'
  return 'flower'
})

const rank = computed(() => props.tile % 9)

const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九']
const HONOR_CHARS = ['东', '南', '西', '北', '中', '发', '白']
const HONOR_COLORS = ['#1e3a8a', '#1e3a8a', '#1e3a8a', '#1e3a8a', '#b91c1c', '#15803d', '#1e3a8a']
const FLOWER_CHARS = ['春', '夏', '秋', '冬', '梅', '兰', '竹', '菊']

const isOneBamboo = computed(() => kind.value === 'tiao' && rank.value === 0)
const pips = computed(() => (kind.value === 'tong' || kind.value === 'tiao' ? DOT_LAYOUTS[rank.value]! : []))

function pipColor(i: number) {
  return DOT_COLORS[i % DOT_COLORS.length]!
}

/** 竹竿配色：绿 / 蓝交替 */
function bambooStem(i: number) {
  return i % 2 === 0 ? '#15803d' : '#1d4ed8'
}
</script>

<template>
  <svg viewBox="0 0 40 56" class="h-full w-full" aria-hidden="true">
    <template v-if="kind === 'wan'">
      <!-- 右上角小数字索引 -->
      <text x="33.5" y="9.5" :font-family="FONT" font-size="7" font-weight="700" fill="#b91c1c" text-anchor="middle">{{ CN_NUM[rank] }}</text>
      <!-- 中央大数字 -->
      <text x="20" y="31" :font-family="FONT" font-size="19" font-weight="700" fill="#1e3a8a" text-anchor="middle">{{ CN_NUM[rank] }}</text>
      <!-- 底部「萬」 -->
      <text x="20" y="47" :font-family="FONT" font-size="11" font-weight="700" fill="#b91c1c" text-anchor="middle">萬</text>
    </template>

    <template v-else-if="kind === 'tong'">
      <!-- 1 筒：单个大圆饼 -->
      <g v-if="rank === 0" transform="translate(20 28)">
        <circle r="9" fill="#1d4ed8" />
        <circle r="6.6" fill="#fff" />
        <circle r="4.4" fill="#b91c1c" />
        <circle r="2" fill="#fff" />
        <circle r="0.9" fill="#b91c1c" />
      </g>
      <g v-else v-for="(p, i) in pips" :key="i" :transform="`translate(${p.x} ${p.y})`">
        <circle r="4.4" :fill="pipColor(i)" />
        <circle r="2.7" fill="#fff" />
        <circle r="1.3" :fill="pipColor(i)" />
      </g>
    </template>

    <template v-else-if="kind === 'tiao'">
      <!-- 1 条：孔雀 -->
      <g v-if="isOneBamboo" stroke-linecap="round">
        <path d="M16 41 C10 34 8 25 11 17" stroke="#1d4ed8" stroke-width="2.2" fill="none" />
        <path d="M17 42 C14 33 14 23 18 15" stroke="#0f766e" stroke-width="2.2" fill="none" />
        <path d="M18.5 43 C20 33 23 25 28 19" stroke="#1d4ed8" stroke-width="2.2" fill="none" />
        <ellipse cx="19" cy="40" rx="5.5" ry="7" fill="#15803d" />
        <path d="M19 35 q5.5 2 4.5 8.5 q-4.5 1 -6.5 -2 z" fill="#1d4ed8" />
        <path d="M21.5 35 C24.5 30 26 26 25.5 21" stroke="#15803d" stroke-width="3" fill="none" />
        <circle cx="25.5" cy="19" r="3" fill="#15803d" />
        <path d="M28 18.3 L31.5 19.3 L28 20.5 Z" fill="#b91c1c" />
        <circle cx="26.3" cy="18.2" r="0.6" fill="#fff" />
        <path d="M24.5 16 q1 -3 3.5 -3.5" stroke="#b91c1c" stroke-width="1.3" fill="none" />
        <path d="M17.5 46.5 v4.5 M21 46.5 v4.5" stroke="#b91c1c" stroke-width="1.3" fill="none" />
      </g>
      <!-- 2-9 条：竹竿 -->
      <g v-else v-for="(p, i) in pips" :key="i" :transform="`translate(${p.x} ${p.y})`">
        <rect x="-1.1" y="-6.2" width="2.2" height="1.8" rx="0.5" fill="#b91c1c" />
        <rect x="-2.2" y="-4.6" width="4.4" height="9.2" rx="2" :fill="bambooStem(i)" />
        <rect x="-2.2" y="-0.6" width="4.4" height="1.2" fill="#fff" />
      </g>
    </template>

    <template v-else-if="kind === 'honor'">
      <!-- 白板：蓝色方框 -->
      <g v-if="tile === 33">
        <rect x="9" y="13" width="22" height="30" rx="2" fill="none" stroke="#1d4ed8" stroke-width="2" />
        <rect x="12.5" y="17" width="15" height="22" rx="1" fill="none" stroke="#1d4ed8" stroke-width="0.8" opacity="0.5" />
      </g>
      <text v-else x="20" y="37" :font-family="FONT" font-size="24" font-weight="700" :fill="HONOR_COLORS[tile - 27]" text-anchor="middle">{{ HONOR_CHARS[tile - 27] }}</text>
    </template>

    <template v-else>
      <!-- 花牌 -->
      <circle cx="28" cy="12" r="1.6" fill="#15803d" />
      <text x="20" y="37" :font-family="FONT" font-size="22" font-weight="700" fill="#7c3aed" text-anchor="middle">{{ FLOWER_CHARS[tile - 34] ?? '?' }}</text>
    </template>
  </svg>
</template>
