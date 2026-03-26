<template>
  <nav class="breadcrumb" v-if="segments.length > 0">
    <div
      class="breadcrumb-item"
      @click="$emit('navigate', '')"
    >
      <span class="breadcrumb-icon">🏠</span>
    </div>
    <template v-for="(segment, index) in visibleSegments" :key="segment.path">
      <span class="breadcrumb-separator">/</span>
      <div
        v-if="index === 0 && showEllipsis"
        class="breadcrumb-item ellipsis"
        @click="showAll = !showAll"
      >
        ...
      </div>
      <div
        v-else
        class="breadcrumb-item"
        :class="{ active: index === visibleSegments.length - 1 && !showAll }"
        @click="$emit('navigate', segment.path)"
      >
        {{ segment.name }}
      </div>
    </template>
  </nav>
</template>

<script setup>
import { ref, computed } from 'vue'
import { parsePath } from '../utils/format'

const props = defineProps({
  path: {
    type: String,
    default: ''
  }
})

defineEmits(['navigate'])

const showAll = ref(false)

const segments = computed(() => parsePath(props.path))

const showEllipsis = computed(() => segments.value.length > 5 && !showAll.value)

const visibleSegments = computed(() => {
  if (!showEllipsis.value) return segments.value
  // 显示最后4个
  return segments.value.slice(-4)
})
</script>

<style scoped>
.breadcrumb {
  display: flex;
  align-items: center;
  flex: 1;
  overflow: hidden;
  margin-left: 16px;
}

.breadcrumb-item {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s;
}

.breadcrumb-item:hover {
  background: #e8e8ed;
}

.breadcrumb-item.active {
  color: #0071e3;
  font-weight: 500;
}

.breadcrumb-item.ellipsis {
  cursor: pointer;
}

.breadcrumb-icon {
  font-size: 16px;
}

.breadcrumb-separator {
  color: #86868b;
  font-size: 13px;
}
</style>
