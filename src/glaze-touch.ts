import * as THREE from 'three'
import { bandConfigs } from './data/band-configs'

export interface GlazeChoice {
  kind: 'pattern' | 'base'
  id: string
}

// Resolve the first visible surface, including after rotating or reshaping the pot.
export function bindGlazeTouch(
  portrait: MediaQueryList, pottery: THREE.Group, camera: THREE.Camera,
  canvas: HTMLCanvasElement, apply: (band:string, choice:GlazeChoice|null)=>void
) {
  const tray=document.querySelector<HTMLElement>('.pattern-library-card')!
  const hint=document.querySelector<HTMLElement>('#dropHint')!
  const ghost=document.querySelector<HTMLElement>('#glazeGhost')!
  const ray=new THREE.Raycaster()
  const point=new THREE.Vector2()
  const surfaces=new Map<THREE.Object3D,string>()
  const guides=new THREE.Group()
  const overlays=new Map<string,THREE.MeshBasicMaterial>()
  const targets=pottery.children.filter(child=>!child.name.startsWith('band_pattern_'))
  for(const {id} of bandConfigs){
    const mesh=pottery.getObjectByName('band_base_'+id)
    if(!(mesh instanceof THREE.Mesh)) continue
    surfaces.set(mesh,id)
    const material=new THREE.MeshBasicMaterial({
      color:0xffcf64,transparent:true,depthWrite:false,polygonOffset:true,
      polygonOffsetFactor:-2,polygonOffsetUnits:-3,opacity:0
    })
    const overlay=new THREE.Mesh(mesh.geometry,material)
    overlay.renderOrder=5
    guides.add(overlay)
    overlays.set(id,material)
  }
  pottery.add(guides)
  guides.visible=false
  function hit(e:PointerEvent) {
    const rect=canvas.getBoundingClientRect()
    if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) return
    point.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    ray.setFromCamera(point,camera)
    const first=ray.intersectObjects(targets,true)[0]
    return first && surfaces.get(first.object)
  }
  function highlight(band?:string) {
    guides.visible=true
    let i=0
    for(const [id,material] of overlays) {
      material.opacity=id===band ? .50 : (i%2 ? .03 : .15)
      i++
    }
  }
  type Gesture={pointer:number,x:number,y:number,item:HTMLElement|null,moved:boolean}
  let gesture:Gesture|null=null
  let armed:HTMLElement|null=null
  let timer=0
  const initial='拖到器身上釉'
  function reset(){
    gesture=null
    armed?.classList.remove('armed')
    armed=null
    guides.visible=false
    ghost.hidden=true
    hint.textContent=initial
    clearTimeout(timer)
  }
  function finish(band:string,item:HTMLElement|null){
    reset()
    if(item?.dataset.id) apply(band,{kind:'pattern',id:item.dataset.id})
    else if(item?.dataset.baseId) apply(band,{kind:'base',id:item.dataset.baseId})
    else apply(band,null)
    highlight(band)
    hint.textContent=bandConfigs.find(b=>b.id===band)?.name+(item?' · 已上釉':' · 已选中')
    timer=window.setTimeout(reset,850)
  }
  function start(e:PointerEvent,item:HTMLElement|null) {
    gesture={pointer:e.pointerId,x:e.clientX,y:e.clientY,item,moved:false}
  }
  tray.addEventListener('pointerdown',e=>{
    if(!portrait.matches || !e.isPrimary || e.button!==0 || !(e.target instanceof Element))return
    const item=e.target.closest<HTMLElement>('.pattern-item,.base-card')
    reset()
    if(!item)return
    tray.setPointerCapture(e.pointerId)
    start(e,item)
    highlight()
    ghost.replaceChildren(item.firstElementChild!.cloneNode(true))
  })
  canvas.addEventListener('pointerdown',e=>{
    if(!portrait.matches || e.button!==0)return
    if(!e.isPrimary){reset();return}
    clearTimeout(timer)
    start(e,null)
  })
  document.addEventListener('pointermove',e=>{
    if(!gesture || gesture.pointer!==e.pointerId)return
    if(!gesture.moved && Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<6)return
    gesture.moved=true
    if(!gesture.item){reset();return}
    const band=hit(e)
    highlight(band)
    ghost.hidden=false
    ghost.style.transform='translate('+Math.max(4,e.clientX-25)+'px,'+Math.max(4,e.clientY-72)+'px)'
    hint.textContent=band ? '松手 · '+bandConfigs.find(b=>b.id===band)?.name : '拖至器身'
  })
  document.addEventListener('pointerup',e=>{
    if(!gesture || gesture.pointer!==e.pointerId)return
    const {item,moved,x:gestureStartX,y:gestureStartY}=gesture
    gesture=null
    if(item && !moved && Math.hypot(e.clientX-gestureStartX,e.clientY-gestureStartY)<6){
      armed=item
      item.classList.add('armed')
      hint.textContent='轻点器身上釉'
      return
    }
    const band=hit(e)
    if(band)finish(band,item ?? armed)
    else reset()
  })
  document.addEventListener('pointercancel',reset)
  document.addEventListener('pointerdown',e=>{
    if(e.target!==canvas && e.target instanceof Node && !tray.contains(e.target))reset()
  },true)
  window.addEventListener('blur',reset)
  portrait.addEventListener('change',reset)
}
