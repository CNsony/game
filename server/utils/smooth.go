package utils

import "math"

// SmoothDisplay 把真实净收益转成展示用平滑数值
// 与前端 leaderboard-api.ts 中 smoothDisplay 保持完全一致
//
//	display = sqrt(max(netGain, 0) + 10000) * 1000
//
// 设计意图：让最高与最低排名差距从 ~1万倍 压缩到 ~10倍，
// 视觉上"群雄并起"而非"碾压"。底层 netGain 保持真实。
func SmoothDisplay(netGain int64) int64 {
	if netGain < 0 {
		netGain = 0
	}
	v := math.Sqrt(float64(netGain)+10000) * 1000
	return int64(v)
}
