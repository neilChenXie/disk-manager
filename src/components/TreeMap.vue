<template>
  <div ref="chartContainer" class="tree-map"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { formatSize, getTypeColor, getFileType, getFileExtension } from '../utils/format'

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['itemClick', 'itemContextmenu'])

const chartContainer = ref(null)
let chart = null

function getChartColor(item) {
  if (item.isDirectory) {
    return '#5470c6'
  }
  const ext = getFileExtension(item.name)
  const type = getFileType(ext)
  return getTypeColor(type)
}

function transformData(data) {
  if (!data || data.length === 0) {
    return {
      name: '空目录',
      value: 0,
      children: []
    }
  }

  return {
    name: 'root',
    children: data.map(item => ({
      name: item.name,
      value: item.size || 1,
      path: item.path,
      isDirectory: item.isDirectory,
      itemStyle: {
        color: getChartColor(item)
      }
    }))
  }
}

function initChart() {
  if (!chartContainer.value) return

  chart = echarts.init(chartContainer.value)

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: function(params) {
        if (!params.data) return ''
        const item = params.data
        return `
          <div style="padding: 8px;">
            <div style="font-weight: bold; margin-bottom: 4px;">${item.name}</div>
            <div style="color: #888;">${formatSize(item.value)}</div>
            ${item.isDirectory ? '<div style="color: #5470c6;">📁 目录</div>' : ''}
          </div>
        `
      }
    },
    series: [
      {
        type: 'treemap',
        data: transformData(props.data).children,
        roam: false,
        nodeClick: false,
        breadcrumb: {
          show: false
        },
        label: {
          show: true,
          formatter: function(params) {
            const item = params.data
            if (!item) return ''
            const size = formatSize(item.value)
            // 根据面积调整显示内容
            return `${item.name}\n${size}`
          },
          fontSize: 12,
          overflow: 'truncate',
          ellipsis: '...'
        },
        upperLabel: {
          show: true,
          height: 24,
          color: '#fff'
        },
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 2,
          gapWidth: 2
        },
        levels: [
          {
            itemStyle: {
              borderWidth: 2,
              borderColor: '#fff',
              gapWidth: 2
            }
          }
        ]
      }
    ]
  }

  chart.setOption(option)

  // 点击事件
  chart.on('click', function(params) {
    if (params.data) {
      emit('itemClick', params.data)
    }
  })

  // 右键事件
  chart.getZr().on('contextmenu', function(e) {
    e.event.preventDefault()
    const pointInPixel = [e.offsetX, e.offsetY]
    if (chart.containPixel('series', pointInPixel)) {
      const clicked = chart.getOption().series[0].data.find((item, index) => {
        // 简化处理，直接使用坐标判断
        return true
      })
      if (clicked) {
        emit('itemContextmenu', {
          clientX: e.event.clientX,
          clientY: e.event.clientY
        }, clicked)
      }
    }
  })
}

function updateChart() {
  if (!chart) return

  chart.setOption({
    series: [{
      data: transformData(props.data).children
    }]
  })
}

// 监听数据变化
watch(() => props.data, () => {
  nextTick(() => {
    updateChart()
  })
}, { deep: true })

// 窗口大小变化时重绘
function handleResize() {
  chart?.resize()
}

onMounted(() => {
  nextTick(() => {
    initChart()
  })
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.tree-map {
  width: 100%;
  height: 100%;
  min-height: 300px;
}
</style>
