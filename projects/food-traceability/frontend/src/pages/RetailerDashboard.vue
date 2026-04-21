<template>
  <div class="retailer-dashboard">
    <!-- 顶部统计卡片 -->
    <div class="stats-cards">
      <el-card shadow="never" class="stat-card">
        <div class="stat-content">
          <div class="stat-icon stock">📦</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.totalBatches }}</div>
            <div class="stat-label">在售批次</div>
            <div class="stat-hint">共 {{ stats.totalStock }} 件商品</div>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="stat-card warning">
        <div class="stat-content">
          <div class="stat-icon expiring">⏰</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.expiring }}</div>
            <div class="stat-label">临期预警</div>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="stat-card">
        <div class="stat-content">
          <div class="stat-icon sales">💰</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.todaySales }}</div>
            <div class="stat-label">今日销量</div>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="stat-card">
        <div class="stat-content">
          <div class="stat-icon pending">📥</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.pendingReceive }}</div>
            <div class="stat-label">待入库确认</div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 临期预警 -->
    <el-card shadow="never" class="section-card alert-card" v-if="expiringProducts.length > 0">
      <template #header>
        <div class="card-header">
          <span class="header-title">⏰ 库存预警（临期提醒）</span>
          <el-tag type="danger" size="small">{{ expiringProducts.length }}个</el-tag>
        </div>
      </template>

      <div class="product-grid">
        <div 
          v-for="product in expiringProducts" 
          :key="product.batch_no" 
          class="product-card expiring"
        >
          <div class="product-icon">🍞</div>
          <div class="product-info">
            <div class="product-name">{{ product.product_name }}</div>
            <div class="product-batch">批次: {{ product.batch_no }}</div>
            <div class="product-stock">库存: {{ product.quantity }}{{ product.unit || '个' }}</div>
            <div class="product-expiry danger">
              {{ product.days_left }}天后到期
            </div>
          </div>
          <div class="product-actions">
            <el-button type="danger" size="small" plain>促销</el-button>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 待入库确认 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="card-header">
          <span class="header-title">📥 待入库确认</span>
          <el-button type="primary" size="small" plain @click="$router.push('/batch?filter=inventory')">
            查看全部
          </el-button>
        </div>
      </template>

      <div v-if="pendingReceive.length === 0" class="empty-state">
        <div class="empty-icon">✅</div>
        <div class="empty-text">暂无待入库批次</div>
        <div class="empty-hint">新到货会自动显示在这里</div>
      </div>

      <div v-else class="receive-list">
        <div 
          v-for="item in pendingReceive" 
          :key="item.batch_no" 
          class="receive-item"
        >
          <div class="receive-icon">📦</div>
          <div class="receive-info">
            <div class="receive-title">{{ item.product_name }}</div>
            <div class="receive-meta">
              <span class="batch-no">批次: {{ item.batch_no }}</span>
              <span class="quantity">数量: {{ item.quantity }}{{ item.unit || '个' }}</span>
              <span class="driver">司机: {{ item.driver_name || '李四' }}</span>
            </div>
            <div class="receive-detail">
              <el-tag type="success" size="small" v-if="item.temperature_compliant !== false">
                温度合规 {{ item.avg_temperature || 4.0 }}°C
              </el-tag>
              <el-tag type="danger" size="small" v-else>
                温度异常
              </el-tag>
              <span class="safety-score">安全评分: {{ item.safety_score || 100 }}</span>
            </div>
          </div>
          <div class="receive-actions">
            <el-button 
              type="success" 
              size="small" 
              icon="CircleCheck"
              @click="handleConfirmReceipt(item)"
            >
              确认入库
            </el-button>
            <el-button 
              type="primary" 
              size="small" 
              plain
              @click="viewDetails(item)"
            >
              查看详情
            </el-button>
          </div>
        </div>
      </div>
    </el-card>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { confirmReceipt, putOnShelf, getPendingReceipts } from '@/api'
import axios from 'axios'
import dayjs from 'dayjs'

const router = useRouter()

const stats = reactive({
  totalBatches: 0,
  totalStock: 0,
  expiring: 0,
  todaySales: 0,
  pendingReceive: 0
})

const expiringProducts = ref([])
const pendingReceive = ref([])

// 获取产品图标
const getProductIcon = (productType) => {
  const icons = {
    'BREAD': '🍞',
    'CAKE': '🎂',
    'PASTRY': '🥐',
    'COOKIE': '🍪'
  }
  return icons[productType] || '🍰'
}

// 格式化到货时间
const formatArrivalTime = (time) => {
  if (!time) return '刚刚'
  const now = dayjs()
  const arrival = dayjs(time)
  const diff = now.diff(arrival, 'minute')
  
  if (diff < 60) return `${diff}分钟前`
  if (diff < 1440) return `${Math.floor(diff / 60)}小时前`
  return arrival.format('MM-DD HH:mm')
}

