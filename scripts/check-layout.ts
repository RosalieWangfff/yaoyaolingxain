import assert from 'node:assert/strict'
import {Vector2} from 'three'
import {bandLayout,bandGeometry,vesselGeometry} from '../src/shared/vessel'
import {shapePresets} from '../src/data/shape-presets'
import {bandConfigs} from '../src/data/band-configs'
import {orders} from '../src/orders'

const tube=(r:number,h:number)=>bandLayout([new Vector2(r,0),new Vector2(r,h)]).count
assert(tube(2,1)>tube(1,1))
assert(tube(1,1)>tube(1,2))
const pieces=[...Object.values(shapePresets).map(shape=>({shape,profile:shape.profile})),...orders]
for(const {shape,profile} of pieces){
  const counts=bandConfigs.map(band=>{
    const scaled=[1,.7].map(scale=>{
      const body=vesselGeometry(profile.map((r,i)=>new Vector2(r*scale,scale*shape.height*i/16)),12)
      const strip=bandGeometry(body,band.pointStart,band.pointEnd,'pattern',band.id==='rim')
      const uv=strip.getAttribute('uv')
      const step=strip.parameters.points.length
      const count=uv.getX(uv.count-step)-uv.getX(0)
      assert(Number.isInteger(count)&&count>0&&count<=24)
      for(let i=1;i<step;i++) assert(uv.getY(i)>=uv.getY(i-1))
      assert.equal(uv.getY(step-1),1)
      body.dispose()
      strip.dispose()
      return count
    })
    assert.equal(scaled[0],scaled[1])
    return scaled[0]
  })
  if(profile===shape.profile)console.log(shape.id,counts.join('/'))
}
console.log(pieces.length,'profiles checked')
