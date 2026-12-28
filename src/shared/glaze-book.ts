import { localStore } from './storage'
import { recipes,glazeColors,outcome } from '../data/kiln-data'
import { notes } from '../data/glaze-notes'
import './glaze-book.css'

export function discovered(){
  const found=new Set<string>()
  try {
    const entries:unknown=JSON.parse(localStore.getItem('kiln_unlocked_patterns') ?? '[]')
    if(Array.isArray(entries)) for(const entry of entries as unknown[]){
      if(entry && typeof entry==='object' && 'name' in entry && typeof entry.name==='string') found.add(entry.name)
    }
  }catch { /* New or unreadable collection */ }
  return found
}

const pages=Object.entries(glazeColors).map(([name,color])=>{
  for(const glaze of recipes) for(const atmosphere of ['oxidation','reduction'] as const){
    for(const cooling of ['natural','slow'] as const){
      const result=outcome({glaze:glaze.name,atmosphere,cooling})
      if(result.name===name || result.variant===name || (name==='曜变天目' && result.rare)){
        return {name,color,recipe:result.label+(name==='曜变天目'?' · 偶见':result.variant===name?' · 窑变':'')}
      }
    }
  }
  throw new Error('缺少釉色来源 '+name)
})

export function bindBook(){
  const button=document.querySelector<HTMLButtonElement>('#glazeBook')
  if(!button) return
  button.onclick=()=>{
    const found=discovered()
    const dialog=document.createElement('dialog')
    dialog.className='glaze-book'
    dialog.setAttribute('aria-label','釉色图鉴')
    dialog.innerHTML='<form method="dialog"><button aria-label="关闭图鉴">×</button></form><h2>釉色图鉴　<small>已收录 '+
      pages.filter(g=>found.has(g.name)).length+' / '+pages.length+'</small></h2><article aria-live="polite"></article><div></div>'
    const grid=dialog.querySelector('div')!
    const article=dialog.querySelector('article')!
    const select=(g:typeof pages[number])=>{
      const known=found.has(g.name)
      const [,title,story]=notes[g.name]
      article.innerHTML='<h3>'+g.name+' · '+(known?title:'待发现')+'</h3><small>'+g.recipe+
        '</small><p>'+(known?story:'试试这组釉料与烧制条件，首次烧出此釉后，可读它的鉴赏手记。')+'</p>'
      grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===g.name)))
    }
    for(const g of pages){
      const tab=document.createElement('button')
      tab.textContent=g.name
      tab.style.setProperty('--chip',found.has(g.name)?'#'+g.color.toString(16).padStart(6,'0'):'transparent')
      tab.onclick=()=>select(g)
      grid.append(tab)
    }
    select(pages.find(g=>g.name===button.dataset.glaze) ?? pages.find(g=>found.has(g.name)) ?? pages[0])
    dialog.onclose=()=>dialog.remove()
    document.body.append(dialog)
    dialog.showModal()
    grid.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  }
}
