import { localStore } from './shared/storage'
import { bindBook } from './shared/glaze-book'
import { renderPreviews } from './shared/archive-previews'
// ABOUTME: "我的窑藏"页面入口
// ABOUTME: 从 localStore 读取 archive，渲染卡片网格 + 详情弹窗

import { loadArchive } from './shared/session-store'
import { rarityLabels } from './data/kiln-data'


const rarityOrder: Record<string, number> = { UR: 6, SSR: 5, SR: 4, S: 3, A: 2, B: 1, R: 2, N: 1 }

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

  const totalCount = localEntries.length
  countEl.textContent = `${totalCount} 件`

  if (totalCount === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="icon">🏺</div>
        <h2>窑藏空空如也</h2>
        <p>开窑后的作品会自动收藏在这里</p>
        <a href="/wheel.html" target="_top">去拉坯</a>
      </div>
    `
    return
  }

  // 本地作品卡片
  const localCards = localEntries.map(entry => `
    <div class="archive-card rarity-${entry.result.rarity}" data-id="${entry.id}" data-source="local">
      <span class="card-rarity">${entry.result.rarity}</span>
      <div class="card-thumb"><canvas width="384" height="448" aria-label="烧成作品"></canvas></div>
      <div class="card-name">${entry.result.glazeName}</div>
      <div class="card-subtitle">${rarityLabels[entry.result.rarity] ?? ''}</div>
      <div class="card-date">${formatDate(entry.createdAt)}</div>
    </div>
  `).join('')

  grid.innerHTML = localCards
  renderPreviews(grid,localEntries)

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
        localStore.removeItem('yyx_archive')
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


renderGrid()
setupHeaderActions()

bindBook()
