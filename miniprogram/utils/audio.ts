// @ts-nocheck
// 音效管理器 - 找不到音频文件时静默降级，不阻塞游戏
class AudioManager {
  constructor() {
    this.audioPool = {}
    this.currentScratchAudio = null
    this.isMuted = true // 默认静音（没有音效资源时不报错）
    this.loaded = false
  }

  preload() {
    if (this.loaded) return
    // 资源路径：assets/audio/*.mp3 — 当前项目无资源，跳过预加载
    this.loaded = true
  }

  setMuted(m) { this.isMuted = m }

  startScratchSound(toolLevel) {
    if (this.isMuted) return
    const map = { 1: 'coin_scratch', 2: 'shovel_scratch', 3: 'electric_scratch', 4: 'air_gun_blast' }
    const name = map[toolLevel]
    this._play(name, { loop: true, volume: 0.3 })
  }

  stopScratchSound() {
    if (this.currentScratchAudio) {
      try { this.currentScratchAudio.stop() } catch (e) {}
      this.currentScratchAudio = null
    }
  }

  playOnce(name, volume = 0.5) {
    if (this.isMuted) return
    this._play(name, { loop: false, volume })
  }

  _play(name, { loop, volume }) {
    if (this.isMuted) return
    try {
      let audio = this.audioPool[name]
      if (!audio) {
        audio = wx.createInnerAudioContext()
        audio.src = `/assets/audio/${name}.mp3`
        audio.onError(() => { /* swallow */ })
        this.audioPool[name] = audio
      }
      audio.loop = !!loop
      audio.volume = volume
      audio.play()
      if (loop) this.currentScratchAudio = audio
    } catch (e) { /* ignore */ }
  }

  // 触觉反馈作为音效的廉价替代（无资源时也能给玩家反馈）
  vibrateLight() {
    try { wx.vibrateShort({ type: 'light' }) } catch (e) {}
  }
  vibrateHeavy() {
    try { wx.vibrateShort({ type: 'heavy' }) } catch (e) {}
  }
}

module.exports = new AudioManager()
