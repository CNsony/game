// @ts-nocheck
// 结果生成器 · v2.1（配置驱动）
// 从 TicketConfig.prizeTable 读概率与奖金，不再依赖硬编码常量
// 三种玩法 (triple/pair/multiplier) + 传说票

const { PRICING_RULES } = require('../config/pricing-rules')

const DEFAULT_TRIPLE_SYMBOLS = ['💎', '🌟', '🔔', '🍀', '🎯', '💰']

// ---------- 工具 ----------
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
function weightedRandom(items) {
  const totalW = items.reduce((s, x) => s + x.weight, 0)
  let r = Math.random() * totalW
  for (const it of items) {
    r -= it.weight
    if (r <= 0) return it.value
  }
  return items[items.length - 1].value
}
function pityBonus(counter) {
  return Math.min(counter * PRICING_RULES.pity.stepBonus, PRICING_RULES.pity.maxBonus)
}

// ============== 入口 ==============

/** v2.1 主入口：根据 TicketConfig 生成结果 */
function generateFromConfig(ticketCfg, user) {
  const roll = Math.random()
  const isFirst = (user.totalScratched || 0) === 0
  const baseType = ticketCfg.baseType

  const counter = (baseType === 'legendary')
    ? (user.legendaryGuaranteeCounter || 0)
    : (user.guaranteeCounter || 0)

  switch (baseType) {
    case 'triple':
      return generateTriple(roll, counter, isFirst, ticketCfg)
    case 'pair':
      return generatePair(roll, counter, isFirst, ticketCfg)
    case 'multiplier':
      return generateMultiplier(roll, counter, isFirst, ticketCfg)
    case 'legendary':
      return generateLegendary(roll, counter, ticketCfg)
    case 'symbol_match':
      return generateSymbolMatch(roll, counter, isFirst, ticketCfg)
    case 'bigger':
      return generateBigger(roll, counter, isFirst, ticketCfg)
    case 'sum_target':
      return generateSumTarget(roll, counter, isFirst, ticketCfg)
    default:
      return generateTriple(roll, counter, isFirst, ticketCfg)
  }
}

// ============== Triple ==============

function generateTriple(roll, counter, isFirst, cfg) {
  const symbols = cfg.symbols || DEFAULT_TRIPLE_SYMBOLS
  const table = cfg.prizeTable

  if (isFirst) {
    const tier = table[Math.min(2, table.length - 1)] || table[0]
    return makeTripleWin(tier.symbol || symbols[0], tier.prize, symbols, false)
  }

  if (counter >= PRICING_RULES.pity.hardThreshold) {
    const tier = table[1] || table[0]
    return makeTripleWin(tier.symbol || symbols[0], tier.prize, symbols, false)
  }
  if (counter >= PRICING_RULES.pity.softThreshold) {
    const tier = table[Math.floor(table.length / 2)] || table[0]
    return makeTripleWin(tier.symbol || symbols[0], tier.prize, symbols, false)
  }

  const effRoll = roll * (1 - pityBonus(counter))
  let acc = 0
  for (const tier of table) {
    acc += tier.probability
    if (effRoll < acc) {
      return makeTripleWin(tier.symbol || symbols[Math.floor(Math.random() * symbols.length)], tier.prize, symbols, false)
    }
  }

  const nearRate = cfg.nearMissRate ?? PRICING_RULES.defaultNearMissRate
  if (Math.random() < nearRate) return makeTripleNearMiss(symbols)
  return makeTripleLose(symbols)
}

function makeTripleWin(targetSymbol, prize, allSymbols, isLegendary) {
  const symbols = []
  for (let i = 0; i < 3; i++) symbols.push(targetSymbol)
  const others = allSymbols.filter(s => s !== targetSymbol)
  while (symbols.length < 9) {
    const s = others[Math.floor(Math.random() * others.length)]
    const cur = symbols.filter(x => x === s).length
    if (cur < 2) symbols.push(s)
  }
  shuffle(symbols)
  return {
    layout: isLegendary ? 'legendary' : 'triple',
    symbols, wonAmount: prize,
    isWin: true, isNearMiss: false,
    targetSymbol,
  }
}

