import { localStore } from './shared/storage'
import { exhibition } from './shared/booth'
import { stories } from './data/commissions'
import { PATTERNS } from './data/glaze-patterns'
import { bandConfigs } from './data/band-configs'
import { GLAZE_BASES } from './data/glaze-bases'
import { shapePresets } from './data/shape-presets'
import type { PotterySession } from './shared/session-store'

export function strokeWeight(distance:number, radius:number) {
  return Math.abs(distance)>radius*1.5 ? 0 : Math.exp(-(distance**2)/(radius*.7)**2)
}

const starters = ['P079','P054','P018','P001','P034','P047','P068','P026']
// Preserve the original first five palettes for orders already in progress.
export const palettes = [
  ['white','qingbai','tianlan'], ['qingbai','celadon','white'],
  ['mibai','white','tiehong'], ['tianlan','white','qingbai'], ['celadon','mibai','white'],
  ['douqing','moon','meizi'], ['meizi','douqing','mibai'], ['moon','tianlan','peacock'],
  ['peach','mibai','tiehong'], ['honey','mibai','lvyou'], ['peacock','moon','white'],
  ['tiehong','mibai','honey'], ['youhong','white','peach'], ['junzi','moon','qingbai'],
  ['jianghei','honey','mibai'], ['tuhuang','lvyou','white'], ['lvyou','douqing','mibai'],
  ['sujian','mibai','tuhuang'],
].map(ids=>ids.map(id=>{
  const glaze=GLAZE_BASES.find(base=>base.id===id)
  if (!glaze) throw new Error('Unknown glaze '+id)
  return glaze
}))
function paletteFor(id:string) {
  if(exhibition) return 13
  const key='yyx_palette_'+id
  const cached=localStore.getItem(key)
  if (cached!==null && palettes[Number(cached)]) return Number(cached)
  const pick=Math.floor(Math.random()*palettes.length)
  localStore.setItem(key,String(pick))
  return pick
}

export const orders = PATTERNS.map(pattern => {
  const [title, description, wish] = stories[pattern.id]
  const n = Number(pattern.id.slice(1))
  const shape = shapePresets[[14,18,20,28,52,61,65,80].includes(n) ? 'teapot' : ['cup','bottle','sculpture','bowl'][n % 4]]
  const starter = starters.includes(pattern.id)
  const band = bandConfigs[3]
  // Save a palette between pages, then rotate to another one on the next commission.
  const seed = typeof window === 'undefined' || location.pathname.endsWith('/review.html') ? n%palettes.length : paletteFor(pattern.id)
  const colors = palettes[seed]
  const glaze = colors[0]
  const cloud = /龙|凤|云|鸟|雀|雁/.test(pattern.name)
  const flower = /花|莲|菊|牡丹|草|枝/.test(pattern.name)
  const ids = cloud ? ['P054','P034','P018'] : flower ? ['P034','P054','P068'] : ['P034','P018','P054']
  if (n%3===0) ids.unshift('P079')
  if (n%5===0) ids.unshift('P068')
  const borders = [...new Set(ids)].filter(id=>id!==pattern.id).map(id=>PATTERNS.find(p=>p.id===id)!)
  const flared = shape.id==='bowl' || shape.id==='cup'
  const layers = [
    {pattern,band,glaze},
    {pattern:borders[0],band:bandConfigs[flared ? 0 : shape.id==='sculpture' ? 1 : 2],glaze:colors[1]},
  ]
  if (!starter) layers.push({pattern:borders[1],band:bandConfigs[4],glaze:colors[2]})
  // Model each request with the same falloff as a range-3 stroke on the wheel.
  const center = 4 + n % 4
  const delta = (Math.floor(n/4)%2 ? -1 : 1) * (starter ? 0.33 : 0.37)
  const second = shape.id==='bottle' || shape.hasExtras ? 10 : 13
  const profile = shape.profile.map((r,i) => Math.max(Math.min(.3,r),r + delta * strokeWeight(i-center,3)
    - (starter ? 0 : Math.sign(delta)*0.22*strokeWeight(i-second,3))))
  return { pattern, title, description, wish, shape, band, glaze, layers, seed, profile, starter,
    price: starter ? 0 : 100, reward: starter ? 125 : 210 }
})
export type Order = typeof orders[number]

