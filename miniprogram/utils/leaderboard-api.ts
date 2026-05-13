// @ts-nocheck
// 排行榜 API · v2.2
// 双模式：
//   - useMock=true：本地生成假数据，便于无服务端时调 UI
//   - useMock=false：调真实服务端
// 切换：改 config.useMock 即可

const { PROVINCES, getProvince } = require('../config/provinces')

const CONFIG = {
  /** 切到 false 即可对接真实服务端 */
  useMock: true,
  baseUrl: 'https://your-server.example.com',  // TODO: 部署后填真实地址
  timeout: 8000,
}

const STORAGE_KEYS = {
  myProvince: 'lb_my_province',
  mockSeed: 'lb_mock_seed',
  myStats: 'lb_my_stats',
}

// ============== 平滑公式（与服务端一致） ==============

function smoothDisplay(netGain: number) {
  return Math.sqrt(Math.max(netGain, 0) + 10000) * 1000
}

// ============== Mock 数据生成 ==============

// 使用 seeded random 让每次启动看到的"虚拟数据"稳定（不会刷新就变）
function mulberry32(seed) {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0
    let t = seed
    t = Math.imul(t ^ t >>> 15, t | 1)
    t ^= t + Math.imul(t ^ t >>> 7, t | 61)
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

function getOrCreateMockSeed() {
  let s = wx.getStorageSync(STORAGE_KEYS.mockSeed)
  if (!s) {
    s = Math.floor(Math.random() * 1e9)
    wx.setStorageSync(STORAGE_KEYS.mockSeed, s)
  }
  return s
}

/** 按省份人口加权生成假数据 */
function generateMockLeaderboard() {
  const seed = getOrCreateMockSeed()
  const rand = mulberry32(seed)
  const myStats = wx.getStorageSync(STORAGE_KEYS.myStats) || { netGain: 0, totalWon: 0, totalScratched: 0 }
  const myProvince = wx.getStorageSync(STORAGE_KEYS.myProvince) || ''

  const items = PROVINCES.map(p => {
    // 种子玩家数：人口 × 0.0005 × random(0.5, 1.5)
    const seedPlayerCount = Math.round(p.population * 0.0005 * (0.5 + rand()) * 10000)
    // 种子净收益：对数正态分布
    const seedNetGain = Math.round(seedPlayerCount * (800 + rand() * 1700))

    // 如果是我所在省份，叠加真实数据
    const realNetGain = (p.code === myProvince) ? myStats.netGain : 0
    const realPlayerInc = (p.code === myProvince && myStats.totalScratched > 0) ? 1 : 0

    const netGain = seedNetGain + realNetGain
    const playerCount = seedPlayerCount + realPlayerInc

    return {
      code: p.code,
      name: p.name,
      fullName: p.fullName,
      emoji: p.emoji,
      netGain,
      playerCount,
      displayValue: smoothDisplay(netGain),
    }
  })

  // 按 displayValue 排序
  items.sort((a, b) => b.displayValue - a.displayValue)
  items.forEach((it, i) => { it.rank = i + 1 })
  return items
}

// ============== Public API ==============

/** 获取我的省份代码 */
function getMyProvince() {
  return wx.getStorageSync(STORAGE_KEYS.myProvince) || ''
}

/** 设置我的省份（首次/月切） */
function setMyProvince(code) {
  const p = getProvince(code)
  if (!p) return { ok: false, message: '无效省份' }
  wx.setStorageSync(STORAGE_KEYS.myProvince, code)
  // mock 模式同步到 myStats
  return { ok: true }
}

/** 拿排行榜（按 displayValue 排序） + 我的排名 */
async function getLeaderboard() {
  if (CONFIG.useMock) {
    const items = generateMockLeaderboard()
    const myCode = getMyProvince()
    const myRow = myCode ? items.find(it => it.code === myCode) : null
    const totalPlayers = items.reduce((s, it) => s + it.playerCount, 0)
    return { ok: true, items, myRow, totalPlayers }
  }
  // 真实服务端
  return await request('GET', '/api/leaderboard/province', { province: getMyProvince() })
}

/** 上报刮票揭示事件（玩家中奖时调用） */
async function reportReveal(payload) {
  // payload = { ticketId, price, wonAmount }
  if (CONFIG.useMock) {
    // mock 模式：本地累加 myStats
    const cur = wx.getStorageSync(STORAGE_KEYS.myStats) || { netGain: 0, totalWon: 0, totalScratched: 0 }
    cur.netGain += (payload.wonAmount - payload.price)
    cur.totalWon += payload.wonAmount
    cur.totalScratched += 1
    wx.setStorageSync(STORAGE_KEYS.myStats, cur)
    return { ok: true }
  }
  return await request('POST', '/api/event/reveal', payload)
}

/** HTTP 请求封装 */
function request(method, path, body) {
  return new Promise((resolve) => {
    wx.request({
      url: CONFIG.baseUrl + path,
      method,
      data: body || {},
      timeout: CONFIG.timeout,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (wx.getStorageSync('auth_token') || ''),
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data && res.data.code === 0) {
          resolve({ ok: true, ...res.data.data })
        } else {
          resolve({ ok: false, message: res.data?.message || '请求失败' })
        }
      },
      fail: (err) => resolve({ ok: false, message: err.errMsg || '网络异常' }),
    })
  })
}

module.exports = {
  CONFIG,
  PROVINCES,
  getMyProvince,
  setMyProvince,
  getLeaderboard,
  reportReveal,
  smoothDisplay,
}
