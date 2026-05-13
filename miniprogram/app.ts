// @ts-nocheck
// app.ts
const gameService = require('./utils/game-service')
const levelService = require('./utils/level-service')

App<any>({
  globalData: {
    userInfo: null,
    isFirstLaunch: true,
    levelConfigs: null,
    ticketConfigs: null,
  },

  onLaunch() {
    const userInfo = gameService.login()
    this.globalData.userInfo = userInfo

    // 预加载配置（运行时直接访问 globalData 避免重复 require）
    const { LEVELS } = require('./config/levels')
    const { TICKETS } = require('./config/tickets')
    this.globalData.levelConfigs = LEVELS
    this.globalData.ticketConfigs = TICKETS

    // 启动时检查解锁状态（处理离线达成解锁条件的情况）
    levelService.checkUnlocks()

    // 第二次以上启动直接跳店铺（PRD §A5.2：首页只看一次）
    // 注：这里不能直接 redirectTo，因为 app.onLaunch 时还没有 currentRoute
    // 改在第一个 page 的 onLoad 里处理：home.ts 自动 redirect 到 store
    // 不过 MVP 简化：首页本身就是入口，next page 由用户点"进入店铺"触发
  },

  _listeners: {},
  on(evt: string, fn: Function) {
    if (!this._listeners[evt]) this._listeners[evt] = []
    this._listeners[evt].push(fn)
  },
  off(evt: string, fn: Function) {
    if (!this._listeners[evt]) return
    this._listeners[evt] = this._listeners[evt].filter((f: Function) => f !== fn)
  },
  emit(evt: string, payload?: any) {
    (this._listeners[evt] || []).forEach((fn: Function) => {
      try { fn(payload) } catch (e) { console.error(e) }
    })
  },
})
