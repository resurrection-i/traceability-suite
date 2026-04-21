<template>
  <div class="product-shelf">
    <el-page-header @back="$router.back()" style="margin-bottom: 20px">
      <template #content>
        <span class="page-title">🛒 今日新鲜到货</span>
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
              <div class="stat-label">临期优惠</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 商品列表 -->
    <el-row :gutter="20">
      <el-col :xs="24" :sm="12" :md="8" :lg="6" v-for="product in products" :key="product.batch_no">
        <el-card shadow="hover" class="product-card" @click="viewProduct(product)">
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
                <el-icon><Shop /></el-icon>
                <span>{{ product.producer_name || product.company_name }}</span>
              </div>
              <div class="product-meta">
                <el-icon><Calendar /></el-icon>
                <span>生产: {{ formatDate(product.production_date) }}</span>
              </div>
              <div class="product-meta">
                <el-icon><Box /></el-icon>
                <span>库存: {{ product.quantity }} {{ product.unit }}</span>
              </div>
              <div class="product-meta" style="visibility: hidden;">占位</div>
              <div class="product-meta" style="visibility: hidden;">占位</div>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="product-actions">
            <el-button type="primary" size="small" @click.stop="buyProduct(product)">
              <el-icon><ShoppingCart /></el-icon>
              立即购买
            </el-button>
            <el-button type="info" size="small" plain @click.stop="viewTrace(product)">
              <el-icon><Search /></el-icon>
              查看溯源
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 空状态 -->
    <el-empty v-if="products.length === 0" description="暂无在售商品" />

    <!-- 购买对话框 -->
    <el-dialog v-model="buyDialogVisible" title="确认购买" width="500px">
      <el-form :model="buyForm" label-width="100px">
        <el-form-item label="商品名称">
          <el-text>{{ buyForm.product_name }}</el-text>
        </el-form-item>
        <el-form-item label="批次号">
          <el-text>{{ buyForm.batch_no }}</el-text>
        </el-form-item>
        <el-form-item label="购买数量">
          <el-input-number 
            v-model="buyForm.quantity" 
            :min="1" 
            :max="buyForm.max_quantity"
          />
          <el-text type="info" size="small" style="margin-left: 10px">
            最多 {{ buyForm.max_quantity }} {{ buyForm.unit }}
          </el-text>
        </el-form-item>
        <el-form-item label="单价">
          <el-text>¥ {{ buyForm.unit_price }}</el-text>
        </el-form-item>
        <el-form-item label="总价">
          <el-text type="danger" size="large" tag="b">
            ¥ {{ (buyForm.quantity * buyForm.unit_price).toFixed(2) }}
          </el-text>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="buyDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmPurchase" :loading="purchasing">
          确认购买
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ShoppingCart, Clock, Warning, Shop, Calendar, Box, Search } from '@element-plus/icons-vue'
import axios from 'axios'
import dayjs from 'dayjs'
import { useUserStore } from '@/store/user'

const router = useRouter()
const userStore = useUserStore()

const products = ref([])
const buyDialogVisible = ref(false)
const purchasing = ref(false)

const buyForm = ref({
  batch_no: '',
  product_name: '',
  quantity: 1,
  max_quantity: 0,
  unit: '',
  unit_price: 15.00
})

// 计算1小时内上架的商品
const freshProducts = computed(() => {
  return products.value.filter(p => isFresh(p)).length
})

// 计算临期商品
const nearExpiryProducts = computed(() => {
  return products.value.filter(p => isNearExpiry(p)).length
})

// 判断是否新鲜（1小时内上架）
const isFresh = (product) => {
  const now = dayjs()
  const updated = dayjs(product.updated_at)
  return now.diff(updated, 'hour') < 1
}

// 判断是否临期（3天内过期）
const isNearExpiry = (product) => {
  const now = dayjs()
  const expiry = dayjs(product.expiry_date)
  const daysLeft = expiry.diff(now, 'day')
  return daysLeft >= 0 && daysLeft <= 3
}

