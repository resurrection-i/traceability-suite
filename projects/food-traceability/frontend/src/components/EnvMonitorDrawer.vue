<template>
  <!-- 全局悬浮按钮 -->
  <div class="floating-monitor-btn" @click="visible = true">
    <div class="monitor-icon">
      <el-icon :size="24"><Monitor /></el-icon>
    </div>
    <div class="monitor-quick-info">
      <div class="quick-temp">{{ currentEnv.temperature }}°C</div>
      <div class="quick-humidity">{{ currentEnv.humidity }}%</div>
    </div>
    <div class="status-indicator" :class="getStatusClass()"></div>
  </div>

  <!-- 侧边抽屉 -->
  <el-drawer
    v-model="visible"
    title="实时环境监控"
    :size="450"
    direction="rtl"
  >
    <template #header>
      <div class="drawer-header">
        <span>🌡️ 实时环境监控</span>
        <div class="sensor-status">
          <span class="status-dot breathing"></span>
          <span>传感器在线 {{ sensorCount }}</span>
        </div>
      </div>
    </template>

    <!-- 当前环境卡片 -->
    <el-card shadow="never" class="env-card">
      <template #header>
        <div class="card-title">
          <span>车间环境</span>
          <el-tag :type="getEnvType()" size="small">{{ getEnvStatus() }}</el-tag>
        </div>
      </template>

      <div class="env-metrics">
        <div class="metric-item">
          <div class="metric-icon">
            <el-icon :size="40" color="#E6A23C"><Sunny /></el-icon>
          </div>
          <div class="metric-content">
            <div class="metric-label">温度</div>
            <div class="metric-value" :class="getTempClass(currentEnv.temperature)">
              {{ currentEnv.temperature }}°C
            </div>
            <el-progress 
              :percentage="getPercentage(currentEnv.temperature, 0, 50)"
              :color="getProgressColor(currentEnv.temperature, 20, 30)"
              :show-text="false"
            />
          </div>
        </div>

        <el-divider />

        <div class="metric-item">
          <div class="metric-icon">
            <el-icon :size="40" color="#409EFF"><Drizzling /></el-icon>
          </div>
          <div class="metric-content">
            <div class="metric-label">湿度</div>
            <div class="metric-value">{{ currentEnv.humidity }}%</div>
            <el-progress 
              :percentage="currentEnv.humidity"
              :color="getProgressColor(currentEnv.humidity, 50, 80)"
              :show-text="false"
            />
          </div>
        </div>
      </div>
    </el-card>

    <!-- 设备状态 -->
    <el-card shadow="never" class="devices-card" style="margin-top: 15px">
      <template #header>
        <span>设备状态</span>
      </template>

      <div class="device-list">
        <div v-for="device in devices" :key="device.id" class="device-item">
          <div class="device-icon">
            {{ device.icon }}
          </div>
          <div class="device-info">
            <div class="device-name">{{ device.name }}</div>
            <div class="device-data">{{ device.value }}</div>
          </div>
          <el-tag :type="device.status === 'online' ? 'success' : 'danger'" size="small">
            {{ device.status === 'online' ? '运行中' : '离线' }}
          </el-tag>
        </div>
      </div>
    </el-card>

    <!-- 24小时趋势 -->
    <el-card shadow="never" style="margin-top: 15px">
      <template #header>
        <div class="card-title">
          <span>24小时趋势</span>
          <el-radio-group v-model="chartType" size="small">
            <el-radio-button label="temperature">温度</el-radio-button>
            <el-radio-button label="humidity">湿度</el-radio-button>
          </el-radio-group>
        </div>
      </template>

      <div ref="chartDom" style="width: 100%; height: 200px;"></div>
    </el-card>

    <!-- 异常预警 -->
    <el-card shadow="never" style="margin-top: 15px" v-if="alerts.length > 0">
      <template #header>
        <div class="card-title">
          <span>⚠️ 异常预警</span>
          <el-badge :value="alerts.length" type="danger" />
        </div>
      </template>

      <div class="alerts-list">
        <el-alert
          v-for="(alert, index) in alerts"
          :key="index"
          :title="alert.message"
          :type="alert.level"
          :closable="false"
          style="margin-bottom: 10px"
        >
          <template #default>
            <p style="font-size: 12px; margin-top: 5px;">{{ alert.suggestion }}</p>
          </template>
        </el-alert>
      </div>
    </el-card>

    <!-- 正在进行的批次 -->
    <el-card shadow="never" style="margin-top: 15px" v-if="activeBatches.length > 0">
      <template #header>
        <span>🏭 正在生产</span>
      </template>

      <div class="active-batches">
        <div v-for="batch in activeBatches" :key="batch.batch_no" class="batch-item" @click="gotoBatch(batch)">
          <div class="batch-icon">{{ getProductIcon(batch.product_type) }}</div>
          <div class="batch-info">
            <div class="batch-no">{{ batch.batch_no }}</div>
            <div class="batch-name">{{ batch.product_name }}</div>
          </div>
          <el-icon><ArrowRight /></el-icon>
        </div>
      </div>
    </el-card>

    <template #footer>
      <div class="drawer-footer">
        <el-button @click="visible = false">关闭</el-button>
        <el-button type="primary" @click="gotoMonitorPage">查看详细监控</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import * as echarts from 'echarts'

