// ABOUTME: "我的窑藏"页面入口
// ABOUTME: 从 localStorage 读取 archive，渲染卡片网格 + 详情弹窗

import {
  loadArchive,
  type ArchiveEntry,
} from './shared/session-store'
import { rarityLabels } from './data/kiln-data'
import { initAuth, isLoggedIn, getAuthHeaders } from './shared/auth-module'

const rarityOrder: Record<string, number> = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 }

interface CloudWork {
  id: string;
  title: string;
  shape_name: string;
  thumbnail: string | null;
  rarity: string;
  created_at: string;
}

// 云端作品列表缓存
let cloudWorks: CloudWork[] = []

async function loadCloudWorks(): Promise<CloudWork[]> {
  if (!isLoggedIn()) return []
  try {
    const headers = getAuthHeaders()
    const res = await fetch('/api/works', { headers })
    if (!res.ok) return []
    const data = await res.json() as { works: CloudWork[] }
    return data.works || []
  } catch {
    return []
  }
}

/** 把 profile 数组转成 SVG path（陶器侧影） */
function profileToSVGPath(profile: number[], height = 3, heightOffsets?: number[]): string {
  const segs: string[] = []
  const len = profile.length
  const offs = heightOffsets ?? new Array(len).fill(0)
  // 左侧（从顶往下）
  for (let i = len - 1; i >= 0; i--) {
    const y = (i / (len - 1)) * height + (offs[i] || 0) * height
    const r = profile[i]
    segs.push(`${i === len - 1 ? 'M' : 'L'} ${-r} ${-y}`)
  }
  // 右侧（从底往上）
  for (let i = 0; i < len; i++) {
    const y = (i / (len - 1)) * height + (offs[i] || 0) * height
    const r = profile[i]
    segs.push(`L ${r} ${-y}`)
  }
  segs.push('Z')
  return segs.join(' ')
}

/** 生成一个 SVG element，把窑变釉色填进去 */
function buildThumbSVG(entry: ArchiveEntry): string {
  const path = profileToSVGPath(entry.profile, 3, entry.heightOffsets)
  const glazeHex = '#' + entry.result.glazeColor.toString(16).padStart(6, '0')
  const offs = entry.heightOffsets ?? new Array(entry.profile.length).fill(0)

  // band 叠加层（简化：只画前 3 个最显著的）
  const bandPaths: string[] = []
  if (entry.bands) {
    for (const [bandId, applied] of Object.entries(entry.bands)) {
      // 用 band 颜色画一个半透明的小段
      const ranges: Record<string, [number, number]> = {
        rim: [14, 16], neck: [10, 14], shoulder: [7, 10],
        belly: [3, 7], lower: [1, 3], base: [0, 1],
      }
      const range = ranges[bandId]
      if (!range) continue
      const bandSegs: string[] = []
      for (let i = range[1]; i >= range[0]; i--) {
        const y = (i / (entry.profile.length - 1)) * 3 + (offs[i] || 0) * 3
        bandSegs.push(`${i === range[1] ? 'M' : 'L'} ${-entry.profile[i] * 1.02} ${-y}`)
      }
      for (let i = range[0]; i <= range[1]; i++) {
        const y = (i / (entry.profile.length - 1)) * 3 + (offs[i] || 0) * 3
        bandSegs.push(`L ${entry.profile[i] * 1.02} ${-y}`)
      }
      bandSegs.push('Z')
      bandPaths.push(`<path d="${bandSegs.join(' ')}" fill="${applied.patternColor}" opacity="${applied.opacity * 0.7}" />`)
    }
  }

  return `
    <svg viewBox="-3 -4.5 6 5" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g_${entry.id}" x1="0" y1="-3" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="${glazeHex}" stop-opacity="0.95" />
          <stop offset="1" stop-color="${glazeHex}" stop-opacity="0.75" />
        </linearGradient>
      </defs>
      <path d="${path}" fill="url(#g_${entry.id})" stroke="rgba(0,0,0,0.3)" stroke-width="0.02" />
      ${bandPaths.join('\n      ')}
    </svg>
  `
}

