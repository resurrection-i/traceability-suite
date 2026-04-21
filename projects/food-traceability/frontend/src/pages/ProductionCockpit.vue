<template>
  <div class="production-cockpit">
    <el-page-header @back="$router.back()" style="margin-bottom: 20px">
      <template #content>
        <div class="page-header-content">
          <span class="batch-title">{{ batchInfo.batch_no }} - {{ batchInfo.product_name }}</span>
          <el-tag :type="getStatusType(batchInfo.status)" size="large">{{ getStatusText(batchInfo.status) }}</el-tag>
        </div>
      </template>
    </el-page-header>

    <!-- 顶部关键指标 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="metric-card">
          <div class="metric-icon" style="background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);">
            <el-icon :size="32"><Box /></el-icon>
          </div>
          <div class="metric-info">
            <div class="metric-label">批次数量</div>
            <div class="metric-value">{{ batchInfo.quantity }} {{ batchInfo.unit }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="metric-card">
          <div class="metric-icon" style="background: linear-gradient(135deg, #059669 0%, #10B981 100%);">
            <el-icon :size="32"><Clock /></el-icon>
          </div>
          <div class="metric-info">
            <div class="metric-label">生产用时</div>
            <div class="metric-value">{{ productionTime }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="metric-card">
          <div class="metric-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
            <el-icon :size="32"><CircleCheck /></el-icon>
          </div>
          <div class="metric-info">
            <div class="metric-label">安全评分</div>
            <div class="metric-value">{{ safetyScore }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="metric-card">
          <div class="metric-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
            <el-icon :size="32"><TrendCharts /></el-icon>
          </div>
          <div class="metric-info">
            <div class="metric-label">完成度</div>
            <div class="metric-value">{{ completionRate }}%</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <!-- 左侧：待处理任务 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="task-card">
          <template #header>
            <div class="card-header">
              <span>📋 待处理任务</span>
              <el-badge :value="pendingTasks.length" :hidden="pendingTasks.length === 0" />
            </div>
          </template>

          <el-timeline>
            <el-timeline-item
              v-for="task in pendingTasks"
              :key="task.id"
              :timestamp="task.time"
              :type="task.type"
              :hollow="task.status === 'pending'"
            >
              <el-card shadow="never" class="task-item">
                <div class="task-title">{{ task.title }}</div>
                <div class="task-desc">{{ task.description }}</div>
                <el-button 
                  v-if="task.action" 
                  type="primary" 
                  size="small" 
                  @click="handleTaskAction(task)"
                  style="margin-top: 10px"
                >
                  {{ task.actionText }}
                </el-button>
              </el-card>
            </el-timeline-item>
          </el-timeline>

          <el-empty v-if="pendingTasks.length === 0" description="暂无待处理任务" :image-size="80" />
        </el-card>

        <!-- HACCP风险评估 -->
        <el-card shadow="hover" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <span>🛡️ HACCP风险评估</span>
              <el-tag :type="getRiskType()" size="small">{{ getRiskLevel() }}</el-tag>
            </div>
          </template>

          <div class="risk-content">
            <el-progress 
              :percentage="safetyScore" 
              :color="getScoreColor(safetyScore)"
              :stroke-width="20"
            >
              <span style="font-size: 14px; font-weight: bold;">{{ safetyScore }}分</span>
            </el-progress>

            <el-divider />

            <div v-for="(check, index) in haccpChecks" :key="index" class="check-item">
              <div class="check-header">
                <span>{{ check.name }}</span>
                <el-icon :color="check.passed ? '#67C23A' : '#F56C6C'">
                  <component :is="check.passed ? 'CircleCheck' : 'CircleClose'" />
                </el-icon>
              </div>
              <div v-if="!check.passed" class="check-warning">
                {{ check.reason }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 中间：实时监控曲线 -->
      <el-col :xs="24" :lg="10">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>📊 生产全程监控</span>
              <el-radio-group v-model="chartType" size="small">
                <el-radio-button label="temperature">温度</el-radio-button>
                <el-radio-button label="humidity">湿度</el-radio-button>
              </el-radio-group>
            </div>
          </template>

          <div ref="chartDom" style="width: 100%; height: 350px;"></div>

          <!-- 关键节点标注 -->
          <div class="timeline-markers">
            <el-tag 
              v-for="marker in timelineMarkers" 
              :key="marker.time"
              :type="marker.type"
              size="small"
              style="margin: 5px"
            >
              {{ marker.time }} {{ marker.label }}
            </el-tag>
          </div>
        </el-card>

        <!-- 环境实况 -->
        <el-card shadow="hover" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <span>🌡️ 当前环境</span>
              <span class="update-time">{{ lastUpdateTime }}</span>
            </div>
          </template>

          <el-row :gutter="15">
            <el-col :span="12">
              <div class="env-box">
                <div class="env-label">温度</div>
                <div class="env-value" :class="getTempClass(currentEnv.temperature)">
                  {{ currentEnv.temperature }}°C
                </div>
                <el-progress 
                  :percentage="getPercentage(currentEnv.temperature, 0, 50)"
                  :show-text="false"
                  :color="getProgressColor(currentEnv.temperature, 20, 30)"
                />
              </div>
            </el-col>
            <el-col :span="12">
              <div class="env-box">
                <div class="env-label">湿度</div>
                <div class="env-value" :class="getHumidityClass(currentEnv.humidity)">
                  {{ currentEnv.humidity }}%
                </div>
                <el-progress 
                  :percentage="currentEnv.humidity"
                  :show-text="false"
                  :color="getProgressColor(currentEnv.humidity, 50, 80)"
                />
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>

      <!-- 右侧：营养信息和快速操作 -->
      <el-col :xs="24" :lg="6">
        <el-card shadow="hover" class="nutrition-card">
          <template #header>
            <div class="card-header">
              <span>🍎 营养信息</span>
              <el-tag :type="getNutritionType()" size="small">{{ nutritionInfo.healthGrade }}</el-tag>
            </div>
          </template>

          <div class="nutrition-grid">
            <div class="nutrition-item">
              <div class="label">热量</div>
              <div class="value">{{ nutritionInfo.calories }} <span class="unit">kcal</span></div>
            </div>
            <div class="nutrition-item">
              <div class="label">蛋白质</div>
              <div class="value">{{ nutritionInfo.protein }} <span class="unit">g</span></div>
            </div>
            <div class="nutrition-item">
              <div class="label">碳水</div>
              <div class="value">{{ nutritionInfo.carbs }} <span class="unit">g</span></div>
            </div>
            <div class="nutrition-item">
              <div class="label">脂肪</div>
              <div class="value">{{ nutritionInfo.fat }} <span class="unit">g</span></div>
            </div>
          </div>

          <el-divider />

          <div class="allergen-section">
            <div class="section-title">过敏原</div>
            <el-tag 
              v-for="allergen in nutritionInfo.allergens" 
              :key="allergen.name"
              :type="allergen.risk === 'high' ? 'danger' : 'warning'"
              size="small"
              style="margin: 3px"
            >
              {{ allergen.name }}
            </el-tag>
          </div>
        </el-card>

        <!-- 快速操作 -->
        <el-card shadow="hover" style="margin-top: 20px">
          <template #header>
            <span>⚡ 快速操作</span>
          </template>

          <el-space direction="vertical" style="width: 100%" :size="10">
            <el-button type="primary" @click="uploadData" style="width: 100%">
              <el-icon><Upload /></el-icon>
              上传数据
            </el-button>
            <el-button @click="generateReport" style="width: 100%">
              <el-icon><Document /></el-icon>
              生成报告
            </el-button>
            <el-button @click="viewQRCode" style="width: 100%">
              <el-icon><Position /></el-icon>
              查看二维码
            </el-button>
            <el-button @click="updateStatus" style="width: 100%">
              <el-icon><EditPen /></el-icon>
              更新状态
            </el-button>
          </el-space>
        </el-card>

        <!-- 生产日志 -->
        <el-card shadow="hover" style="margin-top: 20px">
          <template #header>
            <span>📝 生产日志</span>
          </template>

          <el-timeline>
            <el-timeline-item
              v-for="log in productionLogs"
              :key="log.id"
              :timestamp="log.time"
              size="small"
            >
              {{ log.content }}
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import * as echarts from 'echarts'

const route = useRoute()
const router = useRouter()

const batchNo = route.params.batchNo || route.query.batch
const chartDom = ref(null)
const chartType = ref('temperature')
let chartInstance = null

const batchInfo = ref({})
const safetyScore = ref(0)
const completionRate = ref(0)
const productionTime = ref('0小时')
const lastUpdateTime = ref('刚刚')

const pendingTasks = ref([])
const haccpChecks = ref([])
const timelineMarkers = ref([])
const productionLogs = ref([])

const currentEnv = reactive({
  temperature: 0,
  humidity: 0
})

const nutritionInfo = reactive({
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  healthGrade: 'A',
  allergens: []
})

// 加载批次信息
const loadBatchInfo = async () => {
  try {
    const res = await axios.get(`/api/batch/detail/${batchNo}`)
    if (res.data.success) {
      batchInfo.value = res.data.data
      loadNutritionInfo(batchInfo.value.product_type)
      loadSafetyCheck()
      calculateProgress()
    }
  } catch (error) {
    console.error('加载批次信息失败:', error)
  }
}

// 加载营养信息
const loadNutritionInfo = async (productType) => {
  try {
    const res = await axios.get(`/api/monitoring/nutrition/standard/${productType}`)
    if (res.data.success) {
      Object.assign(nutritionInfo, res.data.data)
    }
  } catch (error) {
    console.error('加载营养信息失败:', error)
  }
}

// 加载安全检查
const loadSafetyCheck = async () => {
  try {
    const res = await axios.post('/api/monitoring/safety/check', {
      productType: batchInfo.value.product_type,
      stage: 'production',
      temperature: 36,
      humidity: 80
    })
    if (res.data.success) {
      safetyScore.value = res.data.data.safetyScore
      haccpChecks.value = res.data.data.checks
    }
  } catch (error) {
    console.error('加载安全检查失败:', error)
  }
}

// 计算进度
const calculateProgress = () => {
  const status = batchInfo.value.status
  if (status === 'producing') completionRate.value = 33
  else if (status === 'in_transit') completionRate.value = 66
  else if (status === 'sold') completionRate.value = 100
  else completionRate.value = 0
}

// 初始化图表
const initChart = () => {
  if (!chartDom.value) return
  
  chartInstance = echarts.init(chartDom.value)
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      }
    },
    grid: {
      left: '50px',
      right: '20px',
      bottom: '30px',
      top: '30px'
    },
    xAxis: {
      type: 'category',
      data: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'],
      axisLabel: {
        rotate: 45
      }
    },
    yAxis: {
      type: 'value',
      name: chartType.value === 'temperature' ? '温度(℃)' : '湿度(%)'
    },
    series: [
      {
        name: chartType.value === 'temperature' ? '温度' : '湿度',
        type: 'line',
        smooth: true,
        data: chartType.value === 'temperature' 
          ? [24, 25, 35, 36, 37, 190, 185, 25]
          : [60, 62, 75, 80, 78, 30, 35, 60],
        markLine: {
          data: [
            { name: '安全上限', yAxis: chartType.value === 'temperature' ? 220 : 85 },
            { name: '安全下限', yAxis: chartType.value === 'temperature' ? 35 : 75 }
          ]
        },
        markPoint: {
          data: [
            { name: '开始发酵', coord: ['09:30', chartType.value === 'temperature' ? 35 : 75] },
            { name: '入炉', coord: ['11:00', chartType.value === 'temperature' ? 190 : 30] }
          ],
          symbolSize: 50
        },
        areaStyle: {
          opacity: 0.3
        }
      }
    ]
  }
  
  chartInstance.setOption(option)
}

// 辅助函数
const getStatusType = (status) => {
  const types = {
    producing: 'warning',
    in_transit: 'primary',
    sold: 'success'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    producing: '生产中',
    in_transit: '运输中',
    sold: '已售出'
  }
  return texts[status] || '未知'
}

const getScoreColor = (score) => {
  if (score >= 90) return '#67C23A'
  if (score >= 80) return '#409EFF'
  if (score >= 60) return '#E6A23C'
  return '#F56C6C'
}

const getRiskType = () => {
  if (safetyScore.value >= 90) return 'success'
  if (safetyScore.value >= 80) return 'success'
  if (safetyScore.value >= 60) return 'warning'
  return 'danger'
}

const getRiskLevel = () => {
  if (safetyScore.value >= 90) return '低风险'
  if (safetyScore.value >= 80) return '低风险'
  if (safetyScore.value >= 60) return '中风险'
  return '高风险'
}

const getTempClass = (temp) => {
  if (temp < 20) return 'temp-low'
  if (temp > 30) return 'temp-high'
  return 'temp-normal'
}

const getHumidityClass = (humidity) => {
  if (humidity < 50) return 'humidity-low'
  if (humidity > 80) return 'humidity-high'
  return 'humidity-normal'
}

const getPercentage = (value, min, max) => {
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

const getProgressColor = (value, idealMin, idealMax) => {
  if (value >= idealMin && value <= idealMax) return '#67C23A'
  return '#E6A23C'
}

const getNutritionType = () => {
  const grade = nutritionInfo.healthGrade
  if (grade === 'A' || grade === 'B') return 'success'
  if (grade === 'C') return 'warning'
  return 'danger'
}

// 操作函数
const handleTaskAction = (task) => {
  if (task.action === 'upload') {
    // 引导用户使用烘焙工作台的自动化流程
    router.push(`/bakery-workbench`)
    ElMessage.info('请在烘焙工作台中选择批次并完成生产，数据将自动上传')
  }
}

const uploadData = () => {
  // 引导用户使用烘焙工作台的自动化流程
  router.push(`/bakery-workbench`)
  ElMessage.info('请在烘焙工作台中选择批次并完成生产，数据将自动上传')
}

const generateReport = () => {
  ElMessage.info('报告生成功能开发中')
}

const viewQRCode = () => {
  ElMessage.info('二维码查看功能开发中')
}

const updateStatus = () => {
  ElMessage.info('状态更新功能开发中')
}

onMounted(() => {
  loadBatchInfo()
  initChart()
  
  // 模拟数据
  pendingTasks.value = [
    {
      id: 1,
      type: 'primary',
      time: '10分钟前',
      title: '上传生产数据',
      description: '请录入发酵和烘焙参数',
      action: 'upload',
      actionText: '立即上传',
      status: 'pending'
    }
  ]
  
  timelineMarkers.value = [
    { time: '09:00', label: '开始生产', type: 'success' },
    { time: '09:30', label: '开始发酵', type: 'primary' },
    { time: '11:00', label: '入炉烘焙', type: 'warning' },
    { time: '12:00', label: '冷却完成', type: 'info' }
  ]
  
  productionLogs.value = [
    { id: 1, time: '12:00', content: '批次冷却完成' },
    { id: 2, time: '11:30', content: '烘焙结束，中心温度达标' },
    { id: 3, time: '11:00', content: '开始烘焙' },
    { id: 4, time: '09:30', content: '开始发酵' },
    { id: 5, time: '09:00', content: '批次创建' }
  ]
  
  // 模拟当前环境
  currentEnv.temperature = 25
  currentEnv.humidity = 62
})

onUnmounted(() => {
  if (chartInstance) {
    chartInstance.dispose()
  }
})
</script>

<style scoped>
.production-cockpit {
  padding: 20px;
  background: #f5f7fa;
  min-height: calc(100vh - 100px);
}

.page-header-content {
  display: flex;
  align-items: center;
  gap: 15px;
}

.batch-title {
  font-size: 20px;
  font-weight: bold;
}

/* 指标卡片 */
.metric-card {
  display: flex;
  align-items: center;
  padding: 15px;
}

.metric-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  margin-right: 15px;
}

.metric-info {
  flex: 1;
}

.metric-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 5px;
}

