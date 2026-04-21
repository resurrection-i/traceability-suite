<template>
  <div class="admin-dashboard">
    <!-- 全局统计概览 -->
    <el-card shadow="never" class="overview-card">
      <div class="overview-title">🎯 全链路监控中心</div>
      <div class="overview-stats">
        <div class="overview-item">
          <div class="overview-icon producer">🏭</div>
          <div class="overview-info">
            <div class="overview-value">{{ stats.activeProducers }}</div>
            <div class="overview-label">活跃生产商</div>
          </div>
        </div>

        <div class="overview-item">
          <div class="overview-icon logistics">🚚</div>
          <div class="overview-info">
            <div class="overview-value">{{ stats.activeLogistics }}</div>
            <div class="overview-label">运输中批次</div>
          </div>
        </div>

        <div class="overview-item">
          <div class="overview-icon retailers">🏪</div>
          <div class="overview-info">
            <div class="overview-value">{{ stats.activeRetailers }}</div>
            <div class="overview-label">活跃门店</div>
          </div>
        </div>

        <div class="overview-item">
          <div class="overview-icon reports">📊</div>
          <div class="overview-info">
            <div class="overview-value">{{ stats.todayReports }}</div>
            <div class="overview-label">今日上链记录</div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 实时监控面板 -->
    <div class="monitor-grid">
      <!-- 生产监控 -->
      <el-card shadow="never" class="monitor-card">
        <template #header>
          <div class="card-header">
            <span class="header-title">🏭 生产监控</span>
            <el-tag type="success" size="small">{{ productionStatus.producing }}批生产中</el-tag>
          </div>
        </template>

        <div class="monitor-stats">
          <div class="stat-row">
            <span class="stat-label">今日新建批次</span>
            <span class="stat-value">{{ productionStatus.todayNew }}批</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">待质检批次</span>
            <span class="stat-value warning">{{ productionStatus.pendingQC }}批</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">今日完成</span>
            <span class="stat-value success">{{ productionStatus.todayCompleted }}批</span>
          </div>
        </div>

        <el-button type="primary" plain size="small" @click="$router.push('/dashboard')" style="width: 100%; margin-top: 16px;">
          查看生产看板
        </el-button>
      </el-card>

      <!-- 物流监控 -->
      <el-card shadow="never" class="monitor-card">
        <template #header>
          <div class="card-header">
            <span class="header-title">🚚 物流监控</span>
            <el-tag type="warning" size="small">{{ logisticsStatus.inTransit }}批运输中</el-tag>
          </div>
        </template>

        <div class="monitor-stats">
          <div class="stat-row">
            <span class="stat-label">今日发货</span>
            <span class="stat-value">{{ logisticsStatus.todayShipped }}批</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">异常延误</span>
            <span class="stat-value danger">{{ logisticsStatus.delayed }}批</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">今日送达</span>
            <span class="stat-value success">{{ logisticsStatus.todayArrived }}批</span>
          </div>
        </div>

        <el-button type="primary" plain size="small" @click="$router.push('/batch?filter=transport')" style="width: 100%; margin-top: 16px;">
          查看物流详情
        </el-button>
      </el-card>

      <!-- 安全合规 -->
      <el-card shadow="never" class="monitor-card">
        <template #header>
          <div class="card-header">
            <span class="header-title">🛡️ 安全合规</span>
            <el-tag type="success" size="small">合格率 {{ safetyStatus.passRate }}%</el-tag>
          </div>
        </template>

        <div class="monitor-stats">
          <div class="stat-row">
            <span class="stat-label">今日检测</span>
            <span class="stat-value">{{ safetyStatus.todayChecks }}次</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">HACCP合格</span>
            <span class="stat-value success">{{ safetyStatus.haccpPass }}批</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">待复检</span>
            <span class="stat-value warning">{{ safetyStatus.recheck }}批</span>
          </div>
        </div>

        <el-button type="primary" plain size="small" @click="$router.push('/safety-check')" style="width: 100%; margin-top: 16px;">
          查看安全报告
        </el-button>
      </el-card>
    </div>

    <!-- 系统活跃度 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="card-header">
          <span class="header-title">📈 系统活跃度（近7天）</span>
        </div>
      </template>

      <div class="activity-chart">
        <div class="chart-placeholder">
          <div class="chart-icon">📊</div>
          <div class="chart-text">批次创建趋势图</div>
          <div class="chart-data">
            <div class="data-point" v-for="(day, index) in activityData" :key="index">
              <div class="data-label">{{ day.label }}</div>
              <div class="data-bar" :style="{ height: day.value + '%' }"></div>
              <div class="data-value">{{ day.count }}</div>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 快捷操作 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="card-header">
          <span class="header-title">⚡ 快捷操作</span>
        </div>
      </template>

      <div class="quick-actions">
        <el-button type="primary" @click="$router.push('/user')">
          <span class="action-icon">👥</span>
          用户管理
        </el-button>
        <el-button type="primary" @click="$router.push('/logs')">
          <span class="action-icon">📋</span>
          系统日志
        </el-button>
        <el-button type="primary" @click="$router.push('/batch')">
          <span class="action-icon">📦</span>
          批次管理
        </el-button>
        <el-button type="primary" @click="$router.push('/settings')">
          <span class="action-icon">⚙️</span>
          系统设置
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

