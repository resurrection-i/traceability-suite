<template>
  <div class="consumer-view">
    <!-- 顶部产品卡片 -->
    <div class="product-card">
      <div class="product-image">
        <img :src="productInfo.image || '/default-bread.jpg'" alt="产品图片" />
      </div>
      <div class="product-basic">
        <h1 class="product-name">{{ productInfo.name }}</h1>
        <div class="product-meta">
          <el-tag type="success" size="large">{{ productInfo.type }}</el-tag>
          <span class="batch-info">批次号: {{ batchNo }}</span>
        </div>
      </div>
    </div>

    <!-- 安全证明 -->
    <el-card shadow="hover" class="cert-card">
      <template #header>
        <div class="card-header">
          <span>🛡️ 安全认证</span>
        </div>
      </template>
      
      <div class="cert-badges">
        <div class="cert-badge success">
          <el-icon class="cert-icon"><CircleCheck /></el-icon>
          <div class="cert-info">
            <div class="cert-title">HACCP认证</div>
            <div class="cert-score">{{ haccpScore }}分</div>
          </div>
        </div>
        
        <div class="cert-badge success">
          <el-icon class="cert-icon"><CircleCheck /></el-icon>
          <div class="cert-info">
            <div class="cert-title">温控合格</div>
            <div class="cert-score">全程监控</div>
          </div>
        </div>
        
        <div class="cert-badge success">
          <el-icon class="cert-icon"><CircleCheck /></el-icon>
          <div class="cert-info">
            <div class="cert-title">质检通过</div>
            <div class="cert-score">{{ productInfo.quality }}</div>
          </div>
        </div>
      </div>

      <el-button type="primary" text @click="downloadReport">
        <el-icon><Download /></el-icon>
        下载检测报告
      </el-button>
    </el-card>

    <!-- 营养成分 -->
    <el-card shadow="hover" class="nutrition-card">
      <template #header>
        <div class="card-header">
          <span>🍎 营养成分</span>
          <el-tag :type="nutritionGrade === 'A' ? 'success' : 'warning'" size="small">
            营养等级: {{ nutritionGrade }}
          </el-tag>
        </div>
      </template>

      <div class="nutrition-grid">
        <div class="nutrition-item">
          <div class="nutrition-label">热量</div>
          <div class="nutrition-value">{{ nutrition.calories }} <span class="unit">kcal</span></div>
        </div>
        <div class="nutrition-item">
          <div class="nutrition-label">蛋白质</div>
          <div class="nutrition-value">{{ nutrition.protein }} <span class="unit">g</span></div>
        </div>
        <div class="nutrition-item">
          <div class="nutrition-label">碳水化合物</div>
          <div class="nutrition-value">{{ nutrition.carbs }} <span class="unit">g</span></div>
        </div>
        <div class="nutrition-item">
          <div class="nutrition-label">脂肪</div>
          <div class="nutrition-value">{{ nutrition.fat }} <span class="unit">g</span></div>
        </div>
        <div class="nutrition-item">
          <div class="nutrition-label">膳食纤维</div>
          <div class="nutrition-value">{{ nutrition.fiber }} <span class="unit">g</span></div>
        </div>
        <div class="nutrition-item">
          <div class="nutrition-label">钠</div>
          <div class="nutrition-value">{{ nutrition.sodium }} <span class="unit">mg</span></div>
        </div>
      </div>

      <div class="shelf-life">
        <el-icon><Calendar /></el-icon>
        <span>保质期至: {{ expiryDate }}</span>
      </div>
    </el-card>

    <!-- 透明足迹 - 可视化时间轴 -->
    <el-card shadow="hover" class="timeline-card">
      <template #header>
        <div class="card-header">
          <span>📍 透明足迹</span>
        </div>
      </template>

      <el-timeline>
        <el-timeline-item
          v-for="(step, index) in traceSteps"
          :key="index"
          :timestamp="step.time"
          :type="step.type"
          :icon="step.icon"
          placement="top"
        >
          <el-card>
            <h4>{{ step.title }}</h4>
            <p>{{ step.description }}</p>
            <div v-if="step.data" class="step-data">
              <el-tag 
                v-for="(value, key) in step.data" 
                :key="key" 
                size="small"
                style="margin-right: 8px;"
              >
                {{ key }}: {{ value }}
              </el-tag>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
    </el-card>

    <!-- 底部操作 -->
    <div class="actions">
      <el-button type="primary" size="large" @click="shareProduct">
        <el-icon><Share /></el-icon>
        分享给朋友
      </el-button>
      <el-button size="large" @click="rateProduct">
        <el-icon><Star /></el-icon>
        评价此产品
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { 
  CircleCheck, 
  Download, 
  Calendar, 
  Share, 
  Star 
} from '@element-plus/icons-vue'
import axios from 'axios'
import dayjs from 'dayjs'

const route = useRoute()
const batchNo = ref(route.query.batch || '')

const productInfo = reactive({
  name: '全麦面包',
  type: '🍞 面包',
  image: '',
  quality: '优秀'
})

const haccpScore = ref(95)
const nutritionGrade = ref('A')

const nutrition = reactive({
  calories: 250,
  protein: 8,
  carbs: 45,
  fat: 3,
  fiber: 5,
  sodium: 320
})

