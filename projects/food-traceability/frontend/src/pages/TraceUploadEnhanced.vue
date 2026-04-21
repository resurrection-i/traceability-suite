<template>
  <div class="trace-upload-enhanced">
    <!-- 页面标题 -->
    <el-page-header @back="$router.back()" style="margin-bottom: 20px">
      <template #content>
        <span class="page-title">📦 生产数据录入</span>
      </template>
      <template #extra>
        <el-tag :type="sensorStatus === 'online' ? 'success' : 'warning'" effect="dark">
          <span class="sensor-dot" :class="{ 'breathing': sensorStatus === 'online' }"></span>
          {{ sensorStatus === 'online' ? '传感器在线' : '传感器离线' }}
        </el-tag>
      </template>
    </el-page-header>

    <el-row :gutter="20">
      <!-- 左侧：数据录入表单 -->
      <el-col :xs="24" :lg="16">
        <el-card shadow="hover" class="form-card">
          <template #header>
            <div class="card-header">
              <span>生产信息</span>
              <el-steps :active="currentStep" simple style="margin-left: 50px">
                <el-step title="基础信息" />
                <el-step title="生产参数" />
                <el-step title="环境数据" />
              </el-steps>
            </div>
          </template>

          <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
            <!-- 步骤1: 基础信息 -->
            <div v-show="currentStep === 0" class="step-content">
              <el-form-item label="批次号" prop="batchNo">
                <el-select 
                  v-model="form.batchNo" 
                  placeholder="选择批次"
                  @change="handleBatchChange"
                  style="width: 100%"
                  filterable
                >
                  <el-option
                    v-for="batch in batches"
                    :key="batch.batch_no"
                    :label="`${batch.batch_no} - ${batch.product_name}`"
                    :value="batch.batch_no"
                  >
                    <span>{{ batch.batch_no }}</span>
                    <span style="float: right; color: var(--el-text-color-secondary); font-size: 13px">
                      {{ batch.product_name }}
                    </span>
                  </el-option>
                </el-select>
              </el-form-item>

              <el-form-item label="生产阶段" prop="stage">
                <el-radio-group v-model="form.stage" @change="handleStageChange">
                  <el-radio-button label="production">🏭 生产</el-radio-button>
                  <el-radio-button label="logistics">🚚 物流</el-radio-button>
                  <el-radio-button label="retail">🏪 零售</el-radio-button>
                </el-radio-group>
              </el-form-item>

              <el-form-item label="产品类型">
                <el-input v-model="selectedBatch.product_type" disabled>
                  <template #prefix>
                    {{ getProductIcon(selectedBatch.product_type) }}
                  </template>
                </el-input>
              </el-form-item>
            </div>

            <!-- 步骤2: 生产参数 -->
            <div v-show="currentStep === 1" class="step-content">
              <el-alert
                v-if="form.stage === 'production'"
                title="💡 智能提示"
                type="info"
                :closable="false"
                style="margin-bottom: 20px"
              >
                系统将实时监控您的生产参数，超出安全范围会立即预警
              </el-alert>

              <!-- 面包类参数 -->
              <template v-if="selectedBatch.product_type === 'BREAD'">
                <el-form-item label="面粉批次">
                  <el-input v-model="form.dataContent.flour_batch" placeholder="例：FL20260122001" />
                </el-form-item>
                
                <el-form-item label="发酵温度(℃)" :class="{ 'warning-field': tempWarning.fermentation }">
                  <el-input-number 
                    v-model="form.dataContent.fermentation_temp" 
                    :min="30" 
                    :max="40"
                    @change="checkTemperature('fermentation', $event)"
                    style="width: 100%"
                  >
                    <template #suffix>
                      <span class="temp-hint">建议35-38℃</span>
                    </template>
                  </el-input-number>
                  <div v-if="tempWarning.fermentation" class="warning-bubble">
                    ⚠️ {{ tempWarning.fermentation }}
                  </div>
                </el-form-item>

                <el-form-item label="发酵时间(分钟)">
                  <el-input-number v-model="form.dataContent.fermentation_time" :min="30" :max="240" style="width: 100%" />
                </el-form-item>

                <el-form-item label="烘焙温度(℃)" :class="{ 'warning-field': tempWarning.baking }">
                  <el-input-number 
                    v-model="form.dataContent.baking_temp" 
                    :min="150" 
                    :max="250"
                    @change="checkTemperature('baking', $event)"
                    style="width: 100%"
                  >
                    <template #suffix>
                      <span class="temp-hint">建议180-220℃</span>
                    </template>
                  </el-input-number>
                  <div v-if="tempWarning.baking" class="warning-bubble">
                    ⚠️ {{ tempWarning.baking }}
                  </div>
                </el-form-item>

                <el-form-item label="烘焙时间(分钟)">
                  <el-input-number v-model="form.dataContent.baking_time" :min="10" :max="60" style="width: 100%" />
                </el-form-item>
              </template>

              <!-- 其他产品类型的参数... -->
            </div>

            <!-- 步骤3: 环境数据（自动采集） -->
            <div v-show="currentStep === 2" class="step-content">
              <el-alert
                title="🌡️ 自动环境监控"
                type="success"
                :closable="false"
                style="margin-bottom: 20px"
              >
                <template #default>
                  <p>温湿度数据由智能传感器自动采集，无需手动输入</p>
                  <p style="margin-top: 8px; font-size: 13px; color: var(--el-color-success-dark);">
                    {{ sensorStatus === 'online' ? '✓ 传感器运行正常，数据已实时同步' : '⚠ 传感器离线，请手动输入' }}
                  </p>
                </template>
              </el-alert>

              <el-form-item label="地理位置">
                <el-input v-model="form.location" placeholder="例：北京市朝阳区生产车间A" />
              </el-form-item>

              <el-form-item label="环境温度(℃)">
                <el-input 
                  v-model="form.temperature" 
                  :disabled="sensorStatus === 'online'"
                  :class="{ 'auto-filling': autoFilling }"
                >
                  <template #prefix>
                    <el-icon v-if="autoFilling" class="is-loading"><Loading /></el-icon>
                    <el-icon v-else-if="sensorStatus === 'online'"><Lock /></el-icon>
                  </template>
                  <template #suffix>
                    <span v-if="sensorStatus === 'online'" class="auto-tag">自动采集</span>
                  </template>
                </el-input>
              </el-form-item>

              <el-form-item label="环境湿度(%)">
                <el-input 
                  v-model="form.humidity" 
                  :disabled="sensorStatus === 'online'"
                  :class="{ 'auto-filling': autoFilling }"
                >
                  <template #prefix>
                    <el-icon v-if="autoFilling" class="is-loading"><Loading /></el-icon>
                    <el-icon v-else-if="sensorStatus === 'online'"><Lock /></el-icon>
                  </template>
                  <template #suffix>
                    <span v-if="sensorStatus === 'online'" class="auto-tag">自动采集</span>
                  </template>
                </el-input>
              </el-form-item>
            </div>

            <!-- 表单操作按钮 -->
            <el-form-item style="margin-top: 30px">
              <el-button v-if="currentStep > 0" @click="currentStep--">上一步</el-button>
              <el-button v-if="currentStep < 2" type="primary" @click="nextStep">下一步</el-button>
              <el-button v-if="currentStep === 2" type="success" @click="submitForm" :loading="uploading">
                <el-icon><Upload /></el-icon>
                提交数据
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <!-- 右侧：实时监控面板 -->
      <el-col :xs="24" :lg="8">
        <!-- 实时环境监控 -->
        <el-card shadow="hover" class="monitor-card" :class="{ 'breathing-border': sensorStatus === 'online' }">
          <template #header>
            <div class="card-header">
              <span>🌡️ 实时环境</span>
              <el-tag size="small" type="success">实时更新</el-tag>
            </div>
          </template>

          <div class="monitor-content">
            <div class="monitor-item">
              <div class="monitor-label">车间温度</div>
              <div class="monitor-value" :class="getTempClass(environmentData.temperature)">
                {{ environmentData.temperature || '--' }}°C
              </div>
              <div class="monitor-status">
                <el-progress 
                  :percentage="getPercentage(environmentData.temperature, 0, 50)" 
                  :color="getProgressColor(environmentData.temperature, 20, 30)"
                  :show-text="false"
                />
              </div>
            </div>

            <el-divider />

            <div class="monitor-item">
              <div class="monitor-label">车间湿度</div>
              <div class="monitor-value" :class="getHumidityClass(environmentData.humidity)">
                {{ environmentData.humidity || '--' }}%
              </div>
              <div class="monitor-status">
                <el-progress 
                  :percentage="environmentData.humidity || 0" 
                  :color="getProgressColor(environmentData.humidity, 50, 80)"
                  :show-text="false"
                />
              </div>
            </div>

            <el-divider />

            <div class="monitor-item">
              <div class="monitor-label">环境状态</div>
              <div class="monitor-badge">
                <el-tag :type="getEnvironmentType()" size="large" effect="dark">
                  {{ getEnvironmentStatus() }}
                </el-tag>
              </div>
            </div>
          </div>
        </el-card>

        <!-- HACCP实时预警 -->
        <el-card shadow="hover" class="alert-card" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <span>🛡️ 安全预警</span>
              <el-badge :value="alerts.length" :hidden="alerts.length === 0" type="danger">
                <el-icon><Warning /></el-icon>
              </el-badge>
            </div>
          </template>

          <div v-if="alerts.length === 0" class="no-alerts">
            <el-empty description="暂无预警" :image-size="60">
              <template #image>
                <el-icon :size="60" color="var(--el-color-success)"><CircleCheck /></el-icon>
              </template>
            </el-empty>
          </div>

          <div v-else class="alerts-list">
            <el-alert
              v-for="(alert, index) in alerts"
              :key="index"
              :title="alert.message"
              :type="alert.level"
              :closable="false"
              style="margin-bottom: 10px"
            >
              <template #default>
                <p style="font-size: 12px; margin-top: 5px;">{{ alert.suggestion }}</p>
              </template>
            </el-alert>
          </div>
        </el-card>

        <!-- 营养信息预览 -->
        <el-card shadow="hover" class="nutrition-card" style="margin-top: 20px" v-if="nutritionPreview">
          <template #header>
            <div class="card-header">
              <span>🍎 营养预测</span>
              <el-tag :type="getNutritionGradeType()" size="small">{{ nutritionPreview.healthGrade }}</el-tag>
            </div>
          </template>

          <div class="nutrition-preview">
            <div class="nutrition-item">
              <span class="label">热量</span>
              <span class="value">{{ nutritionPreview.calories }} kcal</span>
            </div>
            <div class="nutrition-item">
              <span class="label">蛋白质</span>
              <span class="value">{{ nutritionPreview.protein }} g</span>
            </div>
            <div class="nutrition-item">
              <span class="label">碳水</span>
              <span class="value">{{ nutritionPreview.carbs }} g</span>
            </div>
            <div class="nutrition-item">
              <span class="label">脂肪</span>
              <span class="value">{{ nutritionPreview.fat }} g</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import axios from 'axios'

