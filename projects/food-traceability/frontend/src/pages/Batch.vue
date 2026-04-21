<template>
  <div class="batch-page">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>{{ pageTitle }}</span>
          <el-button v-if="canCreateBatch" type="primary" @click="dialogVisible = true">创建批次</el-button>
        </div>
      </template>

      <!-- 统计卡片 -->
      <div class="stats-row" v-if="!roleFilter">
        <div class="stat-item">
          <div class="stat-icon">📦</div>
          <div class="stat-info">
            <div class="stat-value">{{ batchList.length }}</div>
            <div class="stat-label">总批次</div>
          </div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">🏭</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.producing }}</div>
            <div class="stat-label">生产中</div>
          </div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">🚚</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.inTransit }}</div>
            <div class="stat-label">运输中</div>
          </div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">✅</div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.completed }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </div>
      </div>

      <!-- 角色特定提示 -->
      <el-alert
        v-if="roleFilter === 'transport'"
        type="info"
        :closable="false"
        style="margin-bottom: 15px;"
      >
        <template #title>
          🚚 运输管理 - 显示待接单、运输中及已送达的所有批次
        </template>
      </el-alert>
      
      <!-- 物流状态筛选 -->
      <div v-if="roleFilter === 'transport'" class="filter-tabs">
        <el-radio-group v-model="transportFilter" @change="loadBatches">
          <el-radio-button label="all">全部 ({{ transportStats.all }})</el-radio-button>
          <el-radio-button label="pending">待接单 ({{ transportStats.pending }})</el-radio-button>
          <el-radio-button label="delivering">运输中 ({{ transportStats.delivering }})</el-radio-button>
          <el-radio-button label="delivered">已送达 ({{ transportStats.delivered }})</el-radio-button>
        </el-radio-group>
      </div>
      
      <el-alert
        v-if="roleFilter === 'inventory'"
        type="warning"
        :closable="false"
        style="margin-bottom: 15px;"
      >
        <template #title>
          🏪 库存管理 - 显示已到货批次（临期产品自动标红）
        </template>
      </el-alert>

      <!-- 空状态 -->
      <div v-if="batchList.length === 0" class="empty-state">
        <div class="empty-icon">🍞</div>
        <div class="empty-title">暂无批次数据</div>
        <div class="empty-desc">点击上方"创建批次"按钮开始创建您的第一个烘焙批次</div>
        <el-button v-if="canCreateBatch" type="primary" @click="dialogVisible = true" style="margin-top: 20px;">
          <el-icon><Plus /></el-icon>
          创建批次
        </el-button>
      </div>

      <el-table v-else :data="paginatedBatchList" style="width: 100%">
        <el-table-column prop="batch_no" label="批次号" width="180" />
        <el-table-column prop="product_type" label="产品类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getProductTypeColor(row.product_type)" size="small">
              {{ getProductTypeIcon(row.product_type) }} {{ getProductTypeName(row.product_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="product_name" label="产品名称" />
        <el-table-column prop="production_date" label="生产日期" width="150">
          <template #default="{ row }">
            {{ formatProductionDate(row.production_date) }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="100">
          <template #default="{ row }">
            {{ row.quantity }} {{ row.unit || '个' }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ formatBatchStatus(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="450" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="viewQRCode(row)">查看二维码</el-button>
            <el-button size="small" type="warning" @click="regenerateQRCode(row)">重新生成二维码</el-button>
            <el-button v-if="userStore.user?.role === 'admin'" size="small" type="primary" @click="changeStatus(row)">修改状态</el-button>
            <el-button size="small" type="success" @click="batchUploadToChain(row)">批量上链</el-button>
            <el-button v-if="userStore.user?.role === 'producer' && row.status !== 'destroyed'" size="small" type="danger" @click="destroyBatch(row)">销毁</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div style="margin-top: 20px; display: flex; justify-content: center;">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 15, 20, 50]"
          :total="batchList.length"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 创建批次对话框 -->
    <el-dialog v-model="dialogVisible" title="创建批次" width="600px">
      <el-form :model="form" label-width="120px">
        <el-form-item label="产品类型">
          <el-select v-model="form.productType" placeholder="请选择烘焙产品类型" @change="handleProductTypeChange" style="width: 100%">
            <el-option label="🍞 面包类（全麦面包、白面包、法棍等）" value="BREAD" />
            <el-option label="🎂 蛋糕类（生日蛋糕、慕斯蛋糕等）" value="CAKE" />
            <el-option label="🍪 饼干类（曲奇、苏打饼干等）" value="COOKIE" />
            <el-option label="🥐 糕点类（泡芙、蛋挞、丹麦酥等）" value="PASTRY" />
          </el-select>
        </el-form-item>
        <el-form-item label="产品名称">
          <el-input v-model="form.productName" placeholder="例：全麦面包" />
        </el-form-item>
        <el-form-item label="生产日期">
          <el-date-picker v-model="form.productionDate" type="date" />
        </el-form-item>
        <el-form-item label="过期日期">
          <el-date-picker v-model="form.expiryDate" type="date" />
        </el-form-item>
        <el-form-item label="数量">
          <el-input-number v-model="form.quantity" :min="1" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 二维码对话框 -->
    <el-dialog v-model="qrDialogVisible" title="批次二维码" width="450px">
      <div style="text-align: center">
        <QRCodeCard
          v-if="currentBatch"
          :value="getQRCodeUrl(currentBatch.batch_no)"
          :batch-no="currentBatch.batch_no"
          title="批次溯源二维码"
        />
      </div>
    </el-dialog>

    <!-- 修改状态对话框 -->
    <el-dialog v-model="statusDialogVisible" title="修改批次状态" width="400px">
      <el-form label-width="100px">
        <el-form-item label="批次号">
          <el-text>{{ currentBatch?.batch_no }}</el-text>
        </el-form-item>
        <el-form-item label="当前状态">
          <el-tag :type="getStatusType(currentBatch?.status)">
            {{ formatBatchStatus(currentBatch?.status) }}
          </el-tag>
        </el-form-item>
        <el-form-item label="新状态">
          <el-select v-model="newStatus" placeholder="请选择新状态" style="width: 100%">
            <el-option label="生产中" value="producing" />
            <el-option label="运输中" value="in_transit" />
            <el-option label="销售中" value="on_sale" />
            <el-option label="已售罄" value="sold_out" />
            <el-option label="已召回" value="recalled" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="statusDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleStatusChange">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { getBatchList, createBatch, updateBatchStatus } from '@/api'
import QRCodeCard from '@/components/QRCodeCard.vue'
import { useUserStore } from '@/store/user'
import axios from 'axios'
import dayjs from 'dayjs'

const route = useRoute()
const userStore = useUserStore()
const dialogVisible = ref(false)
const batchList = ref([])
const currentBatch = ref(null)
const qrDialogVisible = ref(false)
const statusDialogVisible = ref(false)
const newStatus = ref('')

// 统计数据
const stats = reactive({
  producing: 0,
  inTransit: 0,
  completed: 0
})

// 物流统计数据
const transportStats = reactive({
  all: 0,
  pending: 0,
  delivering: 0,
  delivered: 0
})

// 物流筛选
const transportFilter = ref('all')

// 角色过滤（从URL参数获取）
const roleFilter = computed(() => route.query.filter || '')

// 页面标题（根据角色动态显示）
const pageTitle = computed(() => {
  if (roleFilter.value === 'transport') return '🚚 运输管理'
  if (roleFilter.value === 'inventory') return '🏪 库存管理'
  return '批次管理'
})

// 是否可以创建批次（只有生产商和管理员）
const canCreateBatch = computed(() => {
  return ['producer', 'admin'].includes(userStore.role)
})

// 分页相关
const currentPage = ref(1)
const pageSize = ref(15)

// 分页后的数据
const paginatedBatchList = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return batchList.value.slice(start, end)
})

// 分页事件处理
const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
}

const handleCurrentChange = (val) => {
  currentPage.value = val
}

const form = ref({
  productName: '',
  productType: 'BREAD',
  productionDate: new Date(),
  expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 烘焙食品默认3天保质期
  quantity: 100
})

// 烘焙产品类型默认名称映射
const productTypeNames = {
  BREAD: '全麦面包',
  CAKE: '奶油蛋糕',
  COOKIE: '黄油曲奇',
  PASTRY: '蛋挞'
}

// 产品类型变化时自动填充默认名称
const handleProductTypeChange = () => {
  if (!form.value.productName) {
    form.value.productName = productTypeNames[form.value.productType] || ''
  }
}

// 获取烘焙产品类型名称
const getProductTypeName = (type) => {
  const names = {
    BREAD: '面包',
    CAKE: '蛋糕',
    COOKIE: '饼干',
    PASTRY: '糕点',
    BAKERY: '烘焙' // 兼容旧数据
  }
  return names[type] || '烘焙'
}

// 获取烘焙产品类型图标
const getProductTypeIcon = (type) => {
  const icons = {
    BREAD: '🍞',
    CAKE: '🎂',
    COOKIE: '🍪',
    PASTRY: '🥐',
    BAKERY: '🍞' // 兼容旧数据
  }
  return icons[type] || '🍞'
}

// 获取烘焙产品类型颜色
const getProductTypeColor = (type) => {
  const colors = {
    BREAD: '',
    CAKE: 'danger',
    COOKIE: 'warning',
    PASTRY: 'success',
    BAKERY: '' // 兼容旧数据
  }
  return colors[type] || ''
}

const loadBatches = async () => {
  try {
    // 根据角色和过滤器决定查询参数
    let params = {}
    
    // 如果是物流商或零售商的库存管理页面，查看所有批次
    if (roleFilter.value === 'transport' || roleFilter.value === 'inventory') {
      params = {} // 查看所有批次
    } else if (userStore.role === 'admin') {
      params = {} // 管理员查看所有批次
    } else {
      params = { producerId: userStore.userId } // 其他角色只查看自己的批次
    }
    
    console.log('当前用户角色:', userStore.role)
    console.log('查询参数:', params)
    const res = await getBatchList(params)
    console.log('批次数量:', res.data.length)
    
    // 根据角色过滤参数筛选批次
    let filteredData = res.data
    
    if (roleFilter.value === 'transport') {
      // 物流商：先统计各状态数量
      const allTransportData = res.data.filter(b => 
        b.status === 'completed' || b.status === 'in_transit' || 
        b.status === 'arrived' || b.status === 'on_sale' || b.status === 'sold_out'
      )
      
      // 更新物流统计
      transportStats.pending = res.data.filter(b => b.status === 'completed').length
      transportStats.delivering = res.data.filter(b => b.status === 'in_transit').length
      transportStats.delivered = res.data.filter(b => 
        b.status === 'arrived' || b.status === 'on_sale' || b.status === 'sold_out'
      ).length
      transportStats.all = transportStats.pending + transportStats.delivering + transportStats.delivered
      
      // 根据筛选条件过滤
      if (transportFilter.value === 'pending') {
        filteredData = res.data.filter(b => b.status === 'completed')
      } else if (transportFilter.value === 'delivering') {
        filteredData = res.data.filter(b => b.status === 'in_transit')
      } else if (transportFilter.value === 'delivered') {
        filteredData = res.data.filter(b => 
          b.status === 'arrived' || b.status === 'on_sale' || b.status === 'sold_out'
        )
        // 已送达按时间倒序排列
        filteredData.sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at))
      } else {
        filteredData = allTransportData
      }
      
      console.log('物流商筛选后批次数量:', filteredData.length)
    } else if (roleFilter.value === 'inventory') {
      // 零售商：显示运输中、已到货、销售中、已售罄的批次
      filteredData = res.data.filter(b => 
        b.status === 'in_transit' || b.status === 'on_sale' || b.status === 'sold_out'
      )
      console.log('零售商筛选后批次数量:', filteredData.length)
      
      // 按过期日期排序，临期产品排前面
      filteredData.sort((a, b) => {
        const dateA = dayjs(a.expiry_date)
        const dateB = dayjs(b.expiry_date)
        return dateA.diff(dateB)
      })
    }
    
    batchList.value = filteredData
    
    // 更新统计数据
    stats.producing = res.data.filter(b => b.status === 'producing').length
    stats.inTransit = res.data.filter(b => b.status === 'in_transit').length
    stats.completed = res.data.filter(b => b.status === 'sold_out').length
  } catch (error) {
    console.error('加载失败:', error)
  }
}

