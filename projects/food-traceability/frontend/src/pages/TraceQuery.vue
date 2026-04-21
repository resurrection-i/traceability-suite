<template>
  <div class="trace-query" :class="{ 'mobile-view': isMobile }">
    <el-card shadow="hover" :class="{ 'mobile-card': isMobile }">
      <template #header v-if="!isMobile || !traceData">
        <div class="card-header">
          <el-icon><Search /></el-icon>
          <span>溯源查询</span>
        </div>
      </template>

      <!-- 查询输入 - 移动端有数据时隐藏 -->
      <el-form v-if="!isMobile || !traceData" :inline="true">
        <el-form-item label="批次号">
          <el-input
            v-model="batchNo"
            placeholder="请输入批次号"
            clearable
            :style="isMobile ? 'width: 100%' : 'width: 300px'"
          >
            <template #append>
              <el-button :icon="Search" @click="handleQuery" />
            </template>
          </el-input>
        </el-form-item>
      </el-form>

      <!-- 最近查询 & 引导信息 -->
      <div v-if="!traceData" class="query-guide">
        <!-- 溯源流程图 -->
        <el-card shadow="never" class="flow-guide-card">
          <template #header>
            <div class="guide-header">
              <el-icon><Connection /></el-icon>
              <span>溯源流程说明</span>
            </div>
          </template>
          
          <div class="flow-guide">
            <div class="guide-step">
              <div class="guide-icon">🌾</div>
              <div class="guide-text">
                <h4>1. 原料来源</h4>
                <p>查看面粉、酵母等原料批次</p>
              </div>
            </div>
            <el-icon class="arrow-icon"><ArrowRight /></el-icon>
            
            <div class="guide-step">
              <div class="guide-icon">🏭</div>
              <div class="guide-text">
                <h4>2. 生产监控</h4>
                <p>发酵/烘焙温湿度实时数据</p>
              </div>
            </div>
            <el-icon class="arrow-icon"><ArrowRight /></el-icon>
            
            <div class="guide-step">
              <div class="guide-icon">🛡️</div>
              <div class="guide-text">
                <h4>3. 质检结果</h4>
                <p>HACCP安全检查与营养分析</p>
              </div>
            </div>
            <el-icon class="arrow-icon"><ArrowRight /></el-icon>
            
            <div class="guide-step">
              <div class="guide-icon">🔗</div>
              <div class="guide-text">
                <h4>4. 区块链验证</h4>
                <p>数据不可篡改，真实可信</p>
              </div>
            </div>
          </div>
        </el-card>

        <!-- 最近查询 -->
        <el-card v-if="recentQueries.length > 0" shadow="never" class="recent-queries-card" style="margin-top: 20px">
          <template #header>
            <div class="guide-header">
              <el-icon><Clock /></el-icon>
              <span>最近查询</span>
              <el-button text size="small" @click="clearRecentQueries">清空</el-button>
            </div>
          </template>

          <div class="recent-list">
            <div 
              v-for="item in recentQueries" 
              :key="item.batchNo"
              class="recent-item"
              @click="queryFromRecent(item.batchNo)"
            >
              <div class="recent-icon">{{ item.icon }}</div>
              <div class="recent-info">
                <div class="recent-batch">{{ item.batchNo }}</div>
                <div class="recent-name">{{ item.productName }}</div>
              </div>
              <div class="recent-time">{{ item.timeAgo }}</div>
              <el-icon class="recent-arrow"><ArrowRight /></el-icon>
            </div>
          </div>
        </el-card>

        <!-- 快速示例 -->
        <el-card shadow="never" class="demo-card" style="margin-top: 20px">
          <template #header>
            <span>💡 试试这些批次</span>
          </template>
          
          <div class="demo-badges">
            <el-tag 
              v-for="demo in demoBatches" 
              :key="demo"
              size="large"
              class="demo-tag"
              @click="quickQuery(demo)"
            >
              {{ demo }}
            </el-tag>
          </div>
        </el-card>
      </div>

      <!-- 查询结果 -->
      <div v-if="traceData" class="trace-result">
        <!-- 产品信息卡片 - 简洁版 -->
        <el-card class="product-card" shadow="hover">
          <div class="product-header">
            <div class="product-icon">🍞</div>
            <div class="product-info">
              <h2>{{ traceData.batch.product_name }}</h2>
              <p class="batch-no">批次号：{{ traceData.batch.batch_no }}</p>
            </div>
            <el-tag :type="getStatusType(traceData.batch.status)" size="large" class="status-tag">
              {{ formatBatchStatus(traceData.batch.status) }}
            </el-tag>
          </div>
          
          <el-divider />
          
          <div class="product-details">
            <div class="detail-item">
              <span class="label">📅 生产日期</span>
              <span class="value">{{ formatDate(traceData.batch.production_date) }}</span>
            </div>
            <div class="detail-item">
              <span class="label">⏰ 保质期至</span>
              <span class="value">{{ formatDate(traceData.batch.expiry_date) }}</span>
            </div>
            <div class="detail-item">
              <span class="label">🏭 生产商</span>
              <span class="value">{{ traceData.batch.producer_name }}</span>
            </div>
            <div class="detail-item" v-if="traceData.batch.producer_company">
              <span class="label">🏢 生产企业</span>
              <span class="value">{{ traceData.batch.producer_company }}</span>
            </div>
          </div>
        </el-card>

        <!-- 溯源流程卡片 -->
        <el-card class="trace-flow-card" shadow="hover" style="margin-top: 20px">
          <template #header>
            <div class="section-header">
              <el-icon><Link /></el-icon>
              <span>溯源流程</span>
              <el-tag type="success" size="small">{{ traceData.records.filter(r => r.blockchain_status === 'confirmed').length }}/{{ traceData.records.length }} 已上链</el-tag>
            </div>
          </template>

          <el-empty v-if="!traceData.records || traceData.records.length === 0" description="暂无溯源记录" />
          <div v-else class="flow-steps">
            <div 
              v-for="(record, index) in traceData.records" 
              :key="record.record_id"
              class="flow-step"
            >
              <!-- 步骤图标 -->
              <div class="step-icon" :class="getStageClass(record.stage)">
                <span class="step-number">{{ index + 1 }}</span>
                <el-icon v-if="record.blockchain_status === 'confirmed'" class="verified-icon"><CircleCheck /></el-icon>
              </div>
              
              <!-- 步骤内容 -->
              <div class="step-content">
                <div class="step-header">
                  <h4>{{ getStageIcon(record.stage) }} {{ formatStage(record.stage) }}</h4>
                  <span class="step-time">{{ formatDateTime(record.created_at) }}</span>
                </div>
                
                <div class="step-details">
                  <div class="detail-row">
                    <span class="detail-label">负责人：</span>
                    <span class="detail-value">{{ record.uploader_name }}</span>
                  </div>
                  <div class="detail-row" v-if="record.uploader_company">
                    <span class="detail-label">企业：</span>
                    <span class="detail-value">{{ record.uploader_company }}</span>
                  </div>
                  <div class="detail-row" v-if="record.location">
                    <span class="detail-label">📍 地点：</span>
                    <span class="detail-value">{{ record.location }}</span>
                  </div>
                  <div class="detail-row" v-if="record.temperature || record.humidity">
                    <span class="detail-label">🌡️ 环境：</span>
                    <span class="detail-value">
                      <span v-if="record.temperature">温度 {{ record.temperature }}℃</span>
                      <span v-if="record.temperature && record.humidity"> / </span>
                      <span v-if="record.humidity">湿度 {{ record.humidity }}%</span>
                    </span>
                  </div>
                  
                  <!-- 详细数据折叠 -->
                  <el-collapse class="detail-collapse" v-if="record.data_content">
                    <el-collapse-item title="查看详细数据" name="1">
                      <div class="data-content">
                        <div v-for="(value, key) in record.data_content" :key="key" class="data-item">
                          <span class="data-key">{{ key }}：</span>
                          <span class="data-value">{{ value }}</span>
                        </div>
                      </div>
                    </el-collapse-item>
                  </el-collapse>
                </div>
              </div>
              
              <!-- 连接线 -->
              <div v-if="index < traceData.records.length - 1" class="step-connector"></div>
            </div>
          </div>
        </el-card>

        <!-- 区块链验证信息 -->
        <el-card class="blockchain-card" shadow="hover" style="margin-top: 20px">
          <template #header>
            <div class="section-header">
              <el-icon><Lock /></el-icon>
              <span>区块链保障</span>
            </div>
          </template>
          <el-alert
            type="success"
            :closable="false"
            show-icon
          >
            <template #title>
              <span style="font-weight: bold;">✓ 数据已上链，真实可信</span>
            </template>
            <p style="margin: 8px 0 0 0; font-size: 13px; color: #606266;">
              本产品的溯源数据已通过区块链技术加密存储，任何篡改都会被发现。您可以放心购买！
            </p>
          </el-alert>
        </el-card>
      </div>

      <el-empty v-else description="请输入批次号查询" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import dayjs from 'dayjs'