function makeTripleNearMiss(allSymbols) {
  const near = allSymbols[Math.floor(Math.random() * allSymbols.length)]
  const symbols = [near, near]
  const others = allSymbols.filter(s => s !== near)
  while (symbols.length < 9) {
    const s = others[Math.floor(Math.random() * others.length)]
    const cur = symbols.filter(x => x === s).length
    if (cur < 2) symbols.push(s)
  }
  shuffle(symbols)
  for (let i = 0; i < 8; i++) {
    if (symbols[i] === near && symbols[i + 1] === near) {
      for (let k = 0; k < 9; k++) {
        if (symbols[k] !== near && k !== i && k !== i + 1) {
          ;[symbols[i], symbols[k]] = [symbols[k], symbols[i]]
          break
        }
      }
      break
    }
  }
  return { layout: 'triple', symbols, wonAmount: 0, isWin: false, isNearMiss: true, nearSymbol: near }
}

function makeTripleLose(allSymbols) {
  const symbols = []
  const counts = {}
  while (symbols.length < 9) {
    const s = allSymbols[Math.floor(Math.random() * allSymbols.length)]
    counts[s] = (counts[s] || 0) + 1
    if (counts[s] <= 2) symbols.push(s)
    else counts[s]--
  }
  shuffle(symbols)
  return { layout: 'triple', symbols, wonAmount: 0, isWin: false, isNearMiss: false }
}

// ============== Pair ==============

function generatePair(roll, counter, isFirst, cfg) {
  const range = cfg.numberRange || [1, 30]
  const pairCount = cfg.pairCount || 5
  const table = cfg.prizeTable

  if (isFirst) {
    const tier = table[1] || table[0]
    return makePairWin(tier.matchCount, tier.prize, range, pairCount)
  }

  if (counter >= PRICING_RULES.pity.hardThreshold) {
    const tier = table[1] || table[0]
    return makePairWin(tier.matchCount, tier.prize, range, pairCount)
  }
  if (counter >= PRICING_RULES.pity.softThreshold) {
    const tier = table[table.length - 1] || table[0]
    return makePairWin(tier.matchCount, tier.prize, range, pairCount)
  }

  const effRoll = roll * (1 - pityBonus(counter))
  let acc = 0
  for (const tier of table) {
    acc += tier.probability
    if (effRoll < acc) {
      return makePairWin(tier.matchCount, tier.prize, range, pairCount)
    }
  }

  const nearRate = cfg.nearMissRate ?? PRICING_RULES.defaultNearMissRate
  if (Math.random() < nearRate) return makePairNearMiss(range, pairCount)
  return makePairLose(range, pairCount)
}

function makePairWin(matchCount, targetPrize, range, pairCount) {
  const matched = []
  const prizes = []
  let total = 0
  for (let i = 0; i < matchCount; i++) {
    let n
    do { n = randomInt(range[0], range[1]) } while (matched.includes(n))
    matched.push(n)
    const share = targetPrize / matchCount
    const prize = Math.max(10, Math.round(share * (0.7 + Math.random() * 0.6)))
    prizes.push(prize)
    total += prize
  }
  const myNumbers = [...matched]
  while (myNumbers.length < pairCount) {
    const n = randomInt(range[0], range[1])
    if (!myNumbers.includes(n)) myNumbers.push(n)
  }
  const winNumbers = [...matched]
  while (winNumbers.length < pairCount) {
    const n = randomInt(range[0], range[1])
    if (!winNumbers.includes(n) && !myNumbers.slice(matchCount).includes(n)) winNumbers.push(n)
  }
  shuffle(myNumbers); shuffle(winNumbers)
  const myPrizes = myNumbers.map(n => {
    const idx = matched.indexOf(n)
    return idx >= 0 ? prizes[idx] : 0
  })
  return {
    layout: 'pair', myNumbers, winNumbers, myPrizes,
    matchedCount: matchCount, wonAmount: total,
    isWin: true, isNearMiss: false,
  }
}

