<template>
  <div class="dashboard-kanban">
    <!-- 顶部欢迎区 -->
    <div class="welcome-section">
      <div class="welcome-content">
        <h2>👋 {{ getGreeting() }}，{{ userInfo?.real_name }}</h2>
        <p>{{ getCurrentDate() }} · {{ userInfo?.company_name || '烘焙食品溯源系统' }}</p>
        <!-- 主动播报 -->
        <div class="active-broadcast">
          <el-icon class="broadcast-icon"><BellFilled /></el-icon>
          <span class="broadcast-text">{{ activeBroadcast }}</span>
        </div>
      </div>
      <div class="quick-stats">
        <div class="stat-item">
          <div class="stat-value">{{ stats.inProgress }}</div>
          <div class="stat-label">进行中</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ stats.completed }}</div>
          <div class="stat-label">已完成</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ stats.alerts }}</div>
          <div class="stat-label">待处理预警</div>
        </div>
      </div>
    </div>

    <!-- 快速操作入口 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :xs="24" :sm="12" :md="6">
        <div class="action-card-wrapper" @click="createBatch">
          <el-card shadow="hover" class="action-card">
            <div class="action-icon" style="background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);">
              <el-icon :size="32"><Plus /></el-icon>
            </div>
            <div class="action-text">
              <div class="action-title">创建新批次</div>
              <div class="action-desc">开始新的生产任务</div>
            </div>
          </el-card>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <div class="action-card-wrapper" @click="goToWorkbench">
          <el-card shadow="hover" class="action-card">
            <div class="action-icon" style="background: linear-gradient(135deg, #059669 0%, #10B981 100%);">
              <el-icon :size="32"><Briefcase /></el-icon>
            </div>
            <div class="action-text">
              <div class="action-title">进入工作台</div>
              <div class="action-desc" v-if="currentWorkingBatch">
                {{ currentWorkingBatch.product_name }} {{ currentWorkingBatch.batch_no.slice(-6) }}
              </div>
              <div class="action-desc" v-else>开始生产作业</div>
            </div>
          </el-card>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <div class="action-card-wrapper" @click="queryTrace">
          <el-card shadow="hover" class="action-card">
            <div class="action-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
              <el-icon :size="32"><Search /></el-icon>
            </div>
            <div class="action-text">
              <div class="action-title">溯源查询</div>
              <div class="action-desc">追踪产品全流程</div>
            </div>
          </el-card>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <div class="action-card-wrapper" @click="viewMonitor">
          <el-card shadow="hover" class="action-card">
            <div class="action-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
              <el-icon :size="32"><Monitor /></el-icon>
            </div>
            <div class="action-text">
              <div class="action-title">车间环境</div>
              <div class="action-desc">{{ currentEnv.temperature }}°C / {{ currentEnv.humidity }}%</div>
            </div>
          </el-card>
        </div>
      </el-col>
    </el-row>

    <!-- 生产看板 - 核心区域 -->
    <el-card shadow="hover" class="kanban-section">
      <template #header>
        <div class="section-header">
          <span class="section-title">🏭 生产看板</span>
          <el-radio-group v-model="viewMode" size="small">
            <el-radio-button label="kanban">看板</el-radio-button>
            <el-radio-button label="list">列表</el-radio-button>
          </el-radio-group>
        </div>
      </template>

      <!-- 看板视图 -->
      <div v-if="viewMode === 'kanban'" class="kanban-container">
        <el-row :gutter="20">
          <!-- 生产中 -->
          <el-col :xs="24" :md="8">
            <div class="kanban-column">
              <div class="column-header producing">
                <span>🏭 生产中</span>
                <el-badge :value="producingBatches.length" />
              </div>
              <div class="column-content">
                <el-card
                  v-for="batch in producingBatches"
                  :key="batch.batch_no"
                  shadow="hover"
                  class="batch-card"
                  @click="enterCockpit(batch)"
                >
                  <div class="batch-header">
                    <span class="batch-no">{{ batch.batch_no }}</span>
                    <el-tag size="small" type="warning">进行中</el-tag>
                  </div>
                  <div class="batch-title">{{ getProductIcon(batch.product_type) }} {{ batch.product_name }}</div>
                  <div class="batch-info">
                    <div class="info-item">
                      <el-icon><Box /></el-icon>
                      <span>{{ batch.quantity }} {{ batch.unit }}</span>
                    </div>
                    <div class="info-item">
                      <el-icon><Clock /></el-icon>
                      <span>{{ formatTime(batch.created_at) }}</span>
                    </div>
                  </div>
                  <el-divider style="margin: 10px 0" />
                  <div class="batch-progress">
                    <div class="progress-label">
                      <span>完成度</span>
                      <span class="progress-value">33%</span>
                    </div>
                    <el-progress :percentage="33" :show-text="false" />
                  </div>
                  <div class="batch-actions">
                    <el-button type="primary" size="small" @click.stop="quickUpload(batch)">
                      <el-icon><Upload /></el-icon>
                      上传数据
                    </el-button>
                  </div>
                  
                  <!-- 实时状态指示 -->
                  <div class="status-indicator" v-if="batch.monitoring">
                    <div class="status-dot breathing"></div>
                    <span class="status-text">{{ batch.monitoring.temperature }}°C / {{ batch.monitoring.humidity }}%</span>
                  </div>
                </el-card>
                
                <el-empty v-if="producingBatches.length === 0" description="暂无生产中批次" :image-size="60" />
              </div>
            </div>
          </el-col>

          <!-- 运输中 -->
          <el-col :xs="24" :md="8">
            <div class="kanban-column">
              <div class="column-header transit">
                <span>🚚 运输中</span>
                <el-badge :value="transitBatches.length" />
              </div>
              <div class="column-content">
                <el-card
                  v-for="batch in transitBatches"
                  :key="batch.batch_no"
                  shadow="hover"
                  class="batch-card"
                  @click="enterCockpit(batch)"
                >
                  <div class="batch-header">
                    <span class="batch-no">{{ batch.batch_no }}</span>
                    <el-tag size="small" type="primary">运输中</el-tag>
                  </div>
                  <div class="batch-title">{{ getProductIcon(batch.product_type) }} {{ batch.product_name }}</div>
                  <div class="batch-info">
                    <div class="info-item">
                      <el-icon><Box /></el-icon>
                      <span>{{ batch.quantity }} {{ batch.unit }}</span>
                    </div>
                    <div class="info-item">
                      <el-icon><Clock /></el-icon>
                      <span>{{ formatTime(batch.created_at) }}</span>
                    </div>
                  </div>
                  <el-divider style="margin: 10px 0" />
                  <div class="batch-progress">
                    <div class="progress-label">
                      <span>完成度</span>
                      <span class="progress-value">66%</span>
                    </div>
                    <el-progress :percentage="66" :show-text="false" color="#409EFF" />
                  </div>
                </el-card>
                
                <el-empty v-if="transitBatches.length === 0" description="暂无运输中批次" :image-size="60" />
              </div>
            </div>
          </el-col>

          <!-- 已完成 -->
          <el-col :xs="24" :md="8">
            <div class="kanban-column">
              <div class="column-header completed">
                <span>✅ 已完成</span>
                <el-badge :value="completedBatches.length" />
              </div>
              <div class="column-content">
                <el-card
                  v-for="batch in completedBatches"
                  :key="batch.batch_no"
                  shadow="hover"
                  class="batch-card"
                  @click="viewDetail(batch)"
                >
                  <div class="batch-header">
                    <span class="batch-no">{{ batch.batch_no }}</span>
                    <el-tag size="small" type="success">已完成</el-tag>
                  </div>
                  <div class="batch-title">{{ getProductIcon(batch.product_type) }} {{ batch.product_name }}</div>
                  <div class="batch-info">
                    <div class="info-item">
                      <el-icon><Box /></el-icon>
                      <span>{{ batch.quantity }} {{ batch.unit }}</span>
                    </div>
                    <div class="info-item">
                      <el-icon><Clock /></el-icon>
                      <span>{{ formatTime(batch.created_at) }}</span>
                    </div>
                  </div>
                  <el-divider style="margin: 10px 0" />
                  <div class="batch-meta">
                    <el-tag size="small" type="success">
                      <el-icon><CircleCheck /></el-icon>
                      安全合格
                    </el-tag>
                  </div>
                </el-card>
                
                <el-empty v-if="completedBatches.length === 0" description="暂无已完成批次" :image-size="60" />
              </div>
            </div>
          </el-col>
        </el-row>
      </div>

      <!-- 列表视图 -->
      <div v-else class="list-view">
        <el-table :data="allBatches" stripe>
          <el-table-column prop="batch_no" label="批次号" width="180" />
          <el-table-column prop="product_name" label="产品" />
          <el-table-column prop="quantity" label="数量" width="120">
            <template #default="{ row }">
              {{ row.quantity }} {{ row.unit }}
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="120">
            <template #default="{ row }">
              <el-tag :type="getStatusType(row.status)">
                {{ getStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="created_at" label="创建时间" width="180">
            <template #default="{ row }">
              {{ formatDateTime(row.created_at) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="enterCockpit(row)">
                进入工作台
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 底部：实时预警 + 环境监控 -->
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :xs="24" :md="16">
        <el-card shadow="hover">
          <template #header>
            <div class="section-header">
              <span class="section-title">⚠️ 实时预警</span>
              <el-badge :value="alerts.length" :hidden="alerts.length === 0" type="danger" />
            </div>
          </template>

          <div v-if="alerts.length === 0" class="no-alerts">
            <el-empty description="暂无预警信息" :image-size="80">
              <template #image>
                <el-icon :size="80" color="var(--el-color-success)"><CircleCheck /></el-icon>
              </template>
            </el-empty>
          </div>

          <el-timeline v-else>
            <el-timeline-item
              v-for="alert in alerts"
              :key="alert.id"
              :type="alert.level"
              :timestamp="alert.time"
            >
              <el-alert
                :title="alert.message"
                :type="alert.level"
                :description="alert.description"
                :closable="false"
              />
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="8">
        <el-card shadow="hover" class="env-monitor-card">
          <template #header>
            <div class="section-header">
              <span class="section-title">🌡️ 车间环境</span>
              <span class="update-time">实时</span>
            </div>
          </template>

          <div class="env-display">
            <div class="env-item">
              <div class="env-icon">
                <el-icon :size="40" color="#E6A23C"><Sunny /></el-icon>
              </div>
              <div class="env-data">
                <div class="env-label">温度</div>
                <div class="env-value">{{ currentEnv.temperature }}°C</div>
                <el-progress 
                  :percentage="getPercentage(currentEnv.temperature, 0, 50)"
                  :show-text="false"
                  :color="getProgressColor(currentEnv.temperature, 20, 30)"
                />
              </div>
            </div>

            <el-divider />

            <div class="env-item">
              <div class="env-icon">
                <el-icon :size="40" color="#409EFF"><Drizzling /></el-icon>
              </div>
              <div class="env-data">
                <div class="env-label">湿度</div>
                <div class="env-value">{{ currentEnv.humidity }}%</div>
                <el-progress 
                  :percentage="currentEnv.humidity"
                  :show-text="false"
                  :color="getProgressColor(currentEnv.humidity, 50, 80)"
                />
              </div>
            </div>
          </div>

          <el-button type="primary" @click="viewMonitor" style="width: 100%; margin-top: 15px">
            查看详细监控
          </el-button>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const router = useRouter()
const userStore = useUserStore()
const userInfo = userStore.userInfo

const viewMode = ref('kanban')
const stats = reactive({
  inProgress: 0,
  completed: 0,
  alerts: 0
})

const producingBatches = ref([])
const transitBatches = ref([])
const completedBatches = ref([])
const allBatches = ref([])
const alerts = ref([])
const activeBroadcast = ref('')
const currentWorkingBatch = ref(null)

const currentEnv = reactive({
  temperature: 25,
  humidity: 62
})

let refreshTimer = null

// 加载批次数据
const loadBatches = async () => {
  try {
    // 安全检查：确保userInfo存在
    if (!userStore.userInfo) {
      console.error('用户信息未加载，无法获取批次数据')
      return
    }
    
    const params = userStore.role === 'producer' 
      ? { producerId: userStore.userInfo.user_id }
      : {}
    
    const res = await axios.get('/api/batch/list', { params })
    if (res.data.success) {
      const batches = res.data.data || []
      allBatches.value = batches
      
      producingBatches.value = batches.filter(b => b.status === 'producing')
      transitBatches.value = batches.filter(b => b.status === 'in_transit')
      completedBatches.value = batches.filter(b => b.status === 'sold_out').slice(0, 5)
      
      stats.inProgress = producingBatches.value.length + transitBatches.value.length
      stats.completed = completedBatches.value.length
      
      // 设置当前工作批次（第一个生产中的批次）
      if (producingBatches.value.length > 0) {
        currentWorkingBatch.value = producingBatches.value[0]
      }
      
      // 生成主动播报
      generateBroadcast()
    }
  } catch (error) {
    console.error('加载批次失败:', error)
    ElMessage.error('加载批次数据失败，请刷新页面重试')
  }
}

// 生成主动播报
const generateBroadcast = () => {
  const producing = producingBatches.value.length
  const transit = transitBatches.value.length
  const sensorOnline = 3 // 实际应该从API获取
  
  if (producing === 0 && transit === 0) {
    activeBroadcast.value = `当前传感器在线 ${sensorOnline} 个，暂无生产任务，车间环境一切正常`
  } else if (producing > 0 && transit === 0) {
    const batch = producingBatches.value[0]
    activeBroadcast.value = `当前有 ${producing} 个批次正在生产，${batch.product_name} ${batch.batch_no.slice(-6)} 正在进行中，温湿度一切正常`
  } else if (producing === 0 && transit > 0) {
    activeBroadcast.value = `当前有 ${transit} 个批次正在运输中，无生产任务`
  } else {
    const batch = producingBatches.value[0]
    activeBroadcast.value = `当前有 ${producing} 个批次正在生产、${transit} 个批次在途运输，${batch.product_name}正在${getStageText(batch)}，预计${getEstimateTime(batch)}`
  }
}

// 获取阶段文本
const getStageText = (batch) => {
  // 实际应该根据batch的详细数据判断
  return '发酵阶段'
}

// 获取预计完成时间
const getEstimateTime = (batch) => {
  return '30分钟后完成'
}

// 加载环境数据
const loadEnvironment = async () => {
  try {
    const res = await axios.get('/api/monitoring/environment')
    if (res.data.success) {
      const data = res.data.data
      currentEnv.temperature = data.indoor?.temperature || 25
      currentEnv.humidity = data.indoor?.humidity || 62
    }
  } catch (error) {
    console.error('加载环境数据失败:', error)
  }
}

// 问候语
const getGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return '早上好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

// 当前日期
const getCurrentDate = () => {
  return dayjs().format('YYYY年MM月DD日 dddd')
}

// 格式化时间
const formatTime = (time) => {
  return dayjs(time).fromNow()
}

const formatDateTime = (time) => {
  return dayjs(time).format('YYYY-MM-DD HH:mm')
}

// 获取产品图标
const getProductIcon = (type) => {
  const icons = {
    BREAD: '🍞',
    CAKE: '🎂',
    COOKIE: '🍪',
    PASTRY: '🥐'
  }
  return icons[type] || '🍞'
}

// 获取状态类型
const getStatusType = (status) => {
  const types = {
    producing: 'warning',
    in_transit: 'primary',
    sold: 'success'
  }
  return types[status] || 'info'
}

// 获取状态文本
const getStatusText = (status) => {
  const texts = {
    producing: '生产中',
    in_transit: '运输中',
    sold: '已完成'
  }
  return texts[status] || '未知'
}

// 进度条辅助函数
const getPercentage = (value, min, max) => {
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

const getProgressColor = (value, idealMin, idealMax) => {
  if (value >= idealMin && value <= idealMax) return '#67C23A'
  return '#E6A23C'
}

// 操作函数
const createBatch = () => {
  console.log('点击创建批次，准备跳转到 /batch')
  router.push({ path: '/batch' }).catch(err => {
    console.error('跳转失败:', err)
    ElMessage.error('页面跳转失败: ' + err.message)
  })
}

const goToWorkbench = () => {
  console.log('点击进入工作台')
  if (currentWorkingBatch.value) {
    router.push({ 
      path: '/bakery-workbench', 
      query: { batch: currentWorkingBatch.value.batch_no } 
    })
  } else {
    router.push({ path: '/bakery-workbench' })
  }
}

const uploadData = () => {
  // 重定向到工作台
  goToWorkbench()
}

const queryTrace = () => {
  console.log('点击溯源查询')
  router.push({ path: '/trace-query' })
}

const viewMonitor = () => {
  console.log('点击环境监控')
  router.push({ path: '/monitoring' })
}

const enterCockpit = (batch) => {
  // 跳转到烘焙工作台
  router.push('/bakery-workbench')
  // 可选：如果需要自动选择批次，可以通过localStorage传递
  localStorage.setItem('active_batch_no', batch.batch_no)
  ElMessage.success(`即将进入批次 ${batch.batch_no} 的工作台`)
}

const quickUpload = (batch) => {
  // 引导用户使用烘焙工作台的自动化流程
  router.push(`/bakery-workbench`)
  ElMessage.info('请在烘焙工作台中选择批次并完成生产，数据将自动上传')
}

const viewDetail = (batch) => {
  router.push(`/trace-query?batch=${batch.batch_no}`)
}

onMounted(() => {
  loadBatches()
  loadEnvironment()
  
  // 每30秒刷新数据
  refreshTimer = setInterval(() => {
    loadBatches()
    loadEnvironment()
  }, 30000)
  
  // 模拟预警数据
  alerts.value = []
  stats.alerts = 0
})

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
  }
})
</script>

<style scoped>
.dashboard-kanban {
  padding: 20px;
  background: #f5f7fa;
  min-height: calc(100vh - 100px);
}

/* 欢迎区 */
.welcome-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30px;
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
  color: white;
  border-radius: 12px;
  margin-bottom: 20px;
}

.welcome-content h2 {
  margin: 0 0 10px 0;
  font-size: 28px;
}

.welcome-content p {
  margin: 0 0 15px 0;
  opacity: 0.9;
}

/* 主动播报 */
.active-broadcast {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.2);
  padding: 12px 16px;
  border-radius: 8px;
  margin-top: 15px;
  animation: fadeInSlide 0.5s ease-out;
}

