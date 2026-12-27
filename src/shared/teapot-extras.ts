import * as THREE from 'three'
import { shapePresets } from '../data/shape-presets'

export function createTeapotExtras(
  pottery:THREE.Group, material:THREE.Material, bodyHeight:number,
  scale=0.7, profile=shapePresets.teapot.profile, offsets:number[]=[]
):THREE.Object3D[] {
  const parts:THREE.Mesh[]=[]
  const y=(i:number)=>i*bodyHeight/16+(offsets[i] ?? 0)*scale
  const r=(i:number)=>profile[i]*scale
  function add(name:string,geometry:THREE.BufferGeometry) {
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name='teapot_'+name
    mesh.castShadow=true
    mesh.receiveShadow=true
    pottery.add(mesh)
    parts.push(mesh)
    return mesh
  }
  const v=(x:number,h:number)=>new THREE.Vector3(x,h,0)
  const width=Math.max(...profile)*scale
  const lip=v(width+1.05*scale,y(12))
  const curve=new THREE.CubicBezierCurve3(v(r(6)-.17*scale,y(6)),v(width+.65*scale,y(6)),
    v(lip.x-.56*scale,lip.y-.16*scale),lip)
  const flow=new THREE.TubeGeometry(curve,40,1,24,false)
  const vertex=flow.getAttribute('position')
  const p=new THREE.Vector3()
  for(let i=0;i<=40;i++){
    const t=i/40
    const center=curve.getPointAt(t)
    const taper=scale*(.107+.225*(1-t)**2+.024*t**10)
    for(let j=0;j<=24;j++){
      const n=i*25+j
      p.fromBufferAttribute(vertex,n).sub(center).multiplyScalar(taper).add(center)
      vertex.setXYZ(n,p.x,p.y,p.z)
    }
  }
  flow.computeVertexNormals()
  add('spout',flow)
  const mouth=add('lip',new THREE.TorusGeometry(.127*scale,.027*scale,12,48))
  mouth.position.copy(lip)
  mouth.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),curve.getTangentAt(1))

  const grip=new THREE.CatmullRomCurve3([
    v(-r(10)+.09*scale,y(10)),v(-width-.32*scale,y(11)),
    v(-width-.73*scale,y(9)),v(-width-.69*scale,y(6)),
    v(-width-.32*scale,y(3)),v(-r(3)+.08*scale,y(3))
  ])
  add('handle',new THREE.TubeGeometry(grip,64,.112*scale,20,false))
  function ring(name:string,index:number,size:number) {
    const mesh=add(name,new THREE.TorusGeometry(r(index),size*scale,12,96))
    mesh.rotation.x=Math.PI/2
    mesh.position.y=y(index)
  }
  ring('foot',0,.035)
  ring('lid',12,.048)
  ring('collar',11,.026)
  const knob=add('finial',new THREE.SphereGeometry(r(16)*1.07,36,18))
  knob.scale.y=.62
  knob.position.y=y(16)
  return parts
}

export function removeTeapotExtras(pottery:THREE.Group,extras:THREE.Object3D[]){
  for(const part of extras){
    pottery.remove(part)
    if(part instanceof THREE.Mesh) part.geometry.dispose()
  }
}
