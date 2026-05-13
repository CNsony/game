package services

import (
	"context"
	"fmt"
	"strconv"
	"time"

	"github.com/go-redis/redis/v8"
	"github.com/scratch-game/server/data"
	"github.com/scratch-game/server/utils"
)

// Redis Key 规范
const (
	KeyLBNetGain    = "lb:province:netgain"     // ZSET: score=netGain, member=province code
	KeyLBTotalWon   = "lb:province:totalwon"    // ZSET 副榜
	KeyLBPlayers    = "lb:province:players"     // HASH: code => 参与玩家数
	KeyTotalPlayers = "lb:totalPlayers"         // STRING: 全国累计参与
	KeySeedDone     = "lb:seed:done"            // STRING: 种子是否已写
)

type LeaderboardService struct {
	rdb *redis.Client
}

func NewLeaderboardService(rdb *redis.Client) *LeaderboardService {
	return &LeaderboardService{rdb: rdb}
}

// ============== 数据读取 ==============

type ProvinceRow struct {
	Code         string `json:"code"`
	Name         string `json:"name"`
	FullName     string `json:"fullName"`
	Emoji        string `json:"emoji"`
	NetGain      int64  `json:"netGain"`
	PlayerCount  int64  `json:"playerCount"`
	DisplayValue int64  `json:"displayValue"`
	Rank         int    `json:"rank"`
}

// FullBoard 拉取全部 34 省排行 + 全国总参与
func (s *LeaderboardService) FullBoard(ctx context.Context) ([]ProvinceRow, int64, error) {
	// ZREVRANGE 按 score 从高到低拉全部
	zs, err := s.rdb.ZRevRangeWithScores(ctx, KeyLBNetGain, 0, -1).Result()
	if err != nil && err != redis.Nil {
		return nil, 0, fmt.Errorf("zrevrange: %w", err)
	}

	// 玩家数 HASH 一次取全
	playersMap, _ := s.rdb.HGetAll(ctx, KeyLBPlayers).Result()

	provincesMap := data.ProvincesMap()
	rows := make([]ProvinceRow, 0, len(zs))
	var totalPlayers int64

	for i, z := range zs {
		code := z.Member.(string)
		p, ok := provincesMap[code]
		if !ok {
			continue
		}
		netGain := int64(z.Score)
		cnt, _ := strconv.ParseInt(playersMap[code], 10, 64)
		totalPlayers += cnt

		rows = append(rows, ProvinceRow{
			Code:         code,
			Name:         p.Name,
			FullName:     p.FullName,
			Emoji:        p.Emoji,
			NetGain:      netGain,
			PlayerCount:  cnt,
			DisplayValue: utils.SmoothDisplay(netGain),
			Rank:         i + 1,
		})
	}
	return rows, totalPlayers, nil
}

// MyRank 拿单个省份的排名
func (s *LeaderboardService) MyRank(ctx context.Context, code string) (*ProvinceRow, error) {
	if code == "" {
		return nil, nil
	}
	rank, err := s.rdb.ZRevRank(ctx, KeyLBNetGain, code).Result()
	if err != nil {
		if err == redis.Nil {
			return nil, nil
		}
		return nil, err
	}
	score, _ := s.rdb.ZScore(ctx, KeyLBNetGain, code).Result()
	cntStr, _ := s.rdb.HGet(ctx, KeyLBPlayers, code).Result()
	cnt, _ := strconv.ParseInt(cntStr, 10, 64)

	p, ok := data.GetByCode(code)
	if !ok {
		return nil, nil
	}
	netGain := int64(score)
	return &ProvinceRow{
		Code:         code,
		Name:         p.Name,
		FullName:     p.FullName,
		Emoji:        p.Emoji,
		NetGain:      netGain,
		PlayerCount:  cnt,
		DisplayValue: utils.SmoothDisplay(netGain),
		Rank:         int(rank) + 1,
	}, nil
}

// ============== 数据写入（揭示事件触发） ==============

