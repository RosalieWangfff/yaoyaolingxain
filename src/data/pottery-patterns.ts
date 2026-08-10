// ABOUTME: 拉坯页面右上角"上釉"小预览的纹样库（8 个）
// ABOUTME: 上釉页面用的是 ./glaze-patterns.ts 里的完整 12 套数据

export const patternConfigs = {
  classic1: { name: '缠枝莲纹', desc: '金代磁州窑白地黑花缠枝莲纹', origin: '淄博馆藏·金代磁州窑', color: 0x2A2A2A },
  classic2: { name: '青花龙纹', desc: '明代青花龙纹盘口瓶', origin: '景德镇御窑厂', color: 0x1A3A5C },
  classic3: { name: '牡丹纹', desc: '唐代鎏金牡丹纹银杯', origin: '何家村窖藏', color: 0x8B4513 },
  classic4: { name: '云纹', desc: '清代五彩祥云纹', origin: '故宫博物院', color: 0x4A6FA5 },
  classic5: { name: '山水纹', desc: '宋代青瓷山水纹碗', origin: '龙泉窑', color: 0x3D5A4C },
  classic6: { name: '鱼纹', desc: '元代青花鱼藻纹大罐', origin: '景德镇陶瓷馆', color: 0x1E4D6B },
  modern1: { name: '现代几何', desc: '简约几何图案', origin: '原创设计', color: 0x4A4A4A },
  modern2: { name: '抽象线条', desc: '当代艺术风格', origin: '原创设计', color: 0x6B5B4F }
}

export type PatternKey = keyof typeof patternConfigs
