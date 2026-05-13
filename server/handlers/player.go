package handlers

import (
	"github.com/gin-gonic/gin"
	"github.com/scratch-game/server/data"
	"github.com/scratch-game/server/services"
	"github.com/scratch-game/server/utils"
)

type PlayerHandler struct {
	lb *services.LeaderboardService
}

func NewPlayerHandler(lb *services.LeaderboardService) *PlayerHandler {
	return &PlayerHandler{lb: lb}
}

// GET /api/player/me
func (h *PlayerHandler) Me(c *gin.Context) {
	userId := c.GetString("userId") // 由 auth middleware 注入
	if userId == "" {
		utils.Err(c, utils.CodeUnauth, "请先登录")
		return
	}
	info, _ := h.lb.GetPlayer(c.Request.Context(), userId)
	row, _ := h.lb.MyRank(c.Request.Context(), info["province"])
	utils.OK(c, gin.H{
		"userId": userId,
		"info":   info,
		"rank":   row,
	})
}

// POST /api/player/setProvince  { province: "zj" }
func (h *PlayerHandler) SetProvince(c *gin.Context) {
	userId := c.GetString("userId")
	if userId == "" {
		utils.Err(c, utils.CodeUnauth, "请先登录")
		return
	}
	var req struct {
		Province string `json:"province"`
	}
	if err := c.BindJSON(&req); err != nil {
		utils.Err(c, utils.CodeBadRequest, "参数错误")
		return
	}
	if _, ok := data.GetByCode(req.Province); !ok {
		utils.Err(c, utils.CodeBadRequest, "无效省份代码")
		return
	}

	oldCode, changed, err := h.lb.SetProvince(c.Request.Context(), userId, req.Province)
	if err != nil {
		if err.Error() == "cooldown" {
			utils.Err(c, utils.CodeProvinceLocked, "省份切换冷却中（30 天 1 次）")
			return
		}
		utils.Err(c, utils.CodeServerError, err.Error())
		return
	}
	utils.OK(c, gin.H{
		"oldCode": oldCode,
		"newCode": req.Province,
		"changed": changed,
	})
}
