// @ts-nocheck
// pages/leaderboard/leaderboard.ts · v2.2
const lbApi = require('../../utils/leaderboard-api')
const { PROVINCES, getProvince } = require('../../config/provinces')

Page({
  data: {
    items: [],
    totalPlayersDisplay: '0',
    myProvinceCode: '',
    myProvince: null,
    myRow: null,
    myContribution: 0,

    showPicker: false,
    selectedCode: '',
    allProvinces: PROVINCES,
  },

  onShow() {
    this.refresh()
    // 首次进入榜单且未选省份 → 弹选择
    if (!lbApi.getMyProvince()) {
      this.setData({ showPicker: true, selectedCode: '' })
    }
  },

  async refresh() {
    const myCode = lbApi.getMyProvince()
    const myProvince = myCode ? getProvince(myCode) : null
    const result = await lbApi.getLeaderboard()
    if (!result.ok) {
      wx.showToast({ title: '加载失败', icon: 'none' })
      return
    }
    const items = result.items.map(it => ({
      ...it,
      displayValueText: this.formatNum(it.displayValue),
      playerCountDisplay: this.formatNum(it.playerCount),
    }))
    const myRow = result.myRow ? {
      ...result.myRow,
      displayValueText: this.formatNum(result.myRow.displayValue),
      playerCountDisplay: this.formatNum(result.myRow.playerCount),
    } : null

    // 我的真实贡献（mock 模式从本地读）
    const myStats = wx.getStorageSync('lb_my_stats') || { netGain: 0 }
    const myContribution = myStats.netGain >= 0
      ? '+' + this.formatNum(myStats.netGain)
      : this.formatNum(myStats.netGain)

    this.setData({
      items,
      myRow,
      myProvinceCode: myCode,
      myProvince,
      myContribution,
      totalPlayersDisplay: this.formatNum(result.totalPlayers),
    })
  },

  formatNum(n) {
    if (n === undefined || n === null) return '0'
    const abs = Math.abs(n)
    if (abs >= 100000000) return (n / 100000000).toFixed(2).replace(/\.?0+$/, '') + '亿'
    if (abs >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万'
    return Math.round(n).toLocaleString()
  },

  // ============= 省份选择 =============
  onTapChangeProvince() {
    this.setData({
      showPicker: true,
      selectedCode: this.data.myProvinceCode || '',
    })
  },
  closePicker() {
    if (!this.data.myProvinceCode) {
      // 首次进入还没选 → 不允许关闭
      wx.showToast({ title: '请先选择您的家乡', icon: 'none' })
      return
    }
    this.setData({ showPicker: false })
  },
  onPickProvince(e) {
    this.setData({ selectedCode: e.currentTarget.dataset.code })
  },
  confirmProvince() {
    const code = this.data.selectedCode
    if (!code) {
      wx.showToast({ title: '请选择一个省份', icon: 'none' })
      return
    }
    const res = lbApi.setMyProvince(code)
    if (!res.ok) {
      wx.showToast({ title: res.message, icon: 'none' })
      return
    }
    this.setData({ showPicker: false })
    wx.showToast({ title: '已设为家乡', icon: 'success' })
    this.refresh()
  },

  goBack() {
    wx.navigateBack({ delta: 1, fail: () => wx.redirectTo({ url: '/pages/home/home' }) })
  },

  onShareAppMessage() {
    return {
      title: '看看你家乡省份排第几！',
      path: '/pages/leaderboard/leaderboard?fromShare=1',
    }
  },
})
