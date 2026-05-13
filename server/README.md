# 刮刮乐服务端 · v2.2

Go + Redis 实现的省份排行榜服务，对接微信小程序 `miniprogram/` 端。

## 技术栈

- **Go 1.21+** — 单二进制部署、低内存（256MB VPS 起步）
- **Gin** — HTTP 框架
- **Redis 7** — Sorted Set 做排行榜（ZADD/ZINCRBY/ZREVRANGE 都是 O(log N)），RDB+AOF 持久化
- **JWT** — 简单认证

## 启动

### 本地（需要本机 Go + Redis）

```bash
# 启动 Redis
brew install redis && redis-server &

# 启动服务
cd server/
cp .env.example .env
go mod tidy
go run main.go
# 访问 http://localhost:8080/health
```

### Docker（推荐）

```bash
cd server/
echo "JWT_SECRET=$(openssl rand -hex 32)" > .env
docker-compose up -d
docker-compose logs -f api
```

## 玩起来

```bash
# 1. 调试登录拿 token（生产环境换微信 code 流程）
curl -s -X POST http://localhost:8080/api/debug/login \
  -H "Content-Type: application/json" \
  -d '{"userId":"u_demo_001"}' | jq

# 拿到 token，记下来用
TOKEN="<token>"

# 2. 选省份
curl -X POST http://localhost:8080/api/player/setProvince \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"province":"zj"}'

# 3. 看排行榜（含我的名次）
curl "http://localhost:8080/api/leaderboard/province?province=zj" | jq

# 4. 上报一次刮票
curl -X POST http://localhost:8080/api/event/reveal \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ticketId":"t_001","price":50,"wonAmount":200}'

# 5. 看个人统计
curl http://localhost:8080/api/player/me \
  -H "Authorization: Bearer $TOKEN" | jq
```

## API 列表

### 公开（匿名可访问）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 |
| GET | `/api/leaderboard/province?province=zj` | 拉省份榜，可选传 province 高亮我的行 |
| GET | `/api/leaderboard/stats` | 全国统计概要 |
| POST | `/api/debug/login` | **调试**：用 userId 直接换 token（生产请删） |
| POST | `/debug/reseed` | **调试**：重置 + 重新种子化 |

### 需要 Authorization: Bearer <token>

| 方法 | 路径 | 限流 | 说明 |
|------|------|------|------|
| GET | `/api/player/me` | — | 当前用户信息 + 名次 |
| POST | `/api/player/setProvince` | 5/分钟 | 设置省份（30 天冷却） |
| POST | `/api/event/reveal` | 60/分钟 | 上报刮票揭示事件 |

## 数据模型（Redis）

```
lb:province:netgain      ZSET   score=净收益, member=省份代码（'zj','gd'...）
lb:province:totalwon     ZSET   副榜，总中奖
lb:province:players      HASH   field=省份代码, value=参与玩家数
lb:totalPlayers          INT    全国累计参与
lb:seed:done             "1"    种子是否已写

player:{userId}          HASH   province, totalWon, totalCost, netGain, totalScratched, joinedAt
player:{userId}:provinceChangedAt  STRING TTL=30天，省份切换冷却
player:{userId}:first-in:{code}    "1"  该玩家首次在该省活动标记（用于 playerCount 累加）

reveal:dedup:{userId}:{ticketId}   STRING TTL=24h, 重放保护
rl:{path}:{key}                    INT  TTL=window, 限流计数
```

## 设计要点

### 1. "群体感"基数

启动时按真实人口加权生成虚拟数据，每省 5,000-50,000 假玩家，总计 ~100 万。新玩家进来不会面对空荡荡的榜单。

### 2. 平滑公式

```
display = sqrt(max(netGain, 0) + 10000) * 1000
```

让 Top 1 和末位差距从 ~1万倍 压缩到 ~10倍。前后端用同一公式（`utils/smooth.go` 与 `utils/leaderboard-api.ts`）。

### 3. 服务端权威

客户端只上报"我刮了什么票"，**绝不上报**净收益。服务端从事件计算，避免改客户端就能刷榜。

### 4. 重放保护

每张票每个玩家只能上报一次（`reveal:dedup` SETNX，TTL 24h）。

### 5. 限流

- `/api/event/reveal` 每用户 60/分钟（防脚本）
- `/api/player/setProvince` 5/分钟 + 30 天冷却（防套榜）

## 部署到生产

### 推荐配置

| 项 | 推荐 |
|----|------|
| VPS | 2C2G（年活 1 万人）/ 4C8G（10 万人） |
| Redis | maxmemory 1G + allkeys-lru + RDB + AOF |
| 反向代理 | Nginx + HTTPS（必须，微信小程序要求 HTTPS） |
| 备份 | Redis RDB 每日 dump，rsync 到对象存储 |
| 监控 | Prometheus（pull /metrics，TODO） |

### Nginx 配置示例

```nginx
server {
    listen 443 ssl http2;
    server_name api.your-domain.com;

    ssl_certificate     /etc/letsencrypt/live/your-domain/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### 小程序端切换到真服务端

修改 `miniprogram/utils/leaderboard-api.ts`：

```ts
const CONFIG = {
  useMock: false,                          // ← 改 false
  baseUrl: 'https://api.your-domain.com',  // ← 改成你的域名
  timeout: 8000,
}
```

小程序后台「开发设置 → request 合法域名」也要加上该域名。

## 后续路线（v2.3+）

- [ ] 微信小程序 code 换 openId 真实登录（替换 debug login）
- [ ] PostgreSQL 持久化（玩家详细记录、票据流水）— 为审计与对账
- [ ] WebSocket 推送实时排名变化
- [ ] 大奖广播（玩家中 jackpot 时全国广播）
- [ ] 季度/月度排行榜（ZSET 加时间戳前缀，按周期归档）
- [ ] Prometheus 指标暴露 `/metrics`
