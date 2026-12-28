import { studioPairs } from './studio-pairs'
// ABOUTME: 窑变算法所有静态数据
// ABOUTME: 输入类型 / 结果类型 / 釉色矩阵 / 稀有度概率表 / 文化彩蛋

// Artistic presets for the game, not real kiln schedules.
export const kilns = {
  gas:{label:'气窑',flow:1,hint:'火痕沿肩腹渐变，可调气氛。'},
  electric:{label:'电窑',flow:.44,hint:'釉色匀净，本窑仅用氧化烧。'},
  wood:{label:'柴窑',flow:1.35,hint:'迎火面柔亮，釉色温润。'}
}
export type KilnKind = keyof typeof kilns

export const holds = {
  short: {flow:.52,label:'短保温',seconds:.4,baseOpacity:.95,roughness:1.32,hint:'底色更鲜明，釉光柔和。'},
  standard: {flow:1,label:'常规保温',seconds:.8,baseOpacity:.85,roughness:1,hint:'保留底色，透出少量窑变。'},
  long: {flow:1.55,label:'长保温',seconds:1.6,baseOpacity:.70,roughness:.72,hint:'窑变透得更多，釉光更亮。'},
}
export type Hold = keyof typeof holds

export interface KilnInput {
  kiln?: KilnKind
  hold?: Hold
  glaze: string
  cooling: 'slow' | 'natural'
  atmosphere: 'oxidation' | 'reduction'
}

export interface KilnResult {
  kiln?: KilnKind
  hold?: Hold
  rarity: 'B' | 'A' | 'S' | 'SR' | 'SSR'
  glazeName: string
  glazeSubtitle: string
  glazeColor: number
  cultureText: string
  cultureOrigin: string
}

// 游戏中的釉系与呈色示意。每组依次为自然冷却、缓冷。
export interface GlazeRecipe {
  name:string
  peak:number
  oxidation:[string,string]
  reduction:[string,string]
  hint:string
}
export const recipes:GlazeRecipe[]=[
  {name:'白瓷透明釉',peak:1280,oxidation:['白瓷','白瓷'],reduction:['青白釉','青白釉'],hint:'浅色胎与透明釉相映，微量铁在还原气氛下可泛青。'},
  {name:'乳白釉',peak:1280,oxidation:['甜白釉','甜白釉'],reduction:['甜白釉','甜白釉'],hint:'低铁白胎与柔润的白釉相配，追求细腻的暖白光泽。'},
  {name:'淡青釉',peak:1280,oxidation:['白瓷','白瓷'],reduction:['影青釉','影青釉'],hint:'青白釉亦称影青。这里以积釉深浅区分两种画面效果。'},
  {name:'铁青釉',peak:1280,oxidation:['黄釉','黄釉'],reduction:['天青釉','粉青釉'],hint:'铁在氧化气氛里偏黄褐，还原时更容易显青。'},
  {name:'浓青釉',peak:1280,oxidation:['黄釉','黄釉'],reduction:['梅子青','梅子青'],hint:'还原烧取深青色。釉层越厚，转折处越显浓郁。'},
  {name:'铜釉',peak:1260,oxidation:['绿釉','绿釉'],reduction:['铜红釉','铜红釉'],hint:'铜在氧化气氛下常显绿色，适当还原可发红。'},
  {name:'流动铜釉',peak:1280,oxidation:['绿釉','绿釉'],reduction:['郎窑红','郎窑红'],hint:'流动性较强的铜红釉，口沿薄而浅，近足处容易积釉。'},
  {name:'钴蓝釉',peak:1280,oxidation:['霁蓝釉','霁蓝釉'],reduction:['霁蓝釉','霁蓝釉'],hint:'钴的蓝色相对稳定，改变气氛也能保留深蓝。'},
  {name:'钴料罩透明釉',peak:1280,oxidation:['青花釉','青花釉'],reduction:['青花釉','青花釉'],hint:'借用青花的蓝白效果。真正的青花需要先用钴料绘饰。'},
  {name:'钧系乳浊釉',peak:1250,oxidation:['钧窑天蓝','钧窑天蓝'],reduction:['钧窑玫瑰紫','钧窑玫瑰紫'],hint:'蓝色乳光中可见斑驳色带。这里用紫斑表现含铜钧釉的还原呈色。'},
  {name:'仿炉钧花釉',peak:1220,oxidation:['炉钧釉','炉钧釉'],reduction:['炉钧釉','炉钧釉'],hint:'高温花釉模拟炉钧色带，传统炉钧另有低温二次烧制工艺。'},
  {name:'高铁黑釉',peak:1260,oxidation:['酱黑釉','茶叶末釉'],reduction:['酱黑釉','酱黑釉'],hint:'缓冷给晶体留出生长时间。还原烧偶有曜变风格的彩斑，仅作艺术模拟。'},
  ...studioPairs.map<GlazeRecipe>(({name})=>({
    name:'拟色 · '+name,peak:1240,oxidation:[name,name],reduction:[name,name],
    hint:'游戏拟色，选用同名底釉为主釉。'
  }))
]

