const express = require('express')
const cors = require('cors')
const { calculateNextReviewTime } = require('./ebbinghaus')
const db = require('./db/mysql')
const cache = require('./db/redis')

const app = express()
app.use(cors())
app.use(express.json())

let ready = false

app.get('/api/vocab/list', async (req, res) => {
  try {
    const cached = await cache.get('vocab:list')
    if (cached) return res.json({ items: JSON.parse(cached) })
    const items = await db.getVocabList()
    await cache.setex('vocab:list', 300, JSON.stringify(items))
    res.json({ items })
  } catch (e) {
    res.json({ items: [] })
  }
})

app.get('/api/review/due', async (req, res) => {
  const userId = Number(req.query.userId || 1)
  const nowISO = new Date().toISOString()
  const items = await db.getDueReviews(userId, nowISO)
  res.json({ items })
})

app.post('/api/review/plan', async (req, res) => {
  const { userId, vocabId, addTime } = req.body
  const add = addTime ? new Date(addTime) : new Date()
  const next = calculateNextReviewTime(add, 0, 0)
  const record = await db.createReviewPlan(Number(userId || 1), Number(vocabId), add.toISOString(), next.toISOString())
  res.json(record)
})

app.put('/api/review/update', async (req, res) => {
  const { userId, vocabId, masteryLevel } = req.body
  const current = await db.getReview(Number(userId || 1), Number(vocabId))
  if (!current) return res.status(404).json({ error: 'not_found' })
  const next = calculateNextReviewTime(new Date(current.add_time), current.review_count + 1, Number(masteryLevel))
  const updated = await db.updateReview(Number(userId || 1), Number(vocabId), Number(masteryLevel), next.toISOString())
  res.json(updated)
})

app.post('/api/story/generate', (req, res) => {
  const { words, mode } = req.body
  const w = Array.isArray(words) ? words : String(words || '').split(/[，,、\s]+/).filter(Boolean)
  const text = `春天的早晨，温暖的阳光照在公园里。小朋友们在开满${w.includes('花') ? '鲜花' : '美景'}的地方${w.includes('跑') ? '跑着' : '玩耍'}。他们看见${w.includes('春') ? '春天' : '风景'}，露出了笑容。`
  res.json({ text, mode: mode || '课外' })
})

async function boot() {
  await db.init()
  await cache.init()
  ready = true
  const port = process.env.PORT || 3000
  app.listen(port, () => {})
}

boot()
