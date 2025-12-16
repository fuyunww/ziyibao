const fs = require('fs')
const readline = require('readline')
const mysql = require('mysql2/promise')
const cfg = require('../src/config')

async function getPool() {
  return mysql.createPool({
    host: cfg.mysql.host,
    user: cfg.mysql.user,
    password: cfg.mysql.password,
    database: cfg.mysql.database,
    waitForConnections: true,
    connectionLimit: 10
  })
}

async function ensureSchema(pool) {
  await pool.query("CREATE TABLE IF NOT EXISTS `textbook` ( `id` INT PRIMARY KEY AUTO_INCREMENT, `grade` TINYINT NOT NULL, `version` VARCHAR(20) NOT NULL, `semester` TINYINT NOT NULL, `subject` VARCHAR(10) DEFAULT '语文' )")
  await pool.query("CREATE TABLE IF NOT EXISTS `vocab` ( `id` INT PRIMARY KEY AUTO_INCREMENT, `textbook_id` INT NOT NULL, `word` VARCHAR(20) NOT NULL, `pinyin` VARCHAR(50) NOT NULL, `strokes` TINYINT NOT NULL, `radical` VARCHAR(10), `definition` TEXT NOT NULL, `example` TEXT, `difficulty` TINYINT DEFAULT 1, `type` ENUM('single_char','phrase') )")
  try {
    await pool.query("ALTER TABLE `vocab` ADD UNIQUE KEY `uniq_vocab` (`textbook_id`, `word`)")
  } catch (e) {
    // ignore duplicate key creation
  }
}

async function getTextbookId(pool, grade, version, semester, subject) {
  const [rows] = await pool.query('SELECT id FROM textbook WHERE grade=? AND version=? AND semester=? AND subject=? LIMIT 1', [grade, version, semester, subject])
  if (rows.length > 0) return rows[0].id
  const [r] = await pool.query('INSERT INTO textbook (grade, version, semester, subject) VALUES (?,?,?,?)', [grade, version, semester, subject])
  return r.insertId
}

function toInt(v, def = 0) {
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? def : n
}

async function importTSV(filePath) {
  if (!fs.existsSync(filePath)) throw new Error('file_not_found: ' + filePath)
  const pool = await getPool()
  await ensureSchema(pool)
  const rl = readline.createInterface({ input: fs.createReadStream(filePath, { encoding: 'utf8' }), crlfDelay: Infinity })
  let lineNo = 0
  for await (const line of rl) {
    lineNo += 1
    if (lineNo === 1 && line.startsWith('grade\t')) continue
    const cols = line.split('\t')
    if (cols.length < 12) continue
    const [grade, version, semester, subject, word, pinyin, strokes, radical, definition, example, difficulty, type] = cols
    const tbId = await getTextbookId(pool, toInt(grade), version, toInt(semester), subject || '语文')
    const t = (type === 'phrase' || (word && word.length > 1)) ? 'phrase' : 'single_char'
    await pool.query('INSERT IGNORE INTO vocab (textbook_id, word, pinyin, strokes, radical, definition, example, difficulty, type) VALUES (?,?,?,?,?,?,?,?,?)', [tbId, word.trim(), pinyin.trim(), toInt(strokes), (radical || '').trim(), definition.trim(), (example || '').trim(), toInt(difficulty, 1), t])
  }
  await pool.end()
}

async function main() {
  const file = process.argv[2]
  if (!file) {
    console.error('Usage: node scripts/import_vocab.js <tsv_file>')
    process.exit(1)
  }
  try {
    await importTSV(file)
    console.log('Import completed')
  } catch (e) {
    console.error('Import failed:', e.message)
    process.exit(1)
  }
}

main()