const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const currentStep = ref(0)
const uploading = ref(false)
const autoFilling = ref(false)
const sensorStatus = ref('online') // online/offline
const batches = ref([])
const selectedBatch = ref({})
const alerts = ref([])
const nutritionPreview = ref(null)

const form = reactive({
  batchNo: '',
  stage: 'production',
  uploaderId: userStore.userInfo?.user_id,
  location: '北京市朝阳区生产车间A',
  temperature: null,
  humidity: null,
  dataContent: {}
})

const environmentData = reactive({
  temperature: null,
  humidity: null,
  status: 'unknown'
})

const tempWarning = reactive({
  fermentation: '',
  baking: '',
  center: ''
})

const rules = {
  batchNo: [{ required: true, message: '请选择批次', trigger: 'change' }],
  stage: [{ required: true, message: '请选择阶段', trigger: 'change' }]
}

// 监控定时器
let monitorTimer = null
let environmentTimer = null

// 加载批次列表
const loadBatches = async () => {
  try {
    const params = userStore.role === 'producer' 
      ? { producerId: userStore.userInfo.user_id }
      : {}
    
    const res = await axios.get('/api/batch/list', { params })
    if (res.data.success) {
      batches.value = res.data.data
    }
  } catch (error) {
    console.error('加载批次列表失败:', error)
  }
}

