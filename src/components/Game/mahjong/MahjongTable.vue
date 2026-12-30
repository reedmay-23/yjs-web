<script setup lang="ts">
/**
 * MahjongTable.vue - 麻将牌桌（对局中 + 结算画面）
 *
 * 布局：3×3 网格，自己永远在下方，下家在右、对家在上、上家在左。
 * 所有动作按钮（吃碰杠胡/自摸/暗杠/补杠）只在服务端说「你可以」时出现，
 * 点击后仍由服务端二次校验，前端不做任何规则假设。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import MahjongTile from './MahjongTile.vue'
import MahjongSeatBadge from './MahjongSeatBadge.vue'
import MahjongMeldRow from './MahjongMeldRow.vue'
import MahjongDiscardRiver from './MahjongDiscardRiver.vue'
import { seatWind, MAHJONG_VARIANT_LIST, type MahjongVariantKey, type MahjongView, type Tile } from './types'

const props = defineProps<{
  view: MahjongView
  isHost: boolean
}>()

const emit = defineEmits<{
  discard: [tile: Tile]
  claim: [action: 'hu' | 'gang' | 'peng' | 'chi' | 'pass', chi?: Tile[]]
  selfHu: []
  selfGang: [tile: Tile]
  nextRound: []
  backToLobby: []
  setVariant: [variant: MahjongVariantKey]
  toggleTrustee: [enabled: boolean]
  resign: []
  disband: []
}>()

// ── 座位相对位置：bottom=自己，right=下家，top=对家，left=上家 ──
const mySeat = computed(() => props.view.mySeat)
/** 观战时以 0 号座位为下方视角 */
const baseSeat = computed(() => (mySeat.value === -1 ? 0 : mySeat.value))
const seatAt = computed(() => ({
  bottom: baseSeat.value,
  right: (baseSeat.value + 1) % 4,
  top: (baseSeat.value + 2) % 4,
  left: (baseSeat.value + 3) % 4,
}))

/** 庄家座位：带 isDealer 标记的座位（大厅阶段为 -1） */
const dealer = computed(() => props.view.seats.findIndex((seat) => seat?.isDealer))

function windOf(seat: number): string {
  return seatWind(seat, dealer.value)
}

// ── 倒计时（每 300ms 刷新一次本地时钟即可，deadlineAt 是服务端时间戳） ──
const now = ref(Date.now())
const clockTimer = window.setInterval(() => {
  now.value = Date.now()
}, 300)
onBeforeUnmount(() => window.clearInterval(clockTimer))

const countdownSeconds = computed(() => {
  if (!props.view.deadlineAt) return null
  return Math.max(0, Math.ceil((props.view.deadlineAt - now.value) / 1000))
})

// ── 操作区 ──
const claimOptions = computed(() => props.view.claimOptions)
const selfOptions = computed(() => props.view.selfOptions)
const isMyTurnToDiscard = computed(
  () =>
    props.view.phase === 'playing' &&
    props.view.stage === 'self' &&
    props.view.currentSeat === mySeat.value,
)

/** 吃牌组合选择器：>1 种吃法时展开 */
const chiPickerOpen = ref(false)
/** 杠牌选择器（暗杠/补杠多张可杠时展开） */
const gangPickerOpen = ref(false)

const gangChoices = computed(() => {
  const options = selfOptions.value
  if (!options) return []
  return [
    ...options.angang.map((tile) => ({ tile, label: '暗杠' })),
    ...options.bugang.map((tile) => ({ tile, label: '补杠' })),
  ]
})

function clickChi() {
  const options = claimOptions.value
  if (!options || options.chi.length === 0) return
  if (options.chi.length === 1) {
    emit('claim', 'chi', options.chi[0]!)
    return
  }
  gangPickerOpen.value = false
  chiPickerOpen.value = !chiPickerOpen.value
}

function pickChi(chi: Tile[]) {
  chiPickerOpen.value = false
  emit('claim', 'chi', chi)
}