const router = useRouter()
const visible = ref(false)
const chartType = ref('temperature')
const chartDom = ref(null)
const sensorCount = ref(3)
let chartInstance = null

// 监听抽屉打开，初始化图表
watch(visible, async (newVal) => {
  if (newVal) {
    await nextTick()
    setTimeout(() => {
      if (chartDom.value && !chartInstance) {
        initChart()
      }
    }, 300)
  }
})

const currentEnv = reactive({
  temperature: 25,
  humidity: 62,
  status: 'good'
})

const devices = ref([
  { id: 1, name: '发酵箱', icon: '📦', value: '36.5°C', status: 'online' },
  { id: 2, name: '烤箱A', icon: '🔥', value: '200°C', status: 'online' },
  { id: 3, name: '烤箱B', icon: '🔥', value: '待机', status: 'offline' }
])

const alerts = ref([])

const activeBatches = ref([])

// 计算函数
const getStatusClass = () => {
  if (currentEnv.temperature > 30) return 'status-warning'
  if (currentEnv.humidity > 80) return 'status-warning'
  return 'status-good'
}

const getEnvType = () => {
  if (currentEnv.temperature > 30 || currentEnv.humidity > 80) return 'warning'
  return 'success'
}

const getEnvStatus = () => {
  if (currentEnv.temperature > 30) return '温度偏高'
  if (currentEnv.humidity > 80) return '湿度偏高'
  return '正常'
}

const getTempClass = (temp) => {
  if (temp > 30) return 'temp-high'
  if (temp < 20) return 'temp-low'
  return 'temp-normal'
}

const getPercentage = (value, min, max) => {
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

const getProgressColor = (value, idealMin, idealMax) => {
  if (value >= idealMin && value <= idealMax) return '#67C23A'
  return '#E6A23C'
}

const getProductIcon = (type) => {
  const icons = { BREAD: '🍞', CAKE: '🎂', COOKIE: '🍪', PASTRY: '🥐' }
  return icons[type] || '🍞'
}

// 加载环境数据
const loadEnvironmentData = async () => {
  try {
    const res = await axios.get('/api/monitoring/environment')
    if (res.data.success) {
      const data = res.data.data
      currentEnv.temperature = data.indoor?.temperature || 25
      currentEnv.humidity = data.indoor?.humidity || 62
      
      // 检查异常
      checkAnomalies()
    }
  } catch (error) {
    console.error('加载环境数据失败:', error)
  }
}

// 加载进行中的批次
const loadActiveBatches = async () => {
  try {
    const res = await axios.get('/api/batch/list')
    if (res.data.success) {
      activeBatches.value = res.data.data.filter(b => b.status === 'producing').slice(0, 3)
    }
  } catch (error) {
    console.error('加载批次失败:', error)
  }
}

// 检查异常
const checkAnomalies = () => {
  alerts.value = []
  
  if (currentEnv.temperature > 30) {
    alerts.value.push({
      level: 'warning',
      message: '车间温度偏高',
      suggestion: `当前${currentEnv.temperature}°C，建议开启空调降温`
    })
  }
  
  if (currentEnv.humidity > 80) {
    alerts.value.push({
      level: 'warning',
      message: '车间湿度偏高',
      suggestion: `当前${currentEnv.humidity}%，建议开启除湿设备`
    })
  }
}

// 初始化图表
const initChart = () => {
  if (!chartDom.value) return
  
  chartInstance = echarts.init(chartDom.value)
  
  const option = {
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 20, bottom: 30, top: 10 },
    xAxis: {
      type: 'category',
      data: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00']
    },
    yAxis: { type: 'value' },
    series: [{
      data: [24, 23, 25, 26, 28, 27, 25],
      type: 'line',
      smooth: true,
      areaStyle: { opacity: 0.3 }
    }]
  }
  
  chartInstance.setOption(option)
}

