package services

// 可重现伪随机源（用于种子生成），与前端 mulberry32 算法理论上无关
// 但保证每次启动种子结果稳定，便于调试

import "math/rand"

type rng struct {
	r *rand.Rand
}

func newRng(seed int64) *rng {
	return &rng{r: rand.New(rand.NewSource(seed))}
}

func (r *rng) Float64() float64 {
	return r.r.Float64()
}
