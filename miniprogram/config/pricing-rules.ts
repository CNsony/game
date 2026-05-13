// @ts-nocheck
// 全局经济与情绪规则 · v2.1
// 这些值跨关卡共享，是游戏的基础调节杠杆。
// 改动这里就是改"游戏感觉"，运营调参的主要入口。

export const PRICING_RULES = {
  /** 新用户初始金币 */
  initCoins: 500,

  /** 每日登录奖励 */
  dailyLoginBonus: 80,

  /** 看广告奖励 */
  adReward: 50,
  dailyAdLimit: 3,

  /** 分享新用户领取 */
  shareReward: 50,

  /** 全局上下限 */
  coinsCap: 9999999,    // v2.1 提高到 ~1000 万（适配 L3 数值）
  coinsFloor: 0,

  /** 日购买上限（防刷） */
  dailyPurchaseLimit: 200,

  /** 保底参数 */
  pity: {
    stepBonus: 0.03,       // 每未中一张 +3% 中奖概率修正
    maxBonus: 0.30,        // 上限 30%
    softThreshold: 5,      // 软保底：连续 5 未中
    hardThreshold: 10,     // 硬保底：连续 10 未中
    legendaryThreshold: 5, // 传说票独立保底
  },

  /** 近失体验默认概率（票型可覆盖） */
  defaultNearMissRate: 0.30,
  legendaryNearMissRate: 0.50,

  /** 刮开多少触发自动揭示 */
  scratchRevealRatio: 0.7,

  /** 中奖分级 */
  bigWinMultiplier: 3,     // wonAmount >= price * 3 触发大奖动画
  jackpotThreshold: 5000,  // wonAmount >= 5000 算金奖 + 广播
}

/** 票型 baseType 联合 */
export type BaseType = 'triple' | 'pair' | 'multiplier' | 'legendary'

/** PrizeTier - 票面奖池的一档 */
export interface PrizeTier {
  prize: number
  probability: number
  symbol?: string
  matchCount?: number
  notes?: string
}

export interface WeightedItem {
  value: number
  weight: number
}

export interface UnlockCondition {
  type: 'init' | 'composite' | 'event' | 'invite'
  minTotalWon?: number
  minTopTickets?: number
  eventCode?: string
  minInvites?: number
}