// 批次变更
const handleBatchChange = (batchNo) => {
  const batch = batches.value.find(b => b.batch_no === batchNo)
  if (batch) {
    selectedBatch.value = batch
    loadNutritionPreview(batch.product_type)
  }
}

// 阶段变更
const handleStageChange = () => {
  // 根据不同阶段调整表单
}

// 获取产品图标
const getProductIcon = (type) => {
  const icons = {
    BREAD: '🍞',
    CAKE: '🎂',
    COOKIE: '🍪',
    PASTRY: '🥐'
  }
  return icons[type] || '🍞'
}

// 下一步
const nextStep = async () => {
  if (currentStep.value === 0 && !form.batchNo) {
    ElMessage.warning('请选择批次')
    return
  }
  currentStep.value++
  
  // 进入环境数据步骤时，自动采集数据
  if (currentStep.value === 2 && sensorStatus.value === 'online') {
    fetchEnvironmentData()
  }
}

// 温度检查（HACCP实时预警）
const checkTemperature = (type, value) => {
  const rules = {
    fermentation: { min: 35, max: 38, ideal: '35-38℃' },
    baking: { min: 180, max: 220, ideal: '180-220℃' },
    center: { min: 75, max: 100, ideal: '≥75℃' }
  }

  const rule = rules[type]
  if (!rule) return

  if (value < rule.min) {
    tempWarning[type] = `温度偏低，建议${rule.ideal}，当前可能影响产品质量`
    addAlert({
      level: 'warning',
      message: `${type === 'fermentation' ? '发酵' : type === 'baking' ? '烘焙' : '中心'}温度偏低`,
      suggestion: `当前${value}℃，建议调整到${rule.ideal}范围内`
    })
  } else if (value > rule.max) {
    tempWarning[type] = `温度偏高，建议${rule.ideal}，可能影响面团活性`
    addAlert({
      level: 'error',
      message: `${type === 'fermentation' ? '发酵' : type === 'baking' ? '烘焙' : '中心'}温度过高`,
      suggestion: `当前${value}℃，请立即降温到${rule.ideal}范围内`
    })
  } else {
    tempWarning[type] = ''
    removeAlert(type)
  }
}

