<template>
  <div ref="chartContainer" class="sunburst-chart"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick, computed } from 'vue'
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

const totalSize = computed(() => {
  return props.data.reduce((sum, item) => sum + (item.size || 0), 0)
})

function getChartColor(item, index) {
  if (item.isDirectory) {
    // 为目录生成渐变色
    const colors = ['#5470c6', '#7591c9', '#91b2cb', '#b3d3ce']
    return colors[index % colors.length]
  }
  const ext = getFileExtension(item.name)
  const type = getFileType(ext)
  return getTypeColor(type)
}

function transformData(data) {
  if (!data || data.length === 0) {
    return {
      name: '空目录',
      value: 0
    }
  }

  return data.map((item, index) => ({
    name: item.name,
    value: item.size || 1,
    path: item.path,
    isDirectory: item.isDirectory,
    itemStyle: {
      color: getChartColor(item, index)
    }
  }))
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
        const percent = totalSize.value > 0
          ? ((item.value / totalSize.value) * 100).toFixed(1)
          : 0
        return `
          <div style="padding: 8px;">
            <div style="font-weight: bold; margin-bottom: 4px;">${item.name}</div>
            <div style="color: #888;">${formatSize(item.value)} (${percent}%)</div>
            ${item.isDirectory ? '<div style="color: #5470c6;">📁 目录</div>' : ''}
          </div>
        `
      }
    },
    series: [
      {
        type: 'pie',
        radius: ['20%', '85%'],
        center: ['50%', '50%'],
        data: transformData(props.data),
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
          },
          focus: 'self'
        },
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: function(params) {
            if (!params.data) return ''
            const item = params.data
            const percent = totalSize.value > 0
              ? ((item.value / totalSize.value) * 100).toFixed(1)
              : 0
            // 只显示占比大于2%的标签
            if (parseFloat(percent) < 2) return ''
            return `${item.name}\n${formatSize(item.value)}`
          },
          fontSize: 11,
          color: '#333',
          overflow: 'truncate',
          ellipsis: '...'
        },
        labelLine: {
          show: true,
          length: 10,
          length2: 10
        },
        labelLayout: {
          hideOverlap: true
        },
        animationType: 'scale',
        animationEasing: 'elasticOut'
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
      const option = chart.getOption()
      const data = option.series[0].data
      // 获取点击的数据项
      const clickedData = data.find((item, index) => {
        return true
      })
      if (clickedData) {
        emit('itemContextmenu', {
          clientX: e.event.clientX,
          clientY: e.event.clientY
        }, clickedData)
      }
    }
  })
}

function updateChart() {
  if (!chart) return

  chart.setOption({
    series: [{
      data: transformData(props.data)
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
.sunburst-chart {
  width: 100%;
  height: 100%;
  min-height: 300px;
}
</style>
