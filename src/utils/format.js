/**
 * 格式化文件大小
 * @param {number} bytes 字节数
 * @returns {string} 格式化后的字符串
 */
export function formatSize(bytes) {
  if (bytes === 0) return '0 B'
  if (!bytes || bytes < 0) return '—'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const k = 1024
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  const value = bytes / Math.pow(k, i)
  // 根据大小调整小数位数
  const decimals = value >= 100 ? 0 : value >= 10 ? 1 : 2

  return `${value.toFixed(decimals)} ${units[i]}`
}

/**
 * 格式化路径显示
 * @param {string} path 路径
 * @returns {string} 格式化后的路径
 */
export function formatPath(path) {
  if (!path) return ''
  // 替换用户目录为~
  if (typeof window !== 'undefined' && window.electronAPI) {
    // 在Electron渲染进程中，通过API获取
    // 这里简化处理，直接匹配 /Users/xxx 模式
    const match = path.match(/^\/Users\/[^/]+/)
    if (match) {
      return path.replace(match[0], '~')
    }
  }
  return path
}

/**
 * 获取文件扩展名
 * @param {string} filename 文件名
 * @returns {string} 扩展名（小写）
 */
export function getFileExtension(filename) {
  if (!filename) return ''
  const parts = filename.split('.')
  if (parts.length < 2) return ''
  return parts.pop().toLowerCase()
}

/**
 * 根据扩展名获取文件类型
 * @param {string} ext 扩展名
 * @returns {string} 文件类型
 */
export function getFileType(ext) {
  const typeMap = {
    // 图片
    jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', svg: 'image', webp: 'image',
    // 视频
    mp4: 'video', mov: 'video', avi: 'video', mkv: 'video', wmv: 'video',
    // 音频
    mp3: 'audio', wav: 'audio', flac: 'audio', aac: 'audio',
    // 文档
    pdf: 'document', doc: 'document', docx: 'document', xls: 'document', xlsx: 'document',
    ppt: 'document', pptx: 'document', txt: 'document', md: 'document',
    // 代码
    js: 'code', ts: 'code', vue: 'code', py: 'code', java: 'code', c: 'code',
    cpp: 'code', h: 'code', css: 'code', html: 'code', json: 'code',
    // 压缩包
    zip: 'archive', rar: 'archive', '7z': 'archive', tar: 'archive', gz: 'archive',
    // 应用
    app: 'app', dmg: 'app', pkg: 'app'
  }

  return typeMap[ext] || 'other'
}

/**
 * 根据文件类型获取颜色
 * @param {string} type 文件类型
 * @returns {string} 颜色值
 */
export function getTypeColor(type) {
  const colorMap = {
    image: '#34c759',   // 绿色
    video: '#ff9500',   // 橙色
    audio: '#af52de',   // 紫色
    document: '#007aff', // 蓝色
    code: '#5856d6',    // 靛蓝色
    archive: '#ff3b30', // 红色
    app: '#64d2ff',     // 天蓝色
    other: '#8e8e93'    // 灰色
  }

  return colorMap[type] || colorMap.other
}

/**
 * 格式化日期
 * @param {Date|string|number} date 日期
 * @returns {string} 格式化后的日期
 */
export function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

/**
 * 解析路径为段落数组
 * @param {string} path 路径
 * @returns {Array} 路径段落
 */
export function parsePath(path) {
  if (!path) return []

  const parts = path.split('/').filter(Boolean)
  const segments = []
  let currentPath = ''

  for (const part of parts) {
    currentPath += '/' + part
    segments.push({
      name: part,
      path: currentPath
    })
  }

  return segments
}
