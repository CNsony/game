package utils

import "github.com/gin-gonic/gin"

// 统一 JSON 响应

const (
	CodeOK              = 0
	CodeBadRequest      = 4001
	CodeUnauth          = 4002
	CodeForbidden       = 4003
	CodeNotFound        = 4004
	CodeRateLimited     = 4029
	CodeServerError     = 5000
	CodeProvinceLocked  = 4010 // 省份切换限频
	CodeDuplicateReveal = 4011 // 同一 ticket 重复上报
)

func OK(c *gin.Context, data interface{}) {
	c.JSON(200, gin.H{
		"code":    CodeOK,
		"data":    data,
		"message": "ok",
	})
}

func Err(c *gin.Context, code int, msg string) {
	httpStatus := 200 // 业务错误用 200 + code 字段，避免框架日志噪音
	if code >= 5000 {
		httpStatus = 500
	}
	c.JSON(httpStatus, gin.H{
		"code":    code,
		"data":    nil,
		"message": msg,
	})
}
