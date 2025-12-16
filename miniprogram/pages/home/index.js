const BASE_URL = 'http://127.0.0.1:3001'

Page({
  data: { dueCount: 0, newCount: 0, tbLabel: '未选择' },
  onLoad() {
    const sel = wx.getStorageSync('selectedTextbook') || {}
    if (sel.label) this.setData({ tbLabel: sel.label })
    const tbId = sel.id ? Number(sel.id) : undefined
    const statsUrl = tbId ? (BASE_URL + '/api/daily/stats?textbookId=' + tbId) : (BASE_URL + '/api/daily/stats')
    wx.request({
      url: statsUrl,
      method: 'GET',
      success: res => {
        const d = res.data || {}
        this.setData({ dueCount: Number(d.reviewCount || 0), newCount: Number(d.newCount || 0) })
      }
    })
  },
  speakDemo() {
    const sel = wx.getStorageSync('selectedTextbook') || {}
    const tbId = sel.id ? Number(sel.id) : undefined
    const url = tbId ? (BASE_URL + '/api/daily/suggest?limit=1&textbookId=' + tbId) : (BASE_URL + '/api/daily/suggest?limit=1')
    wx.request({
      url,
      method: 'GET',
      success: r => {
        const d = r.data || {}
        const list = Array.isArray(d.new) ? d.new : []
        void list
      },
      fail: () => void 0
    })
  },
  toReview() { wx.navigateTo({ url: '/pages/review/index' }) },
  toDaily() { wx.navigateTo({ url: '/pages/daily/index' }) },
  toVocab() { wx.navigateTo({ url: '/pages/vocab/index' }) },
  toGenerate() { wx.navigateTo({ url: '/pages/generate/index' }) },
  toProfile() { wx.navigateTo({ url: '/pages/profile/index' }) }
})
