package data

// 34 省份元数据 · 与前端 config/provinces.ts 保持一致
// 人口（万）用于种子加权

type Province struct {
	Code       string `json:"code"`
	Name       string `json:"name"`
	FullName   string `json:"fullName"`
	Emoji      string `json:"emoji"`
	Population int    `json:"population"` // 万
	Region     string `json:"region"`
}

var Provinces = []Province{
	{"sh", "上海", "上海市", "🌃", 2487, "east"},
	{"js", "江苏", "江苏省", "🌸", 8505, "east"},
	{"zj", "浙江", "浙江省", "🍵", 6540, "east"},
	{"ah", "安徽", "安徽省", "⛰️", 6113, "east"},
	{"fj", "福建", "福建省", "🌺", 4187, "east"},
	{"jx", "江西", "江西省", "🏞️", 4518, "east"},
	{"sd", "山东", "山东省", "🌅", 10153, "east"},
	{"tw", "台湾", "台湾省", "🌊", 2360, "east"},

	{"bj", "北京", "北京市", "🏛️", 2189, "north"},
	{"tj", "天津", "天津市", "🍤", 1387, "north"},
	{"he", "河北", "河北省", "🌾", 7448, "north"},
	{"sx", "山西", "山西省", "🏔️", 3492, "north"},
	{"nm", "内蒙古", "内蒙古自治区", "🐎", 2405, "north"},

	{"hn", "河南", "河南省", "🌻", 9883, "central"},
	{"hb", "湖北", "湖北省", "🦀", 5775, "central"},
	{"hu", "湖南", "湖南省", "🌶️", 6602, "central"},

	{"gd", "广东", "广东省", "🥟", 12601, "south"},
	{"gx", "广西", "广西壮族自治区", "🍌", 5012, "south"},
	{"hi", "海南", "海南省", "🏝️", 1008, "south"},
	{"hk", "香港", "香港特别行政区", "🌆", 741, "south"},
	{"mo", "澳门", "澳门特别行政区", "🎰", 68, "south"},

	{"ln", "辽宁", "辽宁省", "🌲", 4259, "northeast"},
	{"jl", "吉林", "吉林省", "❄️", 2407, "northeast"},
	{"hl", "黑龙江", "黑龙江省", "🐅", 3185, "northeast"},

	{"sn", "陕西", "陕西省", "🏺", 3954, "northwest"},
	{"gs", "甘肃", "甘肃省", "🐪", 2502, "northwest"},
	{"qh", "青海", "青海省", "🏔️", 593, "northwest"},
	{"nx", "宁夏", "宁夏回族自治区", "🕌", 720, "northwest"},
	{"xj", "新疆", "新疆维吾尔自治区", "🍇", 2585, "northwest"},

	{"cq", "重庆", "重庆市", "🌶️", 3205, "southwest"},
	{"sc", "四川", "四川省", "🐼", 8367, "southwest"},
	{"gz", "贵州", "贵州省", "🍶", 3856, "southwest"},
	{"yn", "云南", "云南省", "🌺", 4721, "southwest"},
	{"xz", "西藏", "西藏自治区", "🛕", 365, "southwest"},
}

func ProvincesMap() map[string]Province {
	m := make(map[string]Province, len(Provinces))
	for _, p := range Provinces {
		m[p.Code] = p
	}
	return m
}

func GetByCode(code string) (Province, bool) {
	for _, p := range Provinces {
		if p.Code == code {
			return p, true
		}
	}
	return Province{}, false
}
