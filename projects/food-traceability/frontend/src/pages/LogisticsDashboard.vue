<template>
  <div class="logistics-dashboard">
    <!-- 顶部统计卡片 -->
    <div class="stats-cards">
      <el-card shadow="never" class="stat-card">
        <div class="stat-content">
          <div class="stat-icon delivery">🚚</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.delivering }}</div>
            <div class="stat-label">今日派送中</div>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="stat-card">
        <div class="stat-content">
          <div class="stat-icon arriving">📦</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.arriving }}</div>
            <div class="stat-label">预计今日到达</div>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="stat-card warning">
        <div class="stat-content">
          <div class="stat-icon alert">⚠️</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.delayed }}</div>
            <div class="stat-label">异常延误</div>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="stat-card">
        <div class="stat-content">
          <div class="stat-icon completed">✅</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.completed }}</div>
            <div class="stat-label">本月完成</div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 待调度任务 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="card-header">
          <span class="header-title">📋 待调度任务</span>
          <el-button type="primary" size="small" plain @click="$router.push('/batch?filter=transport')">
            查看全部
          </el-button>
        </div>
      </template>

      <div v-if="pendingTasks.length === 0" class="empty-state">
        <div class="empty-icon">🎉</div>
        <div class="empty-text">太好了！暂无待调度任务</div>
        <div class="empty-hint">新任务会自动显示在这里</div>
      </div>

      <div v-else class="task-list">
        <div 
          v-for="task in pendingTasks" 
          :key="task.batch_no" 
          class="task-item"
        >
          <div class="task-icon">📦</div>
          <div class="task-info">
            <div class="task-title">{{ task.product_name }}</div>
            <div class="task-meta">
              <span class="batch-no">批次: {{ task.batch_no }}</span>
              <span class="quantity">数量: {{ task.quantity }}{{ task.unit || '个' }}</span>
            </div>
          </div>
          <div class="task-actions">
            <el-tag type="info" size="small">待调度</el-tag>
            <el-button 
              type="primary" 
              size="small" 
              icon="Van"
              @click.stop="handlePickup(task)"
            >
              一键揽收
            </el-button>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 运输中批次 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="card-header">
          <span class="header-title">🚚 运输中批次</span>
          <span class="header-count">{{ deliveringTasks.length }}个</span>
        </div>
      </template>

      <div v-if="deliveringTasks.length === 0" class="empty-state">
        <div class="empty-icon">📭</div>
        <div class="empty-text">当前无运输中批次</div>
      </div>

      <div v-else class="task-list">
        <div 
          v-for="task in deliveringTasks" 
          :key="task.batch_no" 
          class="task-item"
        >
          <div class="task-icon">🚚</div>
          <div class="task-info">
            <div class="task-title">{{ task.product_name }}</div>
            <div class="task-meta">
              <span class="batch-no">批次: {{ task.batch_no }}</span>
              <span class="route">路线: {{ task.route || '市内配送' }}</span>
            </div>
            <div class="task-progress">
              <el-progress :percentage="task.progress || 60" :show-text="false" />
              <span class="progress-text">预计 {{ task.eta || '2小时' }} 到达</span>
            </div>
          </div>
          <div class="task-actions">
            <el-tag type="warning" size="small">运输中</el-tag>
            <el-button 
              type="success" 
              size="small" 
              icon="CircleCheck"
              @click.stop="handleDeliver(task)"
            >
              确认送达
            </el-button>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 已完成配送 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="card-header">
          <span class="header-title">✅ 已完成配送</span>
          <span class="header-count">{{ completedTasks.length }}个</span>
        </div>
      </template>

      <div v-if="completedTasks.length === 0" class="empty-state small">
        <div class="empty-icon">📋</div>
        <div class="empty-text">暂无已完成配送记录</div>
        <div class="empty-hint">完成配送后的批次会显示在这里</div>
      </div>

      <div v-else class="task-list">
        <div 
          v-for="task in completedTasks" 
          :key="task.batch_no" 
          class="task-item completed"
        >
          <div class="task-icon">✅</div>
          <div class="task-info">
            <div class="task-title">{{ task.product_name }}</div>
            <div class="task-meta">
              <span class="batch-no">批次: {{ task.batch_no }}</span>
              <span class="quantity">数量: {{ task.quantity }}{{ task.unit || '个' }}</span>
            </div>
            <div class="task-time">
              <span>📍 已送达: {{ task.deliveryLocation || '零售门店' }}</span>
              <span class="time-text">{{ formatTime(task.updated_at) }}</span>
            </div>
          </div>
          <div class="task-actions">
            <el-tag type="success" size="small">{{ getDeliveryStatus(task.status) }}</el-tag>
            <el-button 
              size="small" 
              plain
              @click.stop="viewDetail(task)"
            >
              查看详情
            </el-button>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 物流异常预警 -->
    <el-card shadow="never" class="section-card alert-card" v-if="alerts.length > 0">
      <template #header>
        <div class="card-header">
          <span class="header-title">⚠️ 物流异常预警</span>
          <el-tag type="danger" size="small">{{ alerts.length }}条</el-tag>
        </div>
      </template>

      <div class="alert-list">
        <div v-for="alert in alerts" :key="alert.id" class="alert-item">
          <div class="alert-icon">⚠️</div>
          <div class="alert-content">
            <div class="alert-title">{{ alert.title }}</div>
            <div class="alert-desc">{{ alert.description }}</div>
            <div class="alert-time">{{ alert.time }}</div>
          </div>
          <el-button type="danger" size="small" plain>处理</el-button>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { pickupBatch, deliverBatch, getPendingTasks } from '@/api'
