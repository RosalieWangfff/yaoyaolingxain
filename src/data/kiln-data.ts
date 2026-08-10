// ABOUTME: 窑变算法所有静态数据
// ABOUTME: 输入类型 / 结果类型 / 釉色矩阵 / 稀有度概率表 / 文化彩蛋

export interface KilnInput {
  clay: 'kaolin' | 'porcelain' | 'feldspar'
  tempCurve: 'slow' | 'fast'
  atmosphere: 'oxidation' | 'reduction'
}

export interface KilnResult {
  rarity: 'N' | 'R' | 'SR' | 'SSR' | 'UR'
  glazeName: string
  glazeSubtitle: string
  glazeColor: number
  cultureText: string
  cultureOrigin: string
}

// 釉色数据库：胎土+气氛 → 基础釉色
export const glazeMatrix: Record<string, Record<string, { name: string; color: number }[]>> = {
  kaolin: {
    oxidation: [
      { name: '白瓷', color: 0xF5F0E8 },
      { name: '青白釉', color: 0xC8D8C0 },
      { name: '影青釉', color: 0xB8CEC0 },
    ],
    reduction: [
      { name: '天青釉', color: 0x7BA7BC },
      { name: '粉青釉', color: 0x9CC4B0 },
      { name: '梅子青', color: 0x5B8C6F },
    ],
  },
  porcelain: {
    oxidation: [
      { name: '甜白釉', color: 0xFAF5EE },
      { name: '黄釉', color: 0xD4A848 },
      { name: '绿釉', color: 0x6B8E5A },
    ],
    reduction: [
      { name: '青花釉', color: 0x2B5A8C },
      { name: '霁蓝釉', color: 0x1A3A6C },
      { name: '郎窑红', color: 0xA0281E },
    ],
  },
  feldspar: {
    oxidation: [
      { name: '钧窑天蓝', color: 0x4A7FA5 },
      { name: '炉钧釉', color: 0x5C8A6A },
      { name: '茶叶末釉', color: 0x6B7250 },
    ],
    reduction: [
      { name: '曜变天目', color: 0x1A1A2E },
      { name: '钧窑玫瑰紫', color: 0x8B3A62 },
      { name: '铜红釉', color: 0xB83030 },
    ],
  },
}

// 稀有度概率表（累积概率）
export const rarityTable = [
  { rarity: 'N' as const,   cumProb: 0.85 },
  { rarity: 'R' as const,   cumProb: 0.955 },
  { rarity: 'SR' as const,  cumProb: 0.99 },
  { rarity: 'SSR' as const, cumProb: 0.998 },
  { rarity: 'UR' as const,  cumProb: 1.0 },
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
  N: '常见', R: '稀有', SR: '超稀有', SSR: '传世', UR: '唯一',
}