function clickGang() {
  if (gangChoices.value.length === 0) return
  if (gangChoices.value.length === 1) {
    emit('selfGang', gangChoices.value[0]!.tile)
    return
  }
  chiPickerOpen.value = false
  gangPickerOpen.value = !gangPickerOpen.value
}

function pickGang(tile: Tile) {
  gangPickerOpen.value = false
  emit('selfGang', tile)
}

function passClaim() {
  chiPickerOpen.value = false
  emit('claim', 'pass')
}

function playTile(tile: Tile) {
  if (!isMyTurnToDiscard.value) return
  chiPickerOpen.value = false
  gangPickerOpen.value = false
  emit('discard', tile)
}

// ── 展示辅助 ──
const isEnded = computed(() => props.view.phase === 'ended')

/** 我的托管状态（离线托管由 seat.connected 表达，这里只管手动托管） */
const myTrusteeship = computed(() =>
  mySeat.value !== -1 ? Boolean(props.view.seats[mySeat.value]?.trusteeship) : false,
)

/** 认输 / 解散房间二次确认 */
const resignConfirm = ref(false)
const disbandConfirm = ref(false)

function clickResign() {
  if (!resignConfirm.value) {
    resignConfirm.value = true
    window.setTimeout(() => (resignConfirm.value = false), 3000)
    return
  }
  resignConfirm.value = false
  emit('resign')
}

function clickDisband() {
  if (!disbandConfirm.value) {
    disbandConfirm.value = true
    window.setTimeout(() => (disbandConfirm.value = false), 3000)
    return
  }
  disbandConfirm.value = false
  emit('disband')
}

/** 结算时亮出各家手牌 */
function revealedHand(seat: number): Tile[] | null {
  return props.view.revealedHands?.[seat] ?? null
}

const seatNames = computed(() =>
  props.view.seats.map((seat, i) => seat?.name ?? `座位${i + 1}`),
)
</script>