// AddReveal 累加揭示事件影响：netGain += (won - price), playerCount += 0/1
func (s *LeaderboardService) AddReveal(ctx context.Context, code string, won, price int64, isNewPlayerInProvince bool) error {
	if code == "" {
		return nil
	}
	delta := float64(won - price)
	pipe := s.rdb.TxPipeline()
	pipe.ZIncrBy(ctx, KeyLBNetGain, delta, code)
	pipe.ZIncrBy(ctx, KeyLBTotalWon, float64(won), code)
	if isNewPlayerInProvince {
		pipe.HIncrBy(ctx, KeyLBPlayers, code, 1)
		pipe.Incr(ctx, KeyTotalPlayers)
	}
	_, err := pipe.Exec(ctx)
	return err
}

// ============== 种子初始化 ==============

// SeedIfEmpty 如未种子化则注入：每省按人口加权生成虚拟净收益与玩家数
func (s *LeaderboardService) SeedIfEmpty(ctx context.Context, seed int64) (bool, error) {
	done, _ := s.rdb.Get(ctx, KeySeedDone).Result()
	if done == "1" {
		return false, nil
	}

	rng := newRng(seed)
	pipe := s.rdb.TxPipeline()
	var totalPlayers int64

	for _, p := range data.Provinces {
		// 种子玩家数：人口（万）× 0.0005 × random(0.5, 1.5) × 10000
		playerCount := int64(float64(p.Population) * 0.0005 * (0.5 + rng.Float64()) * 10000)
		// 种子净收益：playerCount × random(800, 2500)
		netGain := int64(float64(playerCount) * (800 + rng.Float64()*1700))

		pipe.ZAdd(ctx, KeyLBNetGain, &redis.Z{Score: float64(netGain), Member: p.Code})
		// 副榜随便估算个数值，约 netGain 的 4-7 倍
		pipe.ZAdd(ctx, KeyLBTotalWon, &redis.Z{Score: float64(netGain) * (4 + rng.Float64()*3), Member: p.Code})
		pipe.HSet(ctx, KeyLBPlayers, p.Code, playerCount)
		totalPlayers += playerCount
	}
	pipe.Set(ctx, KeyTotalPlayers, totalPlayers, 0)
	pipe.Set(ctx, KeySeedDone, "1", 0)
	_, err := pipe.Exec(ctx)
	return err == nil, err
}

// ResetSeed 强制重新种子（调试用）
func (s *LeaderboardService) ResetSeed(ctx context.Context) error {
	keys := []string{KeyLBNetGain, KeyLBTotalWon, KeyLBPlayers, KeyTotalPlayers, KeySeedDone}
	return s.rdb.Del(ctx, keys...).Err()
}

// ============== 玩家省份归属 ==============

const (
	KeyPlayerHash = "player:%s"           // HASH userId
	KeyProvinceLastChange = "player:%s:provinceChangedAt" // 切换冷却
)

func (s *LeaderboardService) GetPlayer(ctx context.Context, userId string) (map[string]string, error) {
	return s.rdb.HGetAll(ctx, fmt.Sprintf(KeyPlayerHash, userId)).Result()
}

// SetProvince 设置玩家省份（带切换冷却）。返回 (oldCode, isFirstTimeOrChanged)
func (s *LeaderboardService) SetProvince(ctx context.Context, userId, newCode string) (string, bool, error) {
	key := fmt.Sprintf(KeyPlayerHash, userId)
	oldCode, _ := s.rdb.HGet(ctx, key, "province").Result()
	if oldCode == newCode {
		return oldCode, false, nil
	}

	// 冷却检查（首次设定无冷却）
	if oldCode != "" {
		coolKey := fmt.Sprintf(KeyProvinceLastChange, userId)
		ttl, _ := s.rdb.TTL(ctx, coolKey).Result()
		if ttl > 0 {
			return oldCode, false, fmt.Errorf("cooldown")
		}
	}

	pipe := s.rdb.TxPipeline()
	pipe.HSet(ctx, key, "province", newCode)
	if oldCode == "" {
		pipe.HSet(ctx, key, "joinedAt", time.Now().Unix())
	}
	// 30 天冷却
	pipe.Set(ctx, fmt.Sprintf(KeyProvinceLastChange, userId), "1", 30*24*time.Hour)
	_, err := pipe.Exec(ctx)
	return oldCode, true, err
}
