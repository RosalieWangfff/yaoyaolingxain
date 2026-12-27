import presets from '../../public/data/shape-presets.json'

export interface ShapePreset {
  id: string
  name: string
  profile: number[] // 17 个半径值，从底足到口沿
  height: number
  hasExtras: boolean
}

export const shapePresets: Record<string, ShapePreset> = presets