const expiryDate = ref(dayjs().add(7, 'day').format('YYYY年MM月DD日'))

const traceSteps = ref([
  {
    title: '🌾 原料入库',
    time: dayjs().subtract(3, 'day').format('YYYY-MM-DD HH:mm'),
    description: '优质小麦粉、酵母等原料通过验收',
    type: 'primary',
    icon: 'Check',
    data: { '供应商': '金穗粮油', '批次': 'F2026001' }
  },
  {
    title: '🔄 发酵过程',
    time: dayjs().subtract(2, 'day').add(8, 'hour').format('YYYY-MM-DD HH:mm'),
    description: '严格控温控湿，确保最佳发酵状态',
    type: 'primary',
    icon: 'Clock',
    data: { '温度': '36.5°C', '湿度': '80%', '时长': '90分钟' }
  },
  {
    title: '🔥 烘焙出炉',
    time: dayjs().subtract(2, 'day').add(10, 'hour').format('YYYY-MM-DD HH:mm'),
    description: '高温烘焙，中心温度达到HACCP标准',
    type: 'success',
    icon: 'CircleCheck',
    data: { '烤箱温度': '200°C', '中心温度': '78°C', '烘焙时长': '25分钟' }
  },
  {
    title: '✅ 质检合格',
    time: dayjs().subtract(2, 'day').add(12, 'hour').format('YYYY-MM-DD HH:mm'),
    description: '外观、口感、微生物检测全部合格',
    type: 'success',
    icon: 'Select',
    data: { '质检员': '李明', '评级': '优秀' }
  },
  {
    title: '🚚 运输配送',
    time: dayjs().subtract(1, 'day').format('YYYY-MM-DD HH:mm'),
    description: '冷链运输，全程温湿度监控',
    type: 'primary',
    icon: 'Van',
    data: { '运输温度': '15-20°C', '车辆': '粤A88888' }
  },
  {
    title: '🏪 到达商店',
    time: dayjs().format('YYYY-MM-DD HH:mm'),
    description: '产品已上架，可安心购买',
    type: 'success',
    icon: 'Location',
    data: { '门店': '天河区面包店', '上架时间': dayjs().format('HH:mm') }
  }
])

const loadProductData = async () => {
  if (!batchNo.value) {
    ElMessage.warning('请扫描产品二维码查看详情')
    return
  }

  try {
    const response = await axios.get(`/api/trace/${batchNo.value}`)
    if (response.data.success) {
      const data = response.data.data
      productInfo.name = data.product_name
      productInfo.type = data.product_type
      
      if (data.nutrition) {
        Object.assign(nutrition, data.nutrition)
      }
      
      if (data.haccp_score) {
        haccpScore.value = data.haccp_score
      }
    }
  } catch (error) {
    console.error('加载产品数据失败:', error)
  }
}

const downloadReport = () => {
  ElMessage.success('检测报告下载功能开发中...')
}

const shareProduct = () => {
  ElMessage.success('分享功能开发中...')
}

const rateProduct = () => {
  ElMessage.info('评价功能开发中...')
}

onMounted(() => {
  loadProductData()
})
</script>

<style scoped>
.consumer-view {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  background: linear-gradient(to bottom, #f5f7fa 0%, #fff 300px);
  min-height: 100vh;
}

/* 产品卡片 */
.product-card {
  background: #fff;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.product-image {
  width: 100%;
  height: 200px;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 20px;
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-name {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 12px;
}

.product-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.batch-info {
  color: #909399;
  font-size: 14px;
}

/* 安全认证 */
.cert-card {
  margin-bottom: 20px;
}

.cert-badges {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 20px;
}

.cert-badge {
  display: flex;
  align-items: center;
  padding: 15px;
  background: #f0f9ff;
  border: 2px solid #67c23a;
  border-radius: 12px;
}

.cert-icon {
  font-size: 32px;
  color: #67c23a;
  margin-right: 12px;
}

.cert-info {
  flex: 1;
}

.cert-title {
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
}

.cert-score {
  font-size: 16px;
  font-weight: bold;
  color: #67c23a;
}

/* 营养成分 */
.nutrition-card {
  margin-bottom: 20px;
}

.nutrition-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 20px;
}

.nutrition-item {
  text-align: center;
  padding: 15px;
  background: #f5f7fa;
  border-radius: 10px;
}

.nutrition-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.nutrition-value {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.nutrition-value .unit {
  font-size: 12px;
  color: #909399;
  font-weight: normal;
  margin-left: 2px;
}

.shelf-life {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: #fff7e6;
  border-radius: 8px;
  color: #e6a23c;
  gap: 8px;
}

/* 时间轴 */
.timeline-card {
  margin-bottom: 20px;
}

.step-data {
  margin-top: 10px;
}

/* 操作按钮 */
.actions {
  display: flex;
  gap: 12px;
  padding: 20px 0;
}

.actions .el-button {
  flex: 1;
}

/* 响应式 */
@media (max-width: 768px) {
  .nutrition-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .cert-badges {
    grid-template-columns: 1fr;
  }
  
  .actions {
    flex-direction: column;
  }
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: bold;
}
</style>
