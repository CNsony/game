// @ts-nocheck
// 业务服务层 · v2.1 配置驱动
const storage = require('./storage')
const generator = require('./result-generator')
const { TOOL_CONFIG } = require('./constants')
const { TICKETS } = require('../config/tickets')
const { PRICING_RULES } = require('../config/pricing-rules')

// ============== 登录 ==============
function login() {
  const { user, loginBonus } = storage.resetIfNewDay()
  return { ...user, loginBonus }
}

function getUserInfo() {
  return storage.getUser()
}

// ============== 买票（v2.1：接受 ticketId） ==============
function buyTicket(ticketId) {
  const user = storage.getUser()
  const cfg = TICKETS[ticketId]
  if (!cfg) return { ok: false, code: 'INVALID_TICKET', message: '票型不存在' }

  if (user.coins < cfg.price) {
    return { ok: false, code: 'INSUFFICIENT_COINS', message: '金币不足' }
  }
  if (user.dailyPurchaseCount >= PRICING_RULES.dailyPurchaseLimit) {
    return { ok: false, code: 'DAILY_LIMIT_EXCEEDED', message: '今日购买已达上限' }
  }
  if (cfg.baseType === 'legendary' && cfg.dailyLimit) {
    if (user.dailyLegendaryCount >= cfg.dailyLimit) {
      return { ok: false, code: 'LEGENDARY_LIMIT', message: '传说票今日已用完，明日再来' }
    }
  }

  // 扣款
  const patch = {
    coins: user.coins - cfg.price,
    dailyPurchaseCount: user.dailyPurchaseCount + 1,
  }
  if (cfg.baseType === 'legendary') {
    patch.dailyLegendaryCount = user.dailyLegendaryCount + 1
  }
  const updated = storage.updateUser(patch)

  // 生成结果（配置驱动）
  const result = generator.generateFromConfig(cfg, updated)

  // 创建票据
  const ticket = {
    id: 't_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    userId: updated.id,
    ticketId,                      // v2.1: 票配置 id
    ticketType: cfg.baseType,      // 给 WXML 布局选择用
    ticketName: cfg.name,
    price: cfg.price,
    maxPrize: cfg.maxPrize,
    result,
    isRevealed: false,
    wonAmount: result.wonAmount,
    createdAt: Date.now(),
  }
  storage.saveTicket(ticket)

  // v2.1: 记录购买（更新顶价卡购买数）
  try {
    const levelService = require('./level-service')
    levelService.recordPurchase(updated.currentLevelId, ticketId, cfg.price)
  } catch (e) { /* 静默 */ }

  return { ok: true, ticket }
}

// ============== 揭示 ==============
function revealTicket(ticketId) {
  const ticket = storage.getTicket(ticketId)
  if (!ticket) return { ok: false, code: 'TICKET_NOT_FOUND', message: '票据不存在' }
  if (ticket.isRevealed) return { ok: false, code: 'ALREADY_REVEALED', message: '票据已揭示' }

  const user = storage.getUser()

  // 加款 + 统计
  const newCoins = Math.min(PRICING_RULES.coinsCap, user.coins + ticket.wonAmount)
  const guaranteeUpdate = ticket.result.isWin
    ? { guaranteeCounter: 0 }
    : { guaranteeCounter: user.guaranteeCounter + 1 }
  const legendaryUpdate = ticket.ticketType === 'legendary'
    ? (ticket.result.isWin
      ? { legendaryGuaranteeCounter: 0 }
      : { legendaryGuaranteeCounter: user.legendaryGuaranteeCounter + 1 })
    : {}

  const updated = storage.updateUser({
    coins: newCoins,
    totalScratched: user.totalScratched + 1,
    totalWon: user.totalWon + ticket.wonAmount,
    ...guaranteeUpdate,
    ...legendaryUpdate,
  })

  storage.updateTicket(ticketId, { isRevealed: true })

  // 大奖广播
  if (ticket.wonAmount >= 5000) {
    storage.addBroadcast({
      nickname: maskNickname(updated.nickname),
      wonAmount: ticket.wonAmount,
      ticketType: ticket.ticketType,
      createdAt: Date.now(),
    })
  }

  // v2.1: 更新当前关卡统计 + 检查解锁
  let newlyUnlocked = []
  try {
    const levelService = require('./level-service')
    levelService.recordReveal(
      updated.currentLevelId,
      ticket.price,
      ticket.wonAmount,
      ticket.result.isNearMiss
    )
    newlyUnlocked = levelService.checkUnlocks()
  } catch (e) { /* 静默 */ }

  return {
    ok: true,
    wonAmount: ticket.wonAmount,
    isWin: ticket.result.isWin,
    isNearMiss: ticket.result.isNearMiss,
    newCoinBalance: storage.getUser().coins, // 解锁奖励可能改了 coins，重新读
    newGuaranteeCounter: updated.guaranteeCounter,
    user: storage.getUser(),
    newlyUnlocked, // v2.1: 这次揭示触发的新解锁关卡
  }
}

function maskNickname(nick) {
  if (!nick || nick.length <= 1) return nick || '匿名'
  if (nick.length === 2) return nick[0] + '*'
  return nick[0] + '*'.repeat(nick.length - 2) + nick[nick.length - 1]
}

// ============== 工具升级 ==============
function upgradeTool() {
  const user = storage.getUser()
  if (user.toolLevel >= 4) return { ok: false, code: 'MAX_LEVEL', message: '已是最高级' }
  const next = TOOL_CONFIG[user.toolLevel + 1]
  if (user.coins < next.upgradeCost) {
    return { ok: false, code: 'INSUFFICIENT_COINS', message: '金币不足升级' }
  }
  const updated = storage.updateUser({
    coins: user.coins - next.upgradeCost,
    toolLevel: user.toolLevel + 1,
  })
  return { ok: true, newToolLevel: updated.toolLevel, newCoinBalance: updated.coins }
}

function switchTool(level) {
  const user = storage.getUser()
  if (level > user.toolLevel || level < 1 || level > 4) {
    return { ok: false, code: 'TOOL_LOCKED', message: '工具未解锁' }
  }
  // 切换是临时状态，不写持久（也可以写）。为简化，用 globalData 即可。
  return { ok: true, level }
}

// ============== 看广告 ==============
function watchAd() {
  const user = storage.getUser()
  if (user.adWatchedToday >= PRICING_RULES.dailyAdLimit) {
    return { ok: false, code: 'AD_LIMIT', message: '今日广告已看完' }
  }
  const newCoins = Math.min(PRICING_RULES.coinsCap, user.coins + PRICING_RULES.adReward)
  const updated = storage.updateUser({
    coins: newCoins,
    adWatchedToday: user.adWatchedToday + 1,
  })
  return {
    ok: true,
    coinsEarned: PRICING_RULES.adReward,
    newCoinBalance: updated.coins,
    adWatchedToday: updated.adWatchedToday,
    remainingToday: PRICING_RULES.dailyAdLimit - updated.adWatchedToday,
  }
}

// ============== 广播 ==============
function getRecentBroadcasts() {
  return storage.getBroadcasts()
}

// ============== 调试 ==============
function reset() {
  storage.resetAll()
  return login()
}

module.exports = {
  login,
  getUserInfo,
  buyTicket,
  revealTicket,
  upgradeTool,
  switchTool,
  watchAd,
  getRecentBroadcasts,
  reset,
}
