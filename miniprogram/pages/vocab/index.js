const BASE_URL = 'http://127.0.0.1:3001'

Page({
  data: { list: [], textbooks: [], tbLabels: [], tbIndex: 0 },
  onLoad() { this.fetchTextbooks() },
  fetchTextbooks() {
    wx.request({ url: BASE_URL + '/api/textbook/list', method: 'GET', success: res => {
      const items = (res.data && res.data.items) || []
      const labels = items.map(t => `${numToGrade(t.grade)}·${semToText(t.semester)}·${t.version}`)
      this.setData({ textbooks: items, tbLabels: labels, tbIndex: 0 })
      this.fetchList()
    }})
  },
  onTextbook(e) {
    const idx = Number(e.detail.value)
    const tb = this.data.textbooks[idx]
    const label = `${numToGrade(tb.grade)}·${semToText(tb.semester)}·${tb.version}`
    wx.setStorageSync('selectedTextbook', { id: tb.id, label })
    this.setData({ tbIndex: idx })
    this.fetchList()
  },
  fetchList() {
    const items = this.data.textbooks
    if (!items || !items.length) return
    const id = items[this.data.tbIndex].id
    wx.request({ url: BASE_URL + '/api/vocab/byTextbook?textbookId=' + id, method: 'GET', success: res => {
      const list = (res.data && res.data.items) || []
      this.setData({ list })
    }})
  },
  addPlan(e) {
    const id = Number(e.currentTarget.dataset.id)
    wx.request({ url: BASE_URL + '/api/review/plan', method: 'POST', data: { userId: 1, vocabId: id }, success: () => {
      wx.showToast({ title: '已加入复习', icon: 'success' })
    }})
  },
  addPlanToday(e) {
    const id = Number(e.currentTarget.dataset.id)
    const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    wx.request({ url: BASE_URL + '/api/review/plan', method: 'POST', data: { userId: 1, vocabId: id, addTime: past }, success: () => {
      wx.showToast({ title: '加入今日复习', icon: 'success' })
    }})
  }
})

function numToGrade(g) {
  const map = {1:'一年级',2:'二年级',3:'三年级',4:'四年级',5:'五年级',6:'六年级'}
  return map[g] || String(g)
}
function semToText(s) { return s === 2 ? '下册' : '上册' }