// 添加预警
const addAlert = (alert) => {
  const exists = alerts.value.find(a => a.message === alert.message)
  if (!exists) {
    alerts.value.push({
      ...alert,
      timestamp: new Date()
    })
  }
}

// 移除预警
const removeAlert = (type) => {
  alerts.value = alerts.value.filter(a => !a.message.includes(type))
}

// 获取环境数据
const fetchEnvironmentData = async () => {
  autoFilling.value = true
  try {
    const res = await axios.get('/api/monitoring/environment')
    if (res.data.success) {
      const data = res.data.data
      environmentData.temperature = data.indoor?.temperature || 25
      environmentData.humidity = data.indoor?.humidity || 60
      environmentData.status = data.indoor?.status || 'good'

      // 自动填充到表单
      form.temperature = environmentData.temperature
      form.humidity = environmentData.humidity

      // 检查环境是否异常
      checkEnvironment()
    }
  } catch (error) {
    console.error('获取环境数据失败:', error)
    sensorStatus.value = 'offline'
  } finally {
    setTimeout(() => {
      autoFilling.value = false
    }, 1000)
  }
}

// 检查环境
const checkEnvironment = () => {
  if (environmentData.temperature > 30) {
    addAlert({
      level: 'warning',
      message: '车间温度偏高',
      suggestion: `当前${environmentData.temperature}℃，建议开启空调降温`
    })
  }
  if (environmentData.humidity > 80) {
    addAlert({
      level: 'warning',
      message: '车间湿度偏高',
      suggestion: `当前${environmentData.humidity}%，建议开启除湿设备`
    })
  }
}

// 加载营养预览
const loadNutritionPreview = async (productType) => {
  try {
    const res = await axios.get(`/api/monitoring/nutrition/standard/${productType}`)
    if (res.data.success) {
      nutritionPreview.value = res.data.data
    }
  } catch (error) {
    console.error('加载营养信息失败:', error)
  }
}

// 提交表单
const submitForm = async () => {
  uploading.value = true
  try {
    const res = await axios.post('/api/trace/upload', form)
    if (res.data.success) {
      ElMessage.success('数据上传成功')
      router.push('/batch')
    } else {
      ElMessage.error(res.data.message || '上传失败')
    }
  } catch (error) {
    console.error('上传失败:', error)
    ElMessage.error('上传失败，请重试')
  } finally {
    uploading.value = false
  }
}

// 辅助函数
const getTempClass = (temp) => {
  if (!temp) return ''
  if (temp < 20) return 'temp-low'
  if (temp > 30) return 'temp-high'
  return 'temp-normal'
}

const getHumidityClass = (humidity) => {
  if (!humidity) return ''
  if (humidity < 50) return 'humidity-low'
  if (humidity > 80) return 'humidity-high'
  return 'humidity-normal'
}