function makePairNearMiss(range, pairCount) {
  const near = randomInt(range[0] + 1, range[1] - 1)
  const myNumbers = [near]
  const winNumbers = [near + (Math.random() > 0.5 ? 1 : -1)]
  while (myNumbers.length < pairCount) {
    const n = randomInt(range[0], range[1])
    if (!myNumbers.includes(n) && !winNumbers.includes(n)) myNumbers.push(n)
  }
  while (winNumbers.length < pairCount) {
    const n = randomInt(range[0], range[1])
    if (!winNumbers.includes(n) && !myNumbers.includes(n)) winNumbers.push(n)
  }
  shuffle(myNumbers); shuffle(winNumbers)
  return {
    layout: 'pair', myNumbers, winNumbers,
    myPrizes: new Array(pairCount).fill(0),
    matchedCount: 0, wonAmount: 0, isWin: false, isNearMiss: true,
  }
}

function makePairLose(range, pairCount) {
  const myNumbers = []
  const winNumbers = []
  while (myNumbers.length < pairCount) {
    const n = randomInt(range[0], range[1])
    if (!myNumbers.includes(n)) myNumbers.push(n)
  }
  while (winNumbers.length < pairCount) {
    const n = randomInt(range[0], range[1])
    if (!winNumbers.includes(n) && !myNumbers.includes(n)) winNumbers.push(n)
  }
  return {
    layout: 'pair', myNumbers, winNumbers,
    myPrizes: new Array(pairCount).fill(0),
    matchedCount: 0, wonAmount: 0, isWin: false, isNearMiss: false,
  }
}

// ============== Multiplier ==============

function generateMultiplier(roll, counter, isFirst, cfg) {
  const basePrizes = cfg.basePrizes
  const multipliers = cfg.multipliers
  const targetMaxPrize = cfg.maxPrize

  if (isFirst) return makeMultiplierTargeted(targetMaxPrize * 0.3, basePrizes, multipliers)
  if (counter >= PRICING_RULES.pity.hardThreshold)
    return makeMultiplierTargeted(targetMaxPrize * 0.4, basePrizes, multipliers)
  if (counter >= PRICING_RULES.pity.softThreshold)
    return makeMultiplierTargeted(targetMaxPrize * 0.15, basePrizes, multipliers)

  return makeMultiplierNormal(basePrizes, multipliers, cfg)
}

function makeMultiplierTargeted(targetPrize, basePrizes, multipliers) {
  let attempts = 0
  while (attempts < 80) {
    const rows = []
    let hasX5 = false
    for (let i = 0; i < 3; i++) {
      const base = weightedRandom(basePrizes)
      const mult = weightedRandom(multipliers)
      if (mult === 5) hasX5 = true
      rows.push({ base, multiplier: mult, rowPrize: base * mult })
    }
    let total = rows.reduce((s, r) => s + r.rowPrize, 0)
    if (hasX5) total *= 2
    if (total >= targetPrize * 0.7 && total <= targetPrize * 1.3) {
      return { layout: 'multiplier', rows, hasX5, totalPrize: total, wonAmount: total, isWin: true, isNearMiss: false }
    }
    attempts++
  }
  const rows = [
    { base: basePrizes[1].value, multiplier: 2, rowPrize: basePrizes[1].value * 2 },
    { base: basePrizes[0].value, multiplier: 3, rowPrize: basePrizes[0].value * 3 },
    { base: basePrizes[2].value, multiplier: 2, rowPrize: basePrizes[2].value * 2 },
  ]
  const total = rows.reduce((s, r) => s + r.rowPrize, 0)
  return { layout: 'multiplier', rows, hasX5: false, totalPrize: total, wonAmount: total, isWin: true, isNearMiss: false }
}