export const boothPassScore = 70
export function evaluate(order: Order, piece: PotterySession, booth = exhibition) {
  const checks = order.layers.map(({band,pattern,glaze})=>{
    const applied=piece.bands?.[band.id]
    return {band,pattern,glaze, motif:applied?.patternId===pattern.id && applied.opacity>=.35,
      color:applied?.baseId===glaze.id}
  })
  const errors = order.profile.map((r,i) => {
    const dy = (piece.heightOffsets?.[i] ?? 0) + ((shapePresets[piece.shape]?.height ?? 0) - order.shape.height)*i/16
    const dr = r - (piece.profile[i] ?? 0)
    return {dy,dr,distance:Math.hypot(dr,dy),i}
  })
  const rms = Math.sqrt(errors.reduce((sum,e)=>sum+e.distance**2,0)/errors.length)
  const worst = errors.reduce((a,b)=>a.distance>b.distance?a:b)
  const similarity = Math.max(0, Math.round(100 - rms*345))
  const region = bandConfigs.find(b=>worst.i>=b.pointStart)?.name ?? '腹部'
  const action = Math.abs(worst.dy)>Math.abs(worst.dr) ? (worst.dy>0?'按压':'提口') : (worst.dr>0?'捏塑外扩':'捏塑内收')
  const shapeHint = piece.shape !== order.shape.id ? '换成'+order.shape.name+'坯' :
    similarity>=95 ? '器型已很接近' : region+' · '+action
  const decoration = checks.reduce((sum,c)=>sum+(c.motif?30:0)+(c.color?15:0),0)/checks.length
  const score = Math.round(similarity*.55 + decoration)
  const tips = [
    similarity < 95 ? shapeHint : '',
    ...checks.map(c=>!c.motif ? c.band.name+'需'+c.pattern.name+'（透明度至少 35%）' :
      !c.color ? c.band.name+'需'+c.glaze.name : ''),
  ].filter(Boolean)
  // A customer cares about the main motif. Placement and extra layers affect the reward.
  const hasTheme = Object.values(piece.bands ?? {}).some(b=>b?.patternId===order.pattern.id && b.opacity>0)
  const accepted = booth ? score >= boothPassScore : piece.shape===order.shape.id && hasTheme && similarity>0
  return { checks, hasTheme, similarity, shapeHint, action, adjustIndex:worst.i, score, tips, accepted, coins: accepted ? Math.round(order.reward * score / 100) : 0 }
}

interface Ledger { coins:number; unlocked:string[]; best:Record<string,number> }
const key = 'yyx_ledger_v1'
export function ledger():Ledger {
  const raw = exhibition?null:localStore.getItem(key)
  if(raw) {
    try {
      const book:Ledger=JSON.parse(raw)
      if(Number.isFinite(book.coins) && Array.isArray(book.unlocked) && book.best && typeof book.best==='object') return book
    } catch { /* Invalid or incomplete save. */ }
  }
  return { coins:0, unlocked:[...starters], best:{} }
}
export function unlock(order:Order) {
  const book = ledger()
  if (book.coins < order.price || book.unlocked.includes(order.pattern.id)) return
  book.coins -= order.price
  book.unlocked.push(order.pattern.id)
  localStore.setItem(key,JSON.stringify(book))
}
export function deliver(order:Order, piece:PotterySession) {
  const book = ledger()
  const id = order.pattern.id
  const result = evaluate(order,piece)
  if (!result.accepted || !book.unlocked.includes(id)) return
  if (typeof window!=='undefined') {
    if (paletteFor(id)!==order.seed) return false
    localStore.setItem('yyx_palette_'+id,String((order.seed+1+Math.floor(Math.random()*(palettes.length-1)))%palettes.length))
  }
  book.coins += result.coins
  book.best[id] = Math.max(book.best[id] ?? 0,result.score)
  localStore.setItem(key,JSON.stringify(book))
  return true
}

export function specs(order:Order) {
  return order.layers.map(({band,pattern,glaze})=>
    '<span>'+band.name+' · '+pattern.name+' · '+glaze.name+'</span>').join('')
}

export function sample(order:Order, prefix = 'brief') {
  const {profile,shape,band,glaze,pattern} = order
  const scale = Math.min(91/Math.max(...profile),138/shape.height)
  const displayHeight = shape.height*scale
  const y = (i:number) => 93 + (8-i)*displayHeight/16
  const side = profile.map((r,i)=>[r*scale,y(i)])
  const outline = [...side,...side.map(([x,h])=>[-x,h]).reverse()].map(p=>p.join(',')).join(' ')
  const bands = order.layers.map(layer=>{
    const top = y(layer.band.pointEnd)
    const height = y(layer.band.pointStart)-top
    const tile=Math.max(8,height*2)
    const half=Math.ceil(108/tile)
    const color = '#'+Number(layer.glaze.color).toString(16).padStart(6,'0')
    return `<rect x="-108" y="${top}" width="216" height="${height}" fill="${color}"/>
      ${Array.from({length:half*2+1},(_,i)=>`<image href="${layer.pattern.thumb}" x="${(i-half-.5)*tile}" y="${top}" width="${tile}" height="${height}" preserveAspectRatio="none" opacity=".94"/>`).join('')}`
  }).join('')
  const id = prefix+pattern.id
  return `<div class="turntable"><div class="model-tools"><span>拖动旋转</span><button type="button">复位</button></div><svg viewBox="-108 0 216 186" role="img" aria-label="${shape.name}，${band.name}${pattern.name}，${glaze.name}">
    <defs><clipPath id="v${id}"><polygon points="${outline}"/></clipPath>
    <linearGradient id="g${id}"><stop stop-color="#32200d" stop-opacity=".56"/><stop offset=".29" stop-color="white" stop-opacity=".38"/><stop offset=".54" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#38271d" stop-opacity=".5"/></linearGradient></defs>
    <ellipse cy="${y(0)+4}" rx="${side[0][0]*1.15}" ry="5" fill="#674620" opacity=".2"/>
    <g clip-path="url(#v${id})"><rect x="-108" width="216" height="186" fill="#c79269"/>
    ${bands}
    <rect x="-108" width="216" height="186" fill="url(#g${id})"/></g>
    <ellipse cy="${y(16)}" rx="${side[16][0]}" ry="5" fill="#8c7359" stroke="#f6ebd5" stroke-width="2"/>
  </svg></div>`
}