// 跳转
const gotoBatch = (batch) => {
  visible.value = false
  router.push(`/bakery-workbench?batch=${batch.batch_no}`)
}

const gotoMonitorPage = () => {
  visible.value = false
  router.push('/monitoring')
}

let updateTimer = null

onMounted(() => {
  loadEnvironmentData()
  loadActiveBatches()
  
  // 每30秒更新
  updateTimer = setInterval(() => {
    loadEnvironmentData()
  }, 30000)
  
  // 监听抽屉打开，初始化图表
  setTimeout(() => {
    if (visible.value && chartDom.value) {
      initChart()
    }
  }, 500)
})

onUnmounted(() => {
  if (updateTimer) clearInterval(updateTimer)
  if (chartInstance) chartInstance.dispose()
})

// 暴露方法给父组件
defineExpose({
  open: () => { visible.value = true }
})
</script>

<style scoped>
/* 悬浮按钮 */
.floating-monitor-btn {
  position: fixed;
  right: 30px;
  top: 50%;
  transform: translateY(-50%);
  width: 70px;
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
  color: white;
  border-radius: 35px;
  padding: 15px;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(217, 119, 6, 0.5), 0 2px 8px rgba(0, 0, 0, 0.15);
  transition: all 0.3s;
  z-index: 1000;
  pointer-events: auto;
  backdrop-filter: none;
  opacity: 1;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.floating-monitor-btn:hover {
  transform: translateY(-50%) scale(1.05);
  box-shadow: 0 12px 32px rgba(217, 119, 6, 0.6), 0 4px 12px rgba(0, 0, 0, 0.2);
  border-color: rgba(255, 255, 255, 0.5);
}

.monitor-icon {
  text-align: center;
  margin-bottom: 8px;
}

.monitor-quick-info {
  text-align: center;
  font-size: 13px;
  font-weight: bold;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.quick-temp {
  margin-bottom: 3px;
}

.quick-humidity {
  opacity: 1;
}

.status-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  margin: 8px auto 0;
  animation: breathing 2s ease-in-out infinite;
}

.status-indicator.status-good {
  background: #67C23A;
}

.status-indicator.status-warning {
  background: #E6A23C;
}

@keyframes breathing {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* 抽屉头部 */
.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.sensor-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--el-color-success);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--el-color-success);
}

.status-dot.breathing {
  animation: breathing 2s ease-in-out infinite;
}

/* 卡片标题 */
.card-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 环境指标 */
.env-metrics {
  padding: 10px 0;
}

.metric-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px 0;
}

.metric-icon {
  flex-shrink: 0;
}

.metric-content {
  flex: 1;
}

.metric-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}

.metric-value {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 10px;
}

.temp-normal { color: var(--el-color-success); }
.temp-high { color: var(--el-color-danger); }
.temp-low { color: var(--el-color-info); }

/* 设备列表 */
.device-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.device-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.device-item:hover {
  background: var(--el-fill-color);
}

.device-icon {
  font-size: 32px;
}

.device-info {
  flex: 1;
}

.device-name {
  font-weight: bold;
  margin-bottom: 3px;
}

.device-data {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

/* 预警列表 */
.alerts-list {
  max-height: 200px;
  overflow-y: auto;
}

/* 活动批次 */
.active-batches {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.batch-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.batch-item:hover {
  background: var(--el-fill-color);
  transform: translateX(3px);
}

.batch-icon {
  font-size: 32px;
}

.batch-info {
  flex: 1;
}

.batch-no {
  font-family: 'Courier New', monospace;
  font-weight: bold;
  color: var(--el-color-primary);
  font-size: 13px;
}

.batch-name {
  font-size: 14px;
  color: var(--el-text-color-primary);
  margin-top: 2px;
}

/* 抽屉底部 */
.drawer-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>
