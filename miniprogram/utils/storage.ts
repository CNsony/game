// @ts-nocheck
// 本地存储 - 模拟服务端 User/Ticket 表
const { GAME_CONFIG } = require('./constants')

const KEY_USER = 'scratch_user_info'
const KEY_TICKETS = 'scratch_tickets'
const KEY_BROADCASTS = 'scratch_broadcasts'

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getUser() {
  let user = wx.getStorageSync(KEY_USER)
  if (!user || typeof user !== 'object') {
    user = newUser()
    saveUser(user)
  } else {
    // v2.1 平滑迁移：补充新字段（老用户存档不丢，缺啥补啥）
    user = migrateUser(user)
  }
  return user
}

function newUser() {
  return {
    id: 'local-' + Date.now(),
    nickname: '刮友' + Math.floor(1000 + Math.random() * 9000),
    coins: GAME_CONFIG.initCoins,
    toolLevel: 1,
    guaranteeCounter: 0,
    legendaryGuaranteeCounter: 0,
    totalScratched: 0,
    totalWon: 0,
    adWatchedToday: 0,
    dailyPurchaseCount: 0,
    dailyLegendaryCount: 0,
    lastLoginDate: '',
    lastDailyResetDate: '',
    createdAt: Date.now(),

    // v2.1 新增字段
    schemaVersion: 2,
    currentLevelId: 'village',
    unlockedLevels: ['village'],
    levelStats: {
      village: { totalScratched: 0, totalWon: 0, topTicketBought: 0 },
    },
    winCountByTier: {
      jackpot: 0, big: 0, normal: 0, nearMiss: 0, lose: 0,
    },
    maxSingleWon: 0,
    hasSeenHome: false,
  }
}

/** v2.1 老存档平滑迁移：缺啥补啥，已有字段不动 */
function migrateUser(user) {
  let dirty = false

  if (!user.schemaVersion || user.schemaVersion < 2) {
    if (user.currentLevelId === undefined) { user.currentLevelId = 'village'; dirty = true }
    if (!Array.isArray(user.unlockedLevels)) { user.unlockedLevels = ['village']; dirty = true }
    if (!user.levelStats || typeof user.levelStats !== 'object') {
      // 把老的 totalScratched/totalWon 全部归到 village 关卡
      user.levelStats = {
        village: {
          totalScratched: user.totalScratched || 0,
          totalWon: user.totalWon || 0,
          topTicketBought: 0,
        },
      }
      dirty = true
    }
    if (!user.winCountByTier) {
      user.winCountByTier = { jackpot: 0, big: 0, normal: 0, nearMiss: 0, lose: 0 }
      dirty = true
    }
    if (user.maxSingleWon === undefined) { user.maxSingleWon = 0; dirty = true }
    if (user.hasSeenHome === undefined) { user.hasSeenHome = false; dirty = true }
    user.schemaVersion = 2
    dirty = true
  }

  // 配置变更兜底：当前关卡 id 已不存在时降级到首关
  const { LEVELS } = require('../config/levels')
  if (!LEVELS.find(l => l.id === user.currentLevelId)) {
    user.currentLevelId = 'village'
    dirty = true
  }
  // unlockedLevels 中不存在的关卡 id 移除
  user.unlockedLevels = user.unlockedLevels.filter(id => LEVELS.find(l => l.id === id))
  if (user.unlockedLevels.length === 0) user.unlockedLevels = ['village']

  if (dirty) saveUser(user)
  return user
}

function saveUser(user) {
  wx.setStorageSync(KEY_USER, user)
}

function updateUser(patch) {
  const user = getUser()
  Object.assign(user, patch)
  // 强制不超出金币上限/下限
  if (user.coins > GAME_CONFIG.coinsCap) user.coins = GAME_CONFIG.coinsCap
  if (user.coins < 0) user.coins = 0
  saveUser(user)
  return user
}

// 累加（不覆盖）
function incUser(delta) {
  const user = getUser()
  Object.keys(delta).forEach(k => {
    user[k] = (user[k] || 0) + delta[k]
  })
  if (user.coins > GAME_CONFIG.coinsCap) user.coins = GAME_CONFIG.coinsCap
  if (user.coins < 0) user.coins = 0
  saveUser(user)
  return user
}

function resetIfNewDay() {
  const user = getUser()
  const today = todayStr()
  let bonus = 0
  if (user.lastDailyResetDate !== today) {
    user.adWatchedToday = 0
    user.dailyPurchaseCount = 0
    user.dailyLegendaryCount = 0
    user.lastDailyResetDate = today
  }
  if (user.lastLoginDate !== today) {
    bonus = GAME_CONFIG.dailyLoginBonus
    user.coins = Math.min(GAME_CONFIG.coinsCap, user.coins + bonus)
    user.lastLoginDate = today
  }
  saveUser(user)
  return { user, loginBonus: bonus }
}

// Ticket 存储（仅保留近 50 张）
function saveTicket(ticket) {
  let tickets = wx.getStorageSync(KEY_TICKETS) || []
  tickets.unshift(ticket)
  if (tickets.length > 50) tickets = tickets.slice(0, 50)
  wx.setStorageSync(KEY_TICKETS, tickets)
}

function getTicket(ticketId) {
  const tickets = wx.getStorageSync(KEY_TICKETS) || []
  return tickets.find(t => t.id === ticketId)
}

function updateTicket(ticketId, patch) {
  const tickets = wx.getStorageSync(KEY_TICKETS) || []
  const idx = tickets.findIndex(t => t.id === ticketId)
  if (idx >= 0) {
    Object.assign(tickets[idx], patch)
    wx.setStorageSync(KEY_TICKETS, tickets)
    return tickets[idx]
  }
  return null
}

// 广播
function addBroadcast(b) {
  let list = wx.getStorageSync(KEY_BROADCASTS) || []
  list.unshift(b)
  list = list.slice(0, 10)
  wx.setStorageSync(KEY_BROADCASTS, list)
}

function getBroadcasts() {
  const list = wx.getStorageSync(KEY_BROADCASTS) || []
  const cutoff = Date.now() - 60 * 60 * 1000 // 1小时
  return list.filter(b => b.createdAt > cutoff)
}

// 调试用
function resetAll() {
  wx.removeStorageSync(KEY_USER)
  wx.removeStorageSync(KEY_TICKETS)
  wx.removeStorageSync(KEY_BROADCASTS)
}

module.exports = {
  todayStr,
  getUser,
  saveUser,
  updateUser,
  incUser,
  resetIfNewDay,
  saveTicket,
  getTicket,
  updateTicket,
  addBroadcast,
  getBroadcasts,
  resetAll,
}