// 格式化日期
const formatDate = (date) => {
  return dayjs(date).format('YYYY-MM-DD')
}

// 获取产品图片
// ProductShelf.vue 第 180 行左右修改
const getProductImage = (product) => {
  // 1. 获取图片数组（兼容字符串或数组格式）
  let imageUrls = product.quality_images || []
  if (typeof imageUrls === 'string') {
    try { imageUrls = JSON.parse(imageUrls) } catch (e) { imageUrls = [] }
  }

  // 2. 如果有图片记录
  if (imageUrls.length > 0) {
    const firstImage = imageUrls[0]
    
    // 如果是完整的网络地址，直接返回
    if (firstImage.startsWith('http')) return firstImage
    
    // ✅ 关键修改：直接返回基于前端根目录的路径
    // 假设数据库存的是 "uploads/quality-xxx.png"
    // 我们返回 "/uploads/quality-xxx.png"，前端服务器会自动在 public 文件夹下找到它
    return firstImage.startsWith('/') ? firstImage : `/${firstImage}`
  }
  
  // 3. 兜底占位图（根据类型返回本地默认图片）
  const images = {
    'BREAD': '/images/default-bread.svg',
    'CAKE': '/images/default-cake.svg',
    'COOKIE': '/images/default-cookie.svg',
    'PASTRY': '/images/default-pastry.svg'
  }
  return images[product.product_type] || images['BREAD']
}
// 查看商品详情
const viewProduct = (product) => {
  router.push(`/trace-query?batch=${product.batch_no}`)
}

// 购买商品
const buyProduct = (product) => {
  buyForm.value = {
    batch_no: product.batch_no,
    product_name: product.product_name,
    quantity: 1,
    max_quantity: product.quantity,
    unit: product.unit,
    unit_price: 15.00 // 这里可以从产品数据中获取
  }
  buyDialogVisible.value = true
}

// 确认购买
const confirmPurchase = async () => {
  if (!userStore.userId) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  purchasing.value = true
  try {
    const res = await axios.post('/api/purchase/create', {
      batchNo: buyForm.value.batch_no,
      consumerId: userStore.userId,
      productName: buyForm.value.product_name,
      quantity: buyForm.value.quantity,
      unitPrice: buyForm.value.unit_price
    })

    if (res.data.success) {
      ElMessage.success('购买成功！正在生成购买凭证...')
      buyDialogVisible.value = false
      
      // 跳转到购买凭证页面
      setTimeout(() => {
        router.push(`/purchase-receipt/${res.data.data.purchase_id}`)
      }, 1000)
      
      // 刷新商品列表
      loadProducts()
    }
  } catch (error) {
    console.error('购买失败:', error)
    ElMessage.error(error.response?.data?.message || '购买失败，请重试')
  } finally {
    purchasing.value = false
  }
}

// 查看溯源
const viewTrace = (product) => {
  router.push(`/trace-query?batch=${product.batch_no}`)
}

// 加载在售商品
const loadProducts = async () => {
  try {
    const res = await axios.get('/api/purchase/shelf/products', {
      params: { limit: 50 }
    })
    
    if (res.data.success) {
      products.value = res.data.data
    }
  } catch (error) {
    console.error('加载商品失败:', error)
    ElMessage.error('加载商品失败')
  }
}

onMounted(() => {
  loadProducts()
})
</script>

<style scoped>
.product-shelf {
  padding: 20px;
  background: #f5f7fa;
  min-height: calc(100vh - 100px);
}

.page-title {
  font-size: 20px;
  font-weight: bold;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}

.product-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  margin-bottom: 20px;
  cursor: pointer;
  border-radius: 12px;
  transition: all 0.3s;
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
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
}

.product-name {
  height: 24px;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-meta-container {
  min-height: 120px;
}

.product-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #606266;
  margin-bottom: 6px;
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

.product-actions .el-button {
  flex: 1;
}
</style>
