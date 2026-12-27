import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { vesselGeometry,bandGeometry,unwrapGlaze } from './shared/vessel'
import { fired } from './shared/fired'
import { lightStudio } from './shared/finishes'
import { shapePresets } from './data/shape-presets'

const studies = [
  ['thunder','商周','云雷纹','酱黑釉',0x193632,'方雷入菱，双钩相背。细金线在墨绿釉上折返，四角的空隙用一粒青点收住。'],
  ['cloud','汉','流云纹','酱黑釉',0x582719,'取西汉漆盂的栗色地和朱赭两色。勾云绕同心圆舒卷，把漆器的节奏转写在瓷上。'],
  ['peony','唐','宝相花','甜白釉',0xf7efdc,'八瓣分层，石榴红与孔雀绿交错。花心一圈小珠，呼应上下两道珠带。'],
  ['lotus','宋','缠枝莲','青白釉',0xc2e1d6,'一枝穿过两朵莲，正反相生。让青白釉从花瓣之间透出来，枝蔓顺着器腹舒展。'],
  ['dragon','明','青花龙纹','白瓷',0xeaf0ee,'沿用嘉靖青花盖罐的分层布局。双龙绕腹逐珠，朵云穿插，底下一圈水波托住龙身。'],
  ['ruyi','清','如意纹','象牙白釉',0xffeed4,'取康熙五彩瓶肩颈的锦地如意作边饰。上下两圈如意相向，细金斜格间点缀朵花。'],
] as const
const sources=[
  ['故宫博物院 · 商代方鼎','https://www.dpm.org.cn/collection/bronze/234508.html'],
  ['故宫博物院 · 彩绘漆勾云纹盂','https://www.dpm.org.cn/collection/lacquerware/228852.html'],
  ['大都会艺术博物馆 · 唐代花卉纹镜','https://www.metmuseum.org/art/collection/search/61411'],
  ['大都会艺术博物馆 · 宋代缠枝莲纹碗','https://www.metmuseum.org/art/collection/search/52592'],
  ['故宫博物院 · 青花云龙纹“寿”字盖罐','https://www.dpm.org.cn/collection/ceramic/226834.html'],
  ['故宫博物院 · 五彩蝴蝶纹瓶','https://www.dpm.org.cn/collection/ceramic/226709.html']
]
const el=(id:string)=>document.getElementById(id)!
const turn=el('turn'), overview=el('overview'), menu=document.querySelector('nav')!
const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.toneMapping=THREE.ACESFilmicToneMapping
renderer.toneMappingExposure=.97
turn.append(renderer.domElement)
const scene=new THREE.Scene()
lightStudio(scene)
scene.environmentIntensity=.41
const lamp=new THREE.DirectionalLight(0xfff5df,1.85)
lamp.position.set(-4,5,5)
const edge=new THREE.DirectionalLight(0xffe2bd,2.4)
edge.position.set(4,3,-4)
scene.add(lamp,edge,new THREE.HemisphereLight(0xfffbf3,0xc4a58e,1.14))
const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,60)
const controls=new OrbitControls(camera,renderer.domElement)
controls.enablePan=false
controls.minZoom=.66
controls.maxZoom=2.3
controls.rotateSpeed=.55
let selected=2,shape='bottle',span=1,active:THREE.Group|undefined
const glazes=new Map<string,THREE.MeshPhysicalMaterial>()
const loader=new THREE.TextureLoader()
const src=(id:string)=>'./studies/'+id+'.svg'
const paints=studies.map(([id])=>loader.loadAsync(src(id)).then(map=>{
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  map.wrapS=THREE.RepeatWrapping
  return map
}))
function draw(){
  if(!turn.clientWidth) return
  const w=turn.clientWidth,h=turn.clientHeight
  if(w<1||h<1) return
  if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h) renderer.setSize(w,h)
  const height=span*Math.max(1,1.04*h/w)
  camera.top=height
  camera.bottom=-height
  camera.left=-height*w/h
  camera.right=-camera.left
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
}
function reset(){
  camera.position.set(0,shape==='bowl'?3.8:1.22,9)
  camera.zoom=1
  controls.target.set(0,0,0)
  controls.update()
  draw()
}
function dispose(){
  if(!active) return
  scene.remove(active)
  for(const part of active.children) if(part instanceof THREE.Mesh){
    part.geometry.dispose()
    if(part.name==='ornament') part.material.dispose()
  }
}
async function display(index:number,kind:string){
  const [id,era,title,glaze,color,detail]=studies[index]
  const map=await paints[index]
  dispose()
  const preset=shapePresets[kind]
  const points=preset.profile.map((radius,i)=>new THREE.Vector2(radius,(i/16-.5)*preset.height))
  const body=vesselGeometry(points,144)
  const cacheKey=kind+id
  let surface=glazes.get(cacheKey)
  if(!surface){
    surface=fired({glazeName:glaze,glazeColor:color,kiln:'gas',hold:'standard'},body)
    glazes.set(cacheKey,surface)
    if(glazes.size>6){
      const [oldest,old]=glazes.entries().next().value!
      old.map?.dispose()
      old.bumpMap?.dispose()
      old.dispose()
      glazes.delete(oldest)
    }
  }else unwrapGlaze(body)
  const group=new THREE.Group()
  group.add(new THREE.Mesh(body,surface))
  const [lo,hi,count]=kind==='bottle'?[3,10,2]:kind==='bowl'?[5,15,4]:[3,13,2]

  map.offset.x=[.25,.32,.25,.25,.33,.375][index]
  const pigment=new THREE.MeshPhysicalMaterial({
    map,transparent:true,roughness:.32,clearcoat:.55,clearcoatRoughness:.24,
    depthWrite:false,envMapIntensity:.24,side:THREE.FrontSide
  })
  const band=new THREE.Mesh(bandGeometry(body,lo,hi,'pattern',false,count),pigment)
  band.name='ornament'
  band.renderOrder=2
  group.add(band)
  const trim=new THREE.MeshStandardMaterial({color:index===4?0x1c457d:0xb78b49,metalness:.36,roughness:.32})
  for(const level of [1,16]){
    const point=points[level]
    const line=new THREE.Mesh(new THREE.TorusGeometry(point.x,.009,8,144),trim)
    line.rotation.x=Math.PI/2
    line.position.y=point.y+.005
    line.name='ornament'
    group.add(line)
  }
  active=group
  scene.add(group)
  span=Math.max(preset.height/2,Math.max(...preset.profile))*1.16
  el('era').textContent=era+'　｜　'+glaze
  document.querySelector('h2')!.textContent=title
  el('detail').textContent=detail
  const source=el('source') as HTMLAnchorElement
  source.textContent='取意 · '+sources[index][0]+' ↗'
  source.href=sources[index][1]
  menu.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  document.querySelectorAll<HTMLButtonElement>('[data-shape]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shape===kind)))
  draw()
}
function show(index:number){
  selected=index
  void display(index,shape)
}
studies.forEach(([id,,title,,color],i)=>{
  const button=document.createElement('button')
  button.innerHTML='<img alt="" src="'+src(id)+'" style="background:#'+color.toString(16).padStart(6,'0')+'">'+title
  button.onclick=()=>show(i)
  menu.append(button)
})
document.querySelectorAll<HTMLButtonElement>('[data-shape]').forEach(b=>b.onclick=()=>{
  shape=b.dataset.shape!
  reset()
  show(selected)
})
el('reset').onclick=reset
controls.addEventListener('change',draw)
new ResizeObserver(draw).observe(turn)
const main=document.querySelector('main')!
let busy=false
async function toggle(){
  if(busy) return
  busy=true
  const wasOpen=!overview.hidden
  if(!wasOpen && !overview.childElementCount){
    el('toggle').textContent='正在上釉…'
    controls.enabled=false
    camera.zoom=1
    camera.position.set(0,1.1,9)
    controls.update()
    for(const [i,[,era,title]] of studies.entries()){
      await display(i,'bottle')
      const button=document.createElement('button')
      const thumb=document.createElement('img')
      thumb.alt=title
      thumb.src=renderer.domElement.toDataURL()
      const caption=document.createElement('span')
      caption.textContent=era+'　·　'+title
      button.append(thumb,caption)
      button.onclick=()=>{shape='bottle';selected=i;void toggle()}
      overview.append(button)
    }
    controls.enabled=true
  }
  main.hidden=!wasOpen
  overview.hidden=wasOpen
  el('toggle').textContent=wasOpen?'六器合观':'单器细看'
  if(wasOpen){await display(selected,shape);reset()}
  busy=false
}
el('toggle').onclick=()=>void toggle()
window.addEventListener('keydown',event=>{
  if(!overview.hidden||busy) return
  if(event.key==='ArrowLeft'||event.key==='ArrowRight')show((selected+(event.key==='ArrowLeft'?5:1))%6)
})
reset()
void Promise.all(paints).then(async()=>{
  await display(selected,shape)
  if(location.hash==='#all') await toggle()
}).catch(()=>{el('detail').textContent='纹样未载入，请刷新重试。'})