const handleCreate = async () => {
  try {
    await createBatch({
      ...form.value,
      producerId: userStore.userId,
      productionDate: form.value.productionDate.toISOString().split('T')[0],
      expiryDate: form.value.expiryDate.toISOString().split('T')[0]
    })
    ElMessage.success('创建成功')
    dialogVisible.value = false
    loadBatches()
  } catch (error) {
    console.error('创建失败:', error)
  }
}

const viewQRCode = (batch) => {
  currentBatch.value = batch
  qrDialogVisible.value = true
}

const changeStatus = (batch) => {
  currentBatch.value = batch
  newStatus.value = batch.status
  statusDialogVisible.value = true
}

const handleStatusChange = async () => {
  if (!newStatus.value) {
    ElMessage.warning('请选择新状态')
    return
  }
  
  try {
    await updateBatchStatus(currentBatch.value.batch_no, newStatus.value)
    ElMessage.success('状态修改成功')
    statusDialogVisible.value = false
    loadBatches()
  } catch (error) {
    console.error('修改失败:', error)
  }
}

// 格式化生产日期为人类可读格式
const formatProductionDate = (date) => {
  if (!date) return '-';
  const d = dayjs(date);
  const now = dayjs();
  
  // 计算分钟差和小时差
  const diffMinutes = now.diff(d, 'minute');
  const diffHours = now.diff(d, 'hour');

  // 1. 如果是 1 小时内，显示分钟
  if (diffMinutes < 60 && diffMinutes >= 0) {
    return `${diffMinutes} 分钟前`;
  }
  
  // 2. 如果是今天且在 24 小时内，显示小时前（增加真实感）
  if (diffHours < 24 && diffHours >= 1) {
    return `${diffHours} 小时前`;
  }

  // 3. 昨天
  if (now.diff(d, 'day') === 1) {
    return '昨天 ' + d.format('HH:mm');
  }

  // 4. 其他时间显示完整格式，取消“X天前”这种模糊说法，增加权威感
  return d.format('YYYY-MM-DD HH:mm');
}

