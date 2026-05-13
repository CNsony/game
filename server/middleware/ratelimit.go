package middleware

import (
	"fmt"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-redis/redis/v8"
	"github.com/scratch-game/server/utils"
)

// RateLimit 简单滑动窗口限流（按 userId 或 IP）
//
//	maxReq    最大请求数
//	window    窗口长度
//
// 实现：Redis INCR + TTL，足够 MVP 用
func RateLimit(rdb *redis.Client, maxReq int, window time.Duration) gin.HandlerFunc {
	return func(c *gin.Context) {
		key := c.GetString("userId")
		if key == "" {
			key = c.ClientIP()
		}
		fullKey := fmt.Sprintf("rl:%s:%s", c.Request.URL.Path, key)

		ctx := c.Request.Context()
		cnt, err := rdb.Incr(ctx, fullKey).Result()
		if err != nil {
			c.Next()
			return
		}
		if cnt == 1 {
			rdb.Expire(ctx, fullKey, window)
		}
		if cnt > int64(maxReq) {
			utils.Err(c, utils.CodeRateLimited, "请求过于频繁")
			c.Abort()
			return
		}
		c.Next()
	}
}
