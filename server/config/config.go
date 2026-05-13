package config

import (
	"log"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	Port         string
	RedisAddr    string
	RedisPwd     string
	RedisDB      int
	JWTSecret    string
	SeedOnStart  bool
	AllowOrigins []string
}

func Load() *Config {
	_ = godotenv.Load() // .env 可选

	c := &Config{
		Port:         getenv("PORT", "8080"),
		RedisAddr:    getenv("REDIS_ADDR", "localhost:6379"),
		RedisPwd:     getenv("REDIS_PASSWORD", ""),
		JWTSecret:    getenv("JWT_SECRET", "dev-secret-change-me"),
		AllowOrigins: []string{"*"},
	}
	if v, err := strconv.Atoi(getenv("REDIS_DB", "0")); err == nil {
		c.RedisDB = v
	}
	c.SeedOnStart = getenv("SEED_ON_START", "true") == "true"

	log.Printf("[config] loaded: port=%s redis=%s seedOnStart=%v",
		c.Port, c.RedisAddr, c.SeedOnStart)
	return c
}

func getenv(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}
