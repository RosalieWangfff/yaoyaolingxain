import { enableGuide } from './shared/english'
import { atBooth } from './shared/booth'
import { showBrief } from './commission-ui'

type StageId = 'shape' | 'glaze' | 'kiln' | 'archive'

interface AtelierStage {
  id: StageId
  numeral: string
  label: string
  href: string
}

const stages: AtelierStage[] = [
  { id: 'shape', numeral: '壹', label: '拉坯', href: '/wheel.html' },
  { id: 'glaze', numeral: '贰', label: '上釉', href: '/glaze.html' },
  { id: 'kiln', numeral: '叁', label: '开窑', href: '/kiln.html' },
  { id: 'archive', numeral: '肆', label: '窑藏', href: '/archive.html' },
]

function resolveStage(pathname: string): StageId {
  if (pathname.includes('glaze')) return 'glaze'
  if (pathname.includes('kiln')) return 'kiln'
  if (pathname.includes('archive') || pathname.includes('showcase')) return 'archive'
  return 'shape'
}

function mountAtelierChrome(): void {
  if (document.querySelector('.atelier-chrome')) return

  const activeStage = resolveStage(window.location.pathname)
  document.body.dataset.stage = activeStage
  if(import.meta.env.MODE!=='baidu' && !atBooth && (activeStage==='shape'||activeStage==='glaze')){
    const font=document.createElement('link')
    font.rel='stylesheet'
    font.href='https://fonts.googleapis.cn/css2?family=Noto+Serif+SC:wght@400;500;600;700&display=swap'
    document.head.append(font)
  }

  const shell = document.createElement('div')
  shell.className = 'atelier-chrome'
  shell.innerHTML = `
    <div class="atelier-atmosphere" aria-hidden="true"></div>
    <a class="atelier-brand" href="/" aria-label="窑窑领先，返回陶坊">
      <span class="atelier-seal" aria-hidden="true">窑</span>
      <span class="atelier-brand-copy">
        <strong>窑窑领先</strong>
        <small>数字陶瓷工坊</small>
      </span>
    </a>
    <nav class="atelier-stages" aria-label="制瓷工序">
      <span class="atelier-stages-title">制瓷四序</span>
      <ol>
        ${stages.map(stage => `
          <li>
            <a href="${stage.href}" ${stage.id === activeStage ? 'aria-current="page"' : ''}>
              <span class="stage-numeral">${stage.numeral}</span>
              <span class="stage-name">${stage.label}</span>
            </a>
          </li>
        `).join('')}
      </ol>
    </nav>
    <div class="atelier-edition" aria-hidden="true">景德镇意象 · 数字实验窑</div>
  `

  document.body.appendChild(shell)
  showBrief()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAtelierChrome, { once: true })
} else {
  mountAtelierChrome()
}


if(!atBooth) enableGuide()
