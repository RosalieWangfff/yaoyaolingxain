// ABOUTME: 12 种陶土颜色配置
// ABOUTME: color 是 Three.js hex (0xRRGGBB)，name 是中文显示名

export const colorConfigs = {
  clay1: { color: 0x885342, name: '陶艺粘土' },
  clay2: { color: 0x965A3E, name: '混合辣味' },
  clay3: { color: 0x81613C, name: '椰子色' },
  clay4: { color: 0x86483C, name: '郊狼棕' },
  clay5: { color: 0x8C472F, name: '铁石色' },
  clay6: { color: 0x9E5B40, name: '骡鹿色' },
  clay7: { color: 0x954535, name: '乌贼皮' },
  clay8: { color: 0x826644, name: '栗色' },
  clay9: { color: 0x8B5F4D, name: '生棕褐' },
  clay10: { color: 0x944747, name: '赤褐色' },
  clay11: { color: 0x8D3F3F, name: '铜锈色' },
  clay12: { color: 0x8B5F4D, name: '托斯卡' }
}

export type ColorKey = keyof typeof colorConfigs
