<template>
  <div class="product-shelf">
    <el-page-header @back="$router.back()" style="margin-bottom: 20px">
      <template #content>
        <span class="page-title">📦 库存管理</span>
      </template>
    </el-page-header>

    <!-- 顶部统计 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :xs="24" :sm="8">
        <el-card shadow="hover">
          <div class="stat-card">
            <el-icon size="40" color="#67C23A"><ShoppingCart /></el-icon>
            <div class="stat-info">
              <div class="stat-value">{{ products.length }}</div>
              <div class="stat-label">在售商品</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card shadow="hover">
          <div class="stat-card">
            <el-icon size="40" color="#409EFF"><Clock /></el-icon>
            <div class="stat-info">
              <div class="stat-value">{{ freshProducts }}</div>
              <div class="stat-label">1小时内上架</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card shadow="hover">
          <div class="stat-card">
            <el-icon size="40" color="#F56C6C"><Warning /></el-icon>
            <div class="stat-info">
              <div class="stat-value">{{ nearExpiryProducts }}</div>
              <div class="stat-label">临期预警</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 商品列表 -->
    <el-row :gutter="20">
      <el-col :xs="24" :sm="12" :md="8" :lg="6" v-for="product in products" :key="product.batch_no">
        <el-card shadow="hover" class="product-card">
          <!-- 商品图片 -->
          <div class="product-image">
            <img :src="getProductImage(product)" alt="产品图片" />
            <!-- 新鲜标签 -->
            <el-tag 
              v-if="isFresh(product)" 
              type="success" 
              size="small"
              class="fresh-tag"
            >
              🎉 刚刚上架
            </el-tag>
            <!-- 临期标签 -->
            <el-tag 
              v-if="isNearExpiry(product)" 
              type="warning" 
              size="small"
              class="expiry-tag"
            >
              ⏰ 临期优惠
            </el-tag>
          </div>

          <!-- 商品信息 -->
          <div class="product-info">
            <h3 class="product-name">{{ product.product_name }}</h3>
            <div class="product-meta-container">
              <div class="product-meta">
                <el-icon><Calendar /></el-icon>
                <span>生产: {{ formatDate(product.production_date) }}</span>
              </div>
              <div class="product-meta">
                <el-icon><Box /></el-icon>
                <span>库存: {{ product.quantity }} {{ product.unit }}</span>
              </div>
              <div class="product-meta">
                <el-icon><Sell /></el-icon>
                <span>单价: ¥{{ product.price || '15.00' }}</span>
              </div>
              <!-- 管理维度信息 -->
              <div class="product-meta management">
                <el-icon><TrendCharts /></el-icon>
                <span>累计销量: {{ product.sold_count || 0 }}个</span>
              </div>
              <div class="product-meta management">
                <el-icon><Timer /></el-icon>
                <span>入库: {{ getStockDuration(product.updated_at) }}</span>
              </div>
            </div>
          </div>

          <!-- 管理操作按钮 -->
          <div class="product-actions">
            <el-button 
              type="danger" 
              size="small" 
              plain
              @click="handleDelist(product)"
            >
              <el-icon><Remove /></el-icon>
              下架商品
            </el-button>
            <el-button 
              type="primary" 
              size="small" 
              plain
              @click="handleAdjust(product)"
            >
              <el-icon><Edit /></el-icon>
              调整价格
            </el-button>
            <el-button 
              type="info" 
              size="small" 
              plain
              @click="viewTrace(product)"
            >
              <el-icon><Search /></el-icon>
              查看溯源
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 空状态 -->
    <el-empty v-if="products.length === 0" description="暂无在售商品" />

    <!-- 调整价格对话框 -->
    <el-dialog v-model="adjustDialogVisible" title="调整商品价格" width="500px">
      <el-form :model="adjustForm" label-width="100px">
        <el-form-item label="商品名称">
          <el-text>{{ adjustForm.product_name }}</el-text>
        </el-form-item>
        <el-form-item label="批次号">
          <el-text>{{ adjustForm.batch_no }}</el-text>
        </el-form-item>
        <el-form-item label="当前价格">
          <el-text>¥ {{ adjustForm.current_price }}</el-text>
        </el-form-item>
        <el-form-item label="新价格">
          <el-input-number 
            v-model="adjustForm.new_price" 
            :min="0.01" 
            :precision="2"
            :step="0.5"
          />
          <el-text type="info" size="small" style="margin-left: 10px">元</el-text>
        </el-form-item>
        <el-form-item label="调整原因">
          <el-select v-model="adjustForm.reason" placeholder="请选择原因">
            <el-option label="临期促销" value="临期促销" />
            <el-option label="市场调整" value="市场调整" />
            <el-option label="库存积压" value="库存积压" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAdjust" :loading="adjusting">
          确认调整
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  ShoppingCart, Clock, Warning, Calendar, Box, Search, 
  Remove, Edit, Sell, TrendCharts, Timer 
} from '@element-plus/icons-vue'
import axios from 'axios'
import dayjs from 'dayjs'

const router = useRouter()

const products = ref([])
const adjustDialogVisible = ref(false)
const adjusting = ref(false)

const adjustForm = ref({
  batch_no: '',
  product_name: '',
  current_price: 0,
  new_price: 0,
  reason: ''
})

// 计算属性
const freshProducts = computed(() => {
  const oneHourAgo = dayjs().subtract(1, 'hour')
  return products.value.filter(p => dayjs(p.updated_at).isAfter(oneHourAgo)).length
})

const nearExpiryProducts = computed(() => {
  return products.value.filter(p => isNearExpiry(p)).length
})

