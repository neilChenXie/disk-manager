<template>
  <div class="app-container">
    <!-- 顶部工具栏 -->
    <header class="toolbar">
      <div class="toolbar-left">
        <button class="btn btn-primary" @click="selectDirectory" :disabled="isScanning">
          {{ isScanning ? '扫描中...' : '选择目录' }}
        </button>
        <button class="btn" @click="goHome" :disabled="currentPath === '' || isScanning">
          主页
        </button>
        <button class="btn" @click="refreshCurrent" :disabled="currentPath === '' || isScanning">
          刷新
        </button>
      </div>
      <Breadcrumb
        :path="currentPath"
        @navigate="navigateTo"
      />
    </header>

    <!-- 权限提示 -->
    <div v-if="showPermissionWarning" class="permission-warning">
      <div class="warning-content">
        <span class="warning-icon">⚠️</span>
        <div class="warning-text">
          <strong>需要完全磁盘访问权限</strong>
          <p>要扫描整个磁盘，请在系统偏好设置 → 安全性与隐私 → 隐私 → 完全磁盘访问权限中添加此应用。</p>
        </div>
        <button class="btn btn-small" @click="showPermissionWarning = false">关闭</button>
      </div>
    </div>

    <!-- 主内容区域 -->
    <main class="main-content">
      <!-- 首页：显示磁盘和常用目录 -->
      <div v-if="currentPath === ''" class="home-view">
        <section class="section">
          <h2>磁盘</h2>
          <div class="disk-list">
            <div
              v-for="disk in disks"
              :key="disk.mountPoint"
              class="disk-card"
              @click="scanDirectory(disk.mountPoint)"
            >
              <div class="disk-icon">💾</div>
              <div class="disk-info">
                <div class="disk-name">{{ disk.mountPoint }}</div>
                <div class="disk-stats">
                  {{ disk.used }} / {{ disk.size }} ({{ disk.capacity }} 已使用)
                </div>
                <div class="disk-bar">
                  <div
                    class="disk-bar-fill"
                    :style="{ width: disk.capacity }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="section">
          <h2>常用目录</h2>
          <div class="quick-access">
            <div
              v-for="dir in commonDirectories"
              :key="dir.path"
              class="quick-item"
              @click="scanDirectory(dir.path)"
            >
              <span class="quick-icon">{{ getDirectoryIcon(dir.icon) }}</span>
              <span class="quick-name">{{ dir.name }}</span>
            </div>
          </div>
        </section>
      </div>

      <!-- 扫描结果视图 -->
      <div v-else class="scan-view">
        <!-- 加载状态 -->
        <div v-if="isScanning" class="loading-overlay">
          <div class="progress-bar">
            <div
              class="progress-fill"
              :style="{ width: (scanProgress.total > 0 ? (scanProgress.current / scanProgress.total * 100) : 0) + '%' }"
            ></div>
          </div>
          <p>正在扫描 {{ scanProgress.currentItem || currentPath }}...</p>
          <p class="progress-text">{{ scanProgress.current }} / {{ scanProgress.total }}</p>
        </div>

        <!-- 错误提示 -->
        <div v-else-if="error" class="error-message">
          <p>{{ error }}</p>
          <button class="btn" @click="scanDirectory(currentPath)">重试</button>
        </div>

        <!-- 扫描结果 -->
        <template v-else>
          <div class="view-header">
            <h2>{{ formatPath(currentPath) }}</h2>
            <span class="total-size">{{ formatSize(totalSize) }}</span>
          </div>

          <div class="split-view">
            <!-- 树状图 -->
            <div class="tree-map-container">
              <TreeMap
                :data="scanResults"
                @item-click="handleTreeMapClick"
                @item-contextmenu="handleContextMenu"
              />
            </div>

            <!-- 文件列表 -->
            <div class="file-list-container">
              <FileList
                :items="scanResults"
                @item-click="handleItemClick"
                @item-contextmenu="handleContextMenu"
              />
            </div>
          </div>
        </template>
      </div>
    </main>

    <!-- 右键菜单 -->
    <ContextMenu
      v-if="contextMenu.visible"
      :x="contextMenu.x"
      :y="contextMenu.y"
      :item="contextMenu.item"
      @close="closeContextMenu"
      @action="handleContextMenuAction"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useDiskStore } from './stores/diskStore'