export const glazeColors:Record<string,number>={
  ...Object.fromEntries(studioPairs.map(g=>[g.name,g.color])),
  霞绡釉:0xe9939d,
  丹砂釉:0xac3426,
  藕荷釉:0xb68fa7,
  鹅黄釉:0xf3df97,
  麦穗釉:0xc39542,
  赤陶霞釉:0xca7854,
  湖水釉:0x57a8b9,
  碧玉釉:0x207363,
  雨过青釉:0x7095a4,
  苔绿釉:0x526039,
  浅葱釉:0x86b9d5,
  靛青釉:0x262c61,
  丁香紫釉:0x967bb5,
  银星釉:0x363b48,
  杏仁釉:0xe6cda9,
  白瓷:0xF5F0E8,青白釉:0xC8D8C0,影青釉:0xB8CEC0,天青釉:0x7BA7BC,粉青釉:0x9CC4B0,梅子青:0x5B8C6F,
  甜白釉:0xFAF5EE,黄釉:0xD4A848,绿釉:0x6B8E5A,青花釉:0x2B5A8C,霁蓝釉:0x1A3A6C,郎窑红:0xA0281E,
  钧窑天蓝:0x4A7FA5,炉钧釉:0x5C8A6A,茶叶末釉:0x6B7250,曜变天目:0x1A1A2E,钧窑玫瑰紫:0x8B3A62,铜红釉:0xB83030,酱黑釉:0x35231c,
  月白釉:0xb1c9db,象牙白釉:0xf1d9b3,豆青釉:0xa6c57b,蜜蜡黄釉:0xe1a236,孔雀绿釉:0x138980,桃花釉:0xd87881,
  霁青釉:0x203d93,葡萄紫釉:0x644183,兔毫釉:0x382620,油滴釉:0x211b20,海棠红釉:0xbe405b,
}
// Variations stay within the selected family. Grade never enters commission scoring.
const variations:Record<string,string>={
  ...Object.fromEntries(studioPairs.map(g=>[g.name,g.variant])),
  白瓷:'象牙白釉',甜白釉:'象牙白釉',青白釉:'月白釉',影青釉:'月白釉',
  天青釉:'月白釉',粉青釉:'豆青釉',梅子青:'豆青釉',黄釉:'蜜蜡黄釉',
  绿釉:'孔雀绿釉',铜红釉:'桃花釉',郎窑红:'海棠红釉',霁蓝釉:'霁青釉',青花釉:'霁青釉',
  钧窑天蓝:'月白釉',钧窑玫瑰紫:'葡萄紫釉',炉钧釉:'孔雀绿釉',酱黑釉:'兔毫釉',茶叶末釉:'油滴釉'
}
export function outcome(input:KilnInput){
  const recipe=recipes.find(r=>r.name===input.glaze) ?? recipes[0]
  const atmosphere=input.kiln==='electric'?'oxidation':input.atmosphere
  const name=recipe[atmosphere][input.cooling==='slow'?1:0]
  const rare=name==='酱黑釉' && atmosphere==='reduction'
  const label=[kilns[input.kiln ?? 'gas'].label,recipe.name,atmosphere==='oxidation'?'氧化烧':'还原烧',input.cooling==='slow'?'缓冷':'自然冷却',holds[input.hold ?? 'standard'].label].join(' · ')
  return {name,rare,recipe,label,variant:variations[name]}
}