import { qrCodeBaseUrl } from '@/config'

const route = useRoute()
const batchNo = ref('')
const traceData = ref(null)
const loading = ref(false)

// 最近查询记录
const recentQueries = ref([])
const demoBatches = ref(['BREAD20240101001', 'CAKE20240115002', 'COOKIE20240120003'])
// 检测是否为移动端
const isMobile = ref(false)
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  loadRecentQueries()
  
  if (route.query.batch) {
    batchNo.value = route.query.batch
    queryTrace()
  }
})

// 加载最近查询
const loadRecentQueries = () => {
  const stored = localStorage.getItem('recentQueries')
  if (stored) {
    try {
      const queries = JSON.parse(stored)
      recentQueries.value = queries.map(q => ({
        ...q,
        timeAgo: getTimeAgo(q.timestamp)
      }))
    } catch (e) {
      console.error('解析最近查询失败:', e)
    }
  }
}

// 保存查询记录
const saveQueryToRecent = (batch) => {
  const productIcons = { BREAD: '🍞', CAKE: '🎂', COOKIE: '🍪', PASTRY: '🥐' }
  const icon = productIcons[batch.product_type] || '🍞'
  
  const newQuery = {
    batchNo: batch.batch_no,
    productName: batch.product_name,
    icon: icon,
    timestamp: Date.now()
  }
  
  // 去重并添加到最前面
  let queries = recentQueries.value.filter(q => q.batchNo !== batch.batch_no)
  queries.unshift(newQuery)
  
  // 最多保存5条
  queries = queries.slice(0, 5)
  
  recentQueries.value = queries
  localStorage.setItem('recentQueries', JSON.stringify(queries))
}

