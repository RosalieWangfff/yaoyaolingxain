import {Vector2,LatheGeometry} from 'three'

// Subdivide the full contour before slicing, so decoration and clay share the same surface.
export function contour(points:Vector2[],start=0,end=points.length-1) {
  const result:Vector2[]=[]
  const slope=(i:number)=>{
    const a=points[i].x-(points[i-1]?.x ?? points[i].x)
    const b=(points[i+1]?.x ?? points[i].x)-points[i].x
    return a*b>0 ? 2*a*b/(a+b) : 0
  }
  for(let i=start;i<end;i++){
    const a=points[i], b=points[i+1]
    for(let k=0;k<4;k++){
      const t=k/4, u=1-t
      result.push(new Vector2(a.x+(b.x-a.x)*t*t*(3-2*t)+t*u*(u*slope(i)-t*slope(i+1)),a.y*u+b.y*t))
    }
  }
  result.push(points[end])
  return result
}

const lipSteps=8

// One continuous section from the underside around the lip to the recessed floor.
// Keep the outer UV height unchanged so the glaze rim still lands on the lip.
export function vesselGeometry(points:Vector2[],segments=64) {
  const outer=contour(points)
  const foot=outer[0], lip=outer[outer.length-1]
  const wall=Math.min(.048,lip.x*.23,(lip.y-foot.y)*.09)
  const inner=outer.slice(4).reverse().map(p=>new Vector2(Math.max(.01,p.x-wall),p.y))
  const floor=inner[inner.length-1]
  const roundedLip=Array.from({length:lipSteps-1},(_,i)=>{
    const theta=Math.PI*(i+1)/lipSteps
    return new Vector2(lip.x-wall*.5*(1-Math.cos(theta)),lip.y+wall*.46*Math.sin(theta))
  })
  const path=[new Vector2(0,foot.y),...outer,
    ...roundedLip,...inner,
    new Vector2(floor.x*.78,floor.y-wall*.18),new Vector2(0,floor.y-wall*.18)]
  const geo=new LatheGeometry(path,segments)
  geo.userData.rim=outer.length
  geo.userData.insideStart=outer.length+lipSteps
  const uv=geo.getAttribute('uv')
  // Unwrap the inside as a disk. Arc length keeps undercut walls monotone,
  // and all triangles at the center sample the same texel.
  const insideStart=outer.length+lipSteps
  const distance=new Float32Array(path.length)
  for(let j=path.length-2;j>=insideStart;j--){
    distance[j]=distance[j+1]+path[j].distanceTo(path[j+1])
  }
  for(let i=0;i<uv.count;i++){
    const j=i%path.length
    if(j>=insideStart){
      const angle=uv.getX(i)*2*Math.PI
      const r=.45*distance[j]/Math.max(.001,distance[insideStart])
      uv.setXY(i,.5+r*Math.sin(angle),.5+r*Math.cos(angle))
    }else{
      uv.setY(i,Math.min(1,Math.max(0,(j-1)/(outer.length-1))))
    }
  }
  return geo
}

// A 2:1 tile spans two band heights. Integrate ds/r along the turned
// profile so sloping shoulders and wide rims do not stretch the drawing.
export function bandLayout(section: readonly Vector2[], fixed?: number) {
  const arc=[0]
  for(let i=1;i<section.length;i++){
    const prev=section[i-1], next=section[i]
    const radius=Math.max(1e-5,(prev.x+next.x)/2)
    arc.push(arc[i-1]+prev.distanceTo(next)/radius)
  }
  const length=Math.max(arc[arc.length-1],1e-6)
  const count=fixed??Math.max(1,Math.min(24,Math.round(Math.PI/length)))
  // Integer turns close the seam. Centre a full motif on the presentation side.
  return {count,levels:arc.map(v=>v/length),phase:.5-.875*count}
}

// Follow the body's normals across band boundaries. Only the ground glaze
// rolls over the lip and returns one profile interval down the inner wall.
export function bandGeometry(body:LatheGeometry,start:number,end:number,layer:'base'|'pattern',rim:boolean, fixed?:number) {
  const {points,segments}=body.parameters
  const first=1+start*4
  const last=1+end*4+(rim && layer==='base'?lipSteps+4:0)
  const section=points.slice(first,last+1)
  const geo=new LatheGeometry(section,segments)
  const normals=body.getAttribute('normal')
  const pos=geo.getAttribute('position'), normal=geo.getAttribute('normal')
  const uv=geo.getAttribute('uv')
  const layout=layer==='pattern'?bandLayout(section,fixed):undefined
  const lift=layer==='base'?.0006:.0012
  for(let i=0;i<pos.count;i++){
    const k=Math.floor(i/section.length)*points.length+first+i%section.length
    if(layout){
      uv.setXY(i,uv.getX(i)*layout.count+layout.phase,layout.levels[i%section.length])
    }else{
      const j=first+i%section.length
      const level=Math.min(body.userData.rim-1,j-1,body.userData.insideStart-j+body.userData.rim-1)
      uv.setY(i,(.5+511*level/(body.userData.rim-1))/768)
    }
    const x=normals.getX(k),y=normals.getY(k),z=normals.getZ(k)
    normal.setXYZ(i,x,y,z)
    pos.setXYZ(i,pos.getX(i)+lift*x,pos.getY(i)+lift*y,pos.getZ(i)+lift*z)
  }
  return geo
}

// Reserve the upper third of the fired texture for the interior disk.
export function unwrapGlaze(body:LatheGeometry){
  const uv=body.getAttribute('uv')
  if(body.userData.firedUV) return
  body.userData.firedUV=true
  const start:number=body.userData.insideStart
  const stride=body.parameters.points.length
  for(let i=0;i<uv.count;i++){
    const y=uv.getY(i)
    uv.setY(i,i%stride>=start?(512+255*y)/768:(.5+511*y)/768)
  }
  uv.needsUpdate=true
}
