import { localStore, sessionStore } from './storage'
import { atBooth,currentRound } from './booth'
// ABOUTME: 跨页面 session 存储 + 窑藏 archive 持久化
// ABOUTME: pottery → glaze → kiln 三个页面共用，开窑后写入 archive

import { orders, ledger } from '../orders'

export const SESSION_VERSION = 1

/** 一次创作过程中的状态（开窑后清空） */
export interface PotterySession {
  version: number
  profile: number[]       // 半径值
  heightOffsets?: number[] // 每个 profile 点的 Y 轴偏移量（提口/按压工具产生）
  shape: string           // shapePresets 的 id
  color: string           // colorConfigs 的 key
  glazeBaseId?: string    // 底图釉色 id（glaze-bases.ts 中的 id，默认 'raw'）
  bands?: Record<string, AppliedBand>  // 上釉页面追加
}

/** 上釉时某个 band 应用的纹样信息 */
export interface AppliedBand {
  patternId: string
  patternName: string
  patternColor: string    // CSS 颜色 (#xxxxxx)
  patternOrigin: string
  opacity: number
  baseId?: string         // 该 band 的底图釉色 id
  patternImage?: string   // 纹样贴图 URL（用于开窑/鉴赏页加载纹理）
}

/** 开窑后保存到窑藏的完整记录 */
export interface ArchiveEntry {
  id: string
  createdAt: number       // Date.now()
  profile: number[]
  heightOffsets?: number[] // 提口/按压工具产生的 Y 轴偏移量
  shape: string
  color: string
  glazeBaseId?: string    // 底图釉色 id
  bands: Record<string, AppliedBand>
  result: ArchiveResult
}

export interface ArchiveResult {
  kiln?: import('../data/kiln-data').KilnKind
  hold?: import('../data/kiln-data').Hold
  rarity: string          // B, A, S, SR, SSR and legacy collection grades
  glazeName: string
  glazeSubtitle: string
  glazeColor: number      // hex 数值
  cultureText: string
  cultureOrigin: string
}

const orderId = new URLSearchParams(location.search).get('order')
const drafts=atBooth?sessionStore:localStore
const SESSION_KEY = atBooth?'yyx_booth_piece':orderId && orders.some(o=>o.pattern.id===orderId) && ledger().unlocked.includes(orderId)
  ? 'yyx_order_'+orderId : 'yyx_current_session'
const ARCHIVE_KEY = 'yyx_archive'
const ARCHIVE_MAX = 50

/** 部分更新 session（合并字段） */
export function saveSession(patch: Partial<PotterySession>): void {
  if(atBooth && !currentRound()) return
  const existing = loadSession()
  const merged: PotterySession = {
    version: SESSION_VERSION,
    profile: existing?.profile ?? [],
    shape: existing?.shape ?? 'bottle',
    color: existing?.color ?? 'clay1',
    bands: existing?.bands,
    heightOffsets: existing?.heightOffsets,
    glazeBaseId: existing?.glazeBaseId,
    ...patch,
  }
  try {
    drafts.setItem(SESSION_KEY, JSON.stringify(merged))
  } catch (e) {
    console.warn('[session] save failed:', e)
  }
}

export function loadSession(): PotterySession | null {
  try {
    if(atBooth && !currentRound()) return null
    const raw = drafts.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PotterySession
    if (parsed.version !== SESSION_VERSION) {
      // 版本不匹配：清掉旧数据，避免错误使用
      drafts.removeItem(SESSION_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function clearSession(): void {
  try {
    drafts.removeItem(SESSION_KEY)
  } catch {
    // ignore
  }
}

/** 添加一条到窑藏；返回完整记录（含生成的 id 和时间戳） */
export function addToArchive(
  entry: Omit<ArchiveEntry, 'id' | 'createdAt'>
): ArchiveEntry {
  const full: ArchiveEntry = {
    ...entry,
    id: `yyx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
  }
  const all = loadArchive()
  all.push(full)
  // 超出上限删除最早的
  while (all.length > ARCHIVE_MAX) all.shift()
  try {
    localStore.setItem(ARCHIVE_KEY, JSON.stringify(all))
  } catch (e) {
    console.warn('[archive] save failed:', e)
  }
  return full
}

export function loadArchive(): ArchiveEntry[] {
  try {
    const raw = localStore.getItem(ARCHIVE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as ArchiveEntry[]
  } catch {
    return []
  }
}

export function deleteFromArchive(id: string): void {
  const all = loadArchive().filter(e => e.id !== id)
  try {
    localStore.setItem(ARCHIVE_KEY, JSON.stringify(all))
  } catch {
    // ignore
  }
}
