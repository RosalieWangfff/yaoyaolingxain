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
function customerReceipt(o:typeof orders[number],piece:PotterySession,fired:KilnResult,saved:boolean){
  const result=evaluate(o,piece)
  const dialog=document.createElement('dialog')
  dialog.className='receipt delivery'
  dialog.setAttribute('aria-labelledby','deliveryTitle')
  const wrongShape=piece.shape!==o.shape.id
  const fixShape=wrongShape || result.hasTheme
  const feedback=result.accepted
    ? '这'+o.pattern.name+'正合我意，多谢你费心了。'
    : wrongShape ? '这件也别致，我想要的是样图里的'+o.shape.name+'。'
    : !result.hasTheme ? '能为我添上'+o.pattern.name+'吗？'
    : '再照着样图修一修轮廓，就更合心意了。'
  dialog.innerHTML=`
    <div class="delivery-glaze">
      <strong data-grade="${fired.rarity}">${fired.rarity} · ${rarityLabels[fired.rarity]}</strong>
      <span>${fired.glazeName}</span>
      ${saved?'<a href="/archive.html">已入窑藏 ›</a>':'<span role="status">未能保存</span>'}
    </div>
    <header><h2 id="deliveryTitle">${o.title}</h2><b>${result.accepted?'可交付':'待调整'}</b></header>
    <p aria-live="polite">「${feedback}」</p>
    <div class="delivery-actions">
      <button class="inspect">看窑变</button>
      ${result.accepted
        ? `<button class="primary deliver">交付 · 领 ${result.coins} 铜钱</button>`
        : `<a class="${fixShape?'primary':''}" href="${stageUrl('/wheel.html')}">修坯</a>
           <a class="${fixShape?'':'primary'}" href="${stageUrl('/glaze.html')}">改纹样</a>`}
    </div>`
  dialog.dataset.accepted=String(result.accepted)
  dialog.querySelector('.deliver')?.addEventListener('click',()=>{
    const message=dialog.querySelector('p')!
    if(JSON.stringify(loadSession())!==JSON.stringify(piece) || !deliver(o,piece)){
      message.textContent='委托已变更，请回委托簿确认。'
      dialog.querySelector('.deliver')!.outerHTML='<a class="primary" href="/#orders">回委托簿</a>'
      return
    }
    clearSession()
    const balance=ledger().coins
    dialog.querySelector('b')!.textContent='已交付'
    message.textContent='收到 '+result.coins+' 铜钱 · 现有 '+balance+' 铜钱'
    dialog.querySelector('.deliver')!.outerHTML=
      '<a href="/#book">纹样图鉴</a><a class="primary" href="/#orders">下一单</a>'
    dialog.querySelector<HTMLElement>('.primary')!.focus({preventScroll:true})
  })
  return dialog
}

export function showDelivery(piece:PotterySession, fired:KilnResult, saved=false) {
  const o = activeOrder
  if (!o) return
  const modal = atBooth ? document.createElement('dialog') : customerReceipt(o,piece,fired,saved)
  if(atBooth){
    const result=evaluate(o,piece)
    modal.className='commission receipt'
    modal.innerHTML = `<h2>${o.title} · ${result.score} 分</h2>
    <div class="fired-label">${fired.glazeName} · ${fired.rarity} ${rarityLabels[fired.rarity]}</div>
    ${sample(o,'receipt')}
    <p>${result.accepted?'达标 · 可登记成绩':'未达标 · 仍可登记'}</p>
    <a href="${stageUrl('/wheel.html')}">继续修坯</a> <a href="${stageUrl('/glaze.html')}">调整纹样</a>
    <button class="inspect">查看窑变</button>`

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
    if(atBooth) mountSample(modal,o)
  },true)
  modal.querySelector('.inspect')?.addEventListener('click',()=>modal.close())
  modal.show()
  modal.scrollTop=0
  if(atBooth) mountSample(modal,o)
}
