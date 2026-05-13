// @ts-nocheck
// 34 省份元数据 · v2.2
// 人口数据是真实近似（用于种子加权），emoji 是视觉占位

export interface Province {
  code: string        // 2-3 字母短码，作为 leaderboard ZSET 的 member
  name: string        // 中文短名
  fullName: string    // 全称
  emoji: string
  population: number  // 人口（万）— 用于种子加权
  region: 'east' | 'south' | 'central' | 'north' | 'northeast' | 'northwest' | 'southwest'
}

export const PROVINCES: Province[] = [
  // 华东
  { code: 'sh', name: '上海', fullName: '上海市', emoji: '🌃', population: 2487, region: 'east' },
  { code: 'js', name: '江苏', fullName: '江苏省', emoji: '🌸', population: 8505, region: 'east' },
  { code: 'zj', name: '浙江', fullName: '浙江省', emoji: '🍵', population: 6540, region: 'east' },
  { code: 'ah', name: '安徽', fullName: '安徽省', emoji: '⛰️', population: 6113, region: 'east' },
  { code: 'fj', name: '福建', fullName: '福建省', emoji: '🌺', population: 4187, region: 'east' },
  { code: 'jx', name: '江西', fullName: '江西省', emoji: '🏞️', population: 4518, region: 'east' },
  { code: 'sd', name: '山东', fullName: '山东省', emoji: '🌅', population: 10153, region: 'east' },
  { code: 'tw', name: '台湾', fullName: '台湾省', emoji: '🌊', population: 2360, region: 'east' },

  // 华北
  { code: 'bj', name: '北京', fullName: '北京市', emoji: '🏛️', population: 2189, region: 'north' },
  { code: 'tj', name: '天津', fullName: '天津市', emoji: '🍤', population: 1387, region: 'north' },
  { code: 'he', name: '河北', fullName: '河北省', emoji: '🌾', population: 7448, region: 'north' },
  { code: 'sx', name: '山西', fullName: '山西省', emoji: '🏔️', population: 3492, region: 'north' },
  { code: 'nm', name: '内蒙古', fullName: '内蒙古自治区', emoji: '🐎', population: 2405, region: 'north' },

  // 华中
  { code: 'hn', name: '河南', fullName: '河南省', emoji: '🌻', population: 9883, region: 'central' },
  { code: 'hb', name: '湖北', fullName: '湖北省', emoji: '🦀', population: 5775, region: 'central' },
  { code: 'hu', name: '湖南', fullName: '湖南省', emoji: '🌶️', population: 6602, region: 'central' },

  // 华南
  { code: 'gd', name: '广东', fullName: '广东省', emoji: '🥟', population: 12601, region: 'south' },
  { code: 'gx', name: '广西', fullName: '广西壮族自治区', emoji: '🍌', population: 5012, region: 'south' },
  { code: 'hi', name: '海南', fullName: '海南省', emoji: '🏝️', population: 1008, region: 'south' },
  { code: 'hk', name: '香港', fullName: '香港特别行政区', emoji: '🌆', population: 741, region: 'south' },
  { code: 'mo', name: '澳门', fullName: '澳门特别行政区', emoji: '🎰', population: 68, region: 'south' },

  // 东北
  { code: 'ln', name: '辽宁', fullName: '辽宁省', emoji: '🌲', population: 4259, region: 'northeast' },
  { code: 'jl', name: '吉林', fullName: '吉林省', emoji: '❄️', population: 2407, region: 'northeast' },
  { code: 'hl', name: '黑龙江', fullName: '黑龙江省', emoji: '🐅', population: 3185, region: 'northeast' },

  // 西北
  { code: 'sn', name: '陕西', fullName: '陕西省', emoji: '🏺', population: 3954, region: 'northwest' },
  { code: 'gs', name: '甘肃', fullName: '甘肃省', emoji: '🐪', population: 2502, region: 'northwest' },
  { code: 'qh', name: '青海', fullName: '青海省', emoji: '🏔️', population: 593, region: 'northwest' },
  { code: 'nx', name: '宁夏', fullName: '宁夏回族自治区', emoji: '🕌', population: 720, region: 'northwest' },
  { code: 'xj', name: '新疆', fullName: '新疆维吾尔自治区', emoji: '🍇', population: 2585, region: 'northwest' },

  // 西南
  { code: 'cq', name: '重庆', fullName: '重庆市', emoji: '🌶️', population: 3205, region: 'southwest' },
  { code: 'sc', name: '四川', fullName: '四川省', emoji: '🐼', population: 8367, region: 'southwest' },
  { code: 'gz', name: '贵州', fullName: '贵州省', emoji: '🍶', population: 3856, region: 'southwest' },
  { code: 'yn', name: '云南', fullName: '云南省', emoji: '🌺', population: 4721, region: 'southwest' },
  { code: 'xz', name: '西藏', fullName: '西藏自治区', emoji: '🛕', population: 365, region: 'southwest' },
]

export function getProvince(code: string): Province | null {
  return PROVINCES.find(p => p.code === code) || null
}
