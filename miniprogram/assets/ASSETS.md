# 素材清单 · v2.1

> 本目录所有资源**是占位实现**，目的是让 v2.1 MVP 能立刻"看上去像样"，并为后续真美术资源接入留好接口。

## 目录结构

```
assets/
├── ASSETS.md                          ← 本文件
├── scenes/                            ← 关卡场景背景
│   ├── village_bg.svg     ✅ 占位     乡村小卖铺日景
│   ├── city_bg.svg        ✅ 占位     城市夜景霓虹彩票店
│   ├── metro_bg.svg       ✅ 占位     大理石+水晶吊灯贵宾厅
│   ├── airport_bg.svg     ⏳ 待加     v2.2 机场免税店
│   └── peak_bg.svg        ⏳ 待加     v2.2 幸运之峰顶级酒店
├── npcs/                              ← 店主角色头像
│   ├── npc_village.svg    ✅ 占位     王大爷（村大爷，戴老花镜）
│   ├── npc_city.svg       ✅ 占位     Linda 姐（齐肩黑发，西装）
│   ├── npc_metro.svg      ✅ 占位     Mr. Albright（银发绅士，单片眼镜）
│   ├── npc_airport.svg    ⏳ 待加     v2.2
│   └── npc_peak.svg       ⏳ 待加     v2.2
├── icons/                             ← 通用 UI 图标
│   ├── coin.svg           ✅
│   ├── lock.svg           ✅
│   ├── trophy.svg         ✅
│   └── ticket.svg         ✅
├── styles/                            ← 程序化样式资产
│   ├── themes.scss        ✅          关卡主题色板+渐变背景
│   └── coating-texture.scss ✅        涂层纹理预设
└── audio/                             ← 音效（暂无文件，见 audio/README.md）
    └── README.md          ✅          清单+建议来源
```

## 资源接入流程

### 替换关卡背景

**目标**：把占位 SVG 换成真插画/照片

1. 把真图片（建议 1500×2000 PNG/JPG，压缩 < 200KB）放到 `assets/scenes/`，文件名保持
2. 不用改代码——`config/levels.ts` 中 `scene.bgImage` 字段是路径字符串，自动使用新文件

### 替换 NPC 头像

1. 把真头像（建议 400×480 PNG 透明背景，< 80KB）放到 `assets/npcs/`，文件名保持
2. `config/npcs.ts` 中 `avatar` 字段自动使用新文件

### 添加音效

参见 `audio/README.md`。

### 调整主题色

直接编辑 `styles/themes.scss`，CSS 变量会全局生效（已用 `var(--scene-primary)` 等抽象）。

## 占位资源的设计原则

我做 SVG 占位时遵循的几条：

1. **风格平面化**：避免精细渲染，色块为主。即使是占位也不"丑陋"。
2. **每关有强视觉锚点**：村口=招牌"小卖铺" / 城市=霓虹"FORTUNE LOTTERY" / 一线=金色"VIP"。
3. **配色对比明确**：村口暖土黄、城市冷霓虹、一线高对比黑金，让玩家一眼区分关卡。
4. **NPC 用半身肖像，正脸略侧**：方便后续动画（眨眼、点头、表情切换）。

## 后续优化方向

- **场景动态化**：用 CSS animation 给店铺加微动效（村口飘炊烟、城市霓虹闪烁、一线吊灯摇晃）
- **NPC 表情切换**：根据中奖/未中加几个 expression 变体 SVG（开心/惊讶/失望）
- **粒子库**：金币、彩纸、星星的 SVG 雪碧图，配合 CSS keyframes
- **节日皮肤**：每关在春节/中秋等节点叠加皮肤层（红灯笼、月饼等装饰）

## 法规/合规注意

- 顶层关卡名**不含**赌博相关词（casino / 轮盘 / 牌桌 / 老虎机）
- NPC 不做"庄家""荷官"等角色定位，统一为"店主"
- 场景图中**禁用**任何真实彩票品牌 logo（中国福利彩票、体育彩票等）
- 音效**禁用**任何真实老虎机音效（DingDingDing 等）
