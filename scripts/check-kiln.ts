import { fired } from '../src/shared/fired'
import assert from 'node:assert/strict'
import { Vector2 } from 'three'
import { glazeColors, outcome, recipes, rarityTable } from '../src/data/kiln-data'
import { notes } from '../src/data/glaze-notes'
import { shapePresets } from '../src/data/shape-presets'
import { bandGeometry,vesselGeometry } from '../src/shared/vessel'

import { GLAZE_BASES } from '../src/data/glaze-bases'
import { studioPairs } from '../src/data/studio-pairs'

assert.equal(Object.keys(glazeColors).length,60)
for(const pair of studioPairs){
  const base=GLAZE_BASES.find(g=>g.id===pair.id)
  const recipe=recipes.find(r=>r.oxidation.includes(pair.name))
  assert.equal(base?.name,pair.name)
  assert.ok(recipe)
  assert.equal(outcome({glaze:recipe.name,atmosphere:'oxidation',cooling:'natural'}).variant,pair.variant)
}
const reachable=new Set<string>()
for(const recipe of recipes) for(const atmosphere of ['oxidation','reduction'] as const) {
  for(const cooling of ['natural','slow'] as const){
    const result=outcome({glaze:recipe.name,atmosphere,cooling})
    reachable.add(result.name)
    reachable.add(result.variant)
    if(result.rare) reachable.add('曜变天目')
  }
}
assert.deepEqual(reachable,new Set(Object.keys(glazeColors)))
assert.deepEqual(reachable,new Set(Object.keys(notes)))
assert.deepEqual(rarityTable.map(r=>r.rarity),['B','A','S','SR','SSR'])
assert.equal(rarityTable.at(-1)?.cumProb,1)
for(const [i,r] of rarityTable.entries()) assert.ok(r.cumProb>(rarityTable[i-1]?.cumProb??0))
for(const preset of Object.values(shapePresets)){
  const geometry=vesselGeometry(preset.profile.map((r,i)=>new Vector2(r*.7,preset.height*i*.7/16)))
  const pos=geometry.getAttribute('position')
  const end=pos.count-1
  assert.equal(pos.getZ(0),0)
  assert.equal(pos.getZ(end),0)
  assert.ok(pos.getY(end)>pos.getY(0))
  assert.ok(geometry.getAttribute('normal').array.every(Number.isFinite))
  const uv=geometry.getAttribute('uv')
  const stride=geometry.parameters.points.length
  for(let j=stride-1;j<uv.count;j+=stride){
    assert.equal(uv.getX(j),.5)
    assert.equal(uv.getY(j),.5)
  }
  const base=bandGeometry(geometry,14,16,'base',true)
  const pattern=bandGeometry(geometry,14,16,'pattern',true)
  base.computeBoundingBox()
  pattern.computeBoundingBox()
  assert.ok(base.boundingBox!.max.y>pattern.boundingBox!.max.y)
  assert.ok(base.parameters.points.at(-1)!.y<pattern.parameters.points.at(-1)!.y)
  base.dispose()
  pattern.dispose()
  geometry.dispose()
}
console.log(reachable.size,'glazes, five grades and all vessel floors passed')


const copper={glaze:'铜釉',atmosphere:'reduction',cooling:'natural'} as const
assert.equal(outcome({...copper,kiln:'electric'}).name,'绿釉')
assert.equal(outcome({...copper,kiln:'wood'}).name,'铜红釉')
function sample(kiln:'gas'|'wood'|'electric',hold:'short'|'long',waist=.6){
  const body=vesselGeometry([.3,.6,.8,waist,.7,.5].map((r,i)=>new Vector2(r,i*.2)))
  const material=fired({glazeName:'铜红釉',glazeColor:0xb83030,kiln,hold},body)
  const texture=material.map?.image.data
  assert.ok(texture instanceof Uint8Array)
  const pixels=texture.slice()
  material.map?.dispose()
  material.bumpMap?.dispose()
  material.dispose()
  body.dispose()
  return pixels
}
const wood=sample('wood','long')
assert.deepEqual(wood,sample('wood','long'))
assert.notDeepEqual(wood,sample('wood','short'))
assert.notDeepEqual(wood,sample('gas','long'))
assert.notDeepEqual(wood,sample('electric','long'))
assert.notDeepEqual(wood,sample('wood','long',.35))
console.log('Kiln, hold, profile and reproducibility passed')