function formatDate(ts: number): string {
  const d = new Date(ts)
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = d.getHours().toString().padStart(2, '0')
  const min = d.getMinutes().toString().padStart(2, '0')
  return `${month}月${day}日 ${hour}:${min}`
}

function renderGrid(): void {
  const grid = document.getElementById('archiveGrid') as HTMLElement
  const countEl = document.getElementById('archiveCount') as HTMLElement

  const localEntries = loadArchive()
  // 按时间倒序 + 稀有度优先
  localEntries.sort((a, b) => {
    const rDiff = (rarityOrder[b.result.rarity] ?? 0) - (rarityOrder[a.result.rarity] ?? 0)
    if (rDiff !== 0) return rDiff
    return b.createdAt - a.createdAt
  })

  const totalCount = localEntries.length + cloudWorks.length
  countEl.textContent = `${totalCount} 件`

  if (totalCount === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="icon">🏺</div>
        <h2>窑藏空空如也</h2>
        <p>开窑后的作品会自动收藏在这里</p>
        <a href="/" target="_top">去拉坯</a>
      </div>
    `
    return
  }

  // 本地作品卡片
  const localCards = localEntries.map(entry => `
    <div class="archive-card rarity-${entry.result.rarity}" data-id="${entry.id}" data-source="local">
      <span class="card-rarity">${entry.result.rarity}</span>
      <div class="card-thumb">${buildThumbSVG(entry)}</div>
      <div class="card-name">${entry.result.glazeName}</div>
      <div class="card-subtitle">${rarityLabels[entry.result.rarity] ?? ''}</div>
      <div class="card-date">${formatDate(entry.createdAt)}</div>
    </div>
  `).join('')

  // 云端作品卡片
  const cloudCards = cloudWorks.map(work => `
    <div class="archive-card rarity-${work.rarity || 'N'}" data-id="${work.id}" data-source="cloud">
      <span class="card-rarity">${work.rarity || 'N'}</span>
      <div class="card-thumb" style="display:flex;align-items:center;justify-content:center;min-height:80px;">
        <svg width="50" height="60" viewBox="0 0 50 60" style="opacity:0.4;">
          <ellipse cx="25" cy="30" rx="16" ry="24" fill="none" stroke="currentColor" stroke-width="1"/>
        </svg>
      </div>
      <div class="card-name">${work.title}</div>
      <div class="card-subtitle">${rarityLabels[work.rarity] ?? ''}</div>
      <div class="card-date">${formatDate(new Date(work.created_at).getTime())}</div>
    </div>
  `).join('')

  grid.innerHTML = localCards + cloudCards

  // 点卡片 → 跳转到 3D 鉴赏页
  grid.querySelectorAll('.archive-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-id')
      const source = card.getAttribute('data-source')
      if (!id) return
      const url = `/showcase.html?id=${encodeURIComponent(id)}&source=${source || 'local'}`
      try {
        if (window.top && window.top !== window.self) {
          window.top.location.href = url
        } else {
          window.location.href = url
        }
      } catch {
        window.location.href = url
      }
    })
  })
}

function setupHeaderActions(): void {
  const clearBtn = document.getElementById('clearAllBtn') as HTMLButtonElement
  clearBtn.addEventListener('click', () => {
    if (confirm('确定清空所有窑藏吗？此操作不可撤销。')) {
      try {
        localStorage.removeItem('yyx_archive')
      } catch {
        // ignore
      }
      renderGrid()
    }
  })

  const closeBtn = document.getElementById('detailCloseBtn') as HTMLButtonElement
  const closeBtn2 = document.getElementById('detailCloseBtn2') as HTMLButtonElement
  const modal = document.getElementById('detailModal') as HTMLElement
  const onClose = () => modal.classList.remove('visible')
  closeBtn.addEventListener('click', onClose)
  closeBtn2.addEventListener('click', onClose)
  modal.addEventListener('click', e => {
    if (e.target === modal) onClose()
  })
}

initAuth()
renderGrid()
setupHeaderActions()

// 已登录时从云端加载作品
if (isLoggedIn()) {
  loadCloudWorks().then(works => {
    cloudWorks = works
    renderGrid()
  })
}
