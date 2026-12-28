import assert from 'node:assert/strict'
import { boothOrder,day,rankScores,type Score } from '../src/shared/booth'
import { orders,evaluate } from '../src/orders'
import { shapePresets } from '../src/data/shape-presets'

const now=new Date(2026,11,27,13)
const today=day(now)
const row=(score:number,id:string,time=now.getTime()):Score=>({score,id,time,name:id,glaze:'白瓷'})
const result=rankScores([row(80,'云'),row(97,'山'),row(97,'雨'),row(100,'昨',new Date(2026,11,26,23,59).getTime())],today)
assert.deepEqual(result.map(r=>r.rank),[1,1,3])
assert.deepEqual(rankScores(result,day(new Date(2026,11,28))),[])
assert.equal(rankScores(Array.from({length:15},(_,i)=>row(i,String(i))),today).slice(0,10).at(-1)?.score,5)
const target=orders.find(o=>o.pattern.id===boothOrder)!
assert.ok(target.starter)
assert.equal(target.layers.length,2)
const piece={version:1,shape:target.shape.id,color:'clay1',profile:shapePresets[target.shape.id].profile}
assert.ok(evaluate(target,piece).similarity<70)
console.log('Booth checks passed: daily reset, shared ranks, top ten and starter difficulty')

for (const [similarity,pass] of [[71,false],[72,true]] as const) {
  // The two motifs supply 30 points. Shape supplies 39.05 or 39.6.
  const bands=Object.fromEntries(target.layers.map(({band,pattern})=>[band.id,{patternId:pattern.id,opacity:1}]))
  const profile=target.profile.map(r=>r+(100-similarity)/345)
  const result=evaluate(target,{...piece,profile,bands},true)
  assert.equal(result.score,Math.round(similarity*.55+30))
  assert.equal(result.accepted,pass)
}
