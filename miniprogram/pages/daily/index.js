const BASE_URL = 'http://127.0.0.1:3001'

Page({
  data: { list: [], newCount: 0, reviewCount: 0, showCard: false, cardItem: {}, cardIndex: -1 },
  onLoad() { this.refresh() },
  refresh() {
    const sel = wx.getStorageSync('selectedTextbook') || {}
    const tbId = sel.id ? Number(sel.id) : undefined
    const url = tbId ? (BASE_URL + '/api/daily/suggest?limit=10&textbookId=' + tbId) : (BASE_URL + '/api/daily/suggest?limit=10')
    wx.request({
      url,
      method: 'GET',
      success: res => {
        const d = res.data || {}
        const list = Array.isArray(d.new) ? d.new : []
        this.setData({ list, newCount: Number(d.newCount || list.length), reviewCount: Number(d.reviewCount || 0) })
      }
    })
  },
  topUp() {
    const current = this.data.list
    if (current.length >= 10) return
    const sel = wx.getStorageSync('selectedTextbook') || {}
    const tbId = sel.id ? Number(sel.id) : undefined
    const url = tbId ? (BASE_URL + '/api/daily/suggest?limit=10&textbookId=' + tbId) : (BASE_URL + '/api/daily/suggest?limit=10')
    wx.request({
      url,
      method: 'GET',
      success: res => {
        const d = res.data || {}
        const cand = Array.isArray(d.new) ? d.new : []
        const ids = new Set(current.map(x => x.id))
        const merged = current.slice()
        for (let i = 0; i < cand.length && merged.length < 10; i++) {
          if (!ids.has(cand[i].id)) merged.push(cand[i])
        }
        this.setData({ list: merged, newCount: merged.length })
      }
    })
  },
  openCard(e) {
    const id = Number(e.currentTarget.dataset.id)
    if (!id) return
    this.fetchCard(id)
  },
  fetchCard(id) {
    wx.request({
      url: BASE_URL + '/api/vocab/get?id=' + id,
      method: 'GET',
      success: r => {
        const v = r.data || {}
        const idx = this.data.list.findIndex(x => x.id === id)
        this.setData({ showCard: true, cardItem: v, cardIndex: idx })
      }
    })
  },
  closeCard() { this.setData({ showCard: false }) },
  nextCard() {
    const list = this.data.list
    if (!list.length) return this.closeCard()
    let idx = this.data.cardIndex
    if (idx < 0) idx = 0
    else idx = Math.min(idx + 1, list.length - 1)
    const id = list[idx].id
    this.fetchCard(id)
  },
  prevCard() {
    const list = this.data.list
    if (!list.length) return this.closeCard()
    let idx = this.data.cardIndex
    if (idx < 0) idx = 0
    else idx = Math.max(idx - 1, 0)
    const id = list[idx].id
    this.fetchCard(id)
  },
  addPlan(e) {
    const id = Number(e.currentTarget.dataset.id)
    if (!id) return
    wx.request({
      url: BASE_URL + '/api/review/plan',
      method: 'POST',
      data: { userId: 1, vocabId: id },
      success: () => {
        const left = this.data.list.filter(x => x.id !== id)
        this.setData({ list: left, newCount: left.length })
        wx.showToast({ title: '已加入', icon: 'success' })
        this.topUp()
        this.fetchCard(id)
      }
    })
  },
  toReview() { wx.navigateTo({ url: '/pages/review/index' }) }
})