<template>
  <div class="relative flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-emerald-800">
    <!-- 牌桌主体 -->
    <div class="grid min-h-0 flex-1 grid-cols-[auto_1fr_auto] grid-rows-[auto_1fr_auto] gap-1 p-2">
      <!-- 对家 -->
      <div class="col-start-2 row-start-1 flex flex-col items-center gap-1">
        <MahjongSeatBadge :seat="view.seats[seatAt.top]!" :wind="windOf(seatAt.top)" :active="view.currentSeat === seatAt.top && view.phase === 'playing'" />
        <MahjongMeldRow :melds="view.players[seatAt.top]!.melds" :flowers="view.players[seatAt.top]!.flowers" />
        <div v-if="revealedHand(seatAt.top)" class="flex max-w-md flex-wrap justify-center gap-0.5">
          <MahjongTile v-for="(tile, i) in revealedHand(seatAt.top)!" :key="i" :tile="tile" size="xs" />
        </div>
        <div v-else class="flex gap-0.5">
          <MahjongTile v-for="i in view.players[seatAt.top]!.handCount" :key="i" :tile="0" size="xs" face-down />
        </div>
      </div>

      <!-- 上家（左） -->
      <div class="col-start-1 row-start-2 flex flex-col items-center justify-center gap-1 px-1">
        <MahjongSeatBadge :seat="view.seats[seatAt.left]!" :wind="windOf(seatAt.left)" :active="view.currentSeat === seatAt.left && view.phase === 'playing'" />
        <MahjongMeldRow :melds="view.players[seatAt.left]!.melds" :flowers="view.players[seatAt.left]!.flowers" />
        <div v-if="revealedHand(seatAt.left)" class="flex max-w-24 flex-wrap justify-center gap-0.5">
          <MahjongTile v-for="(tile, i) in revealedHand(seatAt.left)!" :key="i" :tile="tile" size="xs" />
        </div>
        <div v-else class="flex max-w-16 flex-wrap justify-center gap-0.5">
          <MahjongTile v-for="i in view.players[seatAt.left]!.handCount" :key="i" :tile="0" size="xs" face-down />
        </div>
      </div>

      <!-- 中央：信息 + 各家牌河 -->
      <div class="col-start-2 row-start-2 flex min-h-0 flex-col items-center justify-center gap-1.5 overflow-auto py-1">
        <MahjongDiscardRiver
          :discards="view.players[seatAt.top]!.discards"
          :pending-tile="view.pendingTile"
          :is-pending-seat="view.pendingFromSeat === seatAt.top"
        />
        <div class="flex w-full items-center justify-center gap-2">
          <MahjongDiscardRiver
            class="max-w-[38%]"
            :discards="view.players[seatAt.left]!.discards"
            :pending-tile="view.pendingTile"
            :is-pending-seat="view.pendingFromSeat === seatAt.left"
          />
          <div class="flex w-32 shrink-0 flex-col items-center gap-1 rounded-xl bg-emerald-900/80 px-3 py-2 text-emerald-50 shadow-inner">
            <span class="text-[11px] font-medium">{{ view.variantName }}</span>
            <span class="text-lg font-bold leading-none">余 {{ view.wallCount }}</span>
            <span v-if="countdownSeconds !== null && view.phase === 'playing'" class="text-[11px] text-amber-300">{{ countdownSeconds }}s</span>
            <span v-if="view.stage === 'claim' && view.phase === 'playing'" class="text-[11px] text-amber-200">等待响应…</span>
          </div>
          <MahjongDiscardRiver
            class="max-w-[38%]"
            :discards="view.players[seatAt.right]!.discards"
            :pending-tile="view.pendingTile"
            :is-pending-seat="view.pendingFromSeat === seatAt.right"
          />
        </div>
        <MahjongDiscardRiver
          :discards="view.players[seatAt.bottom]!.discards"
          :pending-tile="view.pendingTile"
          :is-pending-seat="view.pendingFromSeat === seatAt.bottom"
        />
      </div>

      <!-- 下家（右） -->
      <div class="col-start-3 row-start-2 flex flex-col items-center justify-center gap-1 px-1">
        <MahjongSeatBadge :seat="view.seats[seatAt.right]!" :wind="windOf(seatAt.right)" :active="view.currentSeat === seatAt.right && view.phase === 'playing'" />
        <MahjongMeldRow :melds="view.players[seatAt.right]!.melds" :flowers="view.players[seatAt.right]!.flowers" />
        <div v-if="revealedHand(seatAt.right)" class="flex max-w-24 flex-wrap justify-center gap-0.5">
          <MahjongTile v-for="(tile, i) in revealedHand(seatAt.right)!" :key="i" :tile="tile" size="xs" />
        </div>
        <div v-else class="flex max-w-16 flex-wrap justify-center gap-0.5">
          <MahjongTile v-for="i in view.players[seatAt.right]!.handCount" :key="i" :tile="0" size="xs" face-down />
        </div>
      </div>

      <!-- 自己 -->
      <div class="col-span-3 row-start-3 flex flex-col items-center gap-1.5 pb-1">
        <MahjongMeldRow :melds="view.players[seatAt.bottom]!.melds" :flowers="view.players[seatAt.bottom]!.flowers" size="sm" />
        <div v-if="mySeat !== -1" class="flex items-end gap-1">
          <MahjongTile
            v-for="(tile, i) in view.hand ?? []"
            :key="`${i}-${tile}`"
            :tile="tile"
            :clickable="isMyTurnToDiscard"
            :highlighted="view.drawnTile !== null && view.drawnTile === tile && i === (view.hand?.length ?? 0) - 1"
            :class="{ 'ml-3': view.drawnTile !== null && view.drawnTile === tile && i === (view.hand?.length ?? 0) - 1 }"
            @select="playTile(tile)"
          />
        </div>
        <div v-else class="text-xs text-emerald-200">观战中 · 下方为 {{ seatNames[seatAt.bottom] }} 的视角</div>
        <MahjongSeatBadge :seat="view.seats[seatAt.bottom]!" :wind="windOf(seatAt.bottom)" :active="isMyTurnToDiscard" />
      </div>
    </div>

    <!-- 动作条 -->
    <div class="relative flex shrink-0 flex-wrap items-center justify-center gap-2 border-t border-emerald-700 bg-emerald-900/60 px-3 py-2">
      <!-- 吃牌组合选择 -->
      <div v-if="chiPickerOpen && claimOptions" class="absolute bottom-full left-1/2 z-10 mb-2 flex -translate-x-1/2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
        <button
          v-for="(chi, i) in claimOptions.chi"
          :key="i"
          type="button"
          class="flex items-center gap-0.5 rounded-lg border border-slate-200 p-1 hover:border-emerald-400 hover:bg-emerald-50"
          @click="pickChi(chi)"
        >
          <MahjongTile :tile="chi[0]!" size="sm" />
          <MahjongTile :tile="chi[1]!" size="sm" />
          <MahjongTile v-if="view.pendingTile !== null" :tile="view.pendingTile" size="sm" highlighted />
        </button>
      </div>
      <!-- 杠牌选择 -->
      <div v-if="gangPickerOpen" class="absolute bottom-full left-1/2 z-10 mb-2 flex -translate-x-1/2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
        <button
          v-for="choice in gangChoices"
          :key="choice.tile"
          type="button"
          class="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1 hover:border-emerald-400 hover:bg-emerald-50"
          @click="pickGang(choice.tile)"
        >
          <MahjongTile :tile="choice.tile" size="sm" />
          <span class="text-xs font-medium text-slate-700">{{ choice.label }}</span>
        </button>
      </div>

      <template v-if="claimOptions">
        <span class="text-xs text-emerald-100">{{ seatNames[view.pendingFromSeat] }} 打出了牌，你可以：</span>
        <button v-if="claimOptions.hu" type="button" class="min-w-14 rounded-lg bg-rose-500 px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600" @click="emit('claim', 'hu')">胡</button>
        <button v-if="claimOptions.gang" type="button" class="min-w-14 rounded-lg bg-amber-500 px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-600" @click="emit('claim', 'gang')">杠</button>
        <button v-if="claimOptions.peng" type="button" class="min-w-14 rounded-lg bg-sky-500 px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-600" @click="emit('claim', 'peng')">碰</button>
        <button v-if="claimOptions.chi.length > 0" type="button" class="min-w-14 rounded-lg bg-emerald-500 px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600" @click="clickChi">吃</button>
        <button type="button" class="min-w-14 rounded-lg bg-slate-500 px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-600" @click="passClaim">过</button>
      </template>
      <template v-else-if="isMyTurnToDiscard && selfOptions">
        <button v-if="selfOptions.hu" type="button" class="min-w-14 rounded-lg bg-rose-500 px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600" @click="emit('selfHu')">自摸</button>
        <button v-if="gangChoices.length > 0" type="button" class="min-w-14 rounded-lg bg-amber-500 px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-600" @click="clickGang">杠</button>
        <span class="text-xs text-emerald-100">点击手牌打出</span>
      </template>
      <template v-else-if="view.phase === 'playing'">
        <span class="text-xs text-emerald-200">
          {{ view.stage === 'claim' ? '等待其他玩家响应…' : `等待 ${seatNames[view.currentSeat]} 出牌…` }}
        </span>
      </template>

      <!-- 常驻：托管开关 + 认输（仅 seated 玩家，对局中可用） -->
      <div v-if="mySeat !== -1 && view.phase === 'playing'" class="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
        <button
          type="button"
          :class="[
            'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
            myTrusteeship
              ? 'bg-sky-500 text-white hover:bg-sky-600'
              : 'bg-emerald-800/70 text-emerald-100 hover:bg-emerald-700',
          ]"
          :title="myTrusteeship ? '系统正在替你出牌，点击取消' : '开启后系统替你出牌，手动操作自动取消'"
          @click="emit('toggleTrustee', !myTrusteeship)"
        >
          {{ myTrusteeship ? '托管中 · 点击取消' : '托管' }}
        </button>
        <button
          type="button"
          :class="[
            'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
            resignConfirm ? 'bg-rose-600 text-white' : 'bg-emerald-800/70 text-rose-200 hover:bg-emerald-700',
          ]"
          @click="clickResign"
        >
          {{ resignConfirm ? '确认认输？' : '认输' }}
        </button>
      </div>
    </div>

    <!-- 结算遮罩 -->
    <div v-if="isEnded && view.result" class="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-4">
      <div class="max-h-full w-full max-w-lg overflow-auto rounded-2xl bg-white p-5 shadow-2xl">
        <h3 class="text-center text-lg font-bold text-slate-900">
          {{ view.result.winType === 'draw' ? '流局' : view.result.winType === 'resign' ? '认输结束' : view.result.winType === 'zimo' ? '自摸！' : '胡牌！' }}
        </h3>
        <p class="mt-1 text-center text-sm text-slate-600">{{ view.result.reason }}</p>
        <div v-if="view.result.fanDetails.length > 0" class="mt-3 flex flex-wrap justify-center gap-1.5">
          <span v-for="(detail, i) in view.result.fanDetails" :key="i" class="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">{{ detail }}</span>
        </div>
        <div class="mt-4 space-y-1.5">
          <div
            v-for="(seat, i) in view.seats"
            :key="i"
            class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-sm"
          >
            <span class="flex items-center gap-1.5 font-medium text-slate-800">
              {{ seat?.name ?? `座位${i + 1}` }}
              <span v-if="view.result.winnerSeat === i" class="rounded bg-rose-100 px-1.5 text-[10px] font-bold text-rose-600">胡</span>
              <span v-if="view.result.discarderSeat === i" class="rounded bg-slate-200 px-1.5 text-[10px] font-bold text-slate-500">点炮</span>
            </span>
            <span :class="['font-bold', (view.result.scoreDelta[i] ?? 0) > 0 ? 'text-emerald-600' : (view.result.scoreDelta[i] ?? 0) < 0 ? 'text-rose-600' : 'text-slate-400']">
              {{ (view.result.scoreDelta[i] ?? 0) > 0 ? `+${view.result.scoreDelta[i]}` : view.result.scoreDelta[i] }}
              <span class="ml-1 text-xs font-normal text-slate-400">总分 {{ seat?.score ?? 0 }}</span>
            </span>
          </div>
        </div>
        <!-- 房主可在局间切换玩法，下一局生效 -->
        <div v-if="isHost" class="mt-4">
          <p class="mb-1.5 text-center text-[11px] text-slate-400">切换玩法（下一局生效）</p>
          <div class="flex justify-center gap-1.5">
            <button
              v-for="variant in MAHJONG_VARIANT_LIST"
              :key="variant.key"
              type="button"
              :class="[
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition',
                view.variant === variant.key
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300',
              ]"
              @click="emit('setVariant', variant.key)"
            >
              {{ variant.name }}
            </button>
          </div>
        </div>
        <div class="mt-5 flex items-center justify-center gap-3">
          <button
            v-if="isHost"
            type="button"
            :class="[
              'rounded-xl border px-5 py-2.5 text-sm font-medium',
              disbandConfirm
                ? 'border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'border-slate-300 text-slate-600 hover:bg-slate-50',
            ]"
            @click="clickDisband"
          >
            {{ disbandConfirm ? '确认解散？' : '解散房间' }}
          </button>
          <button
            v-if="isHost"
            type="button"
            class="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            @click="emit('backToLobby')"
          >
            返回大厅
          </button>
          <button
            v-if="isHost"
            type="button"
            class="rounded-xl bg-emerald-600 px-8 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            @click="emit('nextRound')"
          >
            下一局
          </button>
          <p v-else class="text-sm text-slate-500">等待房主开始下一局…</p>
        </div>
      </div>
    </div>
  </div>
</template>