// 加载商品列表
const loadProducts = async () => {
  try {
    const response = await axios.get('/api/batch/list')
    if (response.data.success) {
      // 只显示零售商已上架的商品
      products.value = response.data.data.filter(b => b.status === 'on_sale')
    }
  } catch (error) {
    console.error('加载商品失败:', error)
    ElMessage.error('加载商品失败')
  }
}

// 获取产品图片
const getProductImage = (product) => {
  // 1. 获取图片数组（兼容字符串或数组格式）
  let imageUrls = product.quality_images || []
  if (typeof imageUrls === 'string') {
    try { imageUrls = JSON.parse(imageUrls) } catch (e) { imageUrls = [] }
  }

  // 2. 如果有质检照片记录，优先显示
  if (imageUrls.length > 0) {
    const firstImage = imageUrls[0]
    
    // 如果是完整的网络地址，直接返回
    if (firstImage.startsWith('http')) return firstImage
    
    // 返回基于前端根目录的路径（通过代理访问后端uploads）
    return firstImage.startsWith('/') ? firstImage : `/${firstImage}`
  }
  
  // 3. 兜底占位图（根据类型返回本地默认图片）
  const images = {
    'BREAD': '/images/default-bread.svg',
    'CAKE': '/images/default-cake.svg',
    'PASTRY': '/images/default-pastry.svg',
    'COOKIE': '/images/default-cookie.svg'
  }
  return images[product.product_type] || images['BREAD']
}

// 判断是否新鲜上架
const isFresh = (product) => {
  const oneHourAgo = dayjs().subtract(1, 'hour')
  return dayjs(product.updated_at).isAfter(oneHourAgo)
}

// 判断是否临期
const isNearExpiry = (product) => {
  // 模拟临期判断（实际应该根据保质期）
  const threeDaysAgo = dayjs().subtract(3, 'day')
  return dayjs(product.created_at).isBefore(threeDaysAgo)
}

// 格式化日期
const formatDate = (date) => {
  return dayjs(date).format('YYYY-MM-DD')
}

// 计算入库时长
const getStockDuration = (updatedAt) => {
  const now = dayjs()
  const stocked = dayjs(updatedAt)
  const hours = now.diff(stocked, 'hour')
  
  if (hours < 1) return '刚刚入库'
  if (hours < 24) return `${hours}小时前`
  const days = Math.floor(hours / 24)
  return `${days}天前`
}

// 下架商品
const handleDelist = async (product) => {
  try {
    await ElMessageBox.confirm(
      `确定要下架批次 ${product.batch_no} (${product.product_name}) 吗？\n下架后消费者将无法购买该商品。`,
      '警告',
      {
        confirmButtonText: '确定下架',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // 弹出下架原因选择
    const { value: reason } = await ElMessageBox.prompt(
      '请选择下架原因',
      '下架原因',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputType: 'textarea',
        inputPlaceholder: '如：已售罄、质量异常、超过保质期等',
        inputPattern: /.+/,
        inputErrorMessage: '请输入下架原因'
      }
    )
    
    // 调用后端API更新状态
    const res = await axios.patch(`/api/batch/${product.batch_no}/status`, {
      status: 'off_shelf',
      reason: reason || '经销商手动下架'
    })
    
    if (res.data.success) {
      ElMessage.success('商品已成功下架')
      loadProducts() // 刷新列表
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('下架失败:', error)
      ElMessage.error(error.response?.data?.message || '下架失败，请重试')
    }
  }
}

// 调整价格
const handleAdjust = (product) => {
  adjustForm.value = {
    batch_no: product.batch_no,
    product_name: product.product_name,
    current_price: product.price || 15.00,
    new_price: product.price || 15.00,
    reason: ''
  }
  adjustDialogVisible.value = true
}

// 确认价格调整
const confirmAdjust = async () => {
  if (!adjustForm.value.reason) {
    ElMessage.warning('请选择调整原因')
    return
  }
  
  adjusting.value = true
  try {
    const res = await axios.patch(`/api/batch/${adjustForm.value.batch_no}/price`, {
      price: adjustForm.value.new_price,
      reason: adjustForm.value.reason
    })
    
    if (res.data.success) {
      ElMessage.success('价格调整成功')
      adjustDialogVisible.value = false
      loadProducts() // 刷新列表
    }
  } catch (error) {
    console.error('价格调整失败:', error)
    ElMessage.error(error.response?.data?.message || '价格调整失败，请重试')
  } finally {
    adjusting.value = false
  }
}

// 查看溯源
const viewTrace = (product) => {
  router.push(`/trace-query?batch=${product.batch_no}`)
}

onMounted(() => {
  loadProducts()
})
</script>

<style scoped>
.product-shelf {
  padding: 20px;
  min-height: calc(100vh - 100px);
  background: #F8FAFC;
}

.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #1F2937;
}

/* 统计卡片 */
.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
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

/* 商品卡片 */
.product-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  margin-bottom: 20px;
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s;
  cursor: pointer;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
}

.product-image {
  position: relative;
  width: 100%;
  height: 180px;
  overflow: hidden;
  border-radius: 8px;
  flex-shrink: 0;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fresh-tag {
  position: absolute;
  top: 10px;
  left: 10px;
}

.expiry-tag {
  position: absolute;
  top: 10px;
  right: 10px;
}

.product-info {
  flex-grow: 1;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  margin-bottom: 16px;
}

.product-name {
  height: 24px;
  font-size: 16px;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.product-meta-container {
  min-height: 120px;
}

.product-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #6B7280;
  margin-bottom: 6px;
}

.product-meta.management {
  color: #D97706;
  font-weight: 500;
}

.product-actions {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 0;
}

.product-actions .el-button {
  width: 100%;
  margin-left: 0 !important;
}

/* 响应式 */
@media (max-width: 768px) {
  .product-shelf {
    padding: 10px;
  }
}
</style>
