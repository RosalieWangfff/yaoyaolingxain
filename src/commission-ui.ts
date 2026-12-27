import { atBooth,currentRound,nextPlayer,round,submitScore,boothHome,resetRound } from './shared/booth'
import type { KilnResult } from './data/kiln-data'
import { rarityLabels } from './data/kiln-data'
import { mountSample } from './order-model'
import { orders, ledger, sample, specs, evaluate, deliver } from './orders'
import { clearSession, loadSession, type PotterySession } from './shared/session-store'
import './commission.css'

const requested = new URLSearchParams(location.search).get('order')
export const activeOrder = orders.find(o=>o.pattern.id===requested && ledger().unlocked.includes(o.pattern.id))
export function stageUrl(url:string) {
  if(atBooth && ['/', './index.html', '/archive.html','/#orders','/#book'].includes(url)) return boothHome
  return activeOrder && ['/wheel.html','/glaze.html','/kiln.html'].includes(url)
    ? url+'?order='+activeOrder.pattern.id+(round?'&booth='+round:'') : url
}
export function showBrief() {
  if(atBooth){
    if(!currentRound()){ location.replace(boothHome);return }
    document.body.classList.add('booth-round')
    const reset=document.createElement('button')
    reset.id='resetRound'
    reset.textContent='换人重开'
    reset.onclick=()=>{
      if(document.querySelector('.receipt') || confirm('结束本局，返回展位？未登记的分数不保留。')) nextPlayer()
    }
    document.querySelector('.atelier-stages')!.append(reset)
    document.querySelector<HTMLAnchorElement>('.atelier-brand')!.ariaLabel='返回展位'
    document.addEventListener('click',e=>{
      if(e.target instanceof Element && e.target.closest('a')?.getAttribute('href')===boothHome){
        e.preventDefault()
        reset.click()
      }
    },true)
  }
  const o = activeOrder
  if (!o) return
  document.body.classList.add('on-order')
  if (!location.pathname.endsWith('wheel.html') && !loadSession()?.profile.length) {
    location.replace(stageUrl('/wheel.html'))
    return
  }
  window.addEventListener('pageshow',event=>{ if(event.persisted) location.reload() })
  const panel = document.createElement('details')
  panel.className='commission'
  panel.innerHTML = `<summary>图样 · ${o.shape.name} / ${o.layers.length} 层 / ${o.pattern.name}</summary>
    ${sample(o)}
    <div class="layer-specs">${specs(o)}</div>
    <p></p>
    <small>选同款器坯，相似度至少 ${o.starter?70:80}%。各层纹样须匹配，配色影响得分。</small>
    <a href="/#orders">${atBooth?'返回展位':'回委托簿'}</a>`
  document.body.append(panel)
  if (location.pathname.endsWith('wheel.html')) {
    const hint = document.createElement('output')
    const advance=document.createElement('a')
    advance.className='shape-advance'
    advance.hidden=true
    advance.href=stageUrl('/glaze.html')
    advance.textContent='下一步 · 上釉 →'
    document.body.append(advance)
    hint.className='shape-guide'
    document.body.append(hint)
    const update = ()=>{
      const piece=loadSession()
      if (!piece) return
      const result=evaluate(o,piece)
      hint.dataset.direction=({'捏塑外扩':'向右拖 →','捏塑内收':'← 向左拖','提口':'提口','按压':'按压'})[result.action]
      hint.dataset.index = o.starter && piece.shape===o.shape.id && result.similarity<95 ? String(result.adjustIndex) : ''
      const ready=piece.shape===o.shape.id && result.similarity>=(o.starter?70:80)
      advance.hidden=!ready
      hint.textContent='器型 '+result.similarity+'%  ·  '+(ready?'已达标，可继续修整':result.shapeHint)
    }
    document.addEventListener('wheel-profile',update)
    update()
  }
  panel.ontoggle=()=>{
    if (panel.open) mountSample(panel,o)
    const piece = loadSession()
    if (panel.open && piece) {
      const result = evaluate(o,piece)
      panel.querySelector('p')!.textContent = '器型相似度 '+result.similarity+'% '+result.tips.join('，')
    }
  }
  document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(link=>{
    const href = link.getAttribute('href')!
    link.setAttribute('href',stageUrl(href))
  })
}
export function showDelivery(piece:PotterySession, fired:KilnResult) {
  const o = activeOrder
  if (!o) return
  const result = evaluate(o,piece)
  const modal = document.createElement('dialog')
  modal.className='commission receipt'
  modal.innerHTML = `<h2>${o.title} · ${result.score} 分</h2>
    <div class="fired-label">${fired.glazeName} · ${fired.rarity} ${rarityLabels[fired.rarity]} / 委托样品对照</div>
    ${sample(o,'receipt')}
    <strong>器型相似度 ${result.similarity}% · ${o.shape.name}</strong>
    <div>纹样 ${result.checks.filter(c=>c.motif).length}/${o.layers.length} · 分层配色 ${result.checks.filter(c=>c.color).length}/${o.layers.length}</div>
    <div class="fired-label">按入窑前配色评分，窑变不扣分</div>
    <p>${result.tips.join('，') || '这正是我想要的样子！'}</p>
    ${result.accepted?`<button class="deliver">交付作品 · 领取 ${result.coins} 铜钱</button>`:'<p>请按图样修整后再交付</p>'}
    <a href="${stageUrl('/wheel.html')}">继续修坯</a> <a href="${stageUrl('/glaze.html')}">调整纹样</a>
    <button class="inspect">查看釉色与窑变</button>`
  if(atBooth){
    modal.querySelector('.deliver')?.remove()
    if(!result.accepted) modal.querySelectorAll('p')[1]?.remove()
    const form=document.createElement('form')
    form.className='sign-score'
    form.innerHTML='<select aria-label="匠人称号"><option>青瓷匠</option><option>云纹匠</option><option>描金匠</option><option>白瓷匠</option></select><button type="submit">登记成绩</button>'
    const next=document.createElement('button')
    next.type='button'
    next.className='next-round'
    next.textContent='不登记，下一位'
    next.onclick=nextPlayer
    modal.querySelector('p')!.after(form)
    modal.append(next)
    form.onsubmit=event=>{
      event.preventDefault()
      if(!currentRound() || JSON.stringify(loadSession())!==JSON.stringify(piece)){
        form.textContent='本局已变更，请重新开窑'
        return
      }
      try{
        const rank=submitScore(form.querySelector('select')!.value,result.score,fired.glazeName)
        if(!rank) return
        form.textContent=rank<=10?'今日第 '+rank+' 名 · '+result.score+' 分':'本局 '+result.score+' 分 · 未进入前十'
        modal.querySelectorAll('a').forEach(link=>link.remove())
        next.textContent='下一位 · 返回展位'
        next.focus()
        resetRound()
      }catch{
        form.textContent='无法写入本机榜单，本局得分 '+result.score
      }
    }
  }
  document.body.append(modal)
  const again = document.querySelector<HTMLButtonElement>('#reFireBtn')!
  again.textContent='委托结算'
  again.addEventListener('click',event=>{
    event.stopImmediatePropagation()
    modal.show()
    mountSample(modal,o)
  },true)
  modal.querySelector('.inspect')?.addEventListener('click',()=>modal.close())
  modal.querySelector('.deliver')?.addEventListener('click',()=>{
    if (JSON.stringify(loadSession()) !== JSON.stringify(piece)) {
      modal.querySelector('p')!.textContent='这笔委托已变更，请重新进入委托簿。'
      return
    }
    if (!deliver(o,piece)) {
      location.replace('/#orders')
      return
    }
    clearSession()
    location.replace('/#orders')
  })
  modal.show()
  mountSample(modal,o)
}
