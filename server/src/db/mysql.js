const mysql = require('mysql2/promise')
const cfg = require('../config')

let pool = null
let memoryReviews = []
const sampleVocab = [
  { id: 1, textbook_id: 1, word: '春', pinyin: 'chūn', strokes: 9, radical: '日', definition: '春季', example: '春天来了', difficulty: 1, type: 'single_char' },
  { id: 2, textbook_id: 1, word: '跑', pinyin: 'pǎo', strokes: 13, radical: '足', definition: '快速移动', example: '他跑得很快', difficulty: 1, type: 'single_char' },
  { id: 3, textbook_id: 1, word: '花', pinyin: 'huā', strokes: 7, radical: '艹', definition: '植物的花朵', example: '花儿开了', difficulty: 1, type: 'single_char' },
  { id: 4, textbook_id: 1, word: '小朋友', pinyin: 'xiǎo péng yǒu', strokes: 0, radical: '', definition: '儿童', example: '小朋友们在玩耍', difficulty: 1, type: 'phrase' }
]

async function init() {
  try {
    pool = await mysql.createPool({
      host: cfg.mysql.host,
      user: cfg.mysql.user,
      password: cfg.mysql.password,
      database: cfg.mysql.database,
      waitForConnections: true,
      connectionLimit: 10
    })
    await ensureSchema()
    await seedIfEmpty()
  } catch (e) {
    pool = null
  }
}

async function ensureSchema() {
  const conn = await pool.getConnection()
  try {
    await conn.query(
      "CREATE TABLE IF NOT EXISTS `textbook` ( `id` INT PRIMARY KEY AUTO_INCREMENT, `grade` TINYINT NOT NULL, `version` VARCHAR(20) NOT NULL, `semester` TINYINT NOT NULL, `subject` VARCHAR(10) DEFAULT '语文' )"
    )
    await conn.query(
      "CREATE TABLE IF NOT EXISTS `vocab` ( `id` INT PRIMARY KEY AUTO_INCREMENT, `textbook_id` INT NOT NULL, `word` VARCHAR(20) NOT NULL, `pinyin` VARCHAR(50) NOT NULL, `strokes` TINYINT NOT NULL, `radical` VARCHAR(10), `definition` TEXT NOT NULL, `example` TEXT, `difficulty` TINYINT DEFAULT 1, `type` ENUM('single_char','phrase') )"
    )
    await conn.query("ALTER TABLE `vocab` ADD UNIQUE KEY `uniq_vocab` (`textbook_id`, `word`)")
    await conn.query(
      "CREATE TABLE IF NOT EXISTS `user_vocab` ( `id` INT PRIMARY KEY AUTO_INCREMENT, `user_id` INT NOT NULL, `vocab_id` INT NOT NULL, `add_time` DATETIME DEFAULT CURRENT_TIMESTAMP, `next_review_time` DATETIME NOT NULL, `review_count` INT DEFAULT 0, `mastery_level` TINYINT DEFAULT 0, INDEX idx_user_vocab(user_id, vocab_id) )"
    )
  } finally {
    conn.release()
  }
}

async function seedIfEmpty() {
  const [rows] = await pool.query('SELECT COUNT(*) AS c FROM vocab')
  if (rows[0].c === 0) {
    for (const v of sampleVocab) {
      await pool.query(
        'INSERT INTO vocab (textbook_id, word, pinyin, strokes, radical, definition, example, difficulty, type) VALUES (?,?,?,?,?,?,?,?,?)',
        [v.textbook_id, v.word, v.pinyin, v.strokes, v.radical, v.definition, v.example, v.difficulty, v.type]
      )
    }
  }
}

async function getVocabList() {
  if (!pool) return sampleVocab
  const [rows] = await pool.query('SELECT * FROM vocab ORDER BY id ASC LIMIT 500')
  return rows
}

async function createReviewPlan(userId, vocabId, addISO, nextISO) {
  if (!pool) {
    const rec = { id: memoryReviews.length + 1, user_id: userId, vocab_id: vocabId, add_time: addISO, next_review_time: nextISO, review_count: 0, mastery_level: 0 }
    memoryReviews.push(rec)
    return rec
  }
  const [r] = await pool.query('INSERT INTO user_vocab (user_id, vocab_id, add_time, next_review_time, review_count, mastery_level) VALUES (?,?,?,?,?,?)', [userId, vocabId, addISO, nextISO, 0, 0])
  const id = r.insertId
  const [rows] = await pool.query('SELECT * FROM user_vocab WHERE id=?', [id])
  return rows[0]
}

async function getDueReviews(userId, nowISO) {
  if (!pool) return memoryReviews.filter(r => r.user_id === userId && new Date(r.next_review_time).getTime() <= new Date(nowISO).getTime())
  const [rows] = await pool.query('SELECT * FROM user_vocab WHERE user_id=? AND next_review_time <= ? ORDER BY next_review_time ASC', [userId, nowISO])
  return rows
}

async function getReview(userId, vocabId) {
  if (!pool) return memoryReviews.find(r => r.user_id === userId && r.vocab_id === vocabId)
  const [rows] = await pool.query('SELECT * FROM user_vocab WHERE user_id=? AND vocab_id=? LIMIT 1', [userId, vocabId])
  return rows[0]
}

async function updateReview(userId, vocabId, masteryLevel, nextISO) {
  if (!pool) {
    const rec = memoryReviews.find(r => r.user_id === userId && r.vocab_id === vocabId)
    if (!rec) return null
    rec.review_count += 1
    rec.mastery_level = masteryLevel
    rec.next_review_time = nextISO
    return rec
  }
  const [rows] = await pool.query('SELECT * FROM user_vocab WHERE user_id=? AND vocab_id=? LIMIT 1', [userId, vocabId])
  if (rows.length === 0) return null
  const rec = rows[0]
  const newCount = rec.review_count + 1
  await pool.query('UPDATE user_vocab SET review_count=?, mastery_level=?, next_review_time=? WHERE id=?', [newCount, masteryLevel, nextISO, rec.id])
  const [r2] = await pool.query('SELECT * FROM user_vocab WHERE id=?', [rec.id])
  return r2[0]
}

module.exports = { init, getVocabList, createReviewPlan, getDueReviews, updateReview, getReview }
