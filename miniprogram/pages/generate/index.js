const BASE_URL = 'http://localhost:3001'

Page({
  data: { words: '', mode: '课外', result: null },
  onWords(e) { this.setData({ words: e.detail.value }) },
  onMode(e) { this.setData({ mode: e.detail.value }) },
  generate() {
    const words = this.data.words
    wx.request({
      url: BASE_URL + '/api/story/generate',
      method: 'POST',
      data: { words, mode: this.data.mode },
      success: res => { this.setData({ result: res.data }) }
    })
  }
})
