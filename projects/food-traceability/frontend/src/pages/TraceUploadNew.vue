<template>
  <div class="trace-upload">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>📤 数据上传</span>
          <el-tag type="info">当前角色：{{ getRoleName() }}</el-tag>
        </div>
      </template>

      <el-form :model="form" label-width="160px" :rules="rules" ref="formRef">
        <el-form-item label="批次号" prop="batchNo">
          <el-autocomplete
            v-model="form.batchNo"
            :fetch-suggestions="queryBatchList"
            placeholder="请输入或选择批次号"
            style="width: 100%"
            clearable
            @select="handleBatchSelect"
          >
            <template #default="{ item }">
              <div class="batch-item">
                <span class="batch-no">{{ item.value }}</span>
                <span class="batch-product">{{ item.product_name }}</span>
              </div>
            </template>
          </el-autocomplete>
        </el-form-item>

        <el-form-item label="上传阶段" prop="stage">
          <el-radio-group v-model="form.stage">
            <el-radio v-if="canUpload('production')" value="production">🏭 生产</el-radio>
            <el-radio v-if="canUpload('logistics')" value="logistics">🚚 物流</el-radio>
            <el-radio v-if="canUpload('retail')" value="retail">🏪 零售</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 生产阶段 -->
        <template v-if="form.stage === 'production'">
          <!-- 烘焙产品类型选择 -->
          <el-form-item label="烘焙产品类型" prop="foodType">
            <el-select v-model="form.foodType" placeholder="请选择烘焙产品类型" @change="handleFoodTypeChange">
              <el-option label="🍞 面包类（全麦面包、白面包、法棍等）" value="bakery" />
              <el-option label="🎂 蛋糕类（生日蛋糕、慕斯蛋糕等）" value="cake" />
              <el-option label="🍪 饼干类（曲奇、苏打饼干等）" value="cookie" />
              <el-option label="🥐 糕点类（泡芙、蛋挞、丹麦酥等）" value="pastry" />
            </el-select>
          </el-form-item>

          <!-- 动态生产参数 -->
          <el-divider content-position="left">
            <el-tag type="primary">生产参数</el-tag>
          </el-divider>

          <!-- 面包类 -->
          <template v-if="form.foodType === 'bakery'">
            <el-form-item label="面粉批次">
              <el-input v-model="form.dataContent.flour_batch" placeholder="例：FL20251029001" />
            </el-form-item>
            <el-form-item label="发酵温度(℃)">
              <el-input-number v-model="form.dataContent.fermentation_temp" :min="30" :max="40" placeholder="建议35-38℃" />
            </el-form-item>
            <el-form-item label="发酵时间(分钟)">
              <el-input-number v-model="form.dataContent.fermentation_time" :min="30" :max="240" />
            </el-form-item>
            <el-form-item label="烘焙温度(℃)">
              <el-input-number v-model="form.dataContent.baking_temp" :min="150" :max="250" placeholder="建议180-220℃" />
            </el-form-item>
            <el-form-item label="烘焙时间(分钟)">
              <el-input-number v-model="form.dataContent.baking_time" :min="10" :max="60" />
            </el-form-item>
            <el-form-item label="酵母批次">
              <el-input v-model="form.dataContent.yeast_batch" placeholder="例：YE20251029001" />
            </el-form-item>
          </template>

          <!-- 蛋糕类 -->
          <template v-if="form.foodType === 'cake'">
            <el-form-item label="鸡蛋批次">
              <el-input v-model="form.dataContent.egg_batch" placeholder="例：EG20251029001" />
            </el-form-item>
            <el-form-item label="面粉批次">
              <el-input v-model="form.dataContent.flour_batch" placeholder="例：FL20251029001" />
            </el-form-item>
            <el-form-item label="搅拌温度(℃)">
              <el-input-number v-model="form.dataContent.mixing_temp" :min="15" :max="28" placeholder="建议18-25℃" />
            </el-form-item>
            <el-form-item label="烘焙温度(℃)">
              <el-input-number v-model="form.dataContent.baking_temp" :min="140" :max="200" placeholder="建议150-180℃" />
            </el-form-item>
            <el-form-item label="烘焙时间(分钟)">
              <el-input-number v-model="form.dataContent.baking_time" :min="20" :max="90" />
            </el-form-item>
            <el-form-item label="中心温度(℃)">
              <el-input-number v-model="form.dataContent.center_temp" :min="70" :max="90" placeholder="需≥75℃" />
            </el-form-item>
          </template>

          <!-- 饼干类 -->
          <template v-if="form.foodType === 'cookie'">
            <el-form-item label="面粉批次">
              <el-input v-model="form.dataContent.flour_batch" placeholder="例：FL20251029001" />
            </el-form-item>
            <el-form-item label="黄油批次">
              <el-input v-model="form.dataContent.butter_batch" placeholder="例：BT20251029001" />
            </el-form-item>
            <el-form-item label="烘焙温度(℃)">
              <el-input-number v-model="form.dataContent.baking_temp" :min="150" :max="200" placeholder="建议160-190℃" />
            </el-form-item>
            <el-form-item label="烘焙时间(分钟)">
              <el-input-number v-model="form.dataContent.baking_time" :min="10" :max="30" />
            </el-form-item>
            <el-form-item label="水分含量(%)">
              <el-input-number v-model="form.dataContent.moisture" :min="0" :max="10" :precision="1" placeholder="需≤5%" />
            </el-form-item>
          </template>

          <!-- 糕点类 -->
          <template v-if="form.foodType === 'pastry'">
            <el-form-item label="面粉批次">
              <el-input v-model="form.dataContent.flour_batch" placeholder="例：FL20251029001" />
            </el-form-item>
            <el-form-item label="黄油批次">
              <el-input v-model="form.dataContent.butter_batch" placeholder="例：BT20251029001" />
            </el-form-item>
            <el-form-item label="烘焙温度(℃)">
              <el-input-number v-model="form.dataContent.baking_temp" :min="160" :max="220" placeholder="建议180-200℃" />
            </el-form-item>
            <el-form-item label="烘焙时间(分钟)">
              <el-input-number v-model="form.dataContent.baking_time" :min="15" :max="45" />
            </el-form-item>
            <el-form-item label="馅料批次">
              <el-input v-model="form.dataContent.filling_batch" placeholder="例：FI20251029001" />
            </el-form-item>
          </template>

          <!-- 通用质检参数 -->
          <el-divider content-position="left">
            <el-tag type="success">质检参数</el-tag>
          </el-divider>
          
          <el-form-item label="质检结果">
            <el-select v-model="form.dataContent.quality_check">
              <el-option label="✅ 合格" value="合格" />
              <el-option label="⚠️ 不合格" value="不合格" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="微生物检测">
            <el-select v-model="form.dataContent.microbial_test">
              <el-option label="✅ 合格" value="合格" />
              <el-option label="⚠️ 不合格" value="不合格" />
            </el-select>
          </el-form-item>
        </template>

        <!-- 物流阶段 -->
        <template v-if="form.stage === 'logistics'">
          <el-divider content-position="left">
            <el-tag type="warning">物流信息</el-tag>
          </el-divider>
          
          <el-form-item label="运输公司">
            <el-input v-model="form.dataContent.transport_company" placeholder="例：顺丰速运" />
          </el-form-item>
          <el-form-item label="车辆编号">
            <el-input v-model="form.dataContent.vehicle_no" placeholder="例：京A12345" />
          </el-form-item>
          <el-form-item label="司机姓名">
            <el-input v-model="form.dataContent.driver_name" placeholder="例：张三" />
          </el-form-item>
          <el-form-item label="司机电话">
            <el-input v-model="form.dataContent.driver_phone" placeholder="例：13800138000" />
          </el-form-item>
          <el-form-item label="出发地">
            <el-input v-model="form.dataContent.departure" placeholder="例：北京市朝阳区" />
          </el-form-item>
          <el-form-item label="目的地">
            <el-input v-model="form.dataContent.destination" placeholder="例：上海市浦东区" />
          </el-form-item>
          <el-form-item label="预计到达时间">
            <el-date-picker 
              v-model="form.dataContent.estimated_arrival" 
              type="datetime"
              placeholder="选择日期时间"
            />
          </el-form-item>
          <el-form-item label="运输方式">
            <el-select v-model="form.dataContent.transport_method">
              <el-option label="🚚 冷链运输" value="cold_chain" />
              <el-option label="🚛 常温运输" value="normal" />
              <el-option label="✈️ 航空运输" value="air" />
            </el-select>
          </el-form-item>
        </template>

        <!-- 零售阶段 -->
        <template v-if="form.stage === 'retail'">
          <el-divider content-position="left">
            <el-tag type="success">零售信息</el-tag>
          </el-divider>
          
          <el-form-item label="门店名称">
            <el-input v-model="form.dataContent.store_name" placeholder="例：华联超市朝阳店" />
          </el-form-item>
          <el-form-item label="门店地址">
            <el-input v-model="form.dataContent.store_address" placeholder="例：北京市朝阳区" />
          </el-form-item>
          <el-form-item label="货架位置">
            <el-input v-model="form.dataContent.shelf_location" placeholder="例：A区3号货架" />
          </el-form-item>
          <el-form-item label="销售价格(元)">
            <el-input-number v-model="form.dataContent.price" :precision="2" :min="0" />
          </el-form-item>
          <el-form-item label="促销价格(元)">
            <el-input-number v-model="form.dataContent.promo_price" :precision="2" :min="0" />
          </el-form-item>
          <el-form-item label="库存数量">
            <el-input-number v-model="form.dataContent.stock" :min="0" />
          </el-form-item>
          <el-form-item label="上架日期">
            <el-date-picker 
              v-model="form.dataContent.shelf_date" 
              type="date"
              placeholder="选择日期"
            />
          </el-form-item>
        </template>

        <!-- 通用环境参数 -->
        <el-divider content-position="left">
          <el-tag type="info">环境参数（智能温控）</el-tag>
        </el-divider>

        <el-alert
          title="💡 智能温控提示"
          type="success"
          :closable="false"
          style="margin-bottom: 15px"
        >
          温度和湿度可以留空，系统将自动获取当前环境数据并进行安全检查
        </el-alert>

        <el-form-item label="地理位置">
          <el-input v-model="form.location" placeholder="例：北京市朝阳区生产车间A" />
        </el-form-item>

        <el-form-item label="温度(℃)">
          <el-input-number v-model="form.temperature" :precision="1" placeholder="留空自动获取" />
        </el-form-item>

        <el-form-item label="湿度(%)">
          <el-input-number v-model="form.humidity" :precision="1" :min="0" :max="100" placeholder="留空自动获取" />
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="form.remarks" type="textarea" :rows="3" placeholder="请输入备注信息" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleUpload" :loading="uploading">
            <el-icon><Upload /></el-icon>
            上传数据
          </el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { uploadTrace, getBatchList } from '@/api'
