<template>
  <div class="file-list">
    <div class="list-header">
      <span class="col-name">名称</span>
      <span class="col-size">大小</span>
    </div>
    <div class="list-body">
      <div
        v-for="(item, index) in items"
        :key="item.path"
        class="file-item"
        :class="{ 'is-directory': item.isDirectory }"
        @click="$emit('itemClick', item)"
        @contextmenu.prevent="$emit('itemContextmenu', $event, item)"
      >
        <span class="item-icon">
          {{ item.isDirectory ? '📁' : getFileIcon(item.name) }}
        </span>
        <span class="item-name" :title="item.path">
          {{ item.name }}
        </span>
        <span class="item-size">
          {{ item.formattedSize || formatSize(item.size) }}
        </span>
        <span class="item-bar">
          <span
            class="size-bar"
            :style="{
              width: getSizePercent(item.size) + '%',
              backgroundColor: getBarColor(item)
            }"
          ></span>
        </span>
      </div>
      <div v-if="items.length === 0" class="empty-state">
        <p>目录为空</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatSize, getFileExtension, getFileType, getTypeColor } from '../utils/format'

const props = defineProps({
  items: {
    type: Array,
    default: () => []
  }
})

defineEmits(['itemClick', 'itemContextmenu'])

const maxSize = computed(() => {
  if (props.items.length === 0) return 0
  return Math.max(...props.items.map(item => item.size))
})

function getSizePercent(size) {
  if (maxSize.value === 0) return 0
  return Math.min(100, (size / maxSize.value) * 100)
}

function getFileIcon(filename) {
  const ext = getFileExtension(filename)
  const type = getFileType(ext)

  const icons = {
    image: '🖼️',
    video: '🎬',
    audio: '🎵',
    document: '📄',
    code: '💻',
    archive: '📦',
    app: '📱'
  }

  return icons[type] || '📄'
}

function getBarColor(item) {
  if (item.isDirectory) {
    return '#5470c6'
  }
  const ext = getFileExtension(item.name)
  const type = getFileType(ext)
  return getTypeColor(type)
}
</script>

<style scoped>
.file-list {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.list-header {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  background: #f5f5f7;
  border-bottom: 1px solid #e0e0e0;
  font-size: 12px;
  font-weight: 600;
  color: #86868b;
  position: sticky;
  top: 0;
  z-index: 1;
}

.col-name {
  flex: 1;
}

.col-size {
  width: 80px;
  text-align: right;
}

.list-body {
  flex: 1;
  overflow-y: auto;
}

.file-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  cursor: pointer;
  transition: background 0.15s;
}

.file-item:hover {
  background: #f5f5f7;
}

.file-item.is-directory {
  font-weight: 500;
}

.item-icon {
  width: 24px;
  font-size: 16px;
  margin-right: 8px;
}

.item-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-size {
  width: 70px;
  text-align: right;
  font-size: 12px;
  color: #86868b;
  margin-right: 8px;
}

.item-bar {
  width: 60px;
  height: 4px;
  background: #e8e8ed;
  border-radius: 2px;
  overflow: hidden;
}

.size-bar {
  display: block;
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #86868b;
}
</style>
