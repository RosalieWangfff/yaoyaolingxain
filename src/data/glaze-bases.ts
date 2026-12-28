import { studioPairs } from './studio-pairs'
/** 底图釉色 —— 陶瓷本体全局底色 */

export interface GlazeBase {
  id: string
  name: string
  color: string | number
  desc?: string
}

/** 底釉与素胎 */
export const GLAZE_BASES: GlazeBase[] = [
  { id: 'raw',     name: '素胎',   color: 0x885342, desc: '未施釉，保留陶土本色' },
  { id: 'white',   name: '白釉',   color: 0xf5f0e8, desc: '温润如玉的白瓷' },
  { id: 'qingbai', name: '青白釉', color: 0xd4e8e0, desc: '影青，宋代景德镇名釉' },
  { id: 'celadon', name: '青釉',   color: 0x8cbfa0, desc: '天青色等烟雨' },
  { id: 'mibai',   name: '米白釉', color: 0xe8dcc8, desc: '温润米黄，定窑白瓷' },
  { id: 'tiehong', name: '铁红釉', color: 0x8b3a3a, desc: '沉稳古朴的铁锈红' },
  { id: 'youhong', name: '油红釉', color: 0xc04040, desc: '鲜亮的祭红釉' },
  { id: 'tianlan', name: '天蓝釉', color: 0x6a9ec0, desc: '雨过天青的蓝' },
  { id: 'junzi',   name: '钧紫釉', color: 0x7a5090, desc: '钧窑入窑一色出窑万彩' },
  { id: 'jianghei',name: '酱黑釉', color: 0x3a2e28, desc: '黑瓷，建盏之魂' },
  { id: 'tuhuang', name: '土黄釉', color: 0xc4a050, desc: '汉代陶器经典色' },
  { id: 'lvyou',   name: '绿釉',   color: 0x5a8c5a, desc: '铅绿釉，唐三彩之一' },
  { id: 'douqing', name: '豆青釉', color: 0xacc99e },
  { id: 'meizi', name: '梅子青釉', color: 0x488a79 },
  { id: 'moon', name: '月白釉', color: 0xc0d6e4 },
  { id: 'peach', name: '桃花釉', color: 0xe3a394 },
  { id: 'honey', name: '蜜蜡黄釉', color: 0xe3bb63 },
  { id: 'peacock', name: '孔雀蓝釉', color: 0x237f91 },
  { id: 'cobalt', name: '霁蓝釉', color: 0x1a3a6c },
  { id: 'bluewhite', name: '青花釉', color: 0x43668b },
  { id: 'lang', name: '郎窑红', color: 0xa0281e },
  { id: 'lujun', name: '炉钧釉', color: 0x5c8a6a },
  { id: 'yingqing', name: '影青釉', color: 0xb8cec0 },
  { id: 'sujian',  name: '素建盏', color: 0x4a3830, desc: '建阳兔毫底色' },
  ...studioPairs,
]

export const DEFAULT_BASE_ID = 'raw'

/** 按 id 查找底图釉色 */
export function findGlazeBase(id: string | undefined): GlazeBase | undefined {
  if (!id) return undefined
  return GLAZE_BASES.find(b => b.id === id)
}
