import { localStore } from './shared/storage'
import refs from './data/folio-refs.json'
import { paletteForStudy } from './data/folio-colors'
import { enableGuide } from './shared/english'
import { DYNASTY_CATEGORIES } from './data/glaze-patterns'
import './order-model.css'
import { ledger, orders, sample, unlock, type Order } from './orders'

const desk = document.querySelector('dialog')!
const field = document.querySelector<HTMLInputElement>('[type=search]')
const unlocked = document.querySelector<HTMLInputElement>('[type=checkbox]')!
const era = document.querySelector('select')!
const rack = document.querySelector<HTMLElement>('#rack')!
const detail = document.querySelector('article')!
era.innerHTML = '<option value="">历代纹样</option>'+DYNASTY_CATEGORIES.map(d=>`<option value="${d.key}">${d.label}</option>`).join('')
const ground=(id:string)=>paletteForStudy(Number(id.slice(1)))[0]
const sources=new Map(refs.map(r=>[r.id,r]))
let selected:Order | undefined
function render() {
  const book = ledger()
  const atlas = location.hash === '#book'
  desk.classList.toggle('customer',!atlas)

  document.querySelector('#stats')!.textContent = `铜钱 ${book.coins} 已解锁 ${book.unlocked.length}/${orders.length} 已交付 ${Object.keys(book.best).length}`
  const available = (o: Order) => book.unlocked.includes(o.pattern.id)
  const list = !atlas && matchMedia("(max-width:760px)").matches ? [...orders] : orders.filter(o=>(!unlocked.checked || available(o)) && (!era.value || era.value===o.pattern.category)
    && (o.pattern.name+o.pattern.dynasty+o.title+o.pattern.id).includes(field?.value.trim() ?? ''))
  document.querySelector('h2')!.textContent = atlas ? '纹样图鉴 · '+list.length+' / '+orders.length : '顾客委托'
  if (!atlas) list.sort((a,b)=> Number(available(b))-Number(available(a)) ||
    Number(!!book.best[a.pattern.id])-Number(!!book.best[b.pattern.id]))
  if (!selected || !list.includes(selected)) selected = list[0]
  rack.innerHTML = list.map(o=>`<button data-id="${o.pattern.id}" aria-pressed="${selected===o}">
    <img style="background:${ground(o.pattern.id)}" src="${o.pattern.thumb}" alt="" loading="lazy">
    <span>${atlas?o.pattern.name:o.title}<small>${o.pattern.dynasty} · ${atlas?o.pattern.id:o.pattern.name}</small></span>
    <small>${!available(o)?'未解锁':book.best[o.pattern.id] ? '已交付':'可接单'}</small>
    </button>`).join('') || '没有匹配的纹样'
  if (!selected) { detail.innerHTML=''; return }
  const current = selected
  const { pattern, title, wish, description, shape, reward, price } = current
  const ref=sources.get(pattern.id)!
  const cost = price-book.coins
  detail.innerHTML = `<div class="text-xs tracking-widest">${pattern.dynasty} / ${pattern.id} · ${pattern.name}</div>
    <h3>${atlas?pattern.name:title+' · '+shape.name}</h3>
    ${atlas?`<img class="plate" style="background:${ground(pattern.id)}" src="${pattern.image}" alt="${pattern.name}">`:sample(current)}
    ${atlas ? import.meta.env.MODE==='baidu' ? `<p class="text-sm text-amber-900">${ref.museum} · ${ref.name}<br><small>${ref.relation}参考 · 纹样为重新绘制</small></p>` : `<a class="block text-sm underline underline-offset-4 text-amber-900" href="${ref.url}" target="_blank" rel="noopener noreferrer">${ref.museum} · ${ref.name} ↗</a><small>${ref.relation}参考 · 纹样为重新绘制</small>` : ''}
    <p>${atlas ? description : '“'+wish+'”'}</p>

    <div class="note">${atlas ? '关联委托 · '+title+' '+wish : `<img style="background:${ground(pattern.id)}" src="${pattern.thumb}" alt="${pattern.name}">${description}`}</div>
    <div class="flex items-center justify-between gap-3 flex-wrap">
      <span>${current.starter?'入门':'进阶'} · 最高 ${reward} 铜钱</span>
      ${available(current)?`<a class="action" href="/wheel.html?order=${pattern.id}">${localStore.getItem('yyx_order_'+pattern.id)?'继续制作':'接下委托'}</a>`:
      `<button class="action" ${cost>0?'disabled':''}>解锁 · ${price} 铜钱${cost>0?'（还差 '+cost+'）':''}</button>`}
    </div>`
  if (!atlas && desk.open) void import('./order-model').then(({mountSample})=>{
    if(desk.open && selected===current && location.hash==='#orders') mountSample(detail,current)
  })
  detail.querySelector('button.action')?.addEventListener('click',()=>{unlock(current); render()})
  detail.scrollTop=0
}
rack.onclick = event => {
  const button = event.target instanceof Element && event.target.closest('button')
  if (!button) return
  selected = orders.find(o=>o.pattern.id===button.dataset.id)
  render()
  rack.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({preventScroll:true})
  if (desk.classList.contains('customer')) desk.scrollTop=0
}
function sync() {
  if (['#orders','#book'].includes(location.hash)) {
    if (!desk.open) desk.showModal()
    render()
  } else desk.close()
}
for(const input of [field,unlocked,era]) if(input) input.oninput=()=>{rack.scrollTop=0;render()}
document.querySelector('#close')!.addEventListener('click',()=>desk.close())
desk.onclose=()=>history.replaceState(null,'',location.pathname)
window.addEventListener('hashchange',sync)
window.addEventListener('pageshow',event=>{ if (event.persisted) location.reload() })
sync()

enableGuide(true)
