/**
 * useMahjong.ts - 麻将 WebSocket 客户端 Composable
 *
 * 与五子棋的 Yjs 方案不同：麻将由服务端引擎全权裁决，这里只维护一条
 * JSON WebSocket 连接（/mahjong），负责：
 * - 断线自动重连（指数退避），token 过期后重连时重新取 token；
 * - 接收服务端按本用户裁剪后的视图（自己的手牌 + 公开信息）；
 * - 把用户操作（入座/打牌/吃碰杠胡等）发给服务端校验执行；
 * - 服务端 error 消息以 toast 形式暴露给 UI。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { getAccessToken } from '@/services/api'
import type {
  MahjongConnectionStatus,
  MahjongVariantKey,
  MahjongView,
  Tile,
} from './types'

const RECONNECT_BASE_DELAY_MS = 500
const RECONNECT_MAX_DELAY_MS = 8000
const MAX_RECONNECT_ATTEMPTS = 8
/** 心跳间隔：定期发 ping 探测 NAT/代理后的半开连接 */
const HEARTBEAT_INTERVAL_MS = 15_000
/** 发出 ping 后等待 pong 的最长时间，超时主动断开以进入重连 */
const HEARTBEAT_TIMEOUT_MS = 10_000

/** 服务端明确拒绝（鉴权/权限/参数）时不再重连 */
const FATAL_CLOSE_CODES = new Set([4000, 4400, 4403, 4409, 4500])