// 格式化批次状态
const formatBatchStatus = (status) => {
  const statusMap = {
    'producing': '生产中',
    'in_transit': '运输中',
    'arrived': '已送达',
    'on_sale': '销售中',
    'sold_out': '已售空',
    'recalled': '已召回',
    'completed': '待接单',
    'quality_failed': '质检未通过'
  }
  return statusMap[status] || status
}

// 获取状态类型
const getStatusType = (status) => {
  const typeMap = {
    'producing': 'warning',
    'in_transit': 'primary',
    'arrived': 'success',
    'on_sale': 'success',
    'sold_out': 'info',
    'recalled': 'danger',
    'completed': '',
    'quality_failed': 'danger'
  }
  return typeMap[status] || ''
}

// 获取二维码URL
const getQRCodeUrl = (batchNo) => {
  const baseUrl = window.location.origin
  return `${baseUrl}/trace-query?batch=${batchNo}`
}

// 批量上链
const batchUploadToChain = async (batch) => {
  try {
    await ElMessageBox.confirm(
      `确定要将批次 ${batch.batch_no} 的所有未上链记录上链吗？`,
      '批量上链确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const loading = ElLoading.service({
      lock: true,
      text: '正在上链，请稍候...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    
    try {
      const res = await axios.post('/api/blockchain/batch-upload-to-chain', {
        batchNo: batch.batch_no
      })
      
      loading.close()
      
      if (res.data.success) {
        const result = res.data.data
        ElMessage.success(`${res.data.message}`)
        
        // 显示详细结果
        if (result.failed > 0) {
          ElMessageBox.alert(
            `成功：${result.success}条\n失败：${result.failed}条`,
            '上链结果',
            { type: 'info' }
          )
        }
      } else {
        ElMessage.error(res.data.message || '批量上链失败')
      }
    } catch (error) {
      loading.close()
      console.error('批量上链失败:', error)
      console.error('错误详情:', error.response?.data)
      const errorMsg = error.response?.data?.message || error.message || '批量上链失败'
      ElMessage.error(errorMsg)
    }
  } catch {
    // 用户取消
  }
}

// 重新生成二维码
const regenerateQRCode = async (batch) => {
  try {
    await ElMessageBox.confirm(
      `确定要重新生成批次 ${batch.batch_no} 的二维码吗？\n\n新二维码将使用当前的IP地址生成，旧二维码将失效。`,
      '重新生成二维码',
      {
        confirmButtonText: '确定生成',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const loading = ElLoading.service({
      lock: true,
      text: '正在生成二维码...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    
    try {
      const res = await axios.post(`/api/batch/${batch.batch_no}/qrcode`)
      loading.close()
      
      if (res.data.success) {
        ElMessage.success('二维码重新生成成功')
        // 显示新的二维码URL
        const newUrl = res.data.data.qrCodeUrl
        ElMessageBox.alert(
          `新的二维码URL：\n${newUrl}`,
          '生成成功',
          {
            confirmButtonText: '确定',
            type: 'success'
          }
        )
        loadBatches()
      } else {
        ElMessage.error(res.data.message || '二维码生成失败')
      }
    } catch (error) {
      loading.close()
      console.error('二维码生成失败:', error)
      ElMessage.error(error.response?.data?.message || '二维码生成失败')
    }
  } catch {
    // 用户取消
  }
}

// 销毁批次
const destroyBatch = async (batch) => {
  try {
    await ElMessageBox.confirm(
      `确定要销毁批次 ${batch.batch_no} 吗？\n产品名称：${batch.product_name}\n数量：${batch.quantity}\n\n销毁后批次将标记为已销毁状态，此操作不可撤销！`,
      '销毁批次确认',
      {
        confirmButtonText: '确认销毁',
        cancelButtonText: '取消',
        type: 'error',
        distinguishCancelAndClose: true
      }
    )
    
    const loading = ElLoading.service({
      lock: true,
      text: '正在销毁批次...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    
    try {
      await updateBatchStatus(batch.batch_no, 'destroyed')
      loading.close()
      ElMessage.success('批次已销毁')
      loadBatches()
    } catch (error) {
      loading.close()
      console.error('销毁批次失败:', error)
      ElMessage.error(error.response?.data?.message || '销毁批次失败')
    }
  } catch {
    // 用户取消
  }
}

onMounted(() => {
  loadBatches()
})
</script>

<style scoped>
.batch-page {
  padding: 20px;
  background: #F8FAFC;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 筛选标签 */
.filter-tabs {
  margin-bottom: 20px;
  padding: 12px 16px;
  background: #F8FAFC;
  border-radius: 8px;
}

.filter-tabs :deep(.el-radio-button__inner) {
  padding: 8px 16px;
}

.filter-tabs :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background-color: #D97706;
  border-color: #D97706;
}

/* 统计卡片行 */
.stats-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  transition: all 0.3s;
}

.stat-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.stat-icon {
  font-size: 40px;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #F8FAFC;
  border-radius: 8px;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #1F2937;
  line-height: 1;
  margin-bottom: 6px;
}

.stat-label {
  font-size: 13px;
  color: #6B7280;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 80px 20px;
}

.empty-icon {
  font-size: 80px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 12px;
}

.empty-desc {
  font-size: 14px;
  color: #6B7280;
  line-height: 1.6;
  max-width: 400px;
  margin: 0 auto;
}

/* 响应式 */
@media (max-width: 768px) {
  .stats-row {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
