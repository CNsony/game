// @ts-nocheck
// 关卡服务 · v2.1
// 处理：解锁判断、关卡切换、levelStats 累计、winCountByTier 统计

const storage = require('./storage')
const { LEVELS, getLevel, getNextLevel, getTopTicketId } = require('../config/levels')
const { PRICING_RULES } = require('../config/pricing-rules')

// ============== 解锁判断 ==============

/** 检查某关卡是否满足解锁条件 */
function canUnlock(user, targetLevelId) {
  const target = getLevel(targetLevelId)
  if (!target) return false
  const cond = target.unlockBy

  if (cond.type === 'init') return true

  if (cond.type === 'composite') {
    const totalWonOk = (user.totalWon || 0) >= (cond.minTotalWon || 0)
    const prevOrder = target.order - 1
    const prevLevel = LEVELS.find(l => l.order === prevOrder)
    if (!prevLevel) return false
    const topCount = (user.levelStats && user.levelStats[prevLevel.id]?.topTicketBought) || 0
    const topOk = topCount >= (cond.minTopTickets || 0)
    // v2.3: 新增运气门槛 — 单次最大中奖
    const singleOk = !cond.minSingleWon || (user.maxSingleWon || 0) >= cond.minSingleWon
    return totalWonOk && topOk && singleOk
  }

  return false
}

/** 检查并解锁满足条件的所有关卡，返回新解锁的关卡列表 */
function checkUnlocks() {
  const user = storage.getUser()
  const unlocked = new Set(user.unlockedLevels || ['village'])
  const newlyUnlocked = []

  for (const lv of LEVELS) {
    if (unlocked.has(lv.id)) continue
    if (canUnlock(user, lv.id)) {
      unlocked.add(lv.id)
      newlyUnlocked.push(lv)
    }
  }

  if (newlyUnlocked.length > 0) {
    // 解锁奖励
    let bonusCoins = 0
    newlyUnlocked.forEach(lv => bonusCoins += lv.unlockReward || 0)
    storage.updateUser({
      unlockedLevels: Array.from(unlocked),
      coins: Math.min(PRICING_RULES.coinsCap, user.coins + bonusCoins),
    })
  }

  return newlyUnlocked
}

// ============== 切换当前关卡 ==============

function switchLevel(levelId) {
  const user = storage.getUser()
  if (!user.unlockedLevels.includes(levelId)) {
    return { ok: false, message: '该关卡未解锁' }
  }
  storage.updateUser({ currentLevelId: levelId })
  return { ok: true, level: getLevel(levelId) }
}

// ============== 购买/揭示后的统计更新 ==============

/** 玩家在某关卡刚购买了某张票，更新 levelStats */
function recordPurchase(levelId, ticketId, ticketPrice) {
  const user = storage.getUser()
  const stats = user.levelStats || {}
  if (!stats[levelId]) {
    stats[levelId] = { totalScratched: 0, totalWon: 0, topTicketBought: 0 }
  }
  const isTopTicket = getTopTicketId(levelId) === ticketId
  if (isTopTicket) {
    stats[levelId].topTicketBought += 1
  }
  storage.updateUser({ levelStats: stats })
}

/** 玩家刚揭示一张票，更新 levelStats / winCountByTier / maxSingleWon */
function recordReveal(levelId, ticketPrice, wonAmount, isNearMiss) {
  const user = storage.getUser()
  const stats = user.levelStats || {}
  if (!stats[levelId]) {
    stats[levelId] = { totalScratched: 0, totalWon: 0, topTicketBought: 0 }
  }
  stats[levelId].totalScratched += 1
  stats[levelId].totalWon += wonAmount

  const tiers = user.winCountByTier || {
    jackpot: 0, big: 0, normal: 0, nearMiss: 0, lose: 0,
  }
  if (wonAmount >= PRICING_RULES.jackpotThreshold) tiers.jackpot += 1
  else if (wonAmount >= ticketPrice * PRICING_RULES.bigWinMultiplier) tiers.big += 1
  else if (wonAmount > 0) tiers.normal += 1
  else if (isNearMiss) tiers.nearMiss += 1
  else tiers.lose += 1

  const maxSingleWon = Math.max(user.maxSingleWon || 0, wonAmount)

  storage.updateUser({
    levelStats: stats,
    winCountByTier: tiers,
    maxSingleWon,
  })
}

// ============== 解锁进度（用于首页展示） ==============

/** 计算下一关解锁进度 */
function getUnlockProgress() {
  const user = storage.getUser()
  const next = getNextLevel(user.currentLevelId)
  if (!next) return null // 已是最高关
  if (user.unlockedLevels.includes(next.id)) return null // 下一关已解锁

  const cond = next.unlockBy
  if (cond.type !== 'composite') return null

  const totalWon = user.totalWon || 0
  const prevLevel = LEVELS.find(l => l.order === next.order - 1)
  const topCount = (user.levelStats && user.levelStats[prevLevel.id]?.topTicketBought) || 0

  // v2.3: 单次最大中奖进度
  const maxSingleWon = user.maxSingleWon || 0
  const singleNeed = cond.minSingleWon || 0
  const singlePct = singleNeed > 0 ? Math.min(1, maxSingleWon / singleNeed) : 1

  return {
    nextLevelName: next.name,
    nextLevelIcon: next.icon,
    totalWonNow: totalWon,
    totalWonNeed: cond.minTotalWon,
    totalWonPct: Math.min(1, totalWon / cond.minTotalWon),
    topCountNow: topCount,
    topCountNeed: cond.minTopTickets,
    topCountPct: Math.min(1, topCount / cond.minTopTickets),
    maxSingleWonNow: maxSingleWon,
    maxSingleWonNeed: singleNeed,
    maxSingleWonPct: singlePct,
    hasSingleWonGate: singleNeed > 0,
    canUnlock: canUnlock(user, next.id),
  }
}

// ============== 胜率计算 ==============

function getWinRate() {
  const user = storage.getUser()
  const tiers = user.winCountByTier || { jackpot: 0, big: 0, normal: 0, nearMiss: 0, lose: 0 }
  const total = tiers.jackpot + tiers.big + tiers.normal + tiers.nearMiss + tiers.lose
  if (total === 0) return { rate: 0, total: 0, tiers }
  const wins = tiers.jackpot + tiers.big + tiers.normal
  return {
    rate: Math.round((wins / total) * 100),
    total,
    tiers,
  }
}

module.exports = {
  canUnlock,
  checkUnlocks,
  switchLevel,
  recordPurchase,
  recordReveal,
  getUnlockProgress,
  getWinRate,
}
