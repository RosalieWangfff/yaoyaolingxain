import { holds, type Hold } from '../data/kiln-data'
import * as THREE from 'three'

// A small linear HDR reflection map: daylight through wooden mullions and a warm paper lamp.
export function lightStudio(scene:THREE.Scene) {
  const w=512,h=256
  const pixels=new Uint16Array(w*h*4)
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const u=i/w, v=j/h
    const window = v>.43 && v<.81 && Math.abs(u-.85)<.084 &&
      Math.abs(u-.85)>.004 && Math.abs(v-.64)>.006
    const rim = u>.28 && u<.43 && v>.49 && v<.7
    const lamp = Math.exp(-(((u-.615)/.023)**2+((v-.6)/.071)**2))
    const sky = .04 + .15*v + (window ? 8 : rim ? 3 : 0)
    const offset=(j*w+i)*4
    pixels[offset]=THREE.DataUtils.toHalfFloat(sky+lamp*9)
    pixels[offset+1]=THREE.DataUtils.toHalfFloat(sky*.97+lamp*5)
    pixels[offset+2]=THREE.DataUtils.toHalfFloat(sky*.91+lamp*1.9)
    pixels[offset+3]=THREE.DataUtils.toHalfFloat(1)
  }
  const reflection = new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.HalfFloatType)
  reflection.mapping=THREE.EquirectangularReflectionMapping
  reflection.needsUpdate=true
  scene.environment=reflection
}

let grain:THREE.DataTexture | undefined
function throwingLines(){
  if(grain) return grain
  const size=512
  const pixels=new Uint8Array(size*size)
  let seed=459
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const angle=2*Math.PI*i/size
    const level=j+Math.sin(angle*3+j*.035)*.52+Math.sin(angle+j*.016)
    seed=(1664525*seed+1013904223)>>>0
    pixels[j*size+i]=128+23*Math.sin(.59*level+Math.sin(level*.081)*1.3)+
      8*Math.sin(1.4*level)+14*Math.sin(.24*level)+(seed/4294967296-.5)*48
  }
  grain=new THREE.DataTexture(pixels,size,size,THREE.RedFormat)
  grain.wrapS=THREE.RepeatWrapping
  grain.magFilter=THREE.LinearFilter
  grain.minFilter=THREE.LinearMipmapLinearFilter
  grain.generateMipmaps=true
  grain.needsUpdate=true
  return grain
}
function clayTone() {
  const height=throwingLines()
  const pixels=height.image.data
  if (!pixels) throw new Error('Missing clay height map')
  const rgba=new Uint8Array(pixels.length*4)
  for(let i=0;i<pixels.length;i++){
    const tone=Math.min(255,214+(Number(pixels[i])-128)*.46)
    rgba.set([tone,tone,tone,255],i*4)
  }
  const texture=new THREE.DataTexture(rgba,512,512)
  texture.wrapS=THREE.RepeatWrapping
  texture.magFilter=THREE.LinearFilter
  texture.minFilter=THREE.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
export function wetClay(color:number) {
  return new THREE.MeshPhysicalMaterial({
    color, map:clayTone(), roughness:.68, metalness:0, clearcoat:.17, clearcoatRoughness:.34,
    bumpMap:throwingLines(),bumpScale:.066,envMapIntensity:.62,side:THREE.DoubleSide
  })
}
export function porcelain(color:number|string) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness:.28, metalness:0, clearcoat:.9, clearcoatRoughness:.115,
    ior:1.49, envMapIntensity:1.08,side:THREE.DoubleSide,
  })
}

export function finishBands(group:THREE.Group, glaze:THREE.MeshPhysicalMaterial,hold:Hold='standard') {
  const preset=holds[hold] ?? holds.standard
  glaze.roughness=Math.min(1,glaze.roughness*preset.roughness)
  glaze.clearcoatRoughness=Math.min(1,glaze.clearcoatRoughness*preset.roughness)
  for(const mesh of group.children) {
    if(!(mesh instanceof THREE.Mesh) || !mesh.name.includes('band_')) continue
    const mat:unknown=mesh.material
    if(mat instanceof THREE.MeshPhysicalMaterial) {
      mat.metalness=0
      mat.roughness=glaze.roughness
      if(mesh.name.includes('band_base_')){
        mat.opacity=preset.baseOpacity
        mat.bumpMap=glaze.bumpMap
        mat.bumpScale=glaze.bumpScale
      }
      mat.clearcoat=glaze.clearcoat
      mat.clearcoatRoughness=glaze.clearcoatRoughness
      mat.envMapIntensity=1
      mat.needsUpdate=true
    }
  }
}
