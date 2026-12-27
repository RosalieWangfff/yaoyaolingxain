import * as THREE from 'three'
import { lightStudio } from './finishes'
import { ArchivedVessel } from './archived-vessel'
import type { ArchiveEntry } from './session-store'

// Share one offscreen context and reconstruct only the cards near the viewport.
export function renderPreviews(grid:HTMLElement,entries:ArchiveEntry[]){
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(384,448,false)
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,100)
  const scene=new THREE.Scene()
  lightStudio(scene)
  scene.environmentIntensity=.68
  const key=new THREE.DirectionalLight(0xffdfbc,1.45)
  const edge=new THREE.DirectionalLight(0xffab64,2.1)
  key.position.set(-3,5,4)
  edge.position.set(4,3,-5)
  scene.add(key,edge,new THREE.HemisphereLight(0xfff9ed,0x795237,.55))
  const cards=Array.from(grid.querySelectorAll<HTMLCanvasElement>('.card-thumb canvas'))
  const paint=async(canvas:HTMLCanvasElement)=>{
    if(!canvas.isConnected) return
    const model=new ArchivedVessel(entries[cards.indexOf(canvas)])
    const group=model.pottery
    try{
      await Promise.all(model.textures)
      scene.add(group)
      const box=new THREE.Box3().setFromObject(group)
      const size=box.getSize(new THREE.Vector3())
      const center=box.getCenter(new THREE.Vector3())
      const extent=Math.max(size.x*.62,(size.y+.25*size.z)*.52)
      camera.left=-extent
      camera.right=extent
      camera.top=extent*7/6
      camera.bottom=-camera.top
      camera.position.copy(center).add(new THREE.Vector3(0,2,9))
      camera.lookAt(center)
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
      canvas.getContext('2d')?.drawImage(renderer.domElement,0,0)
      canvas.dataset.ready='true'
    }finally{
      scene.remove(group)
      const materials=new Set<THREE.Material>()
      const textures=new Set<THREE.Texture>()
      group.traverse(child=>{
        if(!(child instanceof THREE.Mesh)) return
        child.geometry.dispose()
        materials.add(child.material)
      })
      for(const mat of materials){
        for(const value of Object.values(mat)) if(value instanceof THREE.Texture) textures.add(value)
        mat.dispose()
      }
      for(const texture of textures) texture.dispose()
    }
  }
  let chain=Promise.resolve()
  const observer=new IntersectionObserver(changes=>{
    for(const {target,isIntersecting} of changes){
      if(!isIntersecting || !(target instanceof HTMLCanvasElement)) continue
      observer.unobserve(target)
      chain=chain.then(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve())))
        .then(()=>paint(target)).catch(()=>{target.parentElement!.textContent='点击查看作品'})
    }
  },{rootMargin:'120px'})
  cards.forEach(card=>observer.observe(card))
}
