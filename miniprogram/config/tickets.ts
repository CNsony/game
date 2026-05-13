// @ts-nocheck
// 票型配置 · v2.1
// 每张票完整描述了价格、玩法、奖池、近失率
// 改这里 = 改游戏内每张刮卡的体感

const DEFAULT_TRIPLE_SYMBOLS = ['💎', '🌟', '🔔', '🍀', '🎯', '💰']
const LEGEND_SYMBOLS_L1 = ['🐉', '🦄', '👑', '🔮', '⚔️', '🏆']
const LEGEND_SYMBOLS_L2 = ['💠', '⚜️', '🪙', '👑', '💍', '🎭']

export const TICKETS = {

  // ========================================
  //   L1 · 村口小卖铺  (5-50, RTP 60-70%)
  // ========================================

  l1_5: {
    id: 'l1_5',
    levelId: 'village',
    name: '一元乐',
    baseType: 'triple',
    price: 5,
    maxPrize: 50,
    rtp: 0.60,
    symbols: DEFAULT_TRIPLE_SYMBOLS,
    prizeTable: [
      { prize: 50, probability: 0.005, symbol: '💎' },
      { prize: 20, probability: 0.020, symbol: '🌟' },
      { prize: 10, probability: 0.050, symbol: '🔔' },
      { prize: 5,  probability: 0.150, symbol: '🍀' },
      { prize: 2,  probability: 0.200, symbol: '🎯' },
    ],
    nearMissRate: 0.30,
    themeAccent: '#7B5A3E',
    themeIcon: '🪙',
  },

  l1_10: {
    id: 'l1_10',
    levelId: 'village',
    name: '双数喜',
    baseType: 'pair',
    price: 10,
    maxPrize: 200,
    rtp: 0.65,
    numberRange: [1, 20],
    pairCount: 5,
    prizeTable: [
      { prize: 200, probability: 0.005, matchCount: 3 },
      { prize: 80,  probability: 0.030, matchCount: 2 },
      { prize: 20,  probability: 0.180, matchCount: 1 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#7B5A3E',
    themeIcon: '🎲',
  },

  l1_20: {
    id: 'l1_20',
    levelId: 'village',
    name: '三倍翻',
    baseType: 'multiplier',
    price: 20,
    maxPrize: 500,
    rtp: 0.65,
    basePrizes: [
      { value: 5, weight: 50 },
      { value: 10, weight: 35 },
      { value: 20, weight: 15 },
    ],
    multipliers: [
      { value: 1, weight: 40 },
      { value: 2, weight: 30 },
      { value: 3, weight: 20 },
      { value: 5, weight: 10 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#7B5A3E',
    themeIcon: '⚡',
  },

  l1_50: {
    id: 'l1_50',
    levelId: 'village',
    name: '大奖鸡',
    baseType: 'triple',
    price: 50,
    maxPrize: 1000,
    rtp: 0.70,
    symbols: DEFAULT_TRIPLE_SYMBOLS,
    prizeTable: [
      { prize: 1000, probability: 0.003, symbol: '💎' },
      { prize: 400,  probability: 0.012, symbol: '🌟' },
      { prize: 150,  probability: 0.050, symbol: '🔔' },
      { prize: 80,   probability: 0.080, symbol: '🍀' },
      { prize: 40,   probability: 0.120, symbol: '🎯' },
      { prize: 20,   probability: 0.150, symbol: '💰' },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FFD06B',
    themeIcon: '🐔',
  },

  l1_leg_100: {
    id: 'l1_leg_100',
    levelId: 'village',
    name: '锦鲤附身',
    baseType: 'legendary',
    price: 100,
    maxPrize: 5000,
    rtp: 0.55,
    symbols: LEGEND_SYMBOLS_L1,
    prizeTable: [
      { prize: 5000, probability: 0.001 },
      { prize: 1000, probability: 0.005 },
      { prize: 300,  probability: 0.020 },
      { prize: 150,  probability: 0.050 },
      { prize: 50,   probability: 0.120 },
    ],
    nearMissRate: 0.50,
    dailyLimit: 1,
    themeAccent: '#FFD700',
    themeIcon: '🐠',
  },


  // ========================================
  //   L2 · 街角彩票店  (100-1000, RTP 68-78%)
  // ========================================

  l2_100: {
    id: 'l2_100',
    levelId: 'city',
    name: '街边小爆',
    baseType: 'triple',
    price: 100,
    maxPrize: 2000,
    rtp: 0.68,
    symbols: DEFAULT_TRIPLE_SYMBOLS,
    prizeTable: [
      { prize: 2000, probability: 0.003, symbol: '💎' },
      { prize: 800,  probability: 0.012, symbol: '🌟' },
      { prize: 300,  probability: 0.040, symbol: '🔔' },
      { prize: 150,  probability: 0.080, symbol: '🍀' },
      { prize: 80,   probability: 0.120, symbol: '🎯' },
      { prize: 40,   probability: 0.150, symbol: '💰' },
    ],
    nearMissRate: 0.30,
    themeAccent: '#00D9FF',
    themeIcon: '🎰',
  },

  l2_200: {
    id: 'l2_200',
    levelId: 'city',
    name: '配对赢家',
    baseType: 'pair',
    price: 200,
    maxPrize: 5000,
    rtp: 0.72,
    numberRange: [1, 30],
    pairCount: 5,
    prizeTable: [
      { prize: 5000, probability: 0.005, matchCount: 3 },
      { prize: 1500, probability: 0.030, matchCount: 2 },
      { prize: 400,  probability: 0.180, matchCount: 1 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#6A4D9C',
    themeIcon: '🃏',
  },

  l2_500: {
    id: 'l2_500',
    levelId: 'city',
    name: '五倍狂飙',
    baseType: 'multiplier',
    price: 500,
    maxPrize: 20000,
    rtp: 0.74,
    basePrizes: [
      { value: 100, weight: 50 },
      { value: 250, weight: 35 },
      { value: 500, weight: 15 },
    ],
    multipliers: [
      { value: 1, weight: 40 },
      { value: 2, weight: 30 },
      { value: 3, weight: 20 },
      { value: 5, weight: 10 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FF00CC',
    themeIcon: '⚡',
  },

  l2_1000: {
    id: 'l2_1000',
    levelId: 'city',
    name: '城市之巅',
    baseType: 'triple',
    price: 1000,
    maxPrize: 50000,
    rtp: 0.78,
    symbols: DEFAULT_TRIPLE_SYMBOLS,
    prizeTable: [
      { prize: 50000, probability: 0.002, symbol: '💎' },
      { prize: 15000, probability: 0.010, symbol: '🌟' },
      { prize: 5000,  probability: 0.030, symbol: '🔔' },
      { prize: 2000,  probability: 0.080, symbol: '🍀' },
      { prize: 1000,  probability: 0.150, symbol: '🎯' },
      { prize: 500,   probability: 0.200, symbol: '💰' },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FFD700',
    themeIcon: '🌆',
  },

  l2_leg_2000: {
    id: 'l2_leg_2000',
    levelId: 'city',
    name: '都市传说',
    baseType: 'legendary',
    price: 2000,
    maxPrize: 200000,
    rtp: 0.60,
    symbols: LEGEND_SYMBOLS_L2,
    prizeTable: [
      { prize: 200000, probability: 0.001 },
      { prize: 50000,  probability: 0.005 },
      { prize: 10000,  probability: 0.020 },
      { prize: 3000,   probability: 0.050 },
      { prize: 1000,   probability: 0.120 },
    ],
    nearMissRate: 0.50,
    dailyLimit: 1,
    themeAccent: '#FFD700',
    themeIcon: '🎭',
  },

  // ========================================
  //   L3 · 都会贵宾厅 (v2.1.1 上线)
  // ========================================

  l3_2000: {
    id: 'l3_2000',
    levelId: 'metro',
    name: '黄金时刻',
    baseType: 'triple',
    price: 2000,
    maxPrize: 100000,
    rtp: 0.76,
    symbols: DEFAULT_TRIPLE_SYMBOLS,
    prizeTable: [
      { prize: 100000, probability: 0.002, symbol: '💎' },
      { prize: 30000,  probability: 0.010, symbol: '🌟' },
      { prize: 10000,  probability: 0.030, symbol: '🔔' },
      { prize: 5000,   probability: 0.060, symbol: '🍀' },
      { prize: 2000,   probability: 0.120, symbol: '🎯' },
      { prize: 1000,   probability: 0.180, symbol: '💰' },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FFD700',
    themeIcon: '⏰',
  },

  l3_5000: {
    id: 'l3_5000',
    levelId: 'metro',
    name: '红毯之夜',
    baseType: 'pair',
    price: 5000,
    maxPrize: 200000,
    rtp: 0.76,
    numberRange: [1, 40],
    pairCount: 5,
    prizeTable: [
      { prize: 200000, probability: 0.004, matchCount: 3 },
      { prize: 50000,  probability: 0.025, matchCount: 2 },
      { prize: 15000,  probability: 0.180, matchCount: 1 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#B8860B',
    themeIcon: '🥂',
  },

  l3_10000: {
    id: 'l3_10000',
    levelId: 'metro',
    name: '钻石倍率',
    baseType: 'multiplier',
    price: 10000,
    maxPrize: 500000,
    rtp: 0.78,
    basePrizes: [
      { value: 2000, weight: 50 },
      { value: 5000, weight: 35 },
      { value: 10000, weight: 15 },
    ],
    multipliers: [
      { value: 1, weight: 40 },
      { value: 2, weight: 30 },
      { value: 3, weight: 20 },
      { value: 5, weight: 10 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FFD700',
    themeIcon: '💎',
  },

  l3_20000: {
    id: 'l3_20000',
    levelId: 'metro',
    name: '帝王盛宴',
    baseType: 'triple',
    price: 20000,
    maxPrize: 1000000,
    rtp: 0.80,
    symbols: DEFAULT_TRIPLE_SYMBOLS,
    prizeTable: [
      { prize: 1000000, probability: 0.001, symbol: '💎' },
      { prize: 300000,  probability: 0.008, symbol: '🌟' },
      { prize: 100000,  probability: 0.030, symbol: '🔔' },
      { prize: 40000,   probability: 0.070, symbol: '🍀' },
      { prize: 20000,   probability: 0.150, symbol: '🎯' },
      { prize: 10000,   probability: 0.200, symbol: '💰' },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FFD700',
    themeIcon: '👑',
  },

  l3_leg_50000: {
    id: 'l3_leg_50000',
    levelId: 'metro',
    name: '王座传说',
    baseType: 'legendary',
    price: 50000,
    maxPrize: 5000000,
    rtp: 0.62,
    symbols: LEGEND_SYMBOLS_L2,
    prizeTable: [
      { prize: 5000000, probability: 0.001 },
      { prize: 1000000, probability: 0.005 },
      { prize: 200000,  probability: 0.020 },
      { prize: 80000,   probability: 0.050 },
      { prize: 30000,   probability: 0.120 },
    ],
    nearMissRate: 0.50,
    dailyLimit: 1,
    themeAccent: '#FFD700',
    themeIcon: '🏛',
  },
}

  // ========================================
  //   v2.3 新玩法票：symbol_match / bigger / sum_target
  // ========================================

  // L1 卡通玩法
  l1_sym_15: {
    id: 'l1_sym_15',
    levelId: 'village',
    name: '幸运图符',
    baseType: 'symbol_match',
    price: 15,
    maxPrize: 300,
    rtp: 0.65,
    targetSymbol: '🎯',
    decoySymbols: ['♠️', '♥️', '♣️', '♦️', '🌟', '🔔'],
    gridSize: 9,
    prizeTable: [
      { prize: 300, probability: 0.005 },
      { prize: 100, probability: 0.020 },
      { prize: 50,  probability: 0.060 },
      { prize: 30,  probability: 0.120 },
      { prize: 15,  probability: 0.180 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FFA500',
    themeIcon: '🎯',
  },

  // L1 比大小
  l1_big_30: {
    id: 'l1_big_30',
    levelId: 'village',
    name: '猜大小',
    baseType: 'bigger',
    price: 30,
    maxPrize: 600,
    rtp: 0.68,
    rounds: 3,
    numberRange: [1, 9],
    prizeTable: [
      { prize: 600, probability: 0.008, matchCount: 3 },
      { prize: 200, probability: 0.060, matchCount: 2 },
      { prize: 60,  probability: 0.220, matchCount: 1 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#E74C3C',
    themeIcon: '⚔️',
  },

  // L1 凑数玩法
  l1_sum_25: {
    id: 'l1_sum_25',
    levelId: 'village',
    name: '七喜临门',
    baseType: 'sum_target',
    price: 25,
    maxPrize: 500,
    rtp: 0.65,
    target: 7,
    rows: 3,
    numberRange: [0, 9],
    prizeTable: [
      { prize: 500, probability: 0.006, matchCount: 3 },
      { prize: 150, probability: 0.050, matchCount: 2 },
      { prize: 40,  probability: 0.220, matchCount: 1 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#27AE60',
    themeIcon: '7️⃣',
  },

  // L2 卡通玩法
  l2_sym_300: {
    id: 'l2_sym_300',
    levelId: 'city',
    name: '霓虹之星',
    baseType: 'symbol_match',
    price: 300,
    maxPrize: 6000,
    rtp: 0.70,
    targetSymbol: '⭐',
    decoySymbols: ['🎨', '🎭', '🎪', '🎬', '🎤', '🎸'],
    gridSize: 9,
    prizeTable: [
      { prize: 6000, probability: 0.004 },
      { prize: 1500, probability: 0.025 },
      { prize: 600,  probability: 0.080 },
      { prize: 300,  probability: 0.150 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#00D9FF',
    themeIcon: '⭐',
  },

  // L2 比大小
  l2_big_400: {
    id: 'l2_big_400',
    levelId: 'city',
    name: '街角对决',
    baseType: 'bigger',
    price: 400,
    maxPrize: 8000,
    rtp: 0.72,
    rounds: 3,
    numberRange: [1, 9],
    prizeTable: [
      { prize: 8000, probability: 0.006, matchCount: 3 },
      { prize: 2400, probability: 0.055, matchCount: 2 },
      { prize: 800,  probability: 0.220, matchCount: 1 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FF00CC',
    themeIcon: '🥊',
  },

  // L2 凑数玩法
  l2_sum_350: {
    id: 'l2_sum_350',
    levelId: 'city',
    name: '都市凑数',
    baseType: 'sum_target',
    price: 350,
    maxPrize: 7000,
    rtp: 0.70,
    target: 10,
    rows: 3,
    numberRange: [0, 9],
    prizeTable: [
      { prize: 7000, probability: 0.005, matchCount: 3 },
      { prize: 2000, probability: 0.050, matchCount: 2 },
      { prize: 600,  probability: 0.220, matchCount: 1 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#9C27B0',
    themeIcon: '🔢',
  },

  // L3 卡通玩法
  l3_sym_3000: {
    id: 'l3_sym_3000',
    levelId: 'metro',
    name: '皇冠之光',
    baseType: 'symbol_match',
    price: 3000,
    maxPrize: 150000,
    rtp: 0.78,
    targetSymbol: '👑',
    decoySymbols: ['💎', '⚜️', '🏆', '💠', '🥂', '🎩'],
    gridSize: 9,
    prizeTable: [
      { prize: 150000, probability: 0.003 },
      { prize: 30000,  probability: 0.020 },
      { prize: 10000,  probability: 0.080 },
      { prize: 4500,   probability: 0.150 },
    ],
    nearMissRate: 0.30,
    themeAccent: '#FFD700',
    themeIcon: '👑',
  },
}

/** 列出某关卡的所有票（按出现顺序） */
export function getTicketsByLevel(levelId: string) {
  return Object.values(TICKETS).filter((t: any) => t.levelId === levelId)
}

/** 根据 id 取票配置 */
export function getTicket(ticketId: string) {
  return TICKETS[ticketId]
}
