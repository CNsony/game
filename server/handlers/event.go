package handlers

import (
	"context"
	"fmt"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-redis/redis/v8"
	"github.com/scratch-game/server/services"
	"github.com/scratch-game/server/utils"
)

type EventHandler struct {
	lb  *services.LeaderboardService
	rdb *redis.Client
}

func NewEventHandler(lb *services.LeaderboardService, rdb *redis.Client) *EventHandler {
	return &EventHandler{lb: lb, rdb: rdb}
}

// POST /api/event/reveal
//
//	{ "ticketId": "t_xxx", "price": 50, "wonAmount": 200 }
//
// 服务端权威：
//   - 验证 ticket 未被同一玩家上报过（去重）
//   - 累加该玩家省份的 netGain（won - price）
//   - 累加该玩家个人 totalWon/totalCost
func (h *EventHandler) Reveal(c *gin.Context) {
	userId := c.GetString("userId")
	if userId == "" {
		utils.Err(c, utils.CodeUnauth, "请先登录")
		return
	}
	var req struct {
		TicketId  string `json:"ticketId"`
		Price     int64  `json:"price"`
		WonAmount int64  `json:"wonAmount"`
	}
	if err := c.BindJSON(&req); err != nil || req.TicketId == "" {
		utils.Err(c, utils.CodeBadRequest, "参数错误")
		return
	}

	ctx := c.Request.Context()

	// 重放保护：每张票每个玩家只能上报一次
	dedupKey := fmt.Sprintf("reveal:dedup:%s:%s", userId, req.TicketId)
	ok, err := h.rdb.SetNX(ctx, dedupKey, "1", 24*time.Hour).Result()
	if err != nil {
		utils.Err(c, utils.CodeServerError, err.Error())
		return
	}
	if !ok {
		utils.Err(c, utils.CodeDuplicateReveal, "票据已上报")
		return
	}

	// 查玩家省份
	playerKey := fmt.Sprintf(services.KeyPlayerHash, userId)
	province, _ := h.rdb.HGet(ctx, playerKey, "province").Result()
	if province == "" {
		// 未选省份，只更新个人统计，不入省榜
		_ = h.rdb.HIncrBy(ctx, playerKey, "totalWon", req.WonAmount).Err()
		_ = h.rdb.HIncrBy(ctx, playerKey, "totalCost", req.Price).Err()
		utils.OK(c, gin.H{"recorded": true, "appliedToBoard": false})
		return
	}

	// 这是该玩家在该省的第一次活动吗？（用 SETNX 一次性标记）
	firstKey := fmt.Sprintf("player:%s:first-in:%s", userId, province)
	isFirst, _ := h.rdb.SetNX(ctx, firstKey, "1", 0).Result()

	if err := h.lb.AddReveal(ctx, province, req.WonAmount, req.Price, isFirst); err != nil {
		utils.Err(c, utils.CodeServerError, err.Error())
		return
	}

	// 个人统计
	pipe := h.rdb.TxPipeline()
	pipe.HIncrBy(ctx, playerKey, "totalWon", req.WonAmount)
	pipe.HIncrBy(ctx, playerKey, "totalCost", req.Price)
	pipe.HIncrBy(ctx, playerKey, "totalScratched", 1)
	pipe.HIncrBy(ctx, playerKey, "netGain", req.WonAmount-req.Price)
	if _, err := pipe.Exec(ctx); err != nil {
		// 不致命，记日志
		_ = err
	}

	utils.OK(c, gin.H{"recorded": true, "appliedToBoard": true})
}

// 占位：批量上报（v2 优化用，减少请求数）
func (h *EventHandler) BatchReveal(c *gin.Context) {
	_ = context.TODO()
	utils.OK(c, gin.H{"todo": true})
}