.metric-value {
  font-size: 24px;
  font-weight: bold;
  color: var(--el-text-color-primary);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

/* 任务卡片 */
.task-item {
  background: var(--el-fill-color-light);
}

.task-title {
  font-weight: bold;
  margin-bottom: 5px;
}

.task-desc {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

/* 风险评估 */
.risk-content {
  padding: 10px 0;
}

.check-item {
  padding: 10px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.check-item:last-child {
  border-bottom: none;
}

.check-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

.check-warning {
  font-size: 12px;
  color: var(--el-color-danger);
  margin-top: 5px;
}

/* 图表 */
.timeline-markers {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid var(--el-border-color-lighter);
}

/* 环境实况 */
.update-time {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.env-box {
  text-align: center;
  padding: 15px;
}

.env-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 10px;
}

.env-value {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 10px;
}

.temp-normal { color: var(--el-color-success); }
.temp-low { color: var(--el-color-info); }
.temp-high { color: var(--el-color-danger); }
.humidity-normal { color: var(--el-color-success); }
.humidity-low { color: var(--el-color-warning); }
.humidity-high { color: var(--el-color-info); }

/* 营养信息 */
.nutrition-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  padding: 10px 0;
}

.nutrition-item {
  text-align: center;
  padding: 15px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
}

.nutrition-item .label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}

.nutrition-item .value {
  font-size: 20px;
  font-weight: bold;
  color: var(--el-text-color-primary);
}

.nutrition-item .unit {
  font-size: 12px;
  font-weight: normal;
  color: var(--el-text-color-secondary);
}

.allergen-section {
  padding: 10px 0;
}

.section-title {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 10px;
}
</style>
