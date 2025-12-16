const { createClient } = require('redis')
const cfg = require('../config')

let client = null

async function init() {
  if (!cfg.redis.url) return
  client = createClient({ url: cfg.redis.url })
  client.on('error', () => {})
  await client.connect()
}

async function get(key) {
  if (!client) return null
  return client.get(key)
}

async function setex(key, ttl, val) {
  if (!client) return null
  return client.setEx(key, ttl, val)
}

module.exports = { init, get, setex }
