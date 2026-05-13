// @ts-nocheck
// pages/scratch/scratch.js
const gameService = require('../../utils/game-service')
const { TOOL_CONFIG, TICKET_TYPES, GAME_CONFIG } = require('../../utils/constants')
const audio = require('../../utils/audio')

const REVEAL_RATIO = GAME_CONFIG.scratchRevealRatio

Page({
  data: {
    ticketId: '',
    ticketType: '',
    ticketName: '',
    ticketPrice: 0,
    ticketMaxPrize: 0,
    coinBalance: 0,
    resultLayout: null,
    rewardLayout: '', // 'triple' | 'pair' | 'multiplier' | 'legendary' — 用于 WXML 模板分支

    ticketNo: '',
    periodNo: '',
    playRule: '',

    canvasW: 0,
    canvasH: 0,
    isScratching: false,
    isRevealed: false,
    scratchProgress: 0,
    hintFading: false,

    currentToolLevel: 1,
    currentTool: TOOL_CONFIG[1],
    showToolPanel: false,
    toolList: [],

    showResultPopup: false,
    wonAmount: 0,
    isWin: false,
    isNearMiss: false,
    isBigWin: false,
    resultTitle: '',
    canRebuy: true,
    showShare: false,
    mustShare: false,

    showParticles: false,
    particleList: [],
  },

  onLoad(options) {
    const ticketId = options.ticketId
    if (!ticketId) {
      wx.showToast({ title: '票据丢失', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }
    // 读取 ticket 数据
    const storage = require('../../utils/storage')
    const ticket = storage.getTicket(ticketId)
    if (!ticket) {
      wx.showToast({ title: '票据不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }
    const user = gameService.getUserInfo()
    const preferredLevel = wx.getStorageSync('preferred_tool_level') || user.toolLevel
    const safeLevel = Math.min(preferredLevel, user.toolLevel)

    // v2.1: 从 ticket 自身读 ticketName/price/maxPrize（不再依赖 TICKET_TYPES）
    const ticketName = ticket.ticketName || ticket.ticketType || '刮卡'
    const ticketPrice = ticket.price || 0
    const ticketMaxPrize = ticket.maxPrize || 0

    const toolList = Object.values(TOOL_CONFIG).map(t => ({
      ...t,
      unlocked: t.level <= user.toolLevel,
    }))

    // v2.3: 票号/期号/玩法说明
    const ticketNo = makeTicketNo(ticket.createdAt, ticket.id)
    const periodNo = makePeriodNo()
    const playRule = ruleTextForBaseType(ticket.ticketType)

    this.setData({
      ticketId,
      ticketType: ticket.ticketType,
      ticketName,
      ticketPrice,
      ticketMaxPrize,
      ticketNo,
      periodNo,
      playRule,
      coinBalance: user.coins,
      resultLayout: ticket.result,
      rewardLayout: ticket.result.layout,
      currentToolLevel: safeLevel,
      currentTool: TOOL_CONFIG[safeLevel],
      toolList,
    })

    // 等待页面渲染完再初始化 Canvas
    setTimeout(() => this.initCanvas(), 80)

    // 提示 2 秒后淡出
    setTimeout(() => this.setData({ hintFading: true }), 2000)
  },

  onUnload() {
    audio.stopScratchSound()
  },

  // ============ Canvas 初始化 ============
  async initCanvas() {
    try {
      const dpr = (wx.getWindowInfo && wx.getWindowInfo().pixelRatio) || wx.getSystemInfoSync().pixelRatio || 2
      this.dpr = dpr

      const scratchRes = await this.selectCanvas('#scratchCanvas')

      if (!scratchRes) {
        console.error('[scratch] canvas select failed')
        return
      }

      const width = scratchRes.width
      const height = scratchRes.height
      console.log('[scratch] canvas size', { width, height, dpr })

      const scratchCanvas = scratchRes.node
      scratchCanvas.width = width * dpr
      scratchCanvas.height = height * dpr
      const scratchCtx = scratchCanvas.getContext('2d')
      scratchCtx.scale(dpr, dpr)

      this.scratchCanvas = scratchCanvas
      this.scratchCtx = scratchCtx

      this.setData({ canvasW: width, canvasH: height })

      // 画涂层
      try {
        this.drawCoating(scratchCtx, width, height)
      } catch (e) {
        console.error('drawCoating error', e)
        try {
          scratchCtx.globalCompositeOperation = 'source-over'
          scratchCtx.fillStyle = '#A0A0AA'
          scratchCtx.fillRect(0, 0, width, height)
        } catch (e2) { console.error('coating fallback error', e2) }
      }
    } catch (e) {
      console.error('initCanvas error', e)
    }
  },

  selectCanvas(selector) {
    return new Promise((resolve) => {
      wx.createSelectorQuery()
        .in(this)
        .select(selector)
        .fields({ node: true, size: true })
        .exec(res => resolve(res && res[0]))
    })
  },

  // ============ 奖励层绘制 ============
  drawReward(ctx, w, h) {
    const result = this.data.resultLayout
    if (!result) return

    // 背景
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, w, h)

    // 票面装饰边
    ctx.strokeStyle = '#FFD700'
    ctx.lineWidth = 2
    ctx.strokeRect(8, 8, w - 16, h - 16)

    // 标题区
    ctx.fillStyle = '#1A1A2E'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText(this.data.ticketName, w / 2, 36)
    ctx.font = '14px sans-serif'
    ctx.fillStyle = '#666'
    ctx.fillText(`票价 ${this.data.ticketPrice}  最高奖 ${TICKET_TYPES[this.data.ticketType].maxPrize}`, w / 2, 62)

    switch (result.layout) {
      case 'triple':
      case 'legendary':
        this.drawTripleLayout(ctx, w, h, result)
        break
      case 'pair':
        this.drawPairLayout(ctx, w, h, result)
        break
      case 'multiplier':
        this.drawMultiplierLayout(ctx, w, h, result)
        break
    }
  },

  drawTripleLayout(ctx, w, h, result) {
    // 3x3 网格区域
    const top = 90
    const bottom = h - 20
    const padding = 24
    const gridW = w - padding * 2
    const gridH = bottom - top
    const cellSize = Math.min(gridW / 3, gridH / 3) - 8
    const startX = (w - cellSize * 3 - 16) / 2
    const startY = top + (gridH - cellSize * 3 - 16) / 2
    const isLegendary = result.layout === 'legendary'

    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3)
      const col = i % 3
      const x = startX + col * (cellSize + 8)
      const y = startY + row * (cellSize + 8)

      // 格子背景
      ctx.fillStyle = isLegendary ? '#FFF8DC' : '#F5F5F7'
      this.roundRect(ctx, x, y, cellSize, cellSize, 8)
      ctx.fill()

      // 符号
      ctx.fillStyle = '#1A1A2E'
      ctx.font = `${Math.floor(cellSize * 0.55)}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(result.symbols[i], x + cellSize / 2, y + cellSize / 2)
    }
  },

  drawPairLayout(ctx, w, h, result) {
    const innerW = w - 40
    const startX = 20
    const cellW = (innerW - 16) / 5
    const cellH = 64

    // 我的号码
    ctx.fillStyle = '#666'
    ctx.font = '14px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('我的号码', startX + 4, 100)

    const myY = 116
    for (let i = 0; i < 5; i++) {
      const x = startX + i * (cellW + 4)
      ctx.fillStyle = '#FFF8DC'
      this.roundRect(ctx, x, myY, cellW, cellH, 8)
      ctx.fill()
      ctx.fillStyle = '#1A1A2E'
      ctx.font = 'bold 24px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(result.myNumbers[i]), x + cellW / 2, myY + cellH / 2 - 6)

      // 奖金标
      ctx.fillStyle = result.myPrizes[i] > 0 ? '#FF6B35' : '#AAA'
      ctx.font = '12px sans-serif'
      const prizeText = result.myPrizes[i] > 0 ? `¥${result.myPrizes[i]}` : '—'
      ctx.fillText(prizeText, x + cellW / 2, myY + cellH - 14)
    }

    // 中奖号码
    ctx.fillStyle = '#666'
    ctx.font = '14px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('中奖号码', startX + 4, myY + cellH + 32)

    const winY = myY + cellH + 48
    for (let i = 0; i < 5; i++) {
      const x = startX + i * (cellW + 4)
      ctx.fillStyle = '#FFE0B2'
      this.roundRect(ctx, x, winY, cellW, cellH, 8)
      ctx.fill()
      ctx.fillStyle = '#1A1A2E'
      ctx.font = 'bold 24px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(result.winNumbers[i]), x + cellW / 2, winY + cellH / 2)
    }

    // 结果文字
    ctx.fillStyle = result.wonAmount > 0 ? '#4CAF50' : '#999'
    ctx.font = 'bold 16px sans-serif'
    ctx.textAlign = 'center'
    const summary = result.wonAmount > 0
      ? `匹配 ${result.matchedCount} 对 ¥${result.wonAmount}`
      : '未匹配'
    ctx.fillText(summary, w / 2, winY + cellH + 32)
  },

  drawMultiplierLayout(ctx, w, h, result) {
    const top = 100
    const rowH = 80
    const padding = 20
    const innerW = w - padding * 2

    for (let i = 0; i < 3; i++) {
      const r = result.rows[i]
      const y = top + i * (rowH + 12)

      // 基础奖盒子
      const baseW = innerW * 0.55
      ctx.fillStyle = '#FFF8DC'
      this.roundRect(ctx, padding, y, baseW, rowH, 10)
      ctx.fill()
      ctx.fillStyle = '#666'
      ctx.font = '14px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('基础奖', padding + baseW / 2, y + 18)
      ctx.fillStyle = '#1A1A2E'
      ctx.font = 'bold 28px sans-serif'
      ctx.fillText(`¥${r.base}`, padding + baseW / 2, y + rowH - 26)

      // × 符号
      ctx.fillStyle = '#888'
      ctx.font = 'bold 22px sans-serif'
      ctx.fillText('×', padding + baseW + (innerW - baseW) * 0.1, y + rowH / 2)

      // 倍率盒子
      const multX = padding + baseW + (innerW - baseW) * 0.2
      const multW = innerW - (multX - padding) - 4
      const multColor = r.multiplier === 5 ? '#FF6B35' : '#FFE0B2'
      ctx.fillStyle = multColor
      this.roundRect(ctx, multX, y, multW, rowH, 10)
      ctx.fill()
      ctx.fillStyle = '#666'
      ctx.font = '14px sans-serif'
      ctx.fillText('倍率', multX + multW / 2, y + 18)
      ctx.fillStyle = r.multiplier === 5 ? '#FFFFFF' : '#1A1A2E'
      ctx.font = 'bold 28px sans-serif'
      ctx.fillText(`×${r.multiplier}`, multX + multW / 2, y + rowH - 26)
    }

    // 总计
    const totalY = top + 3 * (rowH + 12) + 6
    ctx.fillStyle = result.wonAmount > 0 ? '#4CAF50' : '#999'
    ctx.font = 'bold 18px sans-serif'
    ctx.textAlign = 'center'
    const totalText = result.hasX5
      ? `总计 ¥${result.totalPrize / 2} × 2 = ¥${result.totalPrize}`
      : `总计 ¥${result.totalPrize}`
    ctx.fillText(totalText, w / 2, totalY)
  },

  // roundRect: 微信 Canvas 2D 的原生 roundRect 要求 radii 是数组，
  // 不同版本兼容性参差，直接用 arcTo 自绘最稳。
  roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + rr, y)
    ctx.arcTo(x + w, y, x + w, y + h, rr)
    ctx.arcTo(x + w, y + h, x, y + h, rr)
    ctx.arcTo(x, y + h, x, y, rr)
    ctx.arcTo(x, y, x + w, y, rr)
    ctx.closePath()
  },

  // ============ 涂层 ============
  drawCoating(ctx, w, h) {
    // 复位 composite，以防重玩时遗留 destination-out
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, w, h)
    // 主体灰色
    const grad = ctx.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, '#B8B8C0')
    grad.addColorStop(0.5, '#A0A0AA')
    grad.addColorStop(1, '#888892')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // 噪点
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * w
      const y = Math.random() * h
      const a = Math.random() * 0.25
      ctx.fillStyle = `rgba(0,0,0,${a})`
      ctx.fillRect(x, y, 2, 2)
    }

    // 提示文字
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.font = 'bold 28px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('刮 开 此 处', w / 2, h / 2 - 12)
    ctx.font = '16px sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.fillText('手指滑动刮除涂层', w / 2, h / 2 + 16)
  },

  // ============ 触摸刮除 ============
  onTouchStart(e) {
    if (this.data.isRevealed) return
    const t = e.touches[0]
    const x = t.x
    const y = t.y
    this.lastX = x
    this.lastY = y
    this.setData({ isScratching: true, hintFading: true })
    this.scratchAt(x, y)
    audio.startScratchSound(this.data.currentToolLevel)
  },

  onTouchMove(e) {
    if (this.data.isRevealed || !this.data.isScratching) return
    const t = e.touches[0]
    const x = t.x
    const y = t.y
    this.scratchAt(x, y)
    this.lastX = x
    this.lastY = y
    this.throttledCheckProgress()
  },

  onTouchEnd() {
    this.setData({ isScratching: false })
    this.lastX = null
    this.lastY = null
    audio.stopScratchSound()
    // 最后一次进度检测
    this.checkProgress()
  },

  scratchAt(x, y) {
    if (!this.scratchCtx) return
    const ctx = this.scratchCtx
    const cfg = TOOL_CONFIG[this.data.currentToolLevel]
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = '#000'
    ctx.strokeStyle = '#000'

    if (cfg.brushShape === 'fullRow') {
      // 气枪：整行刮除
      this.scratchFullRow(ctx, y)
      return
    }

    if (cfg.brushShape === 'circle') {
      ctx.beginPath()
      ctx.arc(x, y, cfg.brushRadius, 0, Math.PI * 2)
      ctx.fill()
      if (this.lastX != null && this.lastY != null) {
        ctx.lineWidth = cfg.brushRadius * 2
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(this.lastX, this.lastY)
        ctx.lineTo(x, y)
        ctx.stroke()
        // 电动刮刀：填充小缺口
        if (cfg.autoFillGap) {
          const dist = Math.hypot(x - this.lastX, y - this.lastY)
          if (dist < cfg.autoFillMaxGap) {
            for (let t = 0.25; t <= 0.75; t += 0.25) {
              const ix = this.lastX + (x - this.lastX) * t
              const iy = this.lastY + (y - this.lastY) * t
              ctx.beginPath()
              ctx.arc(ix, iy, cfg.brushRadius * 0.9, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        }
      }
    } else if (cfg.brushShape === 'roundRect') {
      const rw = cfg.roundRectWidth
      const rh = cfg.roundRectHeight
      ctx.fillRect(x - rw / 2, y - rh / 2, rw, rh)
      if (this.lastX != null && this.lastY != null) {
        ctx.lineWidth = rh
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(this.lastX, this.lastY)
        ctx.lineTo(x, y)
        ctx.stroke()
      }
    }
  },

  scratchFullRow(ctx, y) {
    const w = this.data.canvasW
    const h = this.data.canvasH
    const rows = (this.data.ticketType === 'pair') ? 2 : 3
    const rowHeight = h / rows
    const cur = Math.floor(y / rowHeight)
    ctx.fillRect(0, cur * rowHeight, w, rowHeight)
  },

  // ============ 进度检测 ============
  throttledCheckProgress() {
    const now = Date.now()
    if (this._lastCheckTime && now - this._lastCheckTime < 300) return
    this._lastCheckTime = now
    this.checkProgress()
  },

  checkProgress() {
    if (this.data.isRevealed || !this.scratchCanvas) return
    try {
      const ctx = this.scratchCtx
      const dpr = this.dpr || 2
      const w = this.data.canvasW
      const h = this.data.canvasH
      // 降采样：每 8 个 css 像素取一个
      const step = 8
      const sw = Math.floor(w / step)
      const sh = Math.floor(h / step)
      // 取整张图但只采样部分像素
      const img = ctx.getImageData(0, 0, w * dpr, h * dpr)
      const data = img.data
      let transparent = 0
      let total = 0
      for (let row = 0; row < sh; row++) {
        for (let col = 0; col < sw; col++) {
          const px = Math.floor(col * step * dpr)
          const py = Math.floor(row * step * dpr)
          const idx = (py * w * dpr + px) * 4 + 3
          total++
          if (data[idx] < 10) transparent++
        }
      }
      const ratio = total > 0 ? transparent / total : 0
      this.setData({ scratchProgress: Math.round(ratio * 100) })
      if (ratio >= REVEAL_RATIO) {
        this.autoReveal()
      }
    } catch (e) {
      // getImageData 失败：降级，给出"立即揭示"按钮
      console.warn('getImageData failed', e)
    }
  },

  // ============ 自动揭示 ============
  autoReveal() {
    if (this.data.isRevealed) return
    this.setData({ isRevealed: true, isScratching: false })

    const ctx = this.scratchCtx
    const w = this.data.canvasW
    const h = this.data.canvasH
    const cx = w / 2, cy = h / 2
    const maxR = Math.hypot(cx, cy)

    const startT = Date.now()
    const duration = 220

    const tick = () => {
      const t = (Date.now() - startT) / duration
      if (t >= 1) {
        ctx.globalCompositeOperation = 'source-over'
        ctx.clearRect(0, 0, w, h)
        this.onRevealComplete()
        return
      }
      // 用 destination-out 不断画大圆，剩余涂层环状收缩
      ctx.globalCompositeOperation = 'destination-out'
      const r = maxR * (0.4 + t * 0.65)
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      // 用 setTimeout 模拟 rAF（小程序 type=2d canvas 有 requestAnimationFrame）
      if (this.scratchCanvas && this.scratchCanvas.requestAnimationFrame) {
        this.scratchCanvas.requestAnimationFrame(tick)
      } else {
        setTimeout(tick, 16)
      }
    }
    tick()
  },

  onRevealComplete() {
    // 调用结算
    const res = gameService.revealTicket(this.data.ticketId)
    if (!res.ok) {
      wx.showToast({ title: res.message || '结算失败', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1000)
      return
    }

    const ticketPrice = this.data.ticketPrice
    const isBigWin = res.wonAmount >= ticketPrice * GAME_CONFIG.bigWinMultiplier
    const mustShare = this.data.ticketType === 'legendary' && res.wonAmount >= 5000

    let title = ''
    if (res.wonAmount > 0) title = isBigWin ? `恭喜中奖 ${res.wonAmount} 金币！` : `中奖 ${res.wonAmount} 金币`
    else if (res.isNearMiss) title = '差一点！'
    else title = '未中奖'

    // 检查再刮一张的条件
    const canRebuy = res.newCoinBalance >= ticketPrice && this.data.ticketType !== 'legendary'

    // 中奖粒子
    if (res.wonAmount > 0) {
      this.spawnWinParticles(isBigWin)
      audio.vibrateHeavy()
    } else if (res.isNearMiss) {
      audio.vibrateLight()
    }

    // v2.1: 如果本次揭示触发了新解锁，记录到 storage 让 store 页弹仪式
    if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
      const newest = res.newlyUnlocked[res.newlyUnlocked.length - 1]
      wx.setStorageSync('pending_unlock_ceremony', {
        levelId: newest.id,
        fromLevelId: gameService.getUserInfo().currentLevelId,
        ts: Date.now(),
      })
    }

    // v2.2: 上报排行榜事件（mock 模式本地累加，真实模式发到服务端）
    try {
      const lbApi = require('../../utils/leaderboard-api')
      lbApi.reportReveal({
        ticketId: this.data.ticketId,
        price: ticketPrice,
        wonAmount: res.wonAmount,
      })
    } catch (e) { /* 静默 */ }

    setTimeout(() => {
      this.setData({
        showResultPopup: true,
        wonAmount: res.wonAmount,
        isWin: res.isWin,
        isNearMiss: res.isNearMiss,
        isBigWin,
        resultTitle: title,
        coinBalance: res.newCoinBalance,
        canRebuy,
        showShare: res.wonAmount >= ticketPrice * GAME_CONFIG.bigWinMultiplier,
        mustShare,
      })
    }, 400)
  },

  spawnWinParticles(isBig) {
    const colors = isBig
      ? ['#FFD700', '#FF6B35', '#FFFFFF', '#FFA000', '#FF4444']
      : ['#FFD700', '#FFA000', '#FFFFFF']
    const count = isBig ? 40 : 20
    const list = []
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const dist = 200 + Math.random() * 200
      list.push({
        x: 50 + (Math.random() - 0.5) * 8,
        y: 40 + (Math.random() - 0.5) * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.floor(Math.random() * 200),
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
      })
    }
    this.setData({ particleList: list, showParticles: true })
    setTimeout(() => this.setData({ showParticles: false, particleList: [] }), 1200)
  },

  // ============ 再刮一张 ============
  onRebuy() {
    // v2.1: 用 storage 里的当前 ticket 拿到 ticketId 再刮一张同款
    const storage = require('../../utils/storage')
    const curTicket = storage.getTicket(this.data.ticketId)
    const sameTicketId = curTicket && curTicket.ticketId
    if (!sameTicketId) {
      wx.showToast({ title: '票配置丢失', icon: 'none' })
      return
    }
    const res = gameService.buyTicket(sameTicketId)
    if (!res.ok) {
      wx.showToast({ title: res.message, icon: 'none' })
      return
    }
    // 重置状态，重新初始化页面
    this.setData({
      ticketId: res.ticket.id,
      resultLayout: res.ticket.result,
      rewardLayout: res.ticket.result.layout,
      coinBalance: gameService.getUserInfo().coins,
      isRevealed: false,
      isScratching: false,
      scratchProgress: 0,
      showResultPopup: false,
      wonAmount: 0,
      hintFading: false,
    })
    this.lastX = null
    this.lastY = null

    // 重绘涂层（奖励层已通过 setData 由 WXML 自动渲染）
    const w = this.data.canvasW
    const h = this.data.canvasH
    this.drawCoating(this.scratchCtx, w, h)
    // 重置提示淡出
    setTimeout(() => this.setData({ hintFading: true }), 2000)
  },

  // ============ 工具切换 ============
  toggleToolPanel() {
    this.setData({ showToolPanel: !this.data.showToolPanel })
  },
  onSelectTool(e) {
    const level = parseInt(e.currentTarget.dataset.level)
    const user = gameService.getUserInfo()
    if (level > user.toolLevel) {
      wx.showToast({ title: '未解锁', icon: 'none' })
      return
    }
    wx.setStorageSync('preferred_tool_level', level)
    this.setData({
      currentToolLevel: level,
      currentTool: TOOL_CONFIG[level],
      showToolPanel: false,
    })
  },

  // ============ 返回 ============
  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => wx.reLaunch({ url: '/pages/index/index' }),
    })
  },

  // ============ 分享 ============
  onShareClick() {
    // 走 open-type=share
  },
  onShareAppMessage() {
    const won = this.data.wonAmount
    return {
      title: won > 0 ? `我在刮刮乐中了 ${won} 金币！` : '来一起刮刮乐',
      path: '/pages/home/home?fromShare=1',
    }
  },
})

// ============== v2.3 辅助函数 ==============
function makeTicketNo(createdAt, ticketId) {
  const d = new Date(createdAt || Date.now())
  const datePart = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  let h = 0
  for (let i = 0; i < (ticketId || '').length; i++) {
    h = ((h << 5) - h) + ticketId.charCodeAt(i)
  }
  const seq = String(Math.abs(h) % 999999).padStart(6, '0')
  return `${datePart}-${seq}`
}

function makePeriodNo() {
  const now = new Date()
  const year = now.getFullYear()
  const jan1 = new Date(year, 0, 1)
  const weekNo = Math.floor((now.getTime() - jan1.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1
  return `${year}-${String(weekNo).padStart(2, '0')} 期`
}

function ruleTextForBaseType(baseType) {
  switch (baseType) {
    case 'triple': return '玩法：刮出 3 个相同图符即中奖，奖金对应该图符'
    case 'pair': return '玩法：我的号码与中奖号码相同即中，多个匹配累加'
    case 'multiplier': return '玩法：基础奖 × 倍率 = 实际奖金，出现 ×5 全票翻倍'
    case 'symbol_match': return '玩法：刮出指定图符即中该格奖金，多格累加'
    case 'bigger': return '玩法：我的分数大于对手即赢该局奖金，胜局奖金累加'
    case 'sum_target': return '玩法：刮出两数相加等于目标即中该行奖金'
    case 'legendary': return '玩法：限定传说票，每日 1 张，超级大奖等你来'
    default: return '请刮开涂层查看玩法'
  }
}