import { formatSize, formatPath } from './utils/format'
import Breadcrumb from './components/Breadcrumb.vue'
import TreeMap from './components/TreeMap.vue'
import FileList from './components/FileList.vue'
import ContextMenu from './components/ContextMenu.vue'

const diskStore = useDiskStore()

const currentPath = ref('')
const isScanning = ref(false)
const error = ref(null)
const showPermissionWarning = ref(false)

const disks = ref([])
const commonDirectories = ref([])
const scanResults = ref([])

const scanProgress = ref({ current: 0, total: 0, currentItem: '' })

const contextMenu = ref({
  visible: false,
  x: 0,
  y: 0,
  item: null
})

const totalSize = computed(() => {
  return scanResults.value.reduce((sum, item) => sum + item.size, 0)
})

// 目录图标映射
function getDirectoryIcon(icon) {
  const icons = {
    home: '🏠',
    desktop: '🖥️',
    documents: '📄',
    downloads: '⬇️',
    applications: '📱'
  }
  return icons[icon] || '📁'
}

// 初始化
onMounted(async () => {
  const hasAccess = await window.electronAPI.checkFullDiskAccess()
  if (!hasAccess) {
    showPermissionWarning.value = true
  }

  // 获取磁盘列表
  disks.value = await window.electronAPI.getDiskList()

  // 获取常用目录
  commonDirectories.value = await window.electronAPI.getCommonDirectories()

  // 监听扫描进度
  window.electronAPI.onScanProgress((event, data) => {
    scanProgress.value = data
  })
})

// 清理
onUnmounted(() => {
  window.electronAPI.offScanProgress()
})

// 选择目录
async function selectDirectory() {
  const path = await window.electronAPI.selectDirectory()
  if (path) {
    await scanDirectory(path)
  }
}

// 扫描目录
async function scanDirectory(path, forceRefresh = false) {
  currentPath.value = path
  error.value = null

  // 先检查缓存
  if (!forceRefresh) {
    const cached = diskStore.getCachedResults(path)
    if (cached) {
      scanResults.value = cached.map(item => ({
        ...item,
        formattedSize: formatSize(item.size)
      }))
      return
    }
  }

  isScanning.value = true

  try {
    const result = await window.electronAPI.scanDirectory(path, 1)

    if (result.errors && result.errors.length > 0) {
      console.warn('扫描警告:', result.errors)
    }

    scanResults.value = result.items.map(item => ({
      ...item,
      formattedSize: formatSize(item.size)
    }))

    // 缓存结果
    diskStore.cacheResults(path, result.items)

    // 后台预加载最大的子目录
    preloadLargestDirectory()
  } catch (e) {
    error.value = e.message
    scanResults.value = []
  } finally {
    isScanning.value = false
  }
}

// 后台预加载最大的子目录
function preloadLargestDirectory() {
  // 找到第一个大于 10MB 的目录
  const largestDir = scanResults.value.find(item =>
    item.isDirectory && item.size > 10 * 1024 * 1024
  )

  if (largestDir) {
    // 延迟执行，不阻塞当前渲染
    setTimeout(() => {
      // 静默扫描，不更新 UI
      window.electronAPI.scanDirectory(largestDir.path, false).then(result => {
        if (result.items) {
          diskStore.cacheResults(largestDir.path, result.items)
        }
      }).catch(() => {
        // 忽略预加载错误
      })
    }, 500)
  }
}

// 刷新当前目录
function refreshCurrent() {
  if (currentPath.value) {
    scanDirectory(currentPath.value, true)
  }
}

// 返回首页
function goHome() {
  currentPath.value = ''
  scanResults.value = []
  error.value = null
}

// 导航到路径
function navigateTo(path) {
  if (path === '') {
    goHome()
  } else {
    scanDirectory(path)
  }
}

// 处理树状图点击
function handleTreeMapClick(item) {
  handleItemClick(item)
}

// 处理项目点击（钻取）
async function handleItemClick(item) {
  if (item.isDirectory) {
    await scanDirectory(item.path)
  } else {
    // 在Finder中显示文件
    await window.electronAPI.openInFinder(item.path)
  }
}

