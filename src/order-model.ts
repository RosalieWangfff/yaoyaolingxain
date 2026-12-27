import { createTeapotExtras, removeTeapotExtras } from './shared/teapot-extras'
import { bandGeometry,vesselGeometry } from './shared/vessel'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Order } from './orders'
import './order-model.css'

// The same canvas can be moved between the brief and receipt, or reused for a new order.
let renderer: THREE.WebGLRenderer | undefined
let disposePrevious: (()=>void) | undefined

export function mountSample(parent:HTMLElement, order:Order, repeat?:number) {
  const host = parent.querySelector<HTMLElement>('.turntable')
  if (!host) return
  disposePrevious?.()
  try {
    renderer ??= new THREE.WebGLRenderer({antialias:true,alpha:true})
  } catch {
    return // Leave the SVG reference visible on devices without WebGL.
  }
  const view = renderer
  const canvas = view.domElement
  canvas.setAttribute('aria-label',order.pattern.name+order.shape.name+'，拖动旋转，方向键转动')
  canvas.tabIndex=0
  view.setPixelRatio(Math.min(window.devicePixelRatio,2))
  host.append(canvas)
  host.classList.add('ready')
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0.1,60)
  const controls = new OrbitControls(camera,canvas)
  controls.enablePan = false
  controls.rotateSpeed = 0.42
  controls.minZoom = 0.75
  controls.maxZoom = 2.5
  const {shape,profile}=order
  const height = shape.height
  const points = profile.map((r,i)=>new THREE.Vector2(r,height*(i/16-.5)))
  const model = new THREE.Group()
  const meshes:THREE.Mesh<THREE.LatheGeometry,THREE.MeshStandardMaterial>[] = []
  function add(geometry:THREE.LatheGeometry,color:number) {
    const mesh = new THREE.Mesh(geometry,
      new THREE.MeshStandardMaterial({color,roughness:0.33,side:THREE.DoubleSide}))
    meshes.push(mesh)
    model.add(mesh)
    return mesh.material
  }
  // A rounded rim and recessed inside make the opening legible from above.
  const geometry = vesselGeometry(points,96)
  const body = add(geometry,0xecd9b8)
  const extras = shape.hasExtras ? createTeapotExtras(model,body,height,1,profile) : []
  for (const part of extras) part.position.y -= height/2
  const key = new THREE.DirectionalLight(0xfff3dd,2.4)
  key.position.set(-4,6,4)
  const edge = new THREE.DirectionalLight(0xd5efff,2.6)
  edge.position.set(3,4,-4)
  scene.add(model,key,edge,new THREE.HemisphereLight(0xfffaff,0xc39f89,1.45))
  const draw=()=>view.render(scene,camera)
  let active = true
  const textures = order.layers.map(({band,glaze,pattern})=>{
    const rim=band.id==='rim'
    add(bandGeometry(geometry,band.pointStart,band.pointEnd,'base',rim),Number(glaze.color))
    const paint = add(bandGeometry(geometry,band.pointStart,band.pointEnd,'pattern',rim,repeat),0xffffff)
    paint.transparent=true
    paint.opacity=0
    const texture = new THREE.TextureLoader().load(pattern.image,()=>{
      if(!active) return
      paint.opacity=.86
      draw()
    })
    texture.colorSpace=THREE.SRGBColorSpace
    texture.wrapS=THREE.RepeatWrapping
    paint.map=texture
    return texture
  })
  function fit(){
    const {clientWidth:w,clientHeight:h} = host!
    if (!w || !h) return
    const aspect=w/h
    const width=2*Math.max(...profile)+(shape.hasExtras?2.1:0)
    const v=Math.max(height+width*.26,width/aspect)*.56
    Object.assign(camera,{left:-v*aspect,right:v*aspect,top:v,bottom:-v})
    camera.updateProjectionMatrix()
    view.setSize(w,h,false)
    draw()
  }
  const reset=()=>{
    camera.position.set(0,shape.id==='bowl'?3:1.45,10)
    model.rotation.y=shape.hasExtras ? .15 : Math.PI/4
    camera.zoom=1
    controls.update()
    fit()
  }
  const keyboard=(e:KeyboardEvent)=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key)) return
    e.preventDefault()
    model.rotation.y+=e.key==='ArrowRight'?.25:-.25
    draw()
  }
  const observer=new ResizeObserver(fit)
  observer.observe(host)
  controls.addEventListener('change',draw)
  canvas.addEventListener('keydown',keyboard)
  const button=host.querySelector('button')!
  button.addEventListener('click',reset)
  reset()
  disposePrevious=()=>{
    active=false
    host.classList.remove('ready')
    button.removeEventListener('click',reset)
    canvas.removeEventListener('keydown',keyboard)
    observer.disconnect()
    controls.dispose()
    removeTeapotExtras(model,extras)
    textures.forEach(texture=>texture.dispose())
    for (const mesh of meshes) { mesh.geometry.dispose(); mesh.material.dispose() }
  }
}
