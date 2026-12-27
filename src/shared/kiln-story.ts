import { stories } from '../data/commissions'
import { PATTERNS } from '../data/glaze-patterns'
import { bandConfigs } from '../data/band-configs'
import { notes } from '../data/glaze-notes'
import type { PotterySession } from './session-store'
import type { KilnResult } from '../data/kiln-data'

export function kilnStory(name:string, kiln:KilnResult['kiln'], session:PotterySession|null){
  const observation=kiln==='wood'?'轻转器身，看看迎火面温润的釉光。':
    kiln==='electric'?'沿着匀净的釉面，细看凹处深浅。':'侧光下转动器身，看看釉如何在折肩处汇聚。'
  const featured=bandConfigs.map(band=>({band,paint:session?.bands?.[band.id]}))
    .filter(({paint})=>paint?.patternId && paint.opacity>0)
    .sort((a,b)=>(b.band.pointEnd-b.band.pointStart)-(a.band.pointEnd-a.band.pointStart))[0]
  const motif=PATTERNS.find(p=>p.id===featured?.paint?.patternId)
  const detail=motif && stories[motif.id]
    ? featured.band.name+'的'+motif.name+'取自'+motif.dynasty+'纹样。'+stories[motif.id][1]
    : notes[name][2]
  return observation+detail
}