import { ElMessage } from 'element-plus'
import { Upload } from '@element-plus/icons-vue'

const userStore = useUserStore()
const formRef = ref(null)
const uploading = ref(false)
const batchList = ref([])

const form = ref({
  batchNo: '',
  stage: 'production',
  foodType: 'bakery',
  dataContent: {},
  location: '',
  temperature: 25,
  humidity: 60,
  remarks: ''
})

const rules = {
  batchNo: [{ required: true, message: '请输入批次号', trigger: 'blur' }],
  stage: [{ required: true, message: '请选择上传阶段', trigger: 'change' }],
  foodType: [{ required: true, message: '请选择食品类型', trigger: 'change' }]
}

const canUpload = (stage) => {
  const roleStageMap = {
    producer: ['production'],
    logistics: ['logistics'],
    retailer: ['retail']
  }
  return roleStageMap[userStore.userRole]?.includes(stage)
}

const getRoleName = () => {
  const roleNames = {
    producer: '生产商',
    logistics: '物流商',
    retailer: '零售商'
  }
  return roleNames[userStore.userRole] || '未知'
}

const handleFoodTypeChange = () => {
  // 清空之前的数据内容
  form.value.dataContent = {}
}

// 加载批次列表
const loadBatchList = async () => {
  try {
    const params = {}
    // 如果是生产商，只加载自己的批次
    if (userStore.userRole === 'producer') {
      params.producerId = userStore.userId
    }
    const res = await getBatchList(params)
    batchList.value = res.data || []
  } catch (error) {
    console.error('加载批次列表失败:', error)
  }
}

