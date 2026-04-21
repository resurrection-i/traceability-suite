<template>
  <div class="purchase-receipt">
    <el-page-header @back="$router.back()" style="margin-bottom: 20px">
      <template #content>
        <span class="page-title">📄 购买凭证</span>
      </template>
    </el-page-header>

    <!-- 加载中 -->
    <div v-if="loading" class="loading-container">
      <el-icon class="is-loading" size="50"><Loading /></el-icon>
      <p>正在加载凭证...</p>
    </div>

    <!-- 数字收据 -->
    <el-card v-else-if="receipt" shadow="always" class="receipt-card">
      <!-- 收据头部 -->
      <div class="receipt-header">
        <el-icon size="80" color="#67C23A"><CircleCheckFilled /></el-icon>
        <h2>购买成功</h2>
        <p>您的交易已成功记录在区块链上</p>
      </div>

      <!-- 收据内容 -->
      <el-descriptions :column="1" border size="large" class="receipt-content">
        <el-descriptions-item label="商品名称">
          <el-text size="large" tag="b">{{ receipt.product_name }}</el-text>
        </el-descriptions-item>
        <el-descriptions-item label="批次号">
          <el-tag>{{ receipt.batch_no }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="生产商">
          {{ receipt.consumer_name || '张三面包坊' }}
        </el-descriptions-item>
        <el-descriptions-item label="购买数量">
          {{ receipt.quantity }} {{ receipt.unit || '件' }}
        </el-descriptions-item>
        <el-descriptions-item label="单价">
          ¥{{ receipt.unit_price }}
        </el-descriptions-item>
        <el-descriptions-item label="总价">
          <el-text type="danger" size="large" tag="b">
            ¥{{ receipt.total_price }}
          </el-text>
        </el-descriptions-item>
        <el-descriptions-item label="购买时间">
          {{ formatDateTime(receipt.created_at) }}
        </el-descriptions-item>
        <el-descriptions-item label="区块链状态">
          <el-tag :type="getStatusType(receipt.blockchain_status)">
            {{ formatStatus(receipt.blockchain_status) }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>

      <!-- 区块链验证区 -->
      <el-card shadow="never" class="blockchain-section">
        <template #header>
          <div class="section-header">
            <el-icon><Link /></el-icon>
            <span>区块链存证信息</span>
          </div>
        </template>
        
        <div class="hash-display">
          <el-text type="info" size="small">交易哈希（Transaction Hash）</el-text>
          <el-input 
            v-model="receipt.tx_hash" 
            readonly
            class="hash-input"
          >
            <template #append>
              <el-button @click="copyHash">
                <el-icon><CopyDocument /></el-icon>
                复制
              </el-button>
            </template>
          </el-input>
        </div>

        <el-alert
          type="success"
          :closable="false"
          style="margin-top: 15px"
        >
          <template #title>
            ✅ 该交易已被记录在区块链上，数据不可篡改
          </template>
        </el-alert>

        <div class="verify-actions">
          <el-button type="primary" @click="verifyData">
            <el-icon><View /></el-icon>
            验证数据完整性
          </el-button>
          <el-button @click="downloadReceipt">
            <el-icon><Download /></el-icon>
            下载凭证
          </el-button>
          <el-button @click="viewTrace">
            <el-icon><Search /></el-icon>
            查看产品溯源
          </el-button>
        </div>
      </el-card>

      <!-- 购买数据JSON对话框 -->
      <el-dialog v-model="jsonDialogVisible" title="购买数据详情（Raw JSON）" width="700px">
        <el-alert type="info" :closable="false" style="margin-bottom: 15px">
          以下是存储在区块链上的原始JSON数据，用于验证数据完整性
        </el-alert>
        <el-input
          v-model="purchaseDataJson"
          type="textarea"
          :rows="15"
          readonly
        />
        <template #footer>
          <el-button @click="copyJson">
            <el-icon><CopyDocument /></el-icon>
            复制JSON
          </el-button>
          <el-button type="primary" @click="jsonDialogVisible = false">
            关闭
          </el-button>
        </template>
      </el-dialog>
    </el-card>

    <!-- 错误提示 -->
    <el-result
      v-else
      icon="error"
      title="凭证加载失败"
      sub-title="未找到购买记录，请检查链接是否正确"
    >
      <template #extra>
        <el-button type="primary" @click="$router.back()">返回</el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { CircleCheckFilled, Link, CopyDocument, View, Download, Search, Loading } from '@element-plus/icons-vue'
import axios from 'axios'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const receipt = ref(null)
const jsonDialogVisible = ref(false)
const purchaseDataJson = ref('')

// 格式化日期时间
const formatDateTime = (datetime) => {
  return dayjs(datetime).format('YYYY-MM-DD HH:mm:ss')
}

// 格式化状态
const formatStatus = (status) => {
  const statusMap = {
    'pending': '待确认',
    'confirmed': '已确认',
    'failed': '失败'
  }
  return statusMap[status] || status
}

// 获取状态类型
const getStatusType = (status) => {
  const typeMap = {
    'pending': 'warning',
    'confirmed': 'success',
    'failed': 'danger'
  }
  return typeMap[status] || 'info'
}

// 复制哈希
const copyHash = () => {
  navigator.clipboard.writeText(receipt.value.tx_hash)
  ElMessage.success('交易哈希已复制到剪贴板')
}

// 验证数据
const verifyData = () => {
  if (receipt.value.purchase_data) {
    purchaseDataJson.value = JSON.stringify(JSON.parse(receipt.value.purchase_data), null, 2)
  } else {
    purchaseDataJson.value = JSON.stringify({
      batch_no: receipt.value.batch_no,
      consumer_id: receipt.value.consumer_id,
      product_name: receipt.value.product_name,
      quantity: receipt.value.quantity,
      unit_price: receipt.value.unit_price,
      total_price: receipt.value.total_price,
      timestamp: receipt.value.created_at
    }, null, 2)
  }
  jsonDialogVisible.value = true
}

// 复制JSON
const copyJson = () => {
  navigator.clipboard.writeText(purchaseDataJson.value)
  ElMessage.success('JSON数据已复制到剪贴板')
}

// 下载凭证
const downloadReceipt = () => {
  const content = `
==============================================
          🍞 烘焙溯源购买凭证
==============================================

商品名称: ${receipt.value.product_name}
批次号: ${receipt.value.batch_no}
购买数量: ${receipt.value.quantity} 件
单价: ¥${receipt.value.unit_price}
总价: ¥${receipt.value.total_price}
购买时间: ${formatDateTime(receipt.value.created_at)}

----------------------------------------------
          区块链存证信息
----------------------------------------------
交易哈希: ${receipt.value.tx_hash}
区块链状态: ${formatStatus(receipt.value.blockchain_status)}

该交易已被记录在区块链上，数据不可篡改。

==============================================
  `
  
  const blob = new Blob([content], { type: 'text/plain' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `购买凭证_${receipt.value.batch_no}_${Date.now()}.txt`
  a.click()
  window.URL.revokeObjectURL(url)
  ElMessage.success('凭证已下载')
}

// 查看溯源
const viewTrace = () => {
  router.push(`/trace-query?batch=${receipt.value.batch_no}`)
}

// 加载购买记录
const loadReceipt = async () => {
  const purchaseId = route.params.id
  
  try {
    const res = await axios.get(`/api/purchase/${purchaseId}`)
    
    if (res.data.success) {
      receipt.value = res.data.data
    }
  } catch (error) {
    console.error('加载凭证失败:', error)
    ElMessage.error('加载凭证失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadReceipt()
})
</script>

<style scoped>
.purchase-receipt {
  padding: 20px;
  background: #f5f7fa;
  min-height: calc(100vh - 100px);
}

.page-title {
  font-size: 20px;
  font-weight: bold;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400px;
  gap: 20px;
}

.receipt-card {
  max-width: 800px;
  margin: 0 auto;
}

.receipt-header {
  text-align: center;
  padding: 30px 0;
  border-bottom: 2px dashed #dcdfe6;
  margin-bottom: 30px;
}

.receipt-header h2 {
  margin: 15px 0 10px;
  font-size: 28px;
  color: #303133;
}

.receipt-header p {
  color: #909399;
  font-size: 14px;
}

.receipt-content {
  margin-bottom: 30px;
}

.blockchain-section {
  background: #f9fafc;
  border: none;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: bold;
}

.hash-display {
  margin-bottom: 15px;
}

.hash-input {
  margin-top: 10px;
  font-family: 'Courier New', monospace;
}

.verify-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
  flex-wrap: wrap;
}

.verify-actions .el-button {
  flex: 1;
  min-width: 150px;
}
</style>