function makeMultiplierNormal(basePrizes, multipliers, cfg) {
  const rows = []
  let hasX5 = false
  for (let i = 0; i < 3; i++) {
    const base = weightedRandom(basePrizes)
    const mult = weightedRandom(multipliers)
    if (mult === 5) hasX5 = true
    rows.push({ base, multiplier: mult, rowPrize: base * mult })
  }
  let total = rows.reduce((s, r) => s + r.rowPrize, 0)
  if (hasX5) total *= 2
  const isWin = total >= cfg.price
  const isNearMiss = !isWin && !hasX5 && Math.random() < (cfg.nearMissRate || 0.3)
  return {
    layout: 'multiplier',
    rows, hasX5, totalPrize: total, wonAmount: total,
    isWin, isNearMiss,
  }
}

// ============== Legendary ==============

function generateLegendary(roll, counter, cfg) {
  const table = cfg.prizeTable
  const symbols = cfg.symbols || DEFAULT_TRIPLE_SYMBOLS

  if (counter >= PRICING_RULES.pity.legendaryThreshold) {
    const tier = table[table.length - 1] || table[0]
    const targetSymbol = symbols[Math.floor(Math.random() * symbols.length)]
    return makeTripleWin(targetSymbol, tier.prize, symbols, true)
  }

  const effRoll = roll * (1 - Math.min(counter * 0.05, 0.3))
  let acc = 0
  for (const tier of table) {
    acc += tier.probability
    if (effRoll < acc) {
      const targetSymbol = symbols[Math.floor(Math.random() * symbols.length)]
      return makeTripleWin(targetSymbol, tier.prize, symbols, true)
    }
  }

  const nearRate = cfg.nearMissRate ?? PRICING_RULES.legendaryNearMissRate
  if (Math.random() < nearRate) {
    const r = makeTripleNearMiss(symbols)
    r.layout = 'legendary'
    return r
  }
  const r = makeTripleLose(symbols)
  r.layout = 'legendary'
  return r
}

// ============== Symbol Match（卡通玩法） ==============
function generateSymbolMatch(roll, counter, isFirst, cfg) {
  const target = cfg.targetSymbol
  const decoys = cfg.decoySymbols
  const grid = cfg.gridSize || 9
  const table = cfg.prizeTable

  // 决定中奖档（首张/保底/正常）
  let winTier = null
  if (isFirst) winTier = table[Math.min(2, table.length - 1)]
  else if (counter >= PRICING_RULES.pity.hardThreshold) winTier = table[1] || table[0]
  else if (counter >= PRICING_RULES.pity.softThreshold) winTier = table[Math.floor(table.length / 2)]
  else {
    const effRoll = roll * (1 - pityBonus(counter))
    let acc = 0
    for (const t of table) { acc += t.probability; if (effRoll < acc) { winTier = t; break } }
  }

  if (winTier) {
    // 中奖：随机 2-5 个格子放目标图符，奖金均分
    const targetCount = randomInt(2, Math.min(5, grid))
    const cells = makeSymbolGrid(grid, target, targetCount, decoys, winTier.prize)
    return {
      layout: 'symbol_match',
      cells,
      targetSymbol: target,
      hitCount: targetCount,
      wonAmount: winTier.prize,
      isWin: true,
      isNearMiss: false,
    }
  }

  // 未中
  const nearRate = cfg.nearMissRate ?? PRICING_RULES.defaultNearMissRate
  if (Math.random() < nearRate) {
    // 近失：放 1 个目标符号，但金额 0（"刮出图符但没奖"的视觉冲击）
    const cells = makeSymbolGrid(grid, target, 1, decoys, 0)
    return {
      layout: 'symbol_match',
      cells,
      targetSymbol: target,
      hitCount: 1,
      wonAmount: 0,
      isWin: false,
      isNearMiss: true,
    }
  }
  // 全部干扰符号
  const cells = makeSymbolGrid(grid, target, 0, decoys, 0)
  return {
    layout: 'symbol_match',
    cells,
    targetSymbol: target,
    hitCount: 0,
    wonAmount: 0,
    isWin: false,
    isNearMiss: false,
  }
}

