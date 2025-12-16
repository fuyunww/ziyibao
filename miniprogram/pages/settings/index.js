const plugin = requirePlugin('WechatSI')
let audio

Page({
  data: { lang: 'zh_CN', speed: 1.0, volume: 1.0 },
  onLoad() {
    audio = wx.createInnerAudioContext()
    const cfg = wx.getStorageSync('ttsConfig') || {}
    const lang = cfg.lang || 'zh_CN'
    const speed = Number(cfg.speed || 1.0)
    const volume = Number(cfg.volume || 1.0)
    this.setData({ lang, speed, volume })
  },
  onUnload() {
    if (audio) { try { audio.stop(); audio.destroy() } catch(e){} }
    audio = null
  },
  save() {
    const { lang, speed, volume } = this.data
    wx.setStorageSync('ttsConfig', { lang, speed, volume })
  },
  onLang(e) { this.setData({ lang: e.detail.value }); this.save() },
  onSpeed(e) { this.setData({ speed: Number(e.detail.value) }); this.save() },
  onVolume(e) { this.setData({ volume: Number(e.detail.value) }); this.save() },
  testSpeak() {
    const { lang, speed, volume } = this.data
    plugin.textToSpeech({ lang, tts: true, content: '你好', success: res => {
      if (!res || !res.filename) return
      audio.src = res.filename
      try { audio.volume = volume } catch(e){}
      try { audio.playbackRate = speed } catch(e){}
      audio.play()
    } })
  }
})
