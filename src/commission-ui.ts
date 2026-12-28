import { atBooth,currentRound,nextPlayer,round,submitScore,boothHome,resetRound } from './shared/booth'
import type { KilnResult } from './data/kiln-data'
import { rarityLabels } from './data/kiln-data'
import { mountSample } from './order-model'
import { orders, ledger, sample, evaluate, deliver } from './orders'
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
  if (!location.pathname.endsWith('kiln.html')) {
    const card=document.createElement('aside')
    card.className='sample-card'
    card.innerHTML=sample(o)+'<button class="sample-toggle" type="button" aria-expanded="false" aria-label="放大顾客样图">样图</button><a href="/#orders">回委托簿</a>'
    if(atBooth) card.querySelector('a')?.remove()
    document.body.append(card)
    mountSample(card,o)
    const toggle=card.querySelector<HTMLButtonElement>('.sample-toggle')!
    const expand=(open:boolean)=>{
      card.classList.toggle('expanded',open)
      toggle.setAttribute('aria-expanded',String(open))
      toggle.ariaLabel=open?'收起顾客样图':'放大顾客样图'
      toggle.textContent=open?'收起':'样图'
      const canvas=card.querySelector('canvas')
      if(canvas) canvas.tabIndex=open?0:-1
    }
    expand(false)
    toggle.onclick=()=>expand(!card.classList.contains('expanded'))
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && card.classList.contains('expanded')){
        e.stopImmediatePropagation()
        expand(false)
      }
    },true)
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
  modal.innerHTML = atBooth ? `<h2>${o.title} · ${result.score} 分</h2>
    <div class="fired-label">${fired.glazeName} · ${fired.rarity} ${rarityLabels[fired.rarity]}</div>
    ${sample(o,'receipt')}
    <p>${result.accepted?'达标 · 可登记成绩':'未达标 · 仍可登记'}</p>
    <a href="${stageUrl('/wheel.html')}">继续修坯</a> <a href="${stageUrl('/glaze.html')}">调整纹样</a>
    <button class="inspect">查看窑变</button>` : `<h2>${o.title}</h2>
    ${sample(o,'receipt')}
    <p>${result.accepted ? result.score>=90?'这正是我心里的样子！':'这件有你自己的味道，我收下了。' : piece.shape!==o.shape.id?'想要的是样图里的'+o.shape.name+'，再试一次吧。':!result.hasTheme?'我还想在器身上看见'+o.pattern.name+'。':'再看看样图的轮廓，稍作修整吧。'}</p>
    ${result.accepted?`<button class="deliver">交付作品 · ${result.coins} 铜钱</button>`:''}
    <a href="${stageUrl('/wheel.html')}">继续修坯</a> <a href="${stageUrl('/glaze.html')}">调整纹样</a>
    <button class="inspect">查看窑变</button>`
  if(atBooth){
    const form=document.createElement('form')
    form.className='sign-score'
    form.innerHTML='<select aria-label="匠人称号"><option>青瓷匠</option><option>云纹匠</option><option>描金匠</option><option>白瓷匠</option></select><button type="submit">登记成绩</button>'
    const next=document.createElement('button')
    next.type='button'
    next.className='next-round'
    next.textContent='下一位'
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
    modal.scrollTop=0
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
  modal.scrollTop=0
  mountSample(modal,o)
}
