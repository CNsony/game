// @ts-nocheck
// 格式化工具
function formatCoins(n) {
  if (n === undefined || n === null) return '0'
  if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万'
  return String(n)
}

function thousands(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

module.exports = { formatCoins, thousands }