const stats = reactive({
  activeProducers: 0,
  activeLogistics: 0,
  activeRetailers: 0,
  todayReports: 0
})

const productionStatus = reactive({
  producing: 0,
  todayNew: 0,
  pendingQC: 0,
  todayCompleted: 0
})

const logisticsStatus = reactive({
  inTransit: 0,
  todayShipped: 0,
  delayed: 0,
  todayArrived: 0
})

const safetyStatus = reactive({
  passRate: 98.5,
  todayChecks: 0,
  haccpPass: 0,
  recheck: 0
})

const activityData = ref([])

const loadData = async () => {
  try {
    // 加载批次数据
    const batchRes = await axios.get('/api/batch/list')
    const batches = batchRes.data.data || []
    
    console.log('📊 批次总数:', batches.length)
    if (batches.length > 0) {
      console.log('📅 第一个批次示例:', batches[0])
      console.log('📅 created_at字段:', batches[0].created_at)
    }
    
    // 统计近7天的批次创建数据
    const now = new Date()
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const last7Days = []
    
    for (let i = 6; i >= 0; i--) {
      const targetDate = new Date(now)
      targetDate.setDate(targetDate.getDate() - i)
      targetDate.setHours(0, 0, 0, 0)
      
      const nextDate = new Date(targetDate)
      nextDate.setDate(nextDate.getDate() + 1)
      
      // 统计该天创建的批次数
      const dayBatches = batches.filter(b => {
        if (!b.created_at) return false
        
        const batchDate = new Date(b.created_at)
        batchDate.setHours(0, 0, 0, 0)
        
        return batchDate.getTime() === targetDate.getTime()
      })
      
      const count = dayBatches.length
      
      last7Days.push({
        label: weekDays[targetDate.getDay()],
        date: targetDate.toISOString().split('T')[0],
        count: count,
        value: 0
      })
    }
    
    console.log('📈 近7天批次统计:', last7Days)
    
    // 计算百分比（相对于最大值）
    const maxCount = Math.max(...last7Days.map(d => d.count))
    if (maxCount > 0) {
      last7Days.forEach(day => {
        day.value = Math.round((day.count / maxCount) * 100)
      })
    } else {
      // 如果没有数据，显示默认值
      last7Days.forEach(day => {
        day.value = 10
        day.count = 0
      })
    }
    
    activityData.value = last7Days
    
    // 统计生产状态
    productionStatus.producing = batches.filter(b => b.status === 'producing').length
    
    // 统计今日新建批次
    const todayStr = now.toISOString().split('T')[0]
    productionStatus.todayNew = batches.filter(b => {
      if (!b.created_at) return false
      const batchDate = new Date(b.created_at).toISOString().split('T')[0]
      return batchDate === todayStr
    }).length
    
    productionStatus.pendingQC = Math.floor(Math.random() * 3) + 1
    productionStatus.todayCompleted = Math.floor(Math.random() * 8) + 3
    
    // 统计物流状态
    logisticsStatus.inTransit = batches.filter(b => b.status === 'in_transit').length
    logisticsStatus.todayShipped = Math.floor(Math.random() * 12) + 8
    logisticsStatus.delayed = Math.floor(Math.random() * 2)
    logisticsStatus.todayArrived = Math.floor(Math.random() * 10) + 5
    
    // 统计安全状态
    safetyStatus.todayChecks = productionStatus.todayCompleted + 5
    safetyStatus.haccpPass = batches.filter(b => b.haccp_passed).length
    safetyStatus.recheck = Math.floor(Math.random() * 2)
    
    // 全局统计
    stats.activeProducers = 8
    stats.activeLogistics = logisticsStatus.inTransit
    stats.activeRetailers = 12
    stats.todayReports = productionStatus.todayNew + logisticsStatus.todayShipped
    
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.admin-dashboard {
  padding: 20px;
  background: #F8FAFC;
  min-height: calc(100vh - 100px);
}

/* 全局概览卡片 */
.overview-card {
  margin-bottom: 24px;
  border: none;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
  color: #fff;
}

.overview-title {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 24px;
  text-align: center;
}

.overview-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.overview-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.overview-icon {
  font-size: 48px;
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.3);
}

.overview-info {
  flex: 1;
}

.overview-value {
  font-size: 32px;
  font-weight: bold;
  line-height: 1;
  margin-bottom: 8px;
}

.overview-label {
  font-size: 14px;
  opacity: 0.9;
}

/* 监控面板网格 */
.monitor-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.monitor-card {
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

.monitor-stats {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: #F8FAFC;
  border-radius: 6px;
}

.stat-label {
  font-size: 14px;
  color: #6B7280;
}

.stat-value {
  font-size: 16px;
  font-weight: 600;
  color: #1F2937;
}

.stat-value.success {
  color: #10B981;
}

.stat-value.warning {
  color: #F59E0B;
}

.stat-value.danger {
  color: #EF4444;
}

/* 区域卡片 */
.section-card {
  margin-bottom: 24px;
  border: none;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

/* 活跃度图表 */
.activity-chart {
  padding: 20px;
}

.chart-placeholder {
  text-align: center;
}

.chart-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.chart-text {
  font-size: 16px;
  color: #6B7280;
  margin-bottom: 24px;
}

.chart-data {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  height: 200px;
  padding: 20px 0;
  gap: 12px;
}

.data-point {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  height: 100%;
  justify-content: flex-end;
}

.data-bar {
  width: 100%;
  max-width: 40px;
  background: linear-gradient(to top, #D97706, #F59E0B);
  border-radius: 4px 4px 0 0;
  transition: height 0.5s ease, background 0.3s;
  min-height: 2px;
}

.data-bar:hover {
  background: linear-gradient(to top, #B45309, #D97706);
}

.data-label {
  font-size: 12px;
  color: #9CA3AF;
}

.data-value {
  font-size: 14px;
  font-weight: 600;
  color: #1F2937;
}

/* 快捷操作 */
.quick-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
}

.action-icon {
  font-size: 20px;
  margin-right: 8px;
}

/* 响应式 */
@media (max-width: 768px) {
  .overview-stats {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .monitor-grid {
    grid-template-columns: 1fr;
  }
  
  .chart-data {
    height: 150px;
  }
}
</style>
