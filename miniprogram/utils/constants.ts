// @ts-nocheck
// 全局常量配置

const TICKET_TYPES = {
  triple: {
    type: 'triple',
    name: '三同号',
    price: 50,
    maxPrize: 500,
    description: '刮出3个相同符号即中奖',
    accent: '#4A90D9',
    icon: '💎',
  },
  pair: {
    type: 'pair',
    name: '数字对对',
    price: 150,
    maxPrize: 2000,
    description: '号码匹配赢取奖金',
    accent: '#9C27B0',
    icon: '🎯',
  },
  multiplier: {
    type: 'multiplier',
    name: '倍率刮刮',
    price: 400,
    maxPrize: 10000,
    description: '基础奖×倍率 高风险高回报',
    accent: '#FF6B35',
    icon: '⚡',
  },
  legendary: {
    type: 'legendary',
    name: '传说票',
    price: 1000,
    maxPrize: 50000,
    description: '极低概率巨奖 每日限1张',
    accent: '#FFD700',
    icon: '🐉',
    dailyLimit: 1,
  },
}

const TRIPLE_SYMBOLS = ['💎', '🌟', '🔔', '🍀', '🎯', '💰']
const LEGENDARY_SYMBOLS = ['🐉', '🦄', '👑', '🔮', '⚔️', '🏆']

const TRIPLE_PRIZE_TABLE = [
  { symbol: '💎', count: 3, prize: 500, rollMax: 0.005 },
  { symbol: '🌟', count: 3, prize: 200, rollMax: 0.015 },
  { symbol: '🔔', count: 3, prize: 100, rollMax: 0.035 },
  { symbol: '🍀', count: 3, prize: 80,  rollMax: 0.065 },
  { symbol: '🎯', count: 3, prize: 60,  rollMax: 0.105 },
  { symbol: '💰', count: 3, prize: 50,  rollMax: 0.155 },
]

const LEGEND_PRIZE_TABLE = [
  { prize: 50000, rollMax: 0.001 },
  { prize: 5000,  rollMax: 0.005 },
  { prize: 1000,  rollMax: 0.020 },
  { prize: 500,   rollMax: 0.050 },
  { prize: 200,   rollMax: 0.150 },
]

const TOOL_CONFIG = {
  1: {
    level: 1,
    name: '硬币',
    brushRadius: 16,
    brushShape: 'circle',
    fillColor: '#C0C0C0',
    soundName: 'coin_scratch',
    upgradeCost: 0,
    icon: '🪙',
  },
  2: {
    level: 2,
    name: '铁铲',
    brushRadius: 28,
    brushShape: 'roundRect',
    roundRectWidth: 56,
    roundRectHeight: 28,
    roundRectRadius: 6,
    fillColor: '#8B7355',
    soundName: 'shovel_scratch',
    upgradeCost: 2000,
    icon: '🪏',
  },
  3: {
    level: 3,
    name: '电动刮刀',
    brushRadius: 36,
    brushShape: 'circle',
    autoFillGap: true,
    autoFillMaxGap: 14,
    fillColor: '#4A90D9',
    soundName: 'electric_scratch',
    upgradeCost: 8000,
    icon: '⚡',
  },
  4: {
    level: 4,
    name: '气枪',
    brushRadius: 0,
    brushShape: 'fullRow',
    fillColor: '#FF6B35',
    soundName: 'air_gun_blast',
    upgradeCost: 20000,
    icon: '🔫',
  },
}

const GAME_CONFIG = {
  initCoins: 500,
  dailyLoginBonus: 80,
  adReward: 50,
  shareReward: 50,
  dailyAdLimit: 3,
  dailyPurchaseLimit: 100,
  coinsCap: 99999,
  pityStepBonus: 0.03,
  pityMaxBonus: 0.3,
  softPityThreshold: 5,
  hardPityThreshold: 10,
  legendaryPityThreshold: 5,
  scratchRevealRatio: 0.7,
  bigWinMultiplier: 3, // 中奖>=票价*这个倍数 触发大奖动画+分享按钮
}

const COLORS = {
  primary: '#FFD700',
  primaryDark: '#CC9900',
  secondary: '#1A1A2E',
  success: '#4CAF50',
  warning: '#FF9800',
  danger: '#F44336',
  coatingGray: '#B0B0B0',
  ticketBg: '#FFFFFF',
}

module.exports = {
  TICKET_TYPES,
  TRIPLE_SYMBOLS,
  LEGENDARY_SYMBOLS,
  TRIPLE_PRIZE_TABLE,
  LEGEND_PRIZE_TABLE,
  TOOL_CONFIG,
  GAME_CONFIG,
  COLORS,
}
