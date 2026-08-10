/**
 * 开窑结果分享海报生成器
 * 使用 HTML5 Canvas 合成：3D 截图 + 釉名 + 稀有度徽章 + 二维码
 */
import QRCode from 'qrcode-generator'

/** 海报所需数据 */
export interface PosterData {
  /** 3D 渲染器 canvas 引用，用于截图 */
  rendererCanvas: HTMLCanvasElement
  /** 釉名 */
  glazeName: string
  /** 釉色副标题 */
  glazeSubtitle: string
  /** 稀有度：N / R / SR / SSR / UR */
  rarity: 'N' | 'R' | 'SR' | 'SSR' | 'UR'
  /** 釉色（hex） */
  glazeColor: string
  /** 文化彩蛋文案 */
  cultureText: string
  /** 文化出处 */
  cultureOrigin: string
  /** 器型名（如"梅瓶"、"茶碗"等） */
  shapeName: string
}

const RARITY_CONFIG: Record<string, { label: string; color: string; stars: number; bg: string }> = {
  N:   { label: '常见', color: '#888888', stars: 1, bg: '#2a2a2a' },
  R:   { label: '珍品', color: '#6495ED', stars: 2, bg: '#1a2a4a' },
  SR:  { label: '极品', color: '#BA55D3', stars: 3, bg: '#2a1a3a' },
  SSR: { label: '传世', color: '#DAA520', stars: 4, bg: '#3a2a0a' },
  UR:  { label: '绝世', color: '#FF4500', stars: 6, bg: '#4a1a0a' },
}

/** 生成分享海报，返回 data URL */
export function generatePoster(data: PosterData): string {
  const W = 540
  const H = 960
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  const cfg = RARITY_CONFIG[data.rarity] || RARITY_CONFIG.N

  // ── 1. 背景 ──
  drawBackground(ctx, W, H, cfg.bg, data.glazeColor)

  // ── 2. 3D 作品截图 ──
  drawPotteryScreenshot(ctx, data.rendererCanvas, W)

  // ── 3. 釉名 + 稀有度 ──
  drawGlazeInfo(ctx, data, cfg)

  // ── 4. 文化彩蛋 ──
  drawCultureText(ctx, data, W)

  // ── 5. 二维码 ──
  drawQRCode(ctx, W, H)

  // ── 6. 底部品牌 ──
  drawBranding(ctx, W, H)

  return canvas.toDataURL('image/png')
}

/** 下载海报 */
export function downloadPoster(dataUrl: string, filename: string = '窑窑领先_分享海报.png') {
  const link = document.createElement('a')
  link.download = filename
  link.href = dataUrl
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// ========== 内部绘制函数 ==========

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number, bgColor: string, accentColor: string) {
  // 渐变底色
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, bgColor)
  grad.addColorStop(0.5, '#1a1a1a')
  grad.addColorStop(1, '#0a0a0a')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 装饰性光晕（釉色）
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.35, 300)
  glow.addColorStop(0, accentColor + '40')
  glow.addColorStop(0.5, accentColor + '15')
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  // 细纹理线
  ctx.strokeStyle = 'rgba(255,255,255,0.03)'
  ctx.lineWidth = 1
  for (let i = 0; i < h; i += 4) {
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(w, i)
    ctx.stroke()
  }
}

function drawPotteryScreenshot(ctx: CanvasRenderingContext2D, rendererCanvas: HTMLCanvasElement, posterW: number) {
  // 截取3D画布
  const imgW = rendererCanvas.width
  const imgH = rendererCanvas.height
  if (imgW === 0 || imgH === 0) return

  // 居中裁切，占海报上部 45%
  const targetH = 430
  const targetW = posterW - 60
  const x = 30
  const y = 100

  // 圆角遮罩
  ctx.save()
  roundRect(ctx, x, y, targetW, targetH, 16)
  ctx.clip()

  // 绘制截图
  const scale = Math.max(targetW / imgW, targetH / imgH)
  const drawW = imgW * scale
  const drawH = imgH * scale
  const offsetX = x + (targetW - drawW) / 2
  const offsetY = y + (targetH - drawH) / 2
  ctx.drawImage(rendererCanvas, offsetX, offsetY, drawW, drawH)

  // 底部渐变遮罩
  const maskGrad = ctx.createLinearGradient(x, y + targetH - 80, x, y + targetH)
  maskGrad.addColorStop(0, 'transparent')
  maskGrad.addColorStop(1, '#1a1a1a')
  ctx.fillStyle = maskGrad
  ctx.fillRect(x, y + targetH - 80, targetW, 80)

  ctx.restore()

  // 边框
  ctx.strokeStyle = 'rgba(255,255,255,0.1)'
  ctx.lineWidth = 1
  roundRect(ctx, x, y, targetW, targetH, 16)
  ctx.stroke()
}

