// @ts-nocheck
// pages/picker/picker.ts · v2.1
const gameService = require('../../utils/game-service')
const { getLevel } = require('../../config/levels')
const { TICKETS } = require('../../config/tickets')

Page({
  data: {
    level: null,
    themeClass: 'theme-village',
    coinBalance: 0,
    guaranteeCounter: 0,
    pityDots: [false, false, false, false, false],
    pityText: '继续挑战',
    regularCards: [],
    legendaryCard: null,
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const user = gameService.getUserInfo()
    const level = getLevel(user.currentLevelId)
    if (!level) {
      wx.showToast({ title: '关卡数据异常', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }

    // 常驻卡
    const regularCards = (level.tickets || []).map(tid => {
      const t = TICKETS[tid]
      if (!t) return null
      return {
        id: t.id,
        name: t.name,
        price: t.price,
        maxPrize: this.formatNum(t.maxPrize),
        themeAccent: t.themeAccent || '#FFD700',
        themeIcon: t.themeIcon || '🎫',
        rtpPct: Math.round((t.rtp || 0.7) * 100),
        playTag: shortTagForBaseType(t.baseType),
        affordable: user.coins >= t.price,
        shaking: false,
      }
    }).filter(Boolean)

    // 传说卡
    let legendaryCard = null
    if (level.legendaryTicketId) {
      const t = TICKETS[level.legendaryTicketId]
      if (t) {
        const limit = t.dailyLimit || 1
        const used = user.dailyLegendaryCount || 0
        const available = used < limit && user.coins >= t.price
        legendaryCard = {
          id: t.id,
          name: t.name,
          price: t.price,
          maxPrize: this.formatNum(t.maxPrize),
          themeIcon: t.themeIcon || '🐉',
          available,
          disabled: !available,
        }
      }
    }

    // 保底圆点
    const counter = user.guaranteeCounter || 0
    const filled = Math.min(counter, 5)
    const pityDots = [0, 1, 2, 3, 4].map(i => i < filled)
    let pityText = '继续挑战'
    if (counter >= 10) pityText = '下次保底大奖！'
    else if (counter >= 5) pityText = '下次保底中奖！'
    else if (counter > 0) pityText = `还差 ${5 - counter} 次必中`

    this.setData({
      level,
      themeClass: level.themeClass || 'theme-village',
      coinBalance: this.formatNum(user.coins),
      guaranteeCounter: counter,
      pityDots,
      pityText,
      regularCards,
      legendaryCard,
    })
  },

  formatNum(n) {
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万'
    return String(n)
  },

  onTapCard(e) {
    const id = e.currentTarget.dataset.id
    this._buyAndGo(id, false)
  },

  onTapLegendary(e) {
    if (!this.data.legendaryCard || !this.data.legendaryCard.available) {
      wx.showToast({
        title: this.data.legendaryCard?.disabled ? '今日已用完或金币不足' : '无传说票',
        icon: 'none',
      })
      return
    }
    const id = e.currentTarget.dataset.id
    this._buyAndGo(id, true)
  },

  _buyAndGo(ticketId, isLegendary) {
    const result = gameService.buyTicket(ticketId)
    if (!result.ok) {
      if (result.code === 'INSUFFICIENT_COINS') {
        // 抖动该卡
        const list = this.data.regularCards.map(c => ({ ...c, shaking: c.id === ticketId }))
        this.setData({ regularCards: list })
        setTimeout(() => {
          this.setData({
            regularCards: this.data.regularCards.map(c => ({ ...c, shaking: false })),
          })
        }, 350)
        wx.showToast({ title: '金币不足', icon: 'none' })
      } else {
        wx.showToast({ title: result.message || '购买失败', icon: 'none' })
      }
      return
    }
    try { wx.vibrateShort({ type: 'light' }) } catch (e) {}
    wx.navigateTo({
      url: `/pages/scratch/scratch?ticketId=${result.ticket.id}`,
    })
  },

  goBack() {
    wx.navigateBack({ delta: 1, fail: () => wx.redirectTo({ url: '/pages/store/store' }) })
  },

  onShareAppMessage() {
    return {
      title: '来一起刮刮乐',
      path: '/pages/home/home?fromShare=1',
    }
  },
})

function shortTagForBaseType(baseType) {
  switch (baseType) {
    case 'triple': return '三同号'
    case 'pair': return '号码对比'
    case 'multiplier': return '倍率叠加'
    case 'symbol_match': return '卡通图符'
    case 'bigger': return '比大小'
    case 'sum_target': return '凑数'
    case 'legendary': return '传说'
    default: return ''
  }
}