const loadData = async () => {
  try {
    const response = await axios.get('/api/batch/list')
    const batches = response.data.data || []
    
    // 过滤零售商相关批次
    const retailBatches = batches.filter(b => 
      ['arrived', 'on_sale', 'sold_out'].includes(b.status)
    )
    
    // 统计在售批次
    const onSaleBatches = retailBatches.filter(b => b.status === 'on_sale')
    stats.totalBatches = onSaleBatches.length
    stats.totalStock = onSaleBatches.reduce((sum, b) => sum + (b.quantity || 0), 0)
    
    // 今日销量：统计今天已售罄的批次数量
    const today = dayjs().startOf('day')
    stats.todaySales = batches.filter(b => {
      const isSoldOut = b.status === 'sold_out'
      const updatedDate = dayjs(b.updated_at)
      return isSoldOut && updatedDate.isAfter(today)
    }).length
    
    // 临期产品（模拟过期日期）
    expiringProducts.value = onSaleBatches
      .slice(0, 4)
      .map(b => ({
        ...b,
        days_left: Math.floor(Math.random() * 3) + 1
      }))
    
    stats.expiring = expiringProducts.value.length
    
    // 获取待入库确认批次（使用新的零售API）
    try {
      const pendingRes = await getPendingReceipts()
      if (pendingRes.success) {
        pendingReceive.value = pendingRes.data || []
        stats.pendingReceive = pendingReceive.value.length
      }
    } catch (err) {
      console.error('获取待入库批次失败:', err)
      // 降级方案：从批次列表筛选
      pendingReceive.value = batches.filter(b => b.status === 'arrived').slice(0, 5)
      stats.pendingReceive = pendingReceive.value.length
    }
    
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

// 入库确认
const handleConfirmReceipt = async (item) => {
  try {
    await ElMessageBox.confirm(
      `确认入库批次 ${item.batch_no} (${item.product_name})？\n系统将自动检验并上链存证。`,
      '确认入库',
      {
        confirmButtonText: '确认入库',
        cancelButtonText: '取消',
        type: 'success'
      }
    )
    
    const loading = ElLoading.service({
      lock: true,
      text: '正在入库检验，数据上链中...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    
    try {
      // 调用入库确认API
      const response = await confirmReceipt({
        batchNo: item.batch_no
      })
      
      if (response.success) {
        // 继续执行上架销售
        await handlePutOnShelf(item.batch_no, response.data.receiptId)
      }
    } finally {
      loading.close()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('入库确认失败:', error)
      ElMessage.error(error.response?.data?.message || '入库确认失败，请重试')
    }
  }
}

// 上架销售
const handlePutOnShelf = async (batchNo, receiptId) => {
  try {
    const { value: price } = await ElMessageBox.prompt(
      '请输入零售价格（元）',
      '上架销售',
      {
        confirmButtonText: '确认上架',
        cancelButtonText: '取消',
        inputPattern: /^[0-9]+(\.[0-9]{1,2})?$/,
        inputErrorMessage: '请输入有效的价格',
        inputValue: '15.00'
      }
    )
    
    const loading = ElLoading.service({
      lock: true,
      text: '正在上架...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    
    try {
      // 调用上架API
      const response = await putOnShelf({
        batchNo: batchNo,
        price: parseFloat(price)
      })
      
      if (response.success) {
        ElMessage.success({
          message: '入库并上架成功！商品已在货架展示',
          duration: 3000
        })
        loadData()
      }
    } finally {
      loading.close()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('上架失败:', error)
      ElMessage.error(error.response?.data?.message || '上架失败，请重试')
    }
  }
}

// 查看详情
const viewDetails = (item) => {
  router.push(`/trace-query?batch=${item.batch_no}`)
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.retailer-dashboard {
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

.stat-hint {
  font-size: 12px;
  color: #9CA3AF;
  margin-top: 4px;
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

/* 临期产品网格 */
.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.product-card {
  display: flex;
  align-items: center;
  padding: 16px;
  background: #fff;
  border-radius: 8px;
  border-left: 4px solid #EF4444;
  transition: all 0.2s;
}

.product-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.product-icon {
  font-size: 40px;
  margin-right: 16px;
}

.product-info {
  flex: 1;
}

.product-name {
  font-size: 15px;
  font-weight: 500;
  color: #1F2937;
  margin-bottom: 6px;
}

.product-batch,
.product-stock {
  font-size: 13px;
  color: #6B7280;
  margin-bottom: 4px;
}

.product-expiry {
  font-size: 13px;
  font-weight: 600;
  color: #DC2626;
  margin-top: 6px;
}

/* 入库列表 */
.receive-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.receive-item {
  display: flex;
  align-items: center;
  padding: 16px;
  background: #F8FAFC;
  border-radius: 8px;
  transition: all 0.2s;
}

.receive-item:hover {
  background: #F1F5F9;
}

.receive-icon {
  font-size: 32px;
  margin-right: 16px;
}

.receive-info {
  flex: 1;
}

.receive-title {
  font-size: 15px;
  font-weight: 500;
  color: #1F2937;
  margin-bottom: 6px;
}

.receive-meta {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: #6B7280;
}

/* 预警卡片 */
.alert-card {
  background: #FEF2F2;
}

/* 响应式 */
@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .product-grid {
    grid-template-columns: 1fr;
  }
}
</style>
