const BASE_URL = 'http://127.0.0.1:3001'

Page({
  data: { items: [], vocabMap: {}, idx: 0, current: null, showDef: false },
  onLoad() {
    wx.request({ url: BASE_URL + '/api/vocab/list', method: 'GET', success: res => {
      const list = (res.data && res.data.items) || []
      const map = {}
      list.forEach(v => { map[v.id] = v })
      this.setData({ vocabMap: map })
      this.loadDue()
    }})
  },
  loadDue() {
    wx.request({ url: BASE_URL + '/api/review/due', method: 'GET', success: res => {
      const items = (res.data && res.data.items) || []
      this.setData({ items })
      this.updateCurrent()
    }})
  },
  updateCurrent() {
    const { items, idx, vocabMap } = this.data
    if (items.length === 0) { this.setData({ current: null }); return }
    const r = items[idx]
    const v = vocabMap[r.vocab_id] || null
    const cur = v ? v : { word: r.vocab_id, definition: '' }
    this.setData({ current: cur, showDef: false })
    this.drawCurve(r)
  },
  toggleDef() { this.setData({ showDef: !this.data.showDef }) },
  submitLevel(e) {
    const level = Number(e.currentTarget.dataset.level)
    const r = this.data.items[this.data.idx]
    wx.request({
      url: BASE_URL + '/api/review/update',
      method: 'PUT',
      data: { userId: 1, vocabId: r.vocab_id, masteryLevel: level },
      success: () => {
        const nextIdx = this.data.idx + 1
        if (nextIdx >= this.data.items.length) {
          this.setData({ items: [], idx: 0 })
          this.updateCurrent()
        } else {
          this.setData({ idx: nextIdx })
          this.updateCurrent()
        }
      }
    })
  },
  drawCurve(r) {
    const ctx = wx.createCanvasContext('curve', this)
    const times = [r.add_time, r.next_review_time]
    const width = 300
    const height = 160
    ctx.setStrokeStyle('#07c160')
    ctx.setLineWidth(2)
    ctx.moveTo(10, height - 20)
    ctx.lineTo(width - 10, 20)
    ctx.stroke()
    ctx.setFillStyle('#888')
    ctx.setFontSize(12)
    ctx.fillText('学习', 10, height - 5)
    ctx.fillText('下次复习', width - 80, 35)
    ctx.draw()
  }
})