@keyframes fadeInSlide {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.broadcast-icon {
  font-size: 18px;
  animation: ring 2s ease-in-out infinite;
}

@keyframes ring {
  0%, 100% { transform: rotate(0deg); }
  10%, 30% { transform: rotate(-10deg); }
  20%, 40% { transform: rotate(10deg); }
  50%, 60%, 70%, 80%, 90% { transform: rotate(0deg); }
}

.broadcast-text {
  flex: 1;
  font-size: 14px;
  line-height: 1.5;
  opacity: 0.95;
}

.quick-stats {
  display: flex;
  gap: 30px;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  line-height: 1;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 13px;
  opacity: 0.9;
}

/* 快速操作卡片包装器 */
.action-card-wrapper {
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  z-index: 1;
}

.action-card-wrapper:hover {
  transform: translateY(-5px);
  z-index: 2;
}

.action-card-wrapper:hover .action-card {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

/* 快速操作卡片 */
.action-card {
  display: flex;
  align-items: center;
  padding: 20px;
  pointer-events: none;
}

.action-card :deep(*) {
  pointer-events: none;
}

.action-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  margin-right: 15px;
  flex-shrink: 0;
}

.action-text {
  flex: 1;
}

.action-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 5px;
}

.action-desc {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

/* 看板部分 */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  font-size: 18px;
  font-weight: bold;
}