// 计算时间距离
const getTimeAgo = (timestamp) => {
  const now = Date.now()
  const diff = now - timestamp
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  return `${days}天前`
}

// 从最近记录快速查询
const queryFromRecent = (batch) => {
  batchNo.value = batch
  queryTrace()
}

// 快速查询示例
const quickQuery = (batch) => {
  batchNo.value = batch
  queryTrace()
}

// 清空最近查询
const clearRecentQueries = () => {
  recentQueries.value = []
  localStorage.removeItem('recentQueries')
  ElMessage.success('已清空查询记录')
}

// 移动端时隐藏布局
const shouldHideLayout = computed(() => {
  return isMobile.value && route.query.batch
})

const getStageType = (stage) => {
  const typeMap = {
    production: 'primary',
    logistics: 'warning',
    retail: 'success'
  }
  return typeMap[stage] || 'info'
}

const getStageClass = (stage) => {
  const classMap = {
    production: 'stage-production',
    logistics: 'stage-logistics',
    retail: 'stage-retail'
  }
  return classMap[stage] || ''
}

const getStageIcon = (stage) => {
  const iconMap = {
    production: '🏭',
    logistics: '🚚',
    retail: '🏪'
  }
  return iconMap[stage] || '📦'
}

// 查询函数
const handleQuery = async () => {
  if (!batchNo.value.trim()) {
    ElMessage.warning('请输入批次号')
    return
  }
  
  loading.value = true
  try {
    const res = await axios.get('/api/trace/query', {
      params: { batchNo: batchNo.value.trim() }
    })
    
    if (res.data.success) {
      traceData.value = res.data.data
      // 保存到最近查询
      if (traceData.value.batch) {
        saveQueryToRecent(traceData.value.batch)
      }
    } else {
      ElMessage.error(res.data.message || '查询失败')
      traceData.value = null
    }
  } catch (error) {
    console.error('查询溯源失败:', error)
    ElMessage.error('查询失败，请检查批次号是否正确')
    traceData.value = null
  } finally {
    loading.value = false
  }
}

// 兼容旧的queryTrace调用
const queryTrace = handleQuery

// 二维码 URL 已从统一配置导入
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

/* 引导区域 */
.query-guide {
  margin-top: 20px;
}

.guide-header {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: space-between;
}

/* 流程引导卡片 */
.flow-guide {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 0;
}

.guide-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  flex: 1;
}

.guide-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.guide-text h4 {
  margin: 0 0 8px 0;
  font-size: 16px;
  color: var(--el-text-color-primary);
}

.guide-text p {
  margin: 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
}

.arrow-icon {
  font-size: 24px;
  color: var(--el-border-color);
  margin: 0 10px;
}

/* 最近查询列表 */
.recent-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.recent-item:hover {
  background: var(--el-fill-color);
  transform: translateX(5px);
}

.recent-icon {
  font-size: 32px;
  flex-shrink: 0;
}

.recent-info {
  flex: 1;
}

.recent-batch {
  font-family: 'Courier New', monospace;
  font-weight: bold;
  color: var(--el-color-primary);
  font-size: 14px;
  margin-bottom: 3px;
}

