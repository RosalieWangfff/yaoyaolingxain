import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { orders, evaluate, deliver, ledger, palettes, sample, unlock } from '../src/orders'
import type { PotterySession } from '../src/shared/session-store'

const store = new Map<string,string>()
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: (key:string)=>store.get(key) ?? null,
  setItem: (key:string,value:string)=>store.set(key,value),
}})
assert.equal(orders.length,96)
assert.equal(new Set(palettes.map(p=>p[0].id)).size,18)
for(const palette of palettes) assert.equal(new Set(palette).size,3)
for (const field of ['title','description','wish'] as const) {
  assert.equal(new Set(orders.map(o=>o[field])).size,96)
}
assert.equal(new Set(orders.map(o=>o.pattern.id)).size,96)
assert.equal(ledger().unlocked.length,8)
const locked = orders.find(o=>!o.starter)!
unlock(locked)
assert.equal(ledger().unlocked.length,8)
for(const order of orders){
  const {pattern,profile,shape,band,glaze} = order
  assert.ok(existsSync('public'+pattern.thumb) && existsSync('public'+pattern.image))
  assert.ok(sample(order).includes(pattern.thumb))
  const decoration = { patternId:pattern.id, patternName:pattern.name, patternOrigin:pattern.dynasty,
    patternColor:'', opacity:0.7, baseId:glaze.id }
  const bands = Object.fromEntries(order.layers.map(layer=>[layer.band.id,{
    ...decoration,patternId:layer.pattern.id,baseId:layer.glaze.id
  }]))
  const piece:PotterySession = { version:1, profile, shape:shape.id, color:'clay1', bands }
  assert.equal(order.layers.length,order.starter?2:3)
  assert.equal(new Set(order.layers.map(l=>l.pattern.id)).size,order.layers.length)
  assert.ok(order.layers.slice(1).every(l=>ledger().unlocked.includes(l.pattern.id)))
  assert.equal(evaluate(order,{...piece,bands:{[band.id]:decoration}}).accepted,false)
  assert.ok(evaluate(order,{...piece,bands:{...bands,[band.id]:{...decoration,baseId:'raw'}}}).score<100)
  assert.equal(evaluate(order,piece).score,100)
  assert.equal(profile.length,17)
  assert.ok(profile.every((r,i)=>r>=Math.min(.3,shape.profile[i]) && r<=2.8))
  const untouched = evaluate(order,{...piece,profile:shape.profile})
  assert.ok(untouched.similarity < 60 && !untouched.accepted,pattern.id)
  assert.ok(evaluate(order,{...piece,profile:profile.map((r,i)=>r*.9+shape.profile[i]*.1)}).similarity>=90)
  assert.equal(evaluate(order,{...piece,bands:{rim:decoration}}).accepted,false)
  assert.equal(evaluate(order,{...piece,bands:{}}).coins,0)
  assert.equal(evaluate(order,{...piece,profile:profile.map(()=>0.3)}).accepted,false)
  if(order.starter) deliver(order,piece)
}
const before = ledger().coins
unlock(locked)
unlock(locked)
assert.equal(ledger().coins,before-locked.price)
assert.equal(ledger().unlocked.length,9)
console.log('96 orders passed: assets, stories, sample images, scoring, rewards and unlocks')
