// ABOUTME: 上釉页面把陶器按高度分为 6 个装饰带（口沿/颈部/肩部/腹部/下腹/底足）
// ABOUTME: pointStart/pointEnd 是 profile 数组的下标范围（profile 长度为 17）

export interface BandConfig {
  id: string
  name: string
  pointStart: number
  pointEnd: number
}

export const bandConfigs: BandConfig[] = [
  { id: 'rim',      name: '口沿', pointStart: 14, pointEnd: 16 },
  { id: 'neck',     name: '颈部', pointStart: 10, pointEnd: 14 },
  { id: 'shoulder', name: '肩部', pointStart: 7,  pointEnd: 10 },
  { id: 'belly',    name: '腹部', pointStart: 3,  pointEnd: 7  },
  { id: 'lower',    name: '下腹', pointStart: 1,  pointEnd: 3  },
  { id: 'base',     name: '底足', pointStart: 0,  pointEnd: 1  },
]
