import * as THREE from 'three'
import { notes } from '../data/glaze-notes'
import { holds, kilns, type KilnResult } from '../data/kiln-data'
import { unwrapGlaze } from './vessel'
import { porcelain } from './finishes'

const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(n:number)=>n*n*(3-2*n)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// Bake once per piece. Periodic sampling keeps the lathe seam continuous.
export function fired(result:Pick<KilnResult,'glazeName'|'glazeColor'|'kiln'|'hold'>,body:THREE.LatheGeometry) {
  const {glazeName:name,glazeColor:color,kiln='gas',hold='standard'}=result
  const mat=porcelain(color)
  if(!notes[name]) return mat
  const [kind,,,accent]=notes[name]
  const orientation=color%6
  let seed=color
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const field=Float32Array.from({length:65536},random)
  const noise=(u:number,v:number,n:number,m:number)=>{
    const x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y)
    const a=smooth(x-i),b=smooth(y-j)
    const k=(i+n)%n,l=(k+1)%n,row=(j+32)*256
    return mix(mix(field[row+k],field[row+l],a),mix(field[row+k+256],field[row+l+256],a),b)
  }
  // Measure the actual thrown section. Follow the shoulder without painting a dark ring at the foot.
  unwrapGlaze(body)
  const path=body.parameters.points
  const rim:number=body.userData.rim
  const pooling=new Float32Array(512)
  for(let j=0;j<512;j++){
    const q=1+(rim-1)*j/511
    const i=Math.floor(q)
    const slope=(a:number,b:number)=>Math.atan2(path[b].x-path[a].x,Math.max(.001,path[b].y-path[a].y))
    const bend=(k:number)=>slope(k,Math.min(rim,k+4))-slope(Math.max(1,k-4),k)
    const curve=mix(bend(i),bend(Math.min(i+1,rim)),q-i)
    pooling[j]=clamp(.65*curve)
  }
  const strength=(kilns[kiln] ?? kilns.gas).flow*(holds[hold] ?? holds.standard).flow
  const w=1024,h=768
  const pixels=new Uint8ClampedArray(w*h*4)
  const relief=new Uint8Array(w*h*4)
  const cells=name==='梅子青'?16:kind==='halo'?38:30
  const rgb=[16,8,0].map(shift=>(color>>shift)&255)
  const tint=[16,8,0].map(shift=>(accent>>shift)&255)
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const inside=j>=512
    const u=i/w,v=inside?.12+.76*(j-512)/255:j/511
    const fine=noise(u,v,94,49)-.5
    const cloud=noise(u+.034*fine,v,9,5)*.72+noise(u,v,22,12)*.28
    const grain=random()
    let t=0,light=1+(cloud-.5)*.065+fine*.013,depth=.5+fine*.03
    if(kind==='ice'||kind==='halo'){
      const x=u*cells+.18*fine,y=v*cells*.5+.19*(cloud-.5)
      let first=9,second=9,id=0
      for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){
        const cx=Math.floor(x)+a,cy=Math.floor(y)+b
        const k=(cx+cells)%cells+(cy+4)*256
        const d=(x-cx-.1-.8*field[k])**2+(y-cy-.1-.8*field[k+64])**2
        if(d<first){second=first;first=d;id=k}
        else if(d<second) second=d
      }
      const r=Math.sqrt(first)
      if(kind==='ice'){
        const gap=(Math.sqrt(second)-r)*w/cells
        const line=clamp(2.3-gap)*.6+clamp(1-gap)*.3
        t=line*(name==='青白釉'?.15:.45)
        light+=(field[id+128]-.5)*.035
        depth-=line*.18
      }else{
        const radius=.045+.235*field[id+128]
        const ring=clamp(1-Math.abs(r-radius)*14)
        t=(ring*.76+clamp(1-r/(radius*2))*.42)*smooth(clamp(cloud*3.8-1.36))
        light=.5+cloud+fine*.25
        depth=.15+t*.8
      }
    }else if(kind==='flow'){
      const drift=u+.018*(noise(u,v,8,3)-.5)
      const run=noise(drift,v,name==='兔毫釉'?190:68,3)*.66+noise(drift,v,25,2)*.34
      t=clamp((run-.26)*1.15+.34*(1-v)+.14*fine)
      light+=.39*(run-.5)-.16*(1-v)
      depth=.25+run*.5
    }else if(kind==='cloud'){
      t=smooth(clamp((cloud+.16*fine-.24)*2.1))*.9
      depth=.33+t*.3
    }else if(kind==='crystal'){
      t=clamp((noise(u,v,name==='油滴釉'?65:191,name==='油滴釉'?32:100)+grain*.3-.7)*3)
      light=.54+cloud*.53+grain*.22
      depth=.25+t*.6
    }else{
      t=.32*cloud
      light+=.035*(grain-.5)
    }
    // Clean glaze: a broad tint follows the contour, without soot or dark drips.
    if(!inside){
      const face=.5+.5*Math.cos(2*Math.PI*u+orientation)
      const pool=pooling[j]*Math.min(1,strength*.65)
      const sheen=(kiln==='wood'?.035:kiln==='gas'?.018:.006)*face
      light+=sheen
      depth=clamp(depth+.05*pool)
      t=clamp(t+.045*pool)
    }
    const edge=clamp((v-.968+.011*fine)*32)*(name==='郎窑红'?.94:kind==='halo'?.05:.18)
    const k=(j*w+i)*4
    for(let c=0;c<3;c++) pixels[k+c]=mix(mix(rgb[c],tint[c],t)*light,248-c*9,edge)
    pixels[k+3]=255
    relief[k]=depth*255
    relief[k+1]=255
    relief[k+2]=255
    relief[k+3]=255
  }
  const texture=(data:Uint8Array)=>{
    const map=new THREE.DataTexture(data,w,h)
    map.wrapS=THREE.RepeatWrapping
    map.generateMipmaps=true
    map.minFilter=THREE.LinearMipmapLinearFilter
    map.magFilter=THREE.LinearFilter
    map.needsUpdate=true
    return map
  }
  mat.color.set(0xffffff)
  mat.map=texture(new Uint8Array(pixels.buffer))
  mat.map.colorSpace=THREE.SRGBColorSpace
  mat.bumpMap=mat.roughnessMap=texture(relief)
  mat.bumpScale=kind==='crystal'?.009:.004
  const soft=name==='粉青釉'||name==='白瓷'||kind==='crystal'
  mat.roughness=soft?.5:.23
  mat.clearcoatRoughness=soft?.32:.09
  mat.clearcoat=soft?.46:.95
  if(kind==='halo'){
    mat.iridescence=1
    mat.iridescenceMap=mat.bumpMap
    mat.iridescenceThicknessMap=mat.bumpMap
    mat.iridescenceThicknessRange=[160,720]
  }
  return mat
}
