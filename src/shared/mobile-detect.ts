// ABOUTME: 移动端 / viewport 检测工具
// ABOUTME: 三个 *-main.ts 共用，用于性能降级判断和方向监听

/** 是否在 ≤1024px 宽度的设备（一般是手机/平板） */
export function isMobile(): boolean {
  return window.matchMedia('(max-width: 1024px)').matches
}

/** 是否竖屏 */
export function isPortrait(): boolean {
  return window.matchMedia('(orientation: portrait)').matches
}

/**
 * 监听方向变化。返回 cleanup 函数。
 * 用法：
 *   const off = onOrientationChange(portrait => { ... })
 *   off()  // 取消监听
 */
export function onOrientationChange(callback: (portrait: boolean) => void): () => void {
  const mq = window.matchMedia('(orientation: portrait)')
  const listener = (e: MediaQueryListEvent) => callback(e.matches)
  mq.addEventListener('change', listener)
  return () => mq.removeEventListener('change', listener)
}

/**
 * 移动端 Three.js 性能档位：
 *   particleCount  - 粒子数量
 *   shadowMapSize  - 阴影贴图分辨率
 *   pixelRatioCap  - devicePixelRatio 上限（默认 2，移动端建议 1.5）
 */
export interface PerfTier {
  particleCount: number
  shadowMapSize: number
  pixelRatioCap: number
}

export function getPerfTier(): PerfTier {
  if (isMobile()) {
    return {
      particleCount: 800,    // 桌面 2000 → 移动 800
      shadowMapSize: 1024,   // 桌面 2048 → 移动 1024
      pixelRatioCap: 1.5,    // 桌面 2 → 移动 1.5
    }
  }
  return {
    particleCount: 2000,
    shadowMapSize: 2048,
    pixelRatioCap: 2,
  }
}