// 收藏评级累积概率
export const rarityTable = [
  { rarity: 'B' as const,cumProb:.42 },
  { rarity: 'A' as const,cumProb:.74 },
  { rarity: 'S' as const,cumProb:.91 },
  { rarity: 'SR' as const,cumProb:.98 },
  { rarity: 'SSR' as const,cumProb:1 },
]

// 文化彩蛋文案（按稀有度分级；目标：每级扩到 10+ 条，总数 ≥ 50）
export const cultureEggs: Record<string, Array<{ text: string; origin: string }>> = {
  N: [
    { text: '温润如玉，素心无华。每一件素瓷都承载着匠人的温度与耐心，安静地等待千年后的目光。', origin: '淄博陶瓷琉璃博物馆·2021.056' },
    { text: '大道至简，大巧若拙。朴素的釉色之下，是陶人对火与土最本真的理解。', origin: '淄博陶瓷琉璃博物馆·2019.142' },
    { text: '素胚勾勒，浅淡出尘。此釉色浑然天成，恰如山间初雪覆盖老窑。', origin: '淄博陶瓷琉璃博物馆·2020.088' },
  ],
  R: [
    { text: '青瓷如水，映照千年。此釉色源于宋代龙泉窑绝技，釉层肥厚如脂，光泽内敛含蓄。', origin: '淄博陶瓷琉璃博物馆·2018.234' },
    { text: '冰裂之声，犹在耳畔。开片之美非瑕疵，而是瓷与釉在冷却中对话的痕迹。', origin: '淄博陶瓷琉璃博物馆·2022.017' },
  ],
  SR: [
    { text: '雨过天青云破处，这般颜色做将来。此釉色取法汝窑天青，烧成条件极其苛刻，需在还原气氛中精确控温。', origin: '淄博陶瓷琉璃博物馆·2017.089' },
    { text: '窑变入窑一色，出窑万彩。钧窑之妙在于不可预知——同一配方，千窑千面。', origin: '淄博陶瓷琉璃博物馆·2023.003' },
  ],
  SSR: [
    { text: '曜变天目｜南宋建窑绝技，釉面浮现曜斑如星空，存世不足5件。本件器型参考：日本静嘉堂文库藏品。窑火千度，方得一瞬星河。', origin: '日本静嘉堂文库·南宋建窑曜变天目茶碗' },
    { text: '郎窑红｜康熙朝督陶官郎廷极亲制，"脱口垂足郎不流"。铜红釉在1280°C还原气氛中一次烧成，成品率不足3%。', origin: '故宫博物院·康熙郎窑红釉穿带直口瓶' },
  ],
  UR: [
    { text: '千窑一梦，此生唯一。据《陶雅》记载，此等釉色百年难遇，须得天时地利人和——特定节气、窑位、柴种缺一不可。今以数字之力复现此绝色，亦为传承之新径。', origin: '淄博陶瓷琉璃博物馆·特藏编号 UR-001' },
  ],
}

export const rarityLabels: Record<string, string> = {
  B:'素品', A:'佳品', S:'珍品', N: '常见', R: '稀有', SR: '超稀有', SSR: '传世', UR: '唯一',
}
