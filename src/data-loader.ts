/**
 * 共享数据加载器 — 所有 JSON 数据统一从此模块加载
 * 美术产出后只需替换 public/data/*.json，无需改动任何代码
 */

export interface PatternItem {
  id: string
  name: string
  category: string
  color: string
  icon: string
  desc: string
  origin: string
  pantone?: string
  textureUrl?: string
}

export interface ShapePreset {
  id: string
  name: string
  profile: number[]
  height: number
  hasExtras: boolean
}

export interface GlazeEntry {
  name: string
  color: number
}

export interface RarityEntry {
  rarity: string
  cumProb: number
}

export interface KilnConfig {
  glazeMatrix: Record<string, Record<string, GlazeEntry[]>>
  rarityTable: RarityEntry[]
  rarityLabels: Record<string, string>
}

export interface CultureEgg {
  text: string
  origin: string
}

/** 可序列化的纹样状态（不含 Three.js 对象） */
export interface BandStateEntry {
  pattern: { id: string; name: string; category: string; color: string; icon: string; desc: string; origin: string; pantone?: string } | null
  textureUrl: string | null
}

/** 开窑完整结果 */
export interface KilnResult {
  rarity: 'N' | 'R' | 'SR' | 'SSR' | 'UR'
  glazeName: string
  glazeSubtitle: string
  glazeColor: number
  cultureText: string
  cultureOrigin: string
  clay?: string
  temp?: string
  atmos?: string
  shapeName?: string
  timestamp?: number
  screenshot?: string
  bandStates?: BandStateEntry[]
  profile?: number[]
}

// ---------- 缓存 ----------

let patternsCache: PatternItem[] | null = null
let shapePresetsCache: Record<string, ShapePreset> | null = null
let kilnConfigCache: KilnConfig | null = null
let cultureEggsCache: Record<string, CultureEgg[]> | null = null

// ---------- 加载器 ----------

export async function loadPatterns(): Promise<PatternItem[]> {
  if (patternsCache) return patternsCache
  const res = await fetch('/data/patterns.json')
  const obj: Record<string, PatternItem> = await res.json()
  patternsCache = Object.values(obj)
  return patternsCache
}

export async function loadShapePresets(): Promise<Record<string, ShapePreset>> {
  if (shapePresetsCache) return shapePresetsCache
  const res = await fetch('/data/shape-presets.json')
  shapePresetsCache = await res.json()
  return shapePresetsCache!
}

export async function loadKilnConfig(): Promise<KilnConfig> {
  if (kilnConfigCache) return kilnConfigCache
  const res = await fetch('/data/kiln-config.json')
  kilnConfigCache = await res.json()
  return kilnConfigCache!
}

export async function loadCultureEggs(): Promise<Record<string, CultureEgg[]>> {
  if (cultureEggsCache) return cultureEggsCache
  const res = await fetch('/data/culture-eggs.json')
  cultureEggsCache = await res.json()
  return cultureEggsCache!
}

/** 清除全部缓存（用于热更新场景） */
export function clearDataCache(): void {
  patternsCache = null
  shapePresetsCache = null
  kilnConfigCache = null
  cultureEggsCache = null
}