const getPercentage = (value, min, max) => {
  if (!value) return 0
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

const getProgressColor = (value, idealMin, idealMax) => {
  if (!value) return '#909399'
  if (value >= idealMin && value <= idealMax) return '#67C23A'
  return '#E6A23C'
}

const getEnvironmentType = () => {
  if (environmentData.status === 'excellent') return 'success'
  if (environmentData.status === 'good') return 'success'
  if (environmentData.status === 'warning') return 'warning'
  return 'danger'
}

const getEnvironmentStatus = () => {
  const statusMap = {
    excellent: '✅ 优秀',
    good: '👍 良好',
    warning: '⚠️ 注意',
    danger: '❌ 危险'
  }
  return statusMap[environmentData.status] || '未知'
}

const getNutritionGradeType = () => {
  if (!nutritionPreview.value) return 'info'
  const grade = nutritionPreview.value.healthGrade
  if (grade === 'A') return 'success'
  if (grade === 'B') return 'success'
  if (grade === 'C') return 'warning'
  return 'danger'
}

// 监听产品类型变化，自动更新营养预览
watch(() => selectedBatch.value.product_type, (newType) => {
  if (newType) {
    loadNutritionPreview(newType)
  }
})

onMounted(() => {
  loadBatches()
  
  // 启动实时环境监控
  environmentTimer = setInterval(() => {
    if (sensorStatus.value === 'online') {
      fetchEnvironmentData()
    }
  }, 30000) // 每30秒更新一次
  
  // 初始获取环境数据
  fetchEnvironmentData()
})

onUnmounted(() => {
  if (monitorTimer) clearInterval(monitorTimer)
  if (environmentTimer) clearInterval(environmentTimer)
})
</script>

<style scoped>
.trace-upload-enhanced {
  padding: 20px;
}

.page-title {
  font-size: 20px;
  font-weight: bold;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

.step-content {
  min-height: 300px;
}

/* 传感器状态指示灯 */
.sensor-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--el-color-success);
  margin-right: 5px;
}

.sensor-dot.breathing {
  animation: breathing 2s ease-in-out infinite;
}

@keyframes breathing {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

/* 温度预警样式 */
.warning-field :deep(.el-input-number) {
  border: 2px solid var(--el-color-danger);
  border-radius: 4px;
  animation: shake 0.5s;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

.warning-bubble {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  padding: 8px 12px;
  border-radius: 4px;
  margin-top: 8px;
  font-size: 13px;
  animation: fadeIn 0.3s;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.temp-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 自动填充样式 */
.auto-filling :deep(.el-input__inner) {
  background: linear-gradient(90deg, #f0f9ff 0%, #e0f2fe 50%, #f0f9ff 100%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% { background-position: -100% 0; }
  100% { background-position: 100% 0; }
}

.auto-tag {
  font-size: 11px;
  color: var(--el-color-success);
  background: var(--el-color-success-light-9);
  padding: 2px 6px;
  border-radius: 3px;
}

/* 监控面板 */
.monitor-card {
  position: sticky;
  top: 20px;
}

.breathing-border {
  border: 2px solid var(--el-color-success);
  animation: borderBreathing 2s ease-in-out infinite;
}

@keyframes borderBreathing {
  0%, 100% { box-shadow: 0 0 5px var(--el-color-success); }
  50% { box-shadow: 0 0 20px var(--el-color-success); }
}

.monitor-content {
  padding: 10px 0;
}

.monitor-item {
  margin: 15px 0;
}

.monitor-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}

.monitor-value {
  font-size: 32px;
  font-weight: bold;
  margin-bottom: 8px;
}

.temp-normal { color: var(--el-color-success); }
.temp-low { color: var(--el-color-info); }
.temp-high { color: var(--el-color-danger); }
.humidity-normal { color: var(--el-color-success); }
.humidity-low { color: var(--el-color-warning); }
.humidity-high { color: var(--el-color-info); }

.monitor-badge {
  text-align: center;
  margin-top: 10px;
}

/* 预警列表 */
.no-alerts {
  padding: 20px;
  text-align: center;
}

.alerts-list {
  max-height: 300px;
  overflow-y: auto;
}

/* 营养预览 */
.nutrition-preview {
  padding: 10px 0;
}

.nutrition-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.nutrition-item:last-child {
  border-bottom: none;
}

.nutrition-item .label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.nutrition-item .value {
  font-weight: bold;
  color: var(--el-text-color-primary);
}
</style>
