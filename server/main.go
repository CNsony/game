package main

import (
	"context"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-redis/redis/v8"

	"github.com/scratch-game/server/config"
	"github.com/scratch-game/server/handlers"
	"github.com/scratch-game/server/middleware"
	"github.com/scratch-game/server/services"
	"github.com/scratch-game/server/utils"
)

func main() {
	cfg := config.Load()

	// Redis
	rdb := redis.NewClient(&redis.Options{
		Addr:     cfg.RedisAddr,
		Password: cfg.RedisPwd,
		DB:       cfg.RedisDB,
	})
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Fatalf("redis ping failed: %v", err)
	}
	log.Println("[main] redis connected")

	// 服务
	lbSvc := services.NewLeaderboardService(rdb)

	// 种子数据：首启动自动注入
	if cfg.SeedOnStart {
		seeded, err := lbSvc.SeedIfEmpty(context.Background(), time.Now().Unix())
		if err != nil {
			log.Printf("[seed] error: %v", err)
		} else if seeded {
			log.Println("[seed] initial seed written to redis")
		} else {
			log.Println("[seed] redis already seeded, skipped")
		}
	}

	// Gin
	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.Use(corsMiddleware())

	// 健康检查
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "time": time.Now().Unix()})
	})

	// 全局 Auth（按路径放行匿名 GET）
	r.Use(middleware.Auth(cfg.JWTSecret))

	api := r.Group("/api")
	{
		// 公开 GET（匿名可访问）
		lbH := handlers.NewLeaderboardHandler(lbSvc)
		api.GET("/leaderboard/province", lbH.Province)
		api.GET("/leaderboard/stats", lbH.Stats)

		// 玩家
		playerH := handlers.NewPlayerHandler(lbSvc)
		api.GET("/player/me", playerH.Me)
		api.POST("/player/setProvince",
			middleware.RateLimit(rdb, 5, time.Minute),
			playerH.SetProvince)

		// 事件
		eventH := handlers.NewEventHandler(lbSvc, rdb)
		api.POST("/event/reveal",
			middleware.RateLimit(rdb, 60, time.Minute),
			eventH.Reveal)

		// 调试登录（生产环境删掉，换微信小程序 code 换 openId 流程）
		api.POST("/debug/login", func(c *gin.Context) {
			var req struct {
				UserId string `json:"userId"`
			}
			if err := c.BindJSON(&req); err != nil || req.UserId == "" {
				utils.Err(c, utils.CodeBadRequest, "userId 必填")
				return
			}
			token, err := middleware.SignToken(cfg.JWTSecret, req.UserId, time.Now().Add(24*time.Hour).Unix())
			if err != nil {
				utils.Err(c, utils.CodeServerError, err.Error())
				return
			}
			utils.OK(c, gin.H{"token": token, "userId": req.UserId})
		})
	}

	// 调试：强制重置种子
	r.POST("/debug/reseed", func(c *gin.Context) {
		if err := lbSvc.ResetSeed(c.Request.Context()); err != nil {
			utils.Err(c, utils.CodeServerError, err.Error())
			return
		}
		_, err := lbSvc.SeedIfEmpty(c.Request.Context(), time.Now().Unix())
		if err != nil {
			utils.Err(c, utils.CodeServerError, err.Error())
			return
		}
		utils.OK(c, gin.H{"reseeded": true})
	})

	addr := ":" + cfg.Port
	log.Printf("[main] listening %s", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("gin run: %v", err)
	}
}

func corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
