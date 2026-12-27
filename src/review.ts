import {orders} from './orders'
import {mountSample} from './order-model'
import {DYNASTY_CATEGORIES} from './data/glaze-patterns'
import {shapePresets} from './data/shape-presets'
import {paletteForStudy} from './data/folio-colors'
import refs from './data/folio-refs.json'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const era=get<HTMLSelectElement>('era'),filter=get<HTMLSelectElement>('filter'),search=get<HTMLInputElement>('search')
const memo=get<HTMLTextAreaElement>('memo'),list=get('list'),model=get('model')
const key='kiln-folio-v2'
const records:Record<string,{status:string,note:string}>={}
try{Object.assign(records,JSON.parse(localStorage.getItem(key)||'{}'))}catch{get('saved').textContent='请导出记录，本地存储不可用'}
const status=(id:string)=>records[id]?.status||'未看'
const byId=new Map(refs.map(r=>[r.id,r]))
const items=DYNASTY_CATEGORIES.flatMap(cat=>{
  era.add(new Option(cat.label,cat.key))
  return orders.filter(o=>o.pattern.category===cat.key)
})
const path=(id:string)=>'/folio/'+id+'.svg'
const ground=(id:string)=>paletteForStudy(Number(id.slice(1)))[0]
let current=items.find(o=>o.pattern.id===location.hash.slice(1))??items.find(o=>o.pattern.id==='P068')!
let mode='single'
let shown=items
function updateList(){
  const q=search.value.trim().toLowerCase()
  shown=items.filter(({pattern:p,title})=>(!era.value||era.value===p.category)&&(!filter.value||filter.value===status(p.id))&&(p.id+p.name+p.dynasty+title).toLowerCase().includes(q))
  list.replaceChildren()
  if(!shown.length)list.textContent='没有符合条件的纹样'
  for(const o of shown){
    const p=o.pattern,btn=document.createElement('button')
    btn.classList.toggle('on',current===o)
    btn.innerHTML='<img loading="lazy" src="'+path(p.id)+'" alt="" style="background:'+ground(p.id)+'"><span>'+p.name+'<small>'+p.id+' · '+p.dynasty+' · '+status(p.id)+'</small></span>'
    btn.onclick=()=>select(o)
    list.append(btn)
  }
  get('count').textContent=['通过','待修','未看'].map(s=>s+' '+items.filter(o=>status(o.pattern.id)===s).length).join('　')
  get('num').textContent=(shown.indexOf(current)+1||'–')+' / '+shown.length
  document.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach(btn=>btn.classList.toggle('on',btn.dataset.mark===status(current.pattern.id)&&btn.dataset.mark!=='未看'))
}
function preview(){
  const p=current.pattern,flat=mode==='flat',single=mode==='single'
  for(const name of ['single','multi','flat'])get(name).classList.toggle('on',mode===name)
  const large=get<HTMLImageElement>('large')
  large.hidden=!flat
  model.querySelector<HTMLElement>('.turntable')!.hidden=flat
  get('caption').textContent=flat?'矢量原稿 · '+p.dynasty:single?'单纹宽带 · 试配底釉':'《'+current.title+'》 '+current.shape.name+' · '+'试配底釉 · '+current.layers.map(l=>l.band.name+' '+l.pattern.name).join(' / ')
  if(flat){
    large.src=path(p.id)
    large.style.backgroundColor=ground(p.id)
    return
  }
  const shape=single?shapePresets.bottle:current.shape
  const layers=current.layers.slice(0,single?1:undefined).map(l=>({...l,
    band:single?{...l.band,pointStart:3,pointEnd:10}:l.band,
    pattern:{...l.pattern,image:path(l.pattern.id)},
    glaze:{...l.glaze,color:parseInt(ground(l.pattern.id).slice(1),16)}
  }))
  mountSample(model,{...current,shape,layers,profile:single?shape.profile:current.profile},single?2:undefined)
  if(!model.querySelector('canvas')){mode='flat';preview();get('caption').textContent='无法启动 3D，已显示平面稿'}
}
function select(o:typeof current){
  current=o
  const p=o.pattern,r=byId.get(p.id)!
  history.replaceState(null,'','#'+p.id)
  get('code').textContent=p.dynasty+'　/　'+p.id
  get('title').textContent=p.name
  get('note').textContent=r.note
  get('kind').textContent=r.relation
  const link=get<HTMLAnchorElement>('ref')
  link.href=r.url
  link.textContent=r.museum+' · '+r.name+' ↗'
  const pic=get<HTMLImageElement>('pic')
  pic.src=path(p.id)
  pic.style.backgroundColor=ground(p.id)
  memo.value=records[p.id]?.note??''
  updateList()
  list.querySelector('.on')?.scrollIntoView({block:'nearest'})
  preview()
}
function save(mark:string){
  records[current.pattern.id]={status:mark,note:memo.value}
  try{localStorage.setItem(key,JSON.stringify(records))}catch{get('saved').textContent='未能保存，请导出记录'}
}
memo.oninput=()=>save(status(current.pattern.id))
document.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach(btn=>btn.onclick=()=>{
  const index=shown.indexOf(current)
  save(btn.dataset.mark!)
  updateList()
  if(index>=0&&shown.length&&!shown.includes(current))select(shown[index%shown.length])
})
for(const el of [era,filter,search])el.oninput=()=>{
  updateList()
  if(shown.length&&!shown.includes(current))select(shown[0])
}
for(const name of ['single','multi','flat','pic'])get(name).onclick=()=>{mode=name==='pic'?'flat':name;preview()}
function move(step:number){
  if(shown.length)select(shown[(Math.max(step<0?0:-1,shown.indexOf(current))+step+shown.length)%shown.length])
}
get('back').onclick=()=>move(-1)
get('next').onclick=()=>move(1)
get('export').onclick=()=>{
  const rows=items.map(({pattern:p,title})=>({id:p.id,name:p.name,dynasty:p.dynasty,title,status:status(p.id),note:records[p.id]?.note||'',reference:byId.get(p.id)}))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}))
  a.download='窑窑领先-纹样审稿.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
select(current)
