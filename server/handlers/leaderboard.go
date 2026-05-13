package handlers

import (
	"github.com/gin-gonic/gin"
	"github.com/scratch-game/server/services"
	"github.com/scratch-game/server/utils"
)

type LeaderboardHandler struct {
	lb *services.LeaderboardService
}

func NewLeaderboardHandler(lb *services.LeaderboardService) *LeaderboardHandler {
	return &LeaderboardHandler{lb: lb}
}

// GET /api/leaderboard/province?province=zj
// 返回完整 34 省榜 + 我的行 + 全国总参与
func (h *LeaderboardHandler) Province(c *gin.Context) {
	ctx := c.Request.Context()
	myProvince := c.Query("province")

	rows, totalPlayers, err := h.lb.FullBoard(ctx)
	if err != nil {
		utils.Err(c, utils.CodeServerError, err.Error())
		return
	}

	var myRow *services.ProvinceRow
	if myProvince != "" {
		for i := range rows {
			if rows[i].Code == myProvince {
				myRow = &rows[i]
				break
			}
		}
	}

	utils.OK(c, gin.H{
		"items":        rows,
		"myRow":        myRow,
		"totalPlayers": totalPlayers,
	})
}

// GET /api/leaderboard/stats
// 全国概要
func (h *LeaderboardHandler) Stats(c *gin.Context) {
	ctx := c.Request.Context()
	_, totalPlayers, err := h.lb.FullBoard(ctx)
	if err != nil {
		utils.Err(c, utils.CodeServerError, err.Error())
		return
	}
	utils.OK(c, gin.H{
		"totalPlayers": totalPlayers,
		"provinces":    34,
	})
}