function makeSymbolGrid(size, target, targetCount, decoys, totalPrize) {
  const cells = []
  const positions = Array.from({ length: size }, (_, i) => i)
  shuffle(positions)
  const targetSet = new Set(positions.slice(0, targetCount))

  // 各 target 格子的奖金分配（带扰动）
  let remaining = totalPrize
  const prizesPerCell = []
  for (let i = 0; i < targetCount; i++) {
    if (i === targetCount - 1) {
      prizesPerCell.push(Math.max(0, remaining))
    } else {
      const share = totalPrize / targetCount
      const noisy = Math.round(share * (0.7 + Math.random() * 0.6))
      const capped = Math.min(noisy, remaining)
      prizesPerCell.push(capped)
      remaining -= capped
    }
  }

  let ti = 0
  for (let i = 0; i < size; i++) {
    if (targetSet.has(i)) {
      cells.push({ symbol: target, prize: prizesPerCell[ti] || 0 })
      ti++
    } else {
      const decoy = decoys[Math.floor(Math.random() * decoys.length)]
      // 干扰格：80% 概率 0 元，20% 放个微小金额迷惑
      const fake = Math.random() < 0.8 ? 0 : Math.floor(Math.random() * 20) + 1
      cells.push({ symbol: decoy, prize: fake })
    }
  }
  return cells
}

// ============== Bigger（比大小） ==============
function generateBigger(roll, counter, isFirst, cfg) {
  const rounds = cfg.rounds || 3
  const range = cfg.numberRange || [1, 9]
  const table = cfg.prizeTable

  let winTier = null
  if (isFirst) winTier = table[Math.min(1, table.length - 1)]
  else if (counter >= PRICING_RULES.pity.hardThreshold) winTier = table[1] || table[0]
  else if (counter >= PRICING_RULES.pity.softThreshold) winTier = table[table.length - 1]
  else {
    const effRoll = roll * (1 - pityBonus(counter))
    let acc = 0
    for (const t of table) { acc += t.probability; if (effRoll < acc) { winTier = t; break } }
  }

  if (winTier) {
    const winCount = winTier.matchCount
    const games = buildBiggerGames(rounds, winCount, range, winTier.prize)
    return {
      layout: 'bigger',
      games,
      winRounds: winCount,
      wonAmount: winTier.prize,
      isWin: true,
      isNearMiss: false,
    }
  }

  // 未中
  const nearRate = cfg.nearMissRate ?? PRICING_RULES.defaultNearMissRate
  if (Math.random() < nearRate) {
    // 近失：让 1 局差 1 分（如我 5 对手 6）
    const games = buildBiggerGames(rounds, 0, range, 0, true)
    return {
      layout: 'bigger', games, winRounds: 0,
      wonAmount: 0, isWin: false, isNearMiss: true,
    }
  }
  const games = buildBiggerGames(rounds, 0, range, 0, false)
  return {
    layout: 'bigger', games, winRounds: 0,
    wonAmount: 0, isWin: false, isNearMiss: false,
  }
}

function buildBiggerGames(rounds, winCount, range, totalPrize, nearMissMode = false) {
  const games = []
  let remaining = totalPrize
  const winSet = new Set()
  while (winSet.size < winCount) winSet.add(Math.floor(Math.random() * rounds))

  for (let i = 0; i < rounds; i++) {
    if (winSet.has(i)) {
      // 赢局：我的 > 对手，差 1-3
      const opponent = randomInt(range[0], range[1] - 1)
      const me = Math.min(range[1], opponent + randomInt(1, 3))
      const share = winCount > 0 ? Math.round(totalPrize / winCount * (0.8 + Math.random() * 0.4)) : 0
      const prize = Math.min(share, remaining)
      remaining -= prize
      games.push({ me, opponent, result: 'win', prize })
    } else if (nearMissMode && i === 0) {
      // 近失局：我 = 对手 - 1
      const me = randomInt(range[0], range[1] - 1)
      const opponent = me + 1
      games.push({ me, opponent, result: 'lose', prize: 0 })
    } else {
      // 普通输/平局
      const opponent = randomInt(range[0] + 1, range[1])
      const me = randomInt(range[0], opponent - 1)
      games.push({ me, opponent, result: me === opponent ? 'tie' : 'lose', prize: 0 })
    }
  }
  return games
}