function drawGlazeInfo(ctx: CanvasRenderingContext2D, data: PosterData, cfg: typeof RARITY_CONFIG[string]) {
  const y = 555

  // 稀有度徽章
  const badgeText = `${data.rarity} · ${cfg.label}`
  ctx.font = 'bold 18px "Noto Serif SC", serif'
  const badgeMetrics = ctx.measureText(badgeText)
  const badgeW = badgeMetrics.width + 24
  const badgeH = 32
  const badgeX = 30
  const badgeY = y

  // 徽章背景
  ctx.fillStyle = cfg.color + '30'
  roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 6)
  ctx.fill()
  ctx.strokeStyle = cfg.color
  ctx.lineWidth = 1.5
  roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 6)
  ctx.stroke()

  // 徽章文字
  ctx.fillStyle = cfg.color
  ctx.font = 'bold 16px "Noto Serif SC", serif'
  ctx.fillText(badgeText, badgeX + 12, badgeY + 23)

  // 星星
  const starX = badgeX + badgeW + 12
  ctx.font = '16px sans-serif'
  for (let i = 0; i < cfg.stars; i++) {
    ctx.fillStyle = cfg.color
    ctx.fillText('★', starX + i * 22, badgeY + 23)
  }

  // 釉名
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 36px "Noto Serif SC", serif'
  ctx.fillText(data.glazeName, 30, y + 72)

  // 副标题
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = '18px "Noto Serif SC", serif'
  ctx.fillText(data.glazeSubtitle, 30, y + 100)

  // 器型标签
  ctx.fillStyle = data.glazeColor + 'aa'
  ctx.font = '16px "Noto Serif SC", serif'
  ctx.fillText(`器型：${data.shapeName}`, 30, y + 130)
}

function drawCultureText(ctx: CanvasRenderingContext2D, data: PosterData, w: number) {
  const y = 710
  const boxX = 30
  const boxW = w - 60
  const boxH = 120

  // 背景框
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  roundRect(ctx, boxX, y, boxW, boxH, 12)
  ctx.fill()

  // 引号装饰
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.font = 'bold 48px serif'
  ctx.fillText('"', boxX + 12, y + 42)

  // 文化文案（自动换行）
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.font = '16px "Noto Serif SC", serif'
  const lines = wrapText(ctx, data.cultureText, boxW - 50)
  lines.forEach((line, i) => {
    ctx.fillText(line, boxX + 24, y + 52 + i * 24)
  })

  // 出处
  ctx.fillStyle = 'rgba(255,255,255,0.4)'
  ctx.font = '14px "Noto Serif SC", serif'
  ctx.fillText(`—— ${data.cultureOrigin}`, boxX + 24, y + boxH - 12)
}

function drawQRCode(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const qrSize = 80
  const margin = 16
  const x = w - qrSize - 30
  const y = h - qrSize - 70

  // 生成二维码
  const qr = QRCode(0, 'M')
  const shareUrl = window.location.origin + window.location.pathname
  qr.addData(shareUrl)
  qr.make()

  const moduleCount = qr.getModuleCount()
  const cellSize = qrSize / moduleCount

  // 白底
  ctx.fillStyle = '#ffffff'
  roundRect(ctx, x - margin / 2, y - margin / 2, qrSize + margin, qrSize + margin, 8)
  ctx.fill()

  // 绘制二维码模块
  ctx.fillStyle = '#1a1a1a'
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect(
          x + col * cellSize,
          y + row * cellSize,
          Math.ceil(cellSize),
          Math.ceil(cellSize)
        )
      }
    }
  }

  // "扫码复刻"文字
  ctx.fillStyle = 'rgba(255,255,255,0.4)'
  ctx.font = '12px "Noto Serif SC", serif'
  ctx.textAlign = 'center'
  ctx.fillText('扫码复刻', x + qrSize / 2, y + qrSize + margin + 4)
  ctx.textAlign = 'start'
}

function drawBranding(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // 底部品牌
  ctx.fillStyle = 'rgba(255,255,255,0.3)'
  ctx.font = '14px "Noto Serif SC", serif'
  ctx.textAlign = 'left'
  ctx.fillText('窑窑领先 · 数字陶瓷工坊', 30, h - 40)

  // 顶部标题
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.font = 'bold 22px "Noto Serif SC", serif'
  ctx.fillText('千窑一梦', 30, 60)

  // 装饰线
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(30, 72)
  ctx.lineTo(160, 72)
  ctx.stroke()
}

// ========== 工具函数 ==========

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let current = ''
  for (const char of text) {
    const test = current + char
    if (ctx.measureText(test).width > maxWidth) {
      if (current) lines.push(current)
      current = char
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, 3) // 最多3行
}
