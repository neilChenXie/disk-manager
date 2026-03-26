import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useDiskStore = defineStore('disk', () => {
  // 缓存的扫描结果
  const scanCache = ref(new Map())

  // 扫描历史
  const scanHistory = ref([])

  // 缓存扫描结果
  function cacheResults(path, results) {
    scanCache.value.set(path, {
      results,
      timestamp: Date.now()
    })
  }

  // 获取缓存的扫描结果
  function getCachedResults(path) {
    const cached = scanCache.value.get(path)
    if (cached) {
      // 缓存有效期：5分钟
      if (Date.now() - cached.timestamp < 5 * 60 * 1000) {
        return cached.results
      }
      // 过期，删除缓存
      scanCache.value.delete(path)
    }
    return null
  }

  // 添加到历史记录
  function addToHistory(path) {
    // 移除重复项
    const index = scanHistory.value.indexOf(path)
    if (index !== -1) {
      scanHistory.value.splice(index, 1)
    }
    // 添加到开头
    scanHistory.value.unshift(path)
    // 限制历史记录数量
    if (scanHistory.value.length > 20) {
      scanHistory.value.pop()
    }
  }

  // 清除缓存
  function clearCache() {
    scanCache.value.clear()
  }

  return {
    scanCache,
    scanHistory,
    cacheResults,
    getCachedResults,
    addToHistory,
    clearCache
  }
})