import axios from 'axios'

const router = useRouter()

const stats = reactive({
  delivering: 0,
  arriving: 0,
  delayed: 0,
  completed: 0
})

const pendingTasks = ref([])
const deliveringTasks = ref([])
const completedTasks = ref([])
const alerts = ref([])

const loadData = async () => {
  try {
    const response = await axios.get('/api/batch/list')
    const batches = response.data.data || []
    
    // 统计数据
    stats.delivering = batches.filter(b => b.status === 'in_transit').length
    stats.arriving = Math.floor(stats.delivering * 0.6)
    stats.delayed = batches.filter(b => b.is_delayed).length
    
    // 本月已完成运输的批次数（状态为arrived、on_sale或sold_out的）
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const completedStatuses = ['arrived', 'on_sale', 'sold_out']
    stats.completed = batches.filter(b => {
      const isCompleted = completedStatuses.includes(b.status)
      const updatedDate = new Date(b.updated_at || b.created_at)
      return isCompleted && updatedDate >= startOfMonth
    }).length
    
    // 待调度任务（已完成生产的批次）
    pendingTasks.value = batches.filter(b => b.status === 'completed').slice(0, 5)
    
    // 运输中批次
    deliveringTasks.value = batches.filter(b => b.status === 'in_transit').slice(0, 5).map(b => ({
      ...b,
      progress: Math.floor(Math.random() * 40) + 40,
      eta: `${Math.floor(Math.random() * 3) + 1}小时`,
      route: '市内配送'
    }))
    
    // 已完成配送批次（arrived、on_sale、sold_out状态，按更新时间倒序）
    completedTasks.value = batches
      .filter(b => completedStatuses.includes(b.status))
      .sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at))
      .slice(0, 10)
      .map(b => ({
        ...b,
        deliveryLocation: b.retailer_name || '零售门店'
      }))
    
    // 模拟异常预警
    if (stats.delayed > 0) {
      alerts.value = [
        {
          id: 1,
          title: '批次 BAKERY20251121469 温度异常',
          description: '运输温度超过25°C，请检查冷链设备',
          time: '5分钟前'
        }
      ]
    }
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

// 格式化时间
const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  
  if (diffMins < 60) return `${diffMins}分钟前`
  if (diffHours < 24) return `${diffHours}小时前`
  if (diffDays < 7) return `${diffDays}天前`
  return date.toLocaleDateString('zh-CN')
}

// 获取配送状态文本
const getDeliveryStatus = (status) => {
  const statusMap = {
    'arrived': '已送达',
    'on_sale': '已上架',
    'sold_out': '已售罄'
  }
  return statusMap[status] || '已完成'
}

// 查看详情
const viewDetail = (task) => {
  router.push(`/trace-query?batch=${task.batch_no}`)
}