// 批次号自动补全查询
const queryBatchList = (queryString, cb) => {
  const results = queryString
    ? batchList.value
        .filter(batch => batch.batch_no.toLowerCase().includes(queryString.toLowerCase()))
        .map(batch => ({
          value: batch.batch_no,
          product_name: batch.product_name,
          ...batch
        }))
    : batchList.value.map(batch => ({
        value: batch.batch_no,
        product_name: batch.product_name,
        ...batch
      }))
  cb(results)
}

// 选择批次
const handleBatchSelect = (item) => {
  form.value.batchNo = item.value
}

// 页面加载时获取批次列表
onMounted(() => {
  loadBatchList()
})

const handleUpload = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    uploading.value = true
    try {
      // 准备上传数据，移除 foodType（仅用于前端显示控制）
      const { foodType, ...uploadData } = form.value
      
      await uploadTrace({
        ...uploadData,
        uploaderId: userStore.userId
      })
      ElMessage.success('上传成功，数据已上链！')
      handleReset()
    } catch (error) {
      console.error('上传失败:', error)
      ElMessage.error(error.response?.data?.message || '上传失败，请重试')
    } finally {
      uploading.value = false
    }
  })
}

const handleReset = () => {
  form.value.dataContent = {}
  form.value.remarks = ''
  formRef.value?.resetFields()
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

:deep(.el-divider__text) {
  font-weight: bold;
}

/* 确保表单项标签完整显示 */
:deep(.el-form-item__label) {
  white-space: nowrap;
  overflow: visible;
}

/* 移动端适配 */
@media (max-width: 768px) {
  :deep(.el-form) {
    --el-form-label-width: 140px;
  }
  
  :deep(.el-form-item__label) {
    font-size: 13px;
  }
}

/* 批次选择样式 */
.batch-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.batch-no {
  font-weight: bold;
  color: #409eff;
}

.batch-product {
  font-size: 12px;
  color: #909399;
  margin-left: 12px;
}
</style>
