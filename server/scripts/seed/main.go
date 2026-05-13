package main

// 独立种子初始化脚本
// 用法：
//   go run scripts/seed/main.go reset   # 清空并重新种子
//   go run scripts/seed/main.go fill    # 仅当未种子化时填充

import (
	"context"
	"log"
	"os"
	"time"

	"github.com/go-redis/redis/v8"

	"github.com/scratch-game/server/config"
	"github.com/scratch-game/server/services"
)

func main() {
	if len(os.Args) < 2 {
		log.Fatal("usage: seed [reset|fill]")
	}
	cmd := os.Args[1]

	cfg := config.Load()
	rdb := redis.NewClient(&redis.Options{
		Addr:     cfg.RedisAddr,
		Password: cfg.RedisPwd,
		DB:       cfg.RedisDB,
	})
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Fatalf("redis ping: %v", err)
	}

	lb := services.NewLeaderboardService(rdb)

	switch cmd {
	case "reset":
		if err := lb.ResetSeed(ctx); err != nil {
			log.Fatalf("reset: %v", err)
		}
		log.Println("[seed] reset done")
		ok, err := lb.SeedIfEmpty(ctx, time.Now().Unix())
		if err != nil {
			log.Fatalf("seed: %v", err)
		}
		log.Printf("[seed] filled: %v", ok)
	case "fill":
		ok, err := lb.SeedIfEmpty(ctx, time.Now().Unix())
		if err != nil {
			log.Fatalf("seed: %v", err)
		}
		log.Printf("[seed] filled: %v (skipped if already seeded)", ok)
	default:
		log.Fatalf("unknown command: %s", cmd)
	}
}
