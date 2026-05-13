// @ts-nocheck
// NPC 角色配置：每关店主的形象、台词集
// 台词分类:
//   greet: 进店欢迎语（随机选 1）
//   smallWin: 小奖反应
//   bigWin: 大奖反应
//   loss: 未中安慰
//   farewell: 玩家跨关时的送别（在旧关卡老板嘴里说）
//   welcome: 玩家跨入新关卡时（在新关卡老板嘴里说）

export interface NpcConfig {
  id: string
  name: string
  avatar: string                 // SVG 路径
  voiceTone: 'rustic' | 'modern' | 'noble'
  lines: {
    greet: string[]
    smallWin: string[]
    bigWin: string[]
    loss: string[]
    farewell: string[]
    welcome: string[]
  }
}

export const NPCS: Record<string, NpcConfig> = {
  npc_village: {
    id: 'npc_village',
    name: '王大爷',
    avatar: '/assets/npcs/npc_village.svg',
    voiceTone: 'rustic',
    lines: {
      greet: [
        '哎，来啦？这刮刮乐，今儿手气咋样？',
        '坐坐坐，刮几张？我这刚到的新货。',
        '别看店小，奖可没少出！',
        '老主顾来了！要不要试试今天的运气？',
      ],
      smallWin: [
        '哎哟不错！',
        '小赚一笔！',
        '今儿真是个好兆头！',
      ],
      bigWin: [
        '嘿哟！这运气没谁了！整个村就你最旺！',
        '我开店十几年，没见过这么大的奖！',
        '老天爷今儿是疼你！',
      ],
      loss: [
        '没事没事，下回一定！',
        '运气这东西，说来就来。',
        '再来一张？我看下张准中！',
      ],
      farewell: [
        '出息啦娃儿！到城里去发达！别忘了回来看看老王头！',
        '我就知道你不是池中物。去吧，城里见！',
      ],
      welcome: [], // 村口是起点，无 welcome
    },
  },

  npc_city: {
    id: 'npc_city',
    name: 'Linda 姐',
    avatar: '/assets/npcs/npc_city.svg',
    voiceTone: 'modern',
    lines: {
      greet: [
        '欢迎光临，今天试试哪款？',
        '听说你是村里来的能人？我们这卡可不一样哦~',
        '老主顾照旧？还是来款新的？',
        '今天店里有新到的"城市之巅"，要不要试试？',
      ],
      smallWin: [
        '不错的开局~',
        '小试身手嘛！',
        '这运气可以噢。',
      ],
      bigWin: [
        '太给力了！恭喜恭喜！',
        '今晚回去得请客了吧！',
        '哇——这种级别的奖，不常见！',
      ],
      loss: [
        '差一点点，下张就是了！',
        '别灰心，城市里的卡讲究节奏~',
        '再来一张？我感觉就在这两张里。',
      ],
      farewell: [
        '常回来看看啊！都会区那边规矩多，注意分寸~',
        '能进都会贵宾厅的，都不简单。保重！',
      ],
      welcome: [
        '哟，听说你从村里上来的？这边节奏快，跟上！',
        '欢迎来到城市！这里的卡，值得你试试。',
      ],
    },
  },

  npc_metro: {
    id: 'npc_metro',
    name: 'Mr. Albright',
    avatar: '/assets/npcs/npc_metro.svg',
    voiceTone: 'noble',
    lines: {
      greet: [
        'Good evening. 您所选的厅位已为您备好。',
        '今日运势似乎眷顾您，不妨试试我们的限量发行。',
        '欢迎。在这里，每一张卡都不只是一张卡。',
        '请允许我为您推荐"城市之巅"，今夜的开奖号码刚刚刷新。',
      ],
      smallWin: [
        '不错的回报。',
        '稳健的选择。',
        '恭喜，这只是开始。',
      ],
      bigWin: [
        '令人钦佩。这种数额，在贵宾厅一年也见不到几次。',
        '请允许我为您鼓掌，先生/女士。',
        '这便是顶级品位的回报。',
      ],
      loss: [
        '运势有起伏，这正是它的魅力。',
        '一张卡的结果，不能定义今晚。',
        '我建议您歇一歇，或者，让我为您选一张？',
      ],
      farewell: [
        '若有机会出国，国际免税店也欢迎您的光临。',
      ],
      welcome: [
        '欢迎莅临，您的身份已查验完毕，请随意。',
        '能登上贵宾厅的客人，皆是同道中人。',
      ],
    },
  },
}

/** 工具：从台词集随机取一条 */
export function pickLine(npcId: string, category: keyof NpcConfig['lines']): string {
  const npc = NPCS[npcId]
  if (!npc) return ''
  const arr = npc.lines[category]
  if (!arr || arr.length === 0) return ''
  return arr[Math.floor(Math.random() * arr.length)]
}
