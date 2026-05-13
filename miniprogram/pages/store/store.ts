// @ts-nocheck
// pages/store/store.ts
const gameService = require('../../utils/game-service')
const levelService = require('../../utils/level-service')
const { getLevel } = require('../../config/levels')
const { NPCS, pickLine } = require('../../config/npcs')
const { TOOL_CONFIG } = require('../../utils/constants')

Page({
  data: {
    level: null,
    themeClass: 'theme-village',
    coinBalance: 0,
    adWatchedToday: 0,
    currentLine: '',

    currentToolLevel: 1,
    currentTool: TOOL_CONFIG[1],
    showToolPanel: false,
    toolList: [],
    canAfford: {},

    showUnlockCeremony: false,
    newLevel: null,
    newNpcLine: '',
  },

  onLoad() {
    this.refresh()
  },

  onShow() {
    this.refresh()
    // 检查是否有 pending 的解锁仪式
    this.checkPendingUnlock()
  },

  refresh() {
    const user = gameService.getUserInfo()
    const level = getLevel(user.currentLevelId)
    if (!level) {
      wx.showToast({ title: '关卡数据异常', icon: 'none' })
      return
    }
    const npc = NPCS[level.scene.npcId]
    const greet = npc ? pickLine(npc.id, 'greet') : ''

    // 工具列表
    const toolList = Object.values(TOOL_CONFIG).map((t: any) => ({
      ...t,
      unlocked: t.level <= user.toolLevel,
    }))
    const canAfford = {}
    Object.values(TOOL_CONFIG).forEach((t: any) => {
      canAfford[t.level] = user.coins >= t.upgradeCost
    })

    const preferredLevel = wx.getStorageSync('preferred_tool_level') || user.toolLevel
    const safeLevel = Math.min(preferredLevel, user.toolLevel)

    this.setData({
      level: {
        ...level,
        scene: {
          ...level.scene,
          npcImage: npc ? npc.avatar : '',
        },
      },
      themeClass: level.themeClass || 'theme-village',
      coinBalance: this.formatNum(user.coins),
      adWatchedToday: user.adWatchedToday || 0,
      currentLine: greet,
      currentToolLevel: safeLevel,
      currentTool: TOOL_CONFIG[safeLevel],
      toolList,
      canAfford,
    })
  },

  formatNum(n) {
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万'
    return String(n)
  },

  // ============= 检查是否有待显示的解锁仪式 ==============
  checkPendingUnlock() {
    const pending = wx.getStorageSync('pending_unlock_ceremony')
    if (pending && pending.levelId) {
      const newLevel = getLevel(pending.levelId)
      if (!newLevel) {
        wx.removeStorageSync('pending_unlock_ceremony')
        return
      }
      const newNpc = NPCS[newLevel.scene.npcId]
      const welcomeLine = newNpc ? pickLine(newNpc.id, 'welcome') : ''
      const oldLevel = getLevel(pending.fromLevelId)
      const oldNpc = oldLevel ? NPCS[oldLevel.scene.npcId] : null
      const farewellLine = oldNpc ? pickLine(oldNpc.id, 'farewell') : ''

      this.setData({
        showUnlockCeremony: true,
        newLevel,
        newNpcLine: welcomeLine || farewellLine || `欢迎来到 ${newLevel.name}`,
      })
      wx.removeStorageSync('pending_unlock_ceremony')
    }
  },

  // ============= NPC 互动 ==============
  onTapNpc() {
    const user = gameService.getUserInfo()
    const level = getLevel(user.currentLevelId)
    const npc = NPCS[level.scene.npcId]
    if (!npc) return
    const line = pickLine(npc.id, 'greet')
    this.setData({ currentLine: line })
  },

  // ============= 柜台点击 =============
  onTapCounter() {
    wx.navigateTo({ url: '/pages/picker/picker' })
  },

  // ============= 返回首页 =============
  goHome() {
    wx.navigateBack({
      delta: 1,
      fail: () => wx.redirectTo({ url: '/pages/home/home' }),
    })
  },

  // ============= 广告 =============
  onWatchAd() {
    if (this.data.adWatchedToday >= 3) {
      wx.showToast({ title: '今日已看完', icon: 'none' })
      return
    }
    wx.showLoading({ title: '广告播放中...', mask: true })
    setTimeout(() => {
      wx.hideLoading()
      const res = gameService.watchAd()
      if (res.ok) {
        wx.showToast({ title: `+${res.coinsEarned} 金币`, icon: 'success' })
        this.refresh()
      } else {
        wx.showToast({ title: res.message, icon: 'none' })
      }
    }, 1200)
  },

  // ============= 工具 =============
  onTapTool() {
    this.setData({ showToolPanel: true })
  },
  closeToolPanel() {
    this.setData({ showToolPanel: false })
  },
  onSelectTool(e) {
    const level = parseInt(e.currentTarget.dataset.level)
    const user = gameService.getUserInfo()
    if (level > user.toolLevel) {
      wx.showToast({ title: '该工具未解锁', icon: 'none' })
      return
    }
    wx.setStorageSync('preferred_tool_level', level)
    this.setData({
      currentToolLevel: level,
      currentTool: TOOL_CONFIG[level],
      showToolPanel: false,
    })
  },
  onUpgradeTool(e) {
    const targetLevel = parseInt(e.currentTarget.dataset.level)
    const user = gameService.getUserInfo()
    if (targetLevel !== user.toolLevel + 1) {
      wx.showToast({ title: '请先升级前一级', icon: 'none' })
      return
    }
    const res = gameService.upgradeTool()
    if (!res.ok) {
      wx.showToast({ title: res.message, icon: 'none' })
      return
    }
    wx.showToast({ title: '升级成功！', icon: 'success' })
    this.refresh()
  },

  // ============= 解锁仪式 ==============
  enterNewLevel() {
    if (!this.data.newLevel) return
    levelService.switchLevel(this.data.newLevel.id)
    this.setData({ showUnlockCeremony: false, newLevel: null })
    this.refresh()
  },
  dismissUnlock() {
    this.setData({ showUnlockCeremony: false, newLevel: null })
  },

  onShareAppMessage() {
    return {
      title: '来一起刮刮乐',
      path: '/pages/home/home?fromShare=1',
    }
  },
})