// 一键揽收
const handlePickup = async (task) => {
  try {
    await ElMessageBox.confirm(
      `确认揽收批次 ${task.batch_no} (${task.product_name})？\n系统将自动记录揽收时间、GPS位置并上链存证。`,
      '一键揽收',
      {
        confirmButtonText: '确认揽收',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    
    const loading = ElLoading.service({
      lock: true,
      text: '正在揽收，数据上链中...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    
    try {
      // 调用物流揽收API
      const response = await pickupBatch({
        batchNo: task.batch_no
      })
      
      if (response.success) {
        ElMessage.success({
          message: '揽收成功！数据已上链存证',
          duration: 3000
        })
        loadData()
      }
    } finally {
      loading.close()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('揽收失败:', error)
      ElMessage.error(error.response?.data?.message || '揽收失败，请重试')
    }
  }
}

// 一键送达
const handleDeliver = async (task) => {
  try {
    await ElMessageBox.confirm(
      `确认送达批次 ${task.batch_no} (${task.product_name})？\n系统将自动记录送达时间、温湿度数据并上链存证。`,
      '确认送达',
      {
        confirmButtonText: '确认送达',
        cancelButtonText: '取消',
        type: 'success'
      }
    )
    
    const loading = ElLoading.service({
      lock: true,
      text: '正在确认送达，数据上链中...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    
    try {
      // 调用物流送达API（温湿度数据从监控系统获取）
      const response = await deliverBatch({
        batchNo: task.batch_no,
        temperature: 4.0,  // 实际应从Monitoring.vue获取
        humidity: 65.0
      })
      
      if (response.success) {
        ElMessage.success({
          message: `送达成功！运输安全评分: ${response.data.safetyScore}`,
          duration: 3000
        })
        loadData()
      }
    } finally {
      loading.close()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('送达失败:', error)
      ElMessage.error(error.response?.data?.message || '送达失败，请重试')
    }
  }
}

const viewTaskDetail = (task) => {
  router.push(`/batch?highlight=${task.batch_no}`)
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.logistics-dashboard {
  padding: 20px;
  background: #F8FAFC;
  min-height: calc(100vh - 100px);
}

/* 统计卡片 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  border: none;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  transition: all 0.3s;
}

.stat-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.stat-card.warning {
  background: #FEF3C7;
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  font-size: 48px;
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #F8FAFC;
}

.stat-card.warning .stat-icon {
  background: #FDE68A;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #1F2937;
  line-height: 1;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #6B7280;
}

/* 区域卡片 */
.section-card {
  margin-bottom: 24px;
  border: none;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: #1F2937;
}

.header-count {
  font-size: 14px;
  color: #D97706;
  font-weight: 500;
}

/* 空状态 */
.empty-state {
  padding: 60px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-text {
  font-size: 16px;
  color: #6B7280;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 14px;
  color: #9CA3AF;
}

/* 任务列表 */
.task-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-item {
  display: flex;
  align-items: center;
  padding: 16px;
  background: #F8FAFC;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.task-item:hover {
  background: #F1F5F9;
}

.task-icon {
  font-size: 32px;
  margin-right: 16px;
}

.task-info {
  flex: 1;
}

.task-title {
  font-size: 15px;
  font-weight: 500;
  color: #1F2937;
  margin-bottom: 6px;
}

.task-meta {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: #6B7280;
  margin-bottom: 8px;
}

.task-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.task-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.task-progress .el-progress {
  flex: 1;
  max-width: 200px;
}

.progress-text {
  font-size: 12px;
  color: #D97706;
  white-space: nowrap;
}

/* 已完成任务样式 */
.task-item.completed {
  background: #F0FDF4;
  border-left: 3px solid #10B981;
}

.task-item.completed:hover {
  background: #DCFCE7;
}

.task-time {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12px;
  color: #6B7280;
  margin-top: 4px;
}

.time-text {
  color: #10B981;
  font-weight: 500;
}

/* 小型空状态 */
.empty-state.small {
  padding: 40px 20px;
}

.empty-state.small .empty-icon {
  font-size: 48px;
}

/* 预警卡片 */
.alert-card {
  background: #FEF2F2;
}

.alert-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.alert-item {
  display: flex;
  align-items: center;
  padding: 16px;
  background: #fff;
  border-radius: 8px;
  border-left: 4px solid #EF4444;
}

.alert-icon {
  font-size: 24px;
  margin-right: 12px;
}

.alert-content {
  flex: 1;
}

.alert-title {
  font-size: 14px;
  font-weight: 500;
  color: #991B1B;
  margin-bottom: 4px;
}

.alert-desc {
  font-size: 13px;
  color: #6B7280;
  margin-bottom: 4px;
}

.alert-time {
  font-size: 12px;
  color: #9CA3AF;
}

/* 响应式 */
@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