export function useMahjong(options: { documentId: string | number }) {
  const { documentId } = options

  const status = ref<MahjongConnectionStatus>('connecting')
  const statusMessage = ref('正在连接麻将服务...')
  const view = ref<MahjongView | null>(null)
  const myUserId = ref<string>('')
  /** 最近一次服务端拒绝的操作原因，UI 弹出后自动清除 */
  const errorToast = ref('')

  let socket: WebSocket | null = null
  let reconnectTimer: number | null = null
  let heartbeatTimer: number | null = null
  let pongTimeoutTimer: number | null = null
  let reconnectAttempts = 0
  let destroyed = false
  let errorTimer: number | null = null

  // ── 连接 ──

  function getDefaultWsServer(): string {
    if (import.meta.env.DEV) return 'ws://localhost:3892'
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${wsProtocol}//${window.location.host}`
  }

  function buildUrl(): string {
    const base = import.meta.env.VITE_YJS_WS_URL || getDefaultWsServer()
    const url = new URL(`${base.replace(/\/+$/, '')}/mahjong`)
    url.searchParams.set('docId', String(documentId))
    const token = getAccessToken()
    if (token) url.searchParams.set('accessToken', token)
    return url.toString()
  }

  function scheduleReconnect() {
    if (destroyed) return
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      status.value = 'disconnected'
      statusMessage.value = '连接已断开，请刷新页面重试'
      return
    }
    reconnectAttempts += 1
    const delay = Math.min(
      RECONNECT_BASE_DELAY_MS * 2 ** (reconnectAttempts - 1),
      RECONNECT_MAX_DELAY_MS,
    )
    status.value = 'connecting'
    statusMessage.value = '连接已断开，正在尝试重连...'
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null
      connect()
    }, delay)
  }

  function stopHeartbeat() {
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
    if (pongTimeoutTimer !== null) {
      window.clearTimeout(pongTimeoutTimer)
      pongTimeoutTimer = null
    }
  }

  function startHeartbeat(ws: WebSocket) {
    stopHeartbeat()
    heartbeatTimer = window.setInterval(() => {
      if (destroyed || socket !== ws || ws.readyState !== WebSocket.OPEN) return
      try {
        ws.send(JSON.stringify({ type: 'ping' }))
      } catch {
        // send 抛错时交给随后的超时或 onclose 统一处理
      }
      if (pongTimeoutTimer !== null) window.clearTimeout(pongTimeoutTimer)
      pongTimeoutTimer = window.setTimeout(() => {
        pongTimeoutTimer = null
        if (destroyed || socket !== ws) return
        // 心跳超时：关闭半开连接并主动触发一次立即重连
        ws.onclose = null
        ws.close()
        socket = null
        scheduleReconnect()
      }, HEARTBEAT_TIMEOUT_MS)
    }, HEARTBEAT_INTERVAL_MS)
  }

  function connect() {
    if (destroyed) return
    stopHeartbeat()
    status.value = 'connecting'

    const ws = new WebSocket(buildUrl())
    socket = ws

    ws.onopen = () => {
      if (destroyed || socket !== ws) return
      reconnectAttempts = 0
      status.value = 'connected'
      statusMessage.value = ''
      startHeartbeat(ws)
    }

    ws.onmessage = (event) => {
      if (socket !== ws) return
      let data: Record<string, unknown>
      try {
        data = JSON.parse(String(event.data))
      } catch {
        return
      }
      handleMessage(data)
    }

    ws.onclose = (event) => {
      if (socket !== ws || destroyed) return
      stopHeartbeat()
      if (FATAL_CLOSE_CODES.has(event.code)) {
        status.value = 'disconnected'
        statusMessage.value = describeCloseReason(event.reason)
        return
      }
      scheduleReconnect()
    }

    ws.onerror = () => {
      // onclose 会随后触发，统一在那里处理重连
    }
  }

  function describeCloseReason(reason: string): string {
    if (!reason) return '连接已断开'
    if (reason.includes('access_token') || reason.includes('unauthorized')) {
      return '登录状态已失效，请重新登录后再试'
    }
    if (reason.includes('permission') || reason.includes('无权限')) {
      return '当前账号没有该文档的访问权限'
    }
    if (reason.includes('not exist') || reason.includes('not found')) {
      return '文档不存在或已被删除'
    }
    return `连接已断开：${reason}`
  }

  function handleMessage(data: Record<string, unknown>) {
    switch (data.type) {
      case 'connected':
        myUserId.value = String(data.userId ?? '')
        break
      case 'state':
        view.value = data.view as MahjongView
        break
      case 'error':
        showError(String(data.message ?? '操作失败'))
        break
      case 'pong':
        if (pongTimeoutTimer !== null) {
          window.clearTimeout(pongTimeoutTimer)
          pongTimeoutTimer = null
        }
        break
      default:
        break
    }
  }

  function showError(message: string) {
    errorToast.value = message
    if (errorTimer !== null) window.clearTimeout(errorTimer)
    errorTimer = window.setTimeout(() => {
      errorToast.value = ''
      errorTimer = null
    }, 3000)
  }

  // ── 操作 ──

  function send(payload: Record<string, unknown>) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      showError('连接已断开，请稍后重试')
      return
    }
    socket.send(JSON.stringify(payload))
  }

  function takeSeat(seat?: number) {
    send(seat === undefined ? { type: 'seat' } : { type: 'seat', seat })
  }

  function leaveSeat() {
    send({ type: 'unseat' })
  }

  function setVariant(variant: MahjongVariantKey) {
    send({ type: 'set_variant', variant })
  }

  function addBot() {
    send({ type: 'add_bot' })
  }

  function removeBot(seat: number) {
    send({ type: 'remove_bot', seat })
  }

  function startGame() {
    send({ type: 'start' })
  }

  function backToLobby() {
    send({ type: 'back_to_lobby' })
  }

  function discard(tile: Tile) {
    send({ type: 'discard', tile })
  }

  function claim(action: 'hu' | 'gang' | 'peng' | 'chi' | 'pass', chi?: Tile[]) {
    send(chi ? { type: 'claim', action, chi } : { type: 'claim', action })
  }

  function selfHu() {
    send({ type: 'self', action: 'hu' })
  }

  function selfGang(tile: Tile) {
    send({ type: 'self', action: 'gang', tile })
  }

  /** 托管开关：开启后系统代打，手动操作会自动取消 */
  function setTrusteeship(enabled: boolean) {
    send({ type: 'trustee', enabled })
  }

  /** 认输：立即结束本局，赔付其他三家固定分数 */
  function resign() {
    send({ type: 'resign' })
  }

  /** 解散房间（仅房主生效）：清空座位/分数/对局 */
  function disband() {
    send({ type: 'disband' })
  }

  // ── 派生状态 ──

  const isConnected = computed(() => status.value === 'connected')
  const mySeat = computed(() => view.value?.mySeat ?? -1)
  const isSeated = computed(() => mySeat.value !== -1)
  const isHost = computed(
    () => isSeated.value && view.value?.hostSeat === mySeat.value,
  )
  const phase = computed(() => view.value?.phase ?? 'lobby')
  /** 轮到我打牌 */
  const isMyTurn = computed(
    () =>
      phase.value === 'playing' &&
      view.value?.stage === 'self' &&
      view.value?.currentSeat === mySeat.value,
  )

  connect()

  onBeforeUnmount(() => {
    destroyed = true
    stopHeartbeat()
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (errorTimer !== null) {
      window.clearTimeout(errorTimer)
      errorTimer = null
    }
    const ws = socket
    socket = null
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      ws.close(1000)
    }
  })

  return {
    // 状态
    status,
    statusMessage,
    view,
    myUserId,
    errorToast,
    isConnected,
    mySeat,
    isSeated,
    isHost,
    phase,
    isMyTurn,
    // 操作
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
  }
}
