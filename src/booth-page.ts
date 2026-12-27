import { beginRound,boothOrder,day,rankScores,readScores,resetRound,scoreKey } from './shared/booth'
import { orders,sample,specs } from './orders'
import { mountSample } from './order-model'

const boardOnly=new URLSearchParams(location.search).get('board')==='1'
if(boardOnly){
  document.body.classList.add('board-only')
  const pop=document.querySelector<HTMLAnchorElement>('#pop')!
  pop.textContent='返回展位'
  pop.href='/booth.html'
  pop.target='_self'
}else{
  resetRound()
  const order=orders.find(o=>o.pattern.id===boothOrder)!
  document.querySelector('h1')!.textContent=order.title
  const host=document.querySelector<HTMLElement>('#reference')!
  host.innerHTML=sample(order)
  mountSample(host,order)
  document.querySelector('#layers')!.innerHTML=specs(order)
  document.querySelector('#start')!.addEventListener('click',beginRound)
}

let today=''
function refresh(){
  today=day()
  const list=document.querySelector('ol')!
  const scores=rankScores(readScores()).slice(0,10)
  list.replaceChildren()
  document.querySelector<HTMLElement>('#empty')!.hidden=scores.length>0
  document.querySelector('time')!.textContent=new Date().toLocaleDateString('zh-CN')
  for(const entry of scores){
    const row=document.createElement('li')
    row.className='columns'
    row.dataset.rank=String(entry.rank)
    for(const value of [entry.rank,entry.name,entry.glaze,entry.score]){
      const cell=document.createElement('span')
      cell.textContent=String(value)
      row.append(cell)
    }
    list.append(row)
  }
}
refresh()
window.addEventListener('storage',event=>{if(event.key===scoreKey||!event.key) refresh()})
window.addEventListener('pageshow',()=>{if(!boardOnly) resetRound();refresh()})
window.addEventListener('focus',refresh)
setInterval(()=>{if(day()!==today) refresh()},15000)
