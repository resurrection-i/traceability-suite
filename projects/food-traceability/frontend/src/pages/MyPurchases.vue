<template>
  <div class="my-purchases">
    <el-page-header @back="$router.back()" style="margin-bottom: 20px">
      <template #content>
        <span class="page-title">🛍️ 我的购买</span>
      </template>
    </el-page-header>

    <!-- 购买记录列表 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">购买记录</span>
          <el-button type="primary" size="small" @click="loadPurchases">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>

      <div v-if="purchases.length === 0" class="empty-state">
        <div class="empty-icon">🛒</div>
        <div class="empty-text">暂无购买记录</div>
        <div class="empty-hint">快去"今日新鲜到货"挑选商品吧</div>
        <el-button type="primary" @click="$router.push('/product-shelf')" style="margin-top: 16px;">
          去购买
        </el-button>
      </div>

      <div v-else class="purchase-list">
        <div 
          v-for="purchase in purchases" 
          :key="purchase.id" 
          class="purchase-item"
          @click="viewDetail(purchase)"
        >
          <div class="purchase-image">
            <img :src="getProductImage(purchase)" alt="产品图片" />
          </div>
          
          <div class="purchase-info">
            <div class="purchase-name">{{ purchase.product_name }}</div>
            <div class="purchase-meta">
              <el-icon><Box /></el-icon>
              <span>批次: {{ purchase.batch_no }}</span>
            </div>
            <div class="purchase-meta">
              <el-icon><ShoppingCart /></el-icon>
              <span>数量: {{ purchase.quantity }} {{ purchase.unit }}</span>
            </div>
          </div>

          <div class="purchase-actions">
            <div class="purchase-price">¥{{ purchase.total_price }}</div>
            <el-button type="primary" size="small" @click.stop="viewReceipt(purchase)">
              <el-icon><Document /></el-icon>
              查看凭证
            </el-button>
            <el-button type="success" size="small" plain @click.stop="viewTrace(purchase)">
              <el-icon><Search /></el-icon>
              查看溯源
            </el-button>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 购买凭证对话框 -->
    <el-dialog v-model="receiptVisible" title="📜 购买凭证" width="600px">
      <div v-if="currentPurchase" class="receipt-content">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="购买单号">
            {{ formatPurchaseId(currentPurchase.id) }}
          </el-descriptions-item>
          <el-descriptions-item label="购买时间">
            {{ formatDateTime(currentPurchase.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="商品名称" :span="2">
            {{ currentPurchase.product_name }}
          </el-descriptions-item>
          <el-descriptions-item label="批次号" :span="2">
            <el-tag type="primary">{{ currentPurchase.batch_no }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="购买数量">
            {{ currentPurchase.quantity }} {{ currentPurchase.unit || '份' }}
          </el-descriptions-item>
          <el-descriptions-item label="单价">
            ¥{{ currentPurchase.unit_price }}
          </el-descriptions-item>
          <el-descriptions-item label="总金额" :span="2">
            <span style="font-size: 18px; font-weight: bold; color: #F56C6C;">
              ¥{{ currentPurchase.total_price }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="验证状态" :span="2">
            <el-tag :type="currentPurchase.blockchain_status === 'confirmed' ? 'success' : 'warning'">
              {{ formatBlockchainStatus(currentPurchase.blockchain_status) }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <div class="receipt-qrcode" v-if="currentPurchase.batch_no">
          <el-divider>溯源二维码</el-divider>
          <div class="qrcode-hint">扫描二维码查看完整溯源信息</div>
          <img 
            :src="`/qrcodes/${currentPurchase.batch_no}.png`" 
            alt="溯源二维码"
            style="width: 200px; height: 200px; margin: 16px auto; display: block;"
            @error="handleQRCodeError"
          />
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ElMessage } from 'element-plus'
import { 
  ShoppingBag, Calendar, Coin, Refresh, Box, ShoppingCart, 
  Document, Search 
} from '@element-plus/icons-vue'
import axios from 'axios'
import dayjs from 'dayjs'

const router = useRouter()
const userStore = useUserStore()

const purchases = ref([])
const receiptVisible = ref(false)
const currentPurchase = ref(null)

const todayPurchases = computed(() => {
  const today = dayjs().format('YYYY-MM-DD')
  return purchases.value.filter(p => {
    return dayjs(p.created_at).format('YYYY-MM-DD') === today
  }).length
})

const totalAmount = computed(() => {
  return purchases.value.reduce((sum, p) => sum + parseFloat(p.total_price || 0), 0).toFixed(2)
})

const loadPurchases = async () => {
  // 确保用户ID存在再请求，防止传给后端undefined
  const consumerId = userStore.user?.userId || userStore.userId
  if (!consumerId) {
    console.warn('⚠️ 用户ID不存在，跳过加载购买记录')
    return
  }
  
  try {
    const res = await axios.get('/api/purchase/my', {
      params: { 
        consumerId,
        limit: 20
      }
    })
    
    if (res.data.success) {
      purchases.value = res.data.data || []
    }
  } catch (error) {
    console.error('加载购买记录失败:', error)
    ElMessage.error('加载购买记录失败')
  }
}

const getProductImage = (purchase) => {
  let imageUrls = purchase.quality_images || []
  if (typeof imageUrls === 'string') {
    try { imageUrls = JSON.parse(imageUrls) } catch (e) { imageUrls = [] }
  }

  if (imageUrls.length > 0) {
    const firstImage = imageUrls[0]
    if (firstImage.startsWith('http')) return firstImage
    return firstImage.startsWith('/') ? firstImage : `/${firstImage}`
  }
  
  const images = {
    'BREAD': '/images/default-bread.svg',
    'CAKE': '/images/default-cake.svg',
    'PASTRY': '/images/default-pastry.svg',
    'COOKIE': '/images/default-cookie.svg'
  }
  return images[purchase.product_type] || images['BREAD']
}

const formatDateTime = (date) => {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

// 格式化购买单号
const formatPurchaseId = (id) => {
  if (!id) return '-'
  return `PO${String(id).padStart(8, '0')}`
}

const formatBlockchainStatus = (status) => {
  const statusMap = {
    'pending': '待确认',
    'confirmed': '已确认',
    'failed': '失败'
  }
  return statusMap[status] || status
}

const viewDetail = (purchase) => {
  currentPurchase.value = purchase
}

const viewReceipt = (purchase) => {
  currentPurchase.value = purchase
  receiptVisible.value = true
}

const viewTrace = (purchase) => {
  router.push(`/trace-query?batch=${purchase.batch_no}`)
}

const handleQRCodeError = (e) => {
  e.target.style.display = 'none'
}

onMounted(() => {
  loadPurchases()
})
</script>

<style scoped>
.my-purchases {
  padding: 20px;
  background: #F8FAFC;
  min-height: calc(100vh - 100px);
}

.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #1F2937;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #1F2937;
}

.stat-label {
  font-size: 14px;
  color: #6B7280;
  margin-top: 4px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: #1F2937;
}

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

.purchase-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.purchase-item {
  display: flex;
  align-items: center;
  padding: 16px;
  background: #F8FAFC;
  border-radius: 12px;
  transition: all 0.3s;
  cursor: pointer;
  border: 2px solid transparent;
}

.purchase-item:hover {
  background: #F1F5F9;
  border-color: #409EFF;
  transform: translateX(4px);
}

.purchase-image {
  width: 100px;
  height: 100px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
  margin-right: 16px;
}

.purchase-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.purchase-info {
  flex: 1;
  min-width: 0;
}

.purchase-name {
  font-size: 16px;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 8px;
}

.purchase-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #6B7280;
  margin-bottom: 4px;
}

.purchase-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
  flex-shrink: 0;
  margin-left: 16px;
}

.purchase-price {
  font-size: 20px;
  font-weight: bold;
  color: #F56C6C;
  margin-bottom: 8px;
}

.receipt-content {
  padding: 16px 0;
}

.receipt-qrcode {
  margin-top: 24px;
  text-align: center;
}

.qrcode-hint {
  font-size: 14px;
  color: #6B7280;
  margin-bottom: 8px;
}

@media (max-width: 768px) {
  .purchase-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .purchase-image {
    width: 100%;
    height: 200px;
    margin-right: 0;
    margin-bottom: 12px;
  }

  .purchase-actions {
    width: 100%;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    margin-left: 0;
    margin-top: 12px;
  }
}
</style>