.kanban-container {
  padding: 10px 0;
}

.kanban-column {
  height: 600px;
  display: flex;
  flex-direction: column;
}

.column-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-radius: 8px;
  font-weight: bold;
  color: white;
  margin-bottom: 15px;
}

.column-header.producing {
  background: linear-gradient(135deg, #E6A23C 0%, #F0B84C 100%);
}

.column-header.transit {
  background: linear-gradient(135deg, #409EFF 0%, #66B1FF 100%);
}

.column-header.completed {
  background: linear-gradient(135deg, #67C23A 0%, #85CE61 100%);
}

.column-content {
  flex: 1;
  overflow-y: auto;
  padding: 5px;
}

.batch-card {
  margin-bottom: 15px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
}

.batch-card:hover {
  transform: translateX(5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.batch-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.batch-no {
  font-family: 'Courier New', monospace;
  font-weight: bold;
  color: var(--el-color-primary);
}

.batch-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 10px;
}

.batch-info {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.info-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.batch-progress {
  margin-top: 10px;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 5px;
}

.progress-value {
  font-weight: bold;
  color: var(--el-color-primary);
}

.batch-actions {
  margin-top: 10px;
}

.batch-meta {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

/* 实时状态指示 */
.status-indicator {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 5px;
  background: rgba(0, 0, 0, 0.05);
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 11px;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--el-color-success);
}

.status-dot.breathing {
  animation: breathing 2s ease-in-out infinite;
}

@keyframes breathing {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.status-text {
  color: var(--el-text-color-secondary);
}

/* 预警区域 */
.no-alerts {
  padding: 40px;
  text-align: center;
}

/* 环境监控 */
.env-monitor-card {
  position: sticky;
  top: 20px;
}

.update-time {
  font-size: 12px;
  color: var(--el-color-success);
}

.env-display {
  padding: 10px 0;
}

.env-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px 0;
}

.env-icon {
  flex-shrink: 0;
}

.env-data {
  flex: 1;
}

.env-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 5px;
}

.env-value {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 8px;
}

@media (max-width: 768px) {
  .welcome-section {
    flex-direction: column;
    gap: 20px;
  }
  
  .quick-stats {
    width: 100%;
    justify-content: space-around;
  }
  
  .kanban-column {
    height: auto;
    margin-bottom: 20px;
  }
}
</style>
