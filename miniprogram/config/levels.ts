// @ts-nocheck
// 关卡配置 · v2.1
// 每关定义场景资源、解锁条件、所含票型
// 增加新关卡：只需在数组末尾追加一项（保持 order 递增）

export const LEVELS = [
  {
    id: 'village',
    order: 1,
    name: '村口小卖铺',
    shortTitle: '村口',
    themeClass: 'theme-village',
    icon: '🏚️',
    unlockBy: { type: 'init' },
    unlockReward: 0,
    scene: {
      bgImage: '/assets/scenes/village_bg.svg',
      npcId: 'npc_village',
      themeColor: '#7B5A3E',
      counterText: '点击柜台选卡',
      ambientHint: '远处传来鸡鸣',
    },
    // v2.3: 6 种玩法各 1 张 + 顶价卡 + 传说卡
    tickets: ['l1_5', 'l1_10', 'l1_sym_15', 'l1_20', 'l1_sum_25', 'l1_big_30', 'l1_50'],
    legendaryTicketId: 'l1_leg_100',
  },

  {
    id: 'city',
    order: 2,
    name: '街角彩票店',
    shortTitle: '城市',
    themeClass: 'theme-city',
    icon: '🏪',
    unlockBy: {
      type: 'composite',
      minTotalWon: 10000,    // v2.3: 提高 10 倍
      minTopTickets: 3,
      minSingleWon: 2000,    // v2.3: 必须曾中过单次 ≥ 2000（运气门槛）
    },
    unlockReward: 500,
    scene: {
      bgImage: '/assets/scenes/city_bg.svg',
      npcId: 'npc_city',
      themeColor: '#6A4D9C',
      counterText: '点击柜台选卡',
      ambientHint: '霓虹灯一闪一闪',
    },
    // v2.3: 6 种玩法各 1 张 + 顶价卡（共 7 张）
    tickets: ['l2_100', 'l2_200', 'l2_sym_300', 'l2_sum_350', 'l2_big_400', 'l2_500', 'l2_1000'],
    legendaryTicketId: 'l2_leg_2000',
  },

  {
    id: 'metro',
    order: 3,
    name: '都会贵宾厅',
    shortTitle: '一线',
    themeClass: 'theme-metro',
    icon: '🏨',
    unlockBy: {
      type: 'composite',
      minTotalWon: 200000,   // v2.3: 大幅提高
      minTopTickets: 5,
      minSingleWon: 20000,   // v2.3: 必须中过单次 ≥ 20000
    },
    unlockReward: 5000,
    scene: {
      bgImage: '/assets/scenes/metro_bg.svg',
      npcId: 'npc_metro',
      themeColor: '#FFD700',
      counterText: '请选择您的厅位',
      ambientHint: '水晶吊灯轻轻摇动',
    },
    // v2.3: 4 种玩法 + 顶价卡（5 张）
    tickets: ['l3_2000', 'l3_5000', 'l3_sym_3000', 'l3_10000', 'l3_20000'],
    legendaryTicketId: 'l3_leg_50000',
  },
]

/** 按 id 取关卡 */
export function getLevel(levelId: string) {
  return LEVELS.find(l => l.id === levelId)
}

/** 取当前 order 的下一关 */
export function getNextLevel(currentLevelId: string) {
  const cur = getLevel(currentLevelId)
  if (!cur) return null
  return LEVELS.find(l => l.order === cur.order + 1) || null
}

/** 取当前 order 的上一关 */
export function getPrevLevel(currentLevelId: string) {
  const cur = getLevel(currentLevelId)
  if (!cur || cur.order === 1) return null
  return LEVELS.find(l => l.order === cur.order - 1) || null
}

/** 取首个关卡（启动默认） */
export function getFirstLevel() {
  return LEVELS[0]
}

/** 某关卡的"顶价卡"id（最贵的常驻卡） */
export function getTopTicketId(levelId: string) {
  const level = getLevel(levelId)
  if (!level || !level.tickets || level.tickets.length === 0) return null
  return level.tickets[level.tickets.length - 1]
}
