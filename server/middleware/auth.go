package middleware

import (
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/scratch-game/server/utils"
)

// Auth JWT 验证（简化版，生产环境记得换 RSA + KMS）
//
// 客户端在每个请求 Header 带 Authorization: Bearer <token>
// token payload 至少包含 { userId, exp }
func Auth(secret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// 调试路径放过
		if strings.HasPrefix(c.Request.URL.Path, "/debug/") ||
			c.Request.URL.Path == "/health" {
			c.Next()
			return
		}

		auth := c.GetHeader("Authorization")
		if !strings.HasPrefix(auth, "Bearer ") {
			// 允许匿名访问 GET 排行榜（让游客也能看）
			if c.Request.Method == "GET" && strings.HasPrefix(c.Request.URL.Path, "/api/leaderboard") {
				c.Next()
				return
			}
			utils.Err(c, utils.CodeUnauth, "请登录")
			c.Abort()
			return
		}

		tokenStr := strings.TrimPrefix(auth, "Bearer ")
		token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
			return []byte(secret), nil
		})
		if err != nil || !token.Valid {
			utils.Err(c, utils.CodeUnauth, "Token 无效")
			c.Abort()
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			utils.Err(c, utils.CodeUnauth, "Token 解析失败")
			c.Abort()
			return
		}
		uid, _ := claims["userId"].(string)
		c.Set("userId", uid)
		c.Next()
	}
}

// SignToken 给客户端签 token（在登录接口使用）
func SignToken(secret, userId string, expSeconds int64) (string, error) {
	claims := jwt.MapClaims{
		"userId": userId,
		"exp":    expSeconds,
	}
	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return t.SignedString([]byte(secret))
}