// 处理右键菜单
function handleContextMenu(event, item) {
  contextMenu.value = {
    visible: true,
    x: event.clientX,
    y: event.clientY,
    item
  }
}

// 关闭右键菜单
function closeContextMenu() {
  contextMenu.value.visible = false
}

// 处理右键菜单动作
async function handleContextMenuAction(action) {
  const item = contextMenu.value.item
  closeContextMenu()

  switch (action) {
    case 'open':
      await window.electronAPI.openInFinder(item.path)
      break
    case 'delete':
      if (confirm(`确定要将 "${item.name}" 移到废纸篓吗？`)) {
        const result = await window.electronAPI.moveToTrash(item.path)
        if (result.success) {
          // 强制刷新当前目录
          await scanDirectory(currentPath.value, true)
        } else {
          alert('删除失败: ' + result.error)
        }
      }
      break
    case 'scan':
      if (item.isDirectory) {
        await scanDirectory(item.path)
      }
      break
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  background: #f5f5f7;
  color: #1d1d1f;
  overflow: hidden;
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding-top: 28px; /* 为标题栏留空间 */
}

/* 工具栏 */
.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  background: white;
  border-bottom: 1px solid #e0e0e0;
}

.toolbar-left {
  display: flex;
  gap: 8px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  background: #e8e8ed;
  color: #1d1d1f;
  transition: all 0.2s;
}

.btn:hover:not(:disabled) {
  background: #d2d2d7;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #0071e3;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #0077ed;
}

.btn-small {
  padding: 4px 12px;
  font-size: 12px;
}

/* 权限提示 */
.permission-warning {
  padding: 12px 16px;
  background: #fff3cd;
  border-bottom: 1px solid #ffc107;
}

.warning-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.warning-icon {
  font-size: 24px;
}

.warning-text {
  flex: 1;
}

.warning-text strong {
  display: block;
  margin-bottom: 4px;
}

.warning-text p {
  font-size: 13px;
  color: #856404;
}

/* 主内容区域 */
.main-content {
  flex: 1;
  overflow: auto;
}

/* 首页视图 */
.home-view {
  padding: 24px;
}

.section {
  margin-bottom: 32px;
}

.section h2 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 16px;
}

/* 磁盘列表 */
.disk-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.disk-card {
  display: flex;
  gap: 16px;
  padding: 16px;
  background: white;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.disk-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.disk-icon {
  font-size: 32px;
}

.disk-info {
  flex: 1;
}

.disk-name {
  font-weight: 600;
  margin-bottom: 4px;
}

.disk-stats {
  font-size: 13px;
  color: #86868b;
  margin-bottom: 8px;
}

.disk-bar {
  height: 4px;
  background: #e8e8ed;
  border-radius: 2px;
  overflow: hidden;
}

.disk-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #34c759, #ff9500);
  transition: width 0.3s;
}

/* 快速访问 */
.quick-access {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.quick-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: white;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-item:hover {
  background: #e8e8ed;
}

.quick-icon {
  font-size: 20px;
}

.quick-name {
  font-weight: 500;
}

/* 扫描视图 */
.scan-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: white;
  border-bottom: 1px solid #e0e0e0;
}

.view-header h2 {
  font-size: 18px;
  font-weight: 600;
}

.total-size {
  font-size: 14px;
  color: #86868b;
  background: #f5f5f7;
  padding: 4px 12px;
  border-radius: 20px;
}

.split-view {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.tree-map-container {
  flex: 1;
  background: white;
  border-right: 1px solid #e0e0e0;
}

.file-list-container {
  width: 350px;
  background: white;
  overflow: auto;
}

/* 加载状态 */
.loading-overlay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: white;
}

.progress-bar {
  width: 200px;
  height: 6px;
  background: #e8e8ed;
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #0071e3;
  transition: width 0.2s;
}

.progress-text {
  font-size: 12px;
  color: #86868b;
  margin-top: 8px;
}

.loading-overlay p {
  margin-top: 16px;
  color: #86868b;
}

/* 错误提示 */
.error-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 24px;
  text-align: center;
}

.error-message p {
  color: #ff3b30;
  margin-bottom: 16px;
}
</style>
