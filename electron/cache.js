const fs = require('fs')
const path = require('path')

let cachePath = null
const CACHE_EXPIRY = 30 * 60 * 1000 // 30分钟

// 初始化缓存路径
function initCachePath(userDataPath) {
  cachePath = path.join(userDataPath, 'scan-cache.json')
}

// 加载缓存
function loadCache() {
  if (!cachePath) return {}

  try {
    if (fs.existsSync(cachePath)) {
      const data = JSON.parse(fs.readFileSync(cachePath, 'utf8'))
      // 过滤过期条目
      const now = Date.now()
      Object.keys(data).forEach(key => {
        if (now - data[key].timestamp > CACHE_EXPIRY) {
          delete data[key]
        }
      })
      return data
    }
  } catch (e) {
    console.warn('加载缓存失败:', e.message)
  }
  return {}
}

// 保存缓存
function saveCache(cache) {
  if (!cachePath) return

  try {
    fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2))
  } catch (e) {
    console.warn('保存缓存失败:', e.message)
  }
}

// 获取缓存
function getCache(key) {
  const cache = loadCache()
  if (cache[key] && Date.now() - cache[key].timestamp < CACHE_EXPIRY) {
    return cache[key].data
  }
  return null
}

// 设置缓存
function setCache(key, data) {
  const cache = loadCache()
  cache[key] = { data, timestamp: Date.now() }
  saveCache(cache)
}

// 清除缓存
function clearCache() {
  if (cachePath && fs.existsSync(cachePath)) {
    fs.unlinkSync(cachePath)
  }
}

module.exports = {
  initCachePath,
  getCache,
  setCache,
  clearCache
}
