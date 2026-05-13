# 音效资源清单

> 当前所有音效**未提供**。`utils/audio.ts` 检测文件不存在时**静默降级**为「振动 + 视觉化反馈」，游戏可正常运行。

## 需要的音效（按优先级排序）

| 文件名 | 触发 | 时长 | 建议来源 | 是否必需 |
|--------|------|------|---------|----------|
| `coin_scratch.mp3` | Lv.1 工具刮 | 0.5s 循环 | freesound.org "coin scratch" | P1 |
| `shovel_scratch.mp3` | Lv.2 工具刮 | 0.5s 循环 | freesound.org "shovel dirt" | P1 |
| `electric_scratch.mp3` | Lv.3 工具刮 | 0.5s 循环 | freesound.org "electric razor" | P2 |
| `air_gun_blast.mp3` | Lv.4 气枪 | 0.3s | freesound.org "air gun puff" | P2 |
| `win_celebration.mp3` | 小奖 | 1.0s | freesound.org "small win chime" | **P0** |
| `big_win_explosion.mp3` | 大奖 (≥3x票价) | 1.5s | freesound.org "jackpot bells" | **P0** |
| `legendary_win.mp3` | 传说大奖 (≥5000) | 2.0s | 自制混音 / 商业素材 | P1 |
| `near_miss_highlight.mp3` | 近失体验 | 0.5s | freesound.org "near miss buzzer" | P2 |
| `tool_upgrade.mp3` | 工具升级 | 0.8s | freesound.org "power up" | P2 |
| `coin_gain.mp3` | 金币增加 | 0.3s | freesound.org "coin pickup" | P2 |
| `unlock_fanfare.mp3` | 关卡解锁 | 2.0s | freesound.org "level unlock" | **P0** |
| `bgm_village.mp3` | L1 背景音 (60s 循环) | 60s | freesound.org "rural ambient" | P3 |
| `bgm_city.mp3` | L2 背景音 | 60s | freesound.org "city night ambient" | P3 |
| `bgm_metro.mp3` | L3 背景音 | 60s | freesound.org "casino lobby" | P3 |

## 规格

- 编码：MP3（兼容性最好）
- 比特率：96-128 kbps（足够移动端）
- 单文件 < 100KB（PRD §19 性能要求）
- 总大小 < 800KB（小程序主包 2MB 限制下的安全配额）

## 替换流程

1. 文件放到 `miniprogram/assets/audio/` 目录
2. 文件名必须与 `utils/audio.ts` 中 `audioFiles` 数组里的 key 完全一致
3. AudioManager 启动时会预加载，无需改代码

## 没有音效时的兜底（已实现）

- 刮卡时调 `wx.vibrateShort({ type: 'light' })` 给触觉反馈
- 中奖时调 `wx.vibrateShort({ type: 'heavy' })`
- 关卡解锁用全屏白闪 + 屏幕震动模拟"开礼炮"感
