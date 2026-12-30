/**
 * 麻将前端类型定义（与后端 mahjong.types.ts 协议保持一致）
 *
 * 后端是权威引擎：前端只拿到「自己的手牌 + 公开信息」的裁剪视图，
 * 所有操作都是发消息给服务端校验执行。
 */

/** 牌编码：0-8 万，9-17 筒，18-26 条，27-30 东南西北，31-33 中发白，34-41 花牌 */
export type Tile = number;

export type MahjongVariantKey = 'dazhong' | 'nanjing' | 'harbin';

export interface MahjongVariantInfo {
  key: MahjongVariantKey;
  name: string;
  description: string;
}

export const MAHJONG_VARIANT_LIST: MahjongVariantInfo[] = [
  { key: 'dazhong', name: '大众麻将', description: '136 张无花牌，可吃碰杠，基本胡牌型与七对即可胡' },
  { key: 'nanjing', name: '南京麻将', description: '144 张含 8 花牌，摸花自动补花，点炮胡需至少有 1 张花（自摸不限）' },
  { key: 'harbin', name: '哈尔滨麻将', description: '136 张无花牌，不许吃只能碰杠，胡牌必须带幺九（1/9 或字牌）' },
];

export type MahjongPhase = 'lobby' | 'playing' | 'ended';
export type MahjongTurnStage = 'self' | 'claim';

export interface MahjongMeld {
  type: 'chi' | 'peng' | 'gang_ming' | 'gang_an' | 'gang_bu';
  tiles: Tile[];
  fromSeat?: number;
}

export interface MahjongSeatView {
  userId: string | null;
  name: string;
  isBot: boolean;
  connected: boolean;
  /** 真人玩家手动开启的托管（对局中由系统代打） */
  trusteeship: boolean;
  score: number;
  isHost: boolean;
  isDealer: boolean;
}

export interface MahjongClaimOptions {
  hu: boolean;
  gang: boolean;
  peng: boolean;
  chi: Tile[][];
}

export interface MahjongSelfOptions {
  hu: boolean;
  angang: Tile[];
  bugang: Tile[];
}

export interface MahjongPlayerPublic {
  handCount: number;
  melds: MahjongMeld[];
  discards: Tile[];
  flowers: Tile[];
}

export interface MahjongRoundResult {
  winnerSeat: number | null;
  winType: 'zimo' | 'dianpao' | 'draw' | 'resign';
  winTile: Tile | null;
  discarderSeat: number | null;
  fan: number;
  fanDetails: string[];
  scoreDelta: number[];
  reason: string;
}

export interface MahjongLastAction {
  seq: number;
  seat: number;
  type: 'discard' | 'chi' | 'peng' | 'gang' | 'hu' | 'draw' | 'buhua' | 'start' | 'resign';
  tile?: Tile;
  fromSeat?: number;
}

export interface MahjongView {
  docId: string;
  variant: MahjongVariantKey;
  variantName: string;
  variantDescription: string;
  phase: MahjongPhase;
  seats: (MahjongSeatView | null)[];
  hostSeat: number;
  mySeat: number;
  canWrite: boolean;
  stage: MahjongTurnStage | null;
  currentSeat: number;
  wallCount: number;
  players: MahjongPlayerPublic[];
  pendingTile: Tile | null;
  pendingFromSeat: number;
  hand: Tile[] | null;
  drawnTile: Tile | null;
  revealedHands: (Tile[] | null)[] | null;
  claimOptions: MahjongClaimOptions | null;
  selfOptions: MahjongSelfOptions | null;
  deadlineAt: number | null;
  lastAction: MahjongLastAction | null;
  result: MahjongRoundResult | null;
  log: string[];
}

export type MahjongConnectionStatus = 'connecting' | 'connected' | 'disconnected';

// ── 牌面展示工具 ──

const WAN_LABELS = ['一万', '二万', '三万', '四万', '五万', '六万', '七万', '八万', '九万'];
const TONG_LABELS = ['一筒', '二筒', '三筒', '四筒', '五筒', '六筒', '七筒', '八筒', '九筒'];
const TIAO_LABELS = ['一条', '二条', '三条', '四条', '五条', '六条', '七条', '八条', '九条'];
const HONOR_LABELS = ['东', '南', '西', '北', '中', '发', '白'];
const FLOWER_LABELS = ['春', '夏', '秋', '冬', '梅', '兰', '竹', '菊'];

export function tileLabel(tile: Tile): string {
  if (tile >= 0 && tile < 9) return WAN_LABELS[tile]!;
  if (tile >= 9 && tile < 18) return TONG_LABELS[tile - 9]!;
  if (tile >= 18 && tile < 27) return TIAO_LABELS[tile - 18]!;
  if (tile >= 27 && tile < 34) return HONOR_LABELS[tile - 27]!;
  if (tile >= 34 && tile < 42) return FLOWER_LABELS[tile - 34]!;
  return '?';
}

/** 牌面配色分组：万=红，筒=蓝，条=绿，字牌=中性，花=紫 */
export function tileColorClass(tile: Tile): string {
  if (tile >= 0 && tile < 9) return 'text-rose-700';
  if (tile >= 9 && tile < 18) return 'text-sky-700';
  if (tile >= 18 && tile < 27) return 'text-emerald-700';
  if (tile === 31) return 'text-rose-700';
  if (tile === 32) return 'text-emerald-700';
  if (tile >= 27 && tile < 34) return 'text-slate-800';
  return 'text-violet-700';
}

export const WIND_LABELS = ['东', '南', '西', '北'];

/** 座位风圈：庄家为东，逆时针依次南西北 */
export function seatWind(seat: number, dealer: number): string {
  if (dealer < 0) return '';
  return WIND_LABELS[(seat - dealer + 4) % 4] ?? '';
}
