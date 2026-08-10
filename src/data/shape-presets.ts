// ABOUTME: 拉坯页面的器型预设
// ABOUTME: profile 是绕 Y 轴旋转的轮廓半径数组，长度固定为 17

export interface ShapePreset {
  id: string
  name: string
  profile: number[]
  height: number
  hasExtras: boolean // 是否有额外部件（壶嘴、把手等）
}

export const shapePresets: Record<string, ShapePreset> = {
  bottle: {
    id: 'bottle',
    name: '瓶子',
    profile: [
      // 底足 → 腹身 → 颈部 → 口沿
      1.0, 1.05, 1.15, 1.4, 1.7, 1.85,
      1.9, 1.85, 1.75, 1.5, 1.2, 0.9,
      0.65, 0.5, 0.4, 0.45, 0.55
    ],
    height: 1.7,
    hasExtras: false
  },
  bowl: {
    id: 'bowl',
    name: '碗',
    profile: [
      // 小圈足 → 向外展开 → 敞口
      0.8, 0.85, 0.95, 1.15, 1.4, 1.6,
      1.75, 1.85, 1.95, 2.05, 2.12, 2.18,
      2.22, 2.26, 2.3, 2.35, 2.4
    ],
    height: 1.0,
    hasExtras: false
  },
  cup: {
    id: 'cup',
    name: '杯子',
    profile: [
      // 平底 → 微微外扩 → 直口
      1.0, 1.02, 1.06, 1.1, 1.13, 1.16,
      1.18, 1.2, 1.22, 1.24, 1.26, 1.28,
      1.3, 1.32, 1.35, 1.38, 1.42
    ],
    height: 1.1,
    hasExtras: false
  },
  teapot: {
    id: 'teapot',
    name: '茶壶',
    profile: [
      // 圈足 → 圆鼓腹 → 收颈 → 盖沿 → 壶盖 → 盖钮
      0.9, 1.0, 1.25, 1.55, 1.75, 1.85,
      1.8, 1.55, 1.15, 0.75, 0.65, 0.6,
      0.62, 0.65, 0.6, 0.45, 0.3
    ],
    height: 1.4,
    hasExtras: true
  },
  sculpture: {
    id: 'sculpture',
    name: '雕塑',
    profile: [
      // 葫芦形/双腹 - 底部 → 下腹鼓 → 腰收 → 上腹鼓 → 顶部
      0.6, 0.7, 0.95, 1.25, 1.4, 1.35,
      1.05, 0.65, 0.5, 0.55, 0.8, 1.05,
      1.15, 1.0, 0.75, 0.5, 0.35
    ],
    height: 2.1,
    hasExtras: false
  }
}
