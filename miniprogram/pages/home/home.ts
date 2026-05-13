// @ts-nocheck
// pages/home/home.ts
const gameService = require('../../utils/game-service')
const levelService = require('../../utils/level-service')
const { LEVELS, getLevel } = require('../../config/levels')
const { TOOL_CONFIG } = require('../../utils/constants')

Page({
  data: {
    nickname: '',
    avatarEmoji: '🃏',
    coinBalance: 0,
    toolLevel: 1,
    toolName: '硬币',

    currentLevel: null,
    themeClass: 'theme-village',
    allLevels: [],

    stats: {
      totalScratched: 0,
      totalWon: 0,
      maxSingleWon: 0,
      winRate: 0,
      winRateTotal: 0,
      tiers: { jackpot: 0, big: 0, normal: 0, nearMiss: 0, lose: 0 },
      tierPct: { jackpot: 0, big: 0, normal: 0, nearMiss: 0, lose: 0 },
    },

    unlockProgress: null,
  },

  onLoad() {
    // 首次到首页时标记，下次启动直接进店铺
    const user = gameService.getUserInfo()
    if (!user.hasSeenHome) {
      const storage = require('../../utils/storage')
      storage.updateUser({ hasSeenHome: true })
    }
  },

  onShow() {
    // 每次回首页都检查解锁
    levelService.checkUnlocks()
    this.refresh()
  },

  refresh() {
    const user = gameService.getUserInfo()
    const currentLevel = getLevel(user.currentLevelId) || LEVELS[0]
    const winInfo = levelService.getWinRate()
    const progress = levelService.getUnlockProgress()

    const tierPct = computeTierPct(winInfo.tiers, winInfo.total)

    const allLevels = LEVELS.map(l => ({
      ...l,
      unlocked: user.unlockedLevels.includes(l.id),
    }))

    const tool = TOOL_CONFIG[user.toolLevel] || TOOL_CONFIG[1]

    this.setData({
      nickname: user.nickname,
      avatarEmoji: this.pickAvatarEmoji(user.id),
      coinBalance: this.formatNum(user.coins),
      toolLevel: user.toolLevel,
      toolName: tool.name,

      currentLevel,
      themeClass: currentLevel.themeClass || 'theme-village',
      allLevels,

      stats: {
        totalScratched: user.totalScratched || 0,
        totalWon: this.formatNum(user.totalWon || 0),
        maxSingleWon: this.formatNum(user.maxSingleWon || 0),
        winRate: winInfo.rate,
        winRateTotal: winInfo.total,
        tiers: winInfo.tiers,
        tierPct,
      },

      unlockProgress: progress ? {
        ...progress,
        totalWonNow: this.formatNum(progress.totalWonNow),
        totalWonNeed: this.formatNum(progress.totalWonNeed),
        totalWonPctPx: Math.round(progress.totalWonPct * 100),
        topCountPctPx: Math.round(progress.topCountPct * 100),
        // v2.3: 最高单中显示
        maxSingleWonNow: this.formatNum(progress.maxSingleWonNow || 0),
        maxSingleWonNeed: this.formatNum(progress.maxSingleWonNeed || 0),
        maxSingleWonPctPx: Math.round((progress.maxSingleWonPct || 0) * 100),
      } : null,
    })
  },

  formatNum(n) {
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万'
    return String(n)
  },

  pickAvatarEmoji(seed) {
    // 用 id 哈希出一个 emoji 头像
    const emojis = ['🃏', '🎲', '🎰', '🍀', '🎯', '💎', '🪙', '🌟']
    let h = 0
    for (let i = 0; i < (seed || '').length; i++) h = ((h << 5) - h) + seed.charCodeAt(i)
    return emojis[Math.abs(h) % emojis.length]
  },

  onEnterStore() {
    wx.navigateTo({ url: '/pages/store/store' })
  },

  onTapLeaderboard() {
    wx.navigateTo({ url: '/pages/leaderboard/leaderboard' })
  },

  onSwitchLevel(e) {
    const id = e.currentTarget.dataset.id
    const user = gameService.getUserInfo()
    if (!user.unlockedLevels.includes(id)) {
      wx.showToast({ title: '该关卡未解锁', icon: 'none' })
      return
    }
    levelService.switchLevel(id)
    this.refresh()
    wx.showToast({ title: '已切换关卡', icon: 'success' })
  },

  onTapReset() {
    wx.showActionSheet({
      itemList: ['查看版本信息', '重置全部数据'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.showModal({
            title: '版本',
            content: '刮刮乐 v2.1 (MVP)\n关卡进化系统 · 配置驱动',
            showCancel: false,
          })
        } else if (res.tapIndex === 1) {
          wx.showModal({
            title: '重置数据',
            content: '将清除所有游戏数据，是否继续？',
            success: (m) => {
              if (m.confirm) {
                gameService.reset()
                this.refresh()
                wx.showToast({ title: '已重置', icon: 'success' })
              }
            },
          })
        }
      },
    })
  },

  onShareAppMessage() {
    return {
      title: '来一起刮刮乐，看看今天能中多少',
      path: '/pages/home/home?fromShare=1',
    }
  },
})

function computeTierPct(tiers, total) {
  if (total === 0) return { jackpot: 0, big: 0, normal: 0, nearMiss: 0, lose: 0 }
  return {
    jackpot: Math.round(tiers.jackpot / total * 100),
    big: Math.round(tiers.big / total * 100),
    normal: Math.round(tiers.normal / total * 100),
    nearMiss: Math.round(tiers.nearMiss / total * 100),
    lose: Math.round(tiers.lose / total * 100),
  }
}
