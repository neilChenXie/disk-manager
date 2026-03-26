<template>
  <teleport to="body">
    <div
      class="context-menu-overlay"
      @click="$emit('close')"
      @contextmenu.prevent
    >
      <div
        class="context-menu"
        :style="{ left: x + 'px', top: y + 'px' }"
        @click.stop
      >
        <div class="menu-header" v-if="item">
          <span class="menu-icon">{{ item.isDirectory ? '📁' : '📄' }}</span>
          <span class="menu-name">{{ item.name }}</span>
        </div>
        <div class="menu-divider"></div>
        <div class="menu-item" @click="handleAction('open')">
          <span class="menu-item-icon">📂</span>
          <span>在 Finder 中显示</span>
        </div>
        <div v-if="item?.isDirectory" class="menu-item" @click="handleAction('scan')">
          <span class="menu-item-icon">🔍</span>
          <span>扫描此目录</span>
        </div>
        <div class="menu-divider"></div>
        <div class="menu-item danger" @click="handleAction('delete')">
          <span class="menu-item-icon">🗑️</span>
          <span>移到废纸篓</span>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup>
const props = defineProps({
  x: {
    type: Number,
    required: true
  },
  y: {
    type: Number,
    required: true
  },
  item: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close', 'action'])

function handleAction(action) {
  emit('action', action)
  emit('close')
}
</script>

<style scoped>
.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
}

.context-menu {
  position: fixed;
  min-width: 200px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  padding: 8px 0;
  animation: fadeIn 0.15s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.menu-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-weight: 500;
}

.menu-icon {
  font-size: 16px;
}

.menu-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 180px;
}

.menu-divider {
  height: 1px;
  background: #e0e0e0;
  margin: 4px 0;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  transition: background 0.15s;
}

.menu-item:hover {
  background: #f5f5f7;
}

.menu-item.danger {
  color: #ff3b30;
}

.menu-item.danger:hover {
  background: #fff5f5;
}

.menu-item-icon {
  font-size: 14px;
  width: 20px;
  text-align: center;
}
</style>