// ============== Sum Target（凑数） ==============
function generateSumTarget(roll, counter, isFirst, cfg) {
  const target = cfg.target || 7
  const rows = cfg.rows || 3
  const range = cfg.numberRange || [0, 9]
  const table = cfg.prizeTable

  let winTier = null
  if (isFirst) winTier = table[Math.min(1, table.length - 1)]
  else if (counter >= PRICING_RULES.pity.hardThreshold) winTier = table[1] || table[0]
  else if (counter >= PRICING_RULES.pity.softThreshold) winTier = table[table.length - 1]
  else {
    const effRoll = roll * (1 - pityBonus(counter))
    let acc = 0
    for (const t of table) { acc += t.probability; if (effRoll < acc) { winTier = t; break } }
  }

  if (winTier) {
    const winCount = winTier.matchCount
    const rowsArr = buildSumRows(rows, winCount, range, target, winTier.prize)
    return {
      layout: 'sum_target',
      rows: rowsArr,
      target,
      winRows: winCount,
      wonAmount: winTier.prize,
      isWin: true,
      isNearMiss: false,
    }
  }

  // 未中
  const nearRate = cfg.nearMissRate ?? PRICING_RULES.defaultNearMissRate
  if (Math.random() < nearRate) {
    const rowsArr = buildSumRows(rows, 0, range, target, 0, true)
    return {
      layout: 'sum_target', rows: rowsArr, target, winRows: 0,
      wonAmount: 0, isWin: false, isNearMiss: true,
    }
  }
  const rowsArr = buildSumRows(rows, 0, range, target, 0, false)
  return {
    layout: 'sum_target', rows: rowsArr, target, winRows: 0,
    wonAmount: 0, isWin: false, isNearMiss: false,
  }
}

function buildSumRows(rowCount, winCount, range, target, totalPrize, nearMissMode = false) {
  const rows = []
  let remaining = totalPrize
  const winSet = new Set()
  while (winSet.size < winCount) winSet.add(Math.floor(Math.random() * rowCount))

  for (let i = 0; i < rowCount; i++) {
    if (winSet.has(i)) {
      // 中奖行：a + b = target
      const a = randomInt(Math.max(range[0], target - range[1]), Math.min(range[1], target))
      const b = target - a
      const share = winCount > 0 ? Math.round(totalPrize / winCount * (0.8 + Math.random() * 0.4)) : 0
      const prize = Math.min(share, remaining)
      remaining -= prize
      rows.push({ a, b, sum: target, isWin: true, prize })
    } else if (nearMissMode && i === 0) {
      // 近失：差 1
      const a = randomInt(range[0], range[1])
      let b = target - a - 1
      if (b < range[0] || b > range[1]) b = (target - a + 1)
      if (b < range[0]) b = range[0]
      if (b > range[1]) b = range[1]
      rows.push({ a, b, sum: a + b, isWin: false, prize: 0 })
    } else {
      // 普通未中：a+b ≠ target 且差 ≥ 2
      let a, b, sum
      let attempts = 0
      do {
        a = randomInt(range[0], range[1])
        b = randomInt(range[0], range[1])
        sum = a + b
        attempts++
      } while (Math.abs(sum - target) < 2 && attempts < 20)
      rows.push({ a, b, sum, isWin: false, prize: 0 })
    }
  }
  return rows
}

module.exports = {
  generateFromConfig,
  generate: function(ticketType, user) {
    const { TICKETS } = require('../config/tickets')
    const fallback = ticketType === 'triple' ? TICKETS.l1_5
      : ticketType === 'pair' ? TICKETS.l1_10
      : ticketType === 'multiplier' ? TICKETS.l1_20
      : TICKETS.l1_leg_100
    return generateFromConfig(fallback, user)
  },
}