.recent-name {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.recent-time {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  margin-right: 5px;
}

.recent-arrow {
  color: var(--el-text-color-placeholder);
}

/* 示例批次 */
.demo-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.demo-tag {
  cursor: pointer;
  transition: all 0.3s;
  font-family: 'Courier New', monospace;
  padding: 8px 16px;
}

.demo-tag:hover {
  transform: scale(1.05);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.trace-result {
  margin-top: 20px;
}

/* 产品信息卡片 */
.product-card {
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
  color: white;
}

.product-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.product-icon {
  font-size: 48px;
  line-height: 1;
}

.product-info {
  flex: 1;
}

.product-info h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: bold;
}

.batch-no {
  margin: 0;
  font-size: 14px;
  opacity: 0.9;
}

.status-tag {
  font-weight: bold;
}

.product-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-top: 16px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-item .label {
  font-size: 13px;
  opacity: 0.8;
}

.detail-item .value {
  font-size: 16px;
  font-weight: bold;
}

/* 溯源流程 */
.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.flow-steps {
  position: relative;
}

.flow-step {
  position: relative;
  display: flex;
  gap: 16px;
  padding-bottom: 32px;
}

.flow-step:last-child {
  padding-bottom: 0;
}

.step-icon {
  position: relative;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-weight: bold;
  color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.stage-production {
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
}

.stage-logistics {
  background: linear-gradient(135deg, #059669 0%, #10B981 100%);
}

.stage-retail {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.step-number {
  font-size: 18px;
}

.verified-icon {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #67c23a;
  border-radius: 50%;
  padding: 2px;
  font-size: 14px;
}

.step-content {
  flex: 1;
  background: #f5f7fa;
  border-radius: 8px;
  padding: 16px;
}

.step-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.step-header h4 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.step-time {
  font-size: 13px;
  color: #909399;
}

.step-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-row {
  display: flex;
  font-size: 14px;
}

.detail-label {
  color: #606266;
  min-width: 80px;
}

.detail-value {
  color: #303133;
  font-weight: 500;
}

.detail-collapse {
  margin-top: 12px;
  border: none;
  background: white;
}

.data-content {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  padding: 12px;
  background: #fafafa;
  border-radius: 4px;
}

.data-item {
  font-size: 13px;
}

.data-key {
  color: #909399;
  font-weight: 500;
}

.data-value {
  color: #303133;
  margin-left: 4px;
}

.step-connector {
  position: absolute;
  left: 23px;
  top: 48px;
  width: 2px;
  height: calc(100% - 16px);
  background: linear-gradient(to bottom, #e4e7ed 0%, #e4e7ed 100%);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .mobile-view {
    margin: 0;
    padding: 0;
  }
  
  .mobile-card {
    border-radius: 0;
    box-shadow: none;
  }
  
  .mobile-card :deep(.el-card__header) {
    padding: 12px 16px;
    background: #409EFF;
    color: white;
  }
  
  .mobile-card :deep(.el-card__body) {
    padding: 12px;
  }
  
  .product-card {
    border-radius: 12px;
    margin-bottom: 12px;
  }
  
  .product-header {
    flex-direction: row;
    gap: 12px;
  }
  
  .product-icon {
    font-size: 40px;
  }
  
  .product-info h2 {
    font-size: 20px;
  }
  
  .batch-no {
    font-size: 13px;
  }
  
  .product-details {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .trace-flow-card {
    border-radius: 12px;
    margin-top: 12px;
  }
  
  .flow-step {
    padding-bottom: 24px;
  }
  
  .step-icon {
    width: 40px;
    height: 40px;
  }
  
  .step-number {
    font-size: 16px;
  }
  
  .step-content {
    padding: 12px;
  }
  
  .step-header h4 {
    font-size: 16px;
  }
  
  .step-time {
    font-size: 12px;
  }
  
  .detail-row {
    font-size: 13px;
    flex-direction: column;
    gap: 2px;
  }
  
  .detail-label {
    min-width: auto;
    font-weight: 500;
  }
  
  .data-content {
    grid-template-columns: 1fr;
  }
  
  .blockchain-card {
    border-radius: 12px;
    margin-top: 12px;
  }
  
  .blockchain-card :deep(.el-alert) {
    padding: 12px;
  }
  
  .blockchain-card :deep(.el-alert__title) {
    font-size: 14px;
  }
  
  .blockchain-card :deep(.el-alert__description) {
    font-size: 12px;
    margin-top: 4px;
  }
}

.timeline-section {
  margin-top: 32px;
}

.timeline-section h3 {
  margin-bottom: 20px;
  color: #303133;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.record-content {
  margin-top: 16px;
}

.record-content pre {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  font-size: 12px;
  overflow-x: auto;
}

.qrcode-section {
  margin-top: 32px;
  display: flex;
  justify-content: center;
}
</style>
