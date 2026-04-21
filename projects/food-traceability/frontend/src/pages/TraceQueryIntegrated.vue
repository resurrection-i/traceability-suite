<template>
  <div class="trace-query-integrated" :class="{ 'mobile-view': isMobile }">
    <el-card shadow="hover" :class="{ 'mobile-card': isMobile }" v-loading="loading">
      <template #header v-if="!isMobile || !traceData">
        <div class="card-header">
          <el-icon><Search /></el-icon>
          <span>产品溯源与验证</span>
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
            @keyup.enter="handleQuery"
          >
            <template #append>
              <el-button :icon="Search" @click="handleQuery" :loading="loading" />
            </template>
          </el-input>
        </el-form-item>
      </el-form>

      <!-- Tab 切换 - 有数据时显示 -->
      <el-tabs v-if="traceData" v-model="activeTab" class="trace-tabs">
        <!-- 溯源信息 -->
        <el-tab-pane name="trace">
          <template #label>
            <span class="tab-label">
              <el-icon><View /></el-icon>
              <span v-if="!isMobile">溯源信息</span>
            </span>
          </template>
          
          <div class="trace-content">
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

            <!-- 区块链保障信息 -->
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

            <!-- 二维码分享卡片 -->
            <el-card class="qrcode-card" shadow="hover" style="margin-top: 20px">
              <template #header>
                <div class="section-header">
                  <el-icon><Share /></el-icon>
                  <span>分享溯源信息</span>
                </div>
              </template>
              <div class="qrcode-content">
                <QRCodeCard
                  :value="getQRCodeUrl(traceData.batch.batch_no)"
                  :batch-no="traceData.batch.batch_no"
                  title="扫码查看溯源信息"
                />
                <el-alert type="info" :closable="false" style="margin-top: 16px">
                  <template #title>
                    <span>📱 扫描二维码即可查看完整溯源信息</span>
                  </template>
                  <p style="margin: 8px 0 0 0; font-size: 13px;">
                    您可以将此二维码分享给他人，或打印在产品包装上，让消费者随时查询产品来源。
                  </p>
                </el-alert>
              </div>
            </el-card>
          </div>
        </el-tab-pane>

        <!-- 数据验证 -->
        <el-tab-pane name="verify">
          <template #label>
            <span class="tab-label">
              <el-icon><CircleCheck /></el-icon>
              <span v-if="!isMobile">数据验证</span>
            </span>
          </template>
          
          <div class="verify-content" v-if="verifyResult">
            <!-- 总体验证结果 -->
            <el-alert
              :title="verifyResult.allValid ? '✅ 数据验证通过' : '❌ 数据验证失败'"
              :type="verifyResult.allValid ? 'success' : 'error'"
              :closable="false"
              show-icon
            >
              <template #default>
                <div style="margin-top: 8px;">
                  <p><strong>批次号：</strong>{{ verifyResult.batchNo }}</p>
                  <p><strong>总记录数：</strong>{{ verifyResult.totalRecords }}</p>
                  <p><strong>验证时间：</strong>{{ new Date().toLocaleString() }}</p>
                </div>
              </template>
            </el-alert>

            <!-- 详细验证结果 -->
            <el-table :data="verifyResult.verificationResults" style="margin-top: 20px" border>
              <el-table-column prop="stage" label="阶段" width="120">
                <template #default="{ row }">
                  <el-tag :type="getStageType(row.stage)">
                    {{ formatStage(row.stage) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="链下哈希" :width="isMobile ? 100 : 140" align="center">
                <template #default="{ row }">
                  <el-tag :type="row.localMatch ? 'success' : 'danger'" size="large">
                    {{ row.localMatch ? '✓' : '✗' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="链上哈希" :width="isMobile ? 100 : 140" align="center">
                <template #default="{ row }">
                  <el-tag v-if="row.blockchainMatch !== null" :type="row.blockchainMatch ? 'success' : 'danger'" size="large">
                    {{ row.blockchainMatch ? '✓' : '✗' }}
                  </el-tag>
                  <el-tag v-else type="info" size="large">未上链</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="结果" :width="isMobile ? 80 : 120" align="center">
                <template #default="{ row }">
                  <el-tag :type="row.isValid ? 'success' : 'danger'" size="large">
                    {{ row.isValid ? '✓' : '✗' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column v-if="!isMobile" prop="dataHash" label="数据哈希" min-width="200">
                <template #default="{ row }">
                  <el-tooltip :content="row.dataHash" placement="top">
                    <el-text type="info" size="small">{{ formatHash(row.dataHash) }}</el-text>
                  </el-tooltip>
                </template>
              </el-table-column>
            </el-table>

            <!-- 验证说明 -->
            <el-card style="margin-top: 20px" shadow="never">
              <template #header>
                <span>💡 验证说明</span>
              </template>
              <el-descriptions :column="1" border>
                <el-descriptions-item label="链下哈希">
                  数据上传时计算的SHA-256哈希值，存储在数据库中
                </el-descriptions-item>
                <el-descriptions-item label="链上哈希">
                  写入区块链智能合约的哈希值，不可篡改
                </el-descriptions-item>
                <el-descriptions-item label="验证原理">
                  对比链下和链上的哈希值，如果完全一致则证明数据未被篡改
                </el-descriptions-item>
              </el-descriptions>
            </el-card>
          </div>
        </el-tab-pane>

        <!-- 区块链记录 -->
        <el-tab-pane name="blockchain">
          <template #label>
            <span class="tab-label">
              <el-icon><Link /></el-icon>
              <span v-if="!isMobile">区块链记录</span>
            </span>
          </template>
          
          <div class="blockchain-content">
            <!-- 区块信息 -->
            <el-alert type="info" :closable="false" style="margin-bottom: 20px">
              <template #title>
                <span>🔗 当前区块高度：{{ blockNumber }}</span>
              </template>
            </el-alert>

            <!-- 当前链接声明 -->
            <el-alert type="success" :closable="false" style="margin-bottom: 20px">
              <template #title>
                <span>✅ 当前区块链节点声明：{{ chainRecords.length }}/{{ traceData.records.length }} 已上链</span>
              </template>
            </el-alert>

            <!-- 区块链记录表格 -->
            <el-table v-if="chainRecords.length > 0" :data="chainRecords" style="width: 100%" border>
              <el-table-column type="index" label="#" width="60" />
              <el-table-column prop="stage" label="阶段" :width="isMobile ? 100 : 120">
                <template #default="{ row }">
                  <el-tag :type="getStageType(row.stage)" size="small">
                    {{ formatStage(row.stage) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column v-if="!isMobile" prop="dataHash" label="数据哈希" width="180">
                <template #default="{ row }">
                  <el-tooltip :content="row.dataHash" placement="top">
                    <el-text type="info" size="small">{{ formatHash(row.dataHash) }}</el-text>
                  </el-tooltip>
                </template>
              </el-table-column>
              <el-table-column v-if="!isMobile" prop="txHash" label="交易哈希" width="180">
                <template #default="{ row }">
                  <el-tooltip :content="row.txHash" placement="top">
                    <el-text type="primary" size="small" style="cursor: pointer;">
                      {{ formatHash(row.txHash) }}
                    </el-text>
                  </el-tooltip>
                </template>
              </el-table-column>
              <el-table-column v-if="!isMobile" prop="blockNumber" label="区块号" width="100">
                <template #default="{ row }">
                  <el-tag type="warning" size="small">{{ row.blockNumber }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column v-if="!isMobile" prop="uploaderName" label="上传者" width="120" />
              <el-table-column prop="confirmedAt" label="上链时间" :min-width="isMobile ? 140 : 180">
                <template #default="{ row }">
                  {{ formatDateTime(row.confirmedAt) }}
                </template>
              </el-table-column>
            </el-table>
            <el-empty v-else description="暂无区块链记录" />

            <!-- 区块链说明 -->
            <el-card style="margin-top: 20px" shadow="never">
              <template #header>
                <span>🔐 区块链技术保障</span>
              </template>
              <el-timeline>
                <el-timeline-item color="#67c23a">
                  <strong>不可篡改</strong>：数据一旦写入区块链，无法修改或删除
                </el-timeline-item>
                <el-timeline-item color="#409eff">
                  <strong>可追溯</strong>：每条记录都有时间戳和上传者地址
                </el-timeline-item>
                <el-timeline-item color="#e6a23c">
                  <strong>去中心化</strong>：数据分布式存储，安全可靠
                </el-timeline-item>
              </el-timeline>
            </el-card>
          </div>
        </el-tab-pane>
      </el-tabs>

      <el-empty v-else description="请输入批次号查询" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { queryTrace, verifyData, getBlockchainRecords, getBlockNumber } from '@/api'
import { formatDate, formatDateTime, formatHash, formatStage, formatBatchStatus, getStatusType, formatAddress } from '@/utils/format'
import { ElMessage } from 'element-plus'
import { Search, CircleCheck, Link, Lock, View, Warning, InfoFilled, Share } from '@element-plus/icons-vue'
import QRCodeCard from '@/components/QRCodeCard.vue'
import { getQRCodeUrl } from '@/config/network'

const route = useRoute()
const batchNo = ref(route.query.batch || '')
const traceData = ref(null)
const verifyResult = ref(null)
const chainRecords = ref([])
const blockNumber = ref(0)
const activeTab = ref('trace')
const loading = ref(false)

// 检测是否为移动端
const isMobile = ref(false)
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  
  // 如果URL中有批次号，自动查询
  if (batchNo.value) {
    console.log('📱 检测到URL参数batch:', batchNo.value)
    handleQuery()
  }
})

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

const handleQuery = async () => {
  if (!batchNo.value) {
    ElMessage.warning('请输入批次号')
    return
  }

  loading.value = true
  try {
    // 分别查询各个接口，避免一个失败导致全部失败
    const results = await Promise.allSettled([
      queryTrace(batchNo.value),
      verifyData(batchNo.value),
      getBlockchainRecords(batchNo.value),
      getBlockNumber()
    ])
    
    // 处理溯源数据（必需）
    if (results[0].status === 'fulfilled') {
      traceData.value = results[0].value.data
    } else {
      console.error('溯源查询失败:', results[0].reason)
      throw new Error('溯源数据查询失败')
    }
    
    // 处理验证结果（可选）
    if (results[1].status === 'fulfilled') {
      verifyResult.value = results[1].value.data
    } else {
      console.warn('验证查询失败:', results[1].reason)
      verifyResult.value = null
    }
    
    // 处理区块链记录（可选，从数据库查询）
    if (results[2].status === 'fulfilled') {
      chainRecords.value = results[2].value.data || []
      console.log('✅ 区块链记录查询成功:', chainRecords.value.length, '条记录')
    } else {
      console.warn('区块链记录查询失败:', results[2].reason)
      chainRecords.value = []
    }
    
    // 处理区块高度（可选）
    if (results[3].status === 'fulfilled') {
      blockNumber.value = results[3].value.data.blockNumber
    } else {
      console.warn('区块高度查询失败:', results[3].reason)
      blockNumber.value = 0
    }
    
    ElMessage.success('查询成功')
  } catch (error) {
    console.error('查询失败:', error)
    ElMessage.error('查询失败，请检查批次号')
    traceData.value = null
    verifyResult.value = null
    chainRecords.value = []
  } finally {
    loading.value = false
  }
}

// 二维码 URL 已从统一配置导入
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.trace-tabs {
  margin-top: 20px;
}

.tab-label {
  display: flex;
  align-items: center;
  gap: 4px;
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
  
  .qrcode-card {
    border-radius: 12px;
    margin-top: 12px;
  }
  
  .tab-label span {
    display: none;
  }
  
  .tab-label {
    font-size: 20px;
  }
}

/* 二维码卡片样式 */
.qrcode-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}
</style>
