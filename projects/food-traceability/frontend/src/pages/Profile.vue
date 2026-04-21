<template>
  <div class="profile-page">
    <el-row :gutter="20">
      <!-- 左侧：个人信息卡片 -->
      <el-col :xs="24" :sm="24" :md="8">
        <el-card shadow="hover" class="profile-card">
          <template #header>
            <div class="card-header">
              <el-icon><User /></el-icon>
              <span>个人信息</span>
            </div>
          </template>
          
          <div class="profile-info">
            <el-avatar :size="100" :icon="UserFilled" class="avatar" />
            
            <h2 class="name">{{ userInfo?.real_name || '未设置' }}</h2>
            <el-tag :type="getRoleType(userInfo?.role)" size="large">
              {{ formatRole(userInfo?.role) }}
            </el-tag>
            
            <el-divider />
            
            <div class="info-item">
              <span class="label">用户名：</span>
              <span class="value">{{ userInfo?.username }}</span>
            </div>
            
            <div class="info-item">
              <span class="label">手机号：</span>
              <span class="value">{{ userInfo?.phone || '未设置' }}</span>
            </div>
            
            <div class="info-item">
              <span class="label">邮箱：</span>
              <span class="value">{{ userInfo?.email || '未设置' }}</span>
            </div>
            
            <div class="info-item">
              <span class="label">公司名称：</span>
              <span class="value">{{ userInfo?.company_name || '未设置' }}</span>
            </div>
            
            <div class="info-item">
              <span class="label">注册时间：</span>
              <span class="value">{{ formatDate(userInfo?.created_at) }}</span>
            </div>
            
            <el-divider />
            
            <el-button type="primary" :icon="Edit" @click="showEditDialog = true" style="width: 100%">
              编辑资料
            </el-button>
          </div>
        </el-card>
      </el-col>
      
      <!-- 右侧：链上贡献 -->
      <el-col :xs="24" :sm="24" :md="16">
        <!-- 链上贡献统计 -->
        <el-card shadow="hover" class="contribution-card">
          <template #header>
            <div class="card-header">
              <el-icon><TrophyBase /></el-icon>
              <span>🔗 链上贡献 (On-chain Contributions)</span>
            </div>
          </template>
          
          <el-row :gutter="20">
            <el-col :span="8">
              <el-statistic title="累计溯源批次" :value="onchainStats.totalBatches">
                <template #prefix>
                  <el-icon style="color: #D97706"><Box /></el-icon>
                </template>
              </el-statistic>
            </el-col>
            <el-col :span="8">
              <el-statistic title="数据上链次数" :value="onchainStats.uploadCount">
                <template #prefix>
                  <el-icon style="color: #059669"><Upload /></el-icon>
                </template>
              </el-statistic>
            </el-col>
            <el-col :span="8">
              <div class="badge-display">
                <div class="badge-icon">🛡️</div>
                <div class="badge-title">食品守护者</div>
                <div class="badge-level">{{ getGuardianLevel() }}</div>
              </div>
            </el-col>
          </el-row>
        </el-card>
        
        <!-- 最近活动 -->
        <el-card shadow="hover" class="activity-card" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <el-icon><Clock /></el-icon>
              <span>最近活动</span>
            </div>
          </template>
          
          <el-timeline v-if="recentActivities.length > 0">
            <el-timeline-item
              v-for="activity in recentActivities"
              :key="activity.log_id"
              :timestamp="formatDateTime(activity.created_at)"
              placement="top"
            >
              <el-card>
                <h4>{{ activity.action_type_text }}</h4>
                <p>{{ activity.related_entity }}</p>
                <p class="description">{{ activity.description }}</p>
                <el-tag size="small" type="success">
                  ✅ 已上链
                </el-tag>
              </el-card>
            </el-timeline-item>
          </el-timeline>
          
          <el-empty v-else description="暂无活动记录" />
        </el-card>
      </el-col>
    </el-row>
    
    <!-- 编辑资料对话框 -->
    <el-dialog v-model="showEditDialog" title="编辑资料" width="500px">
      <el-form :model="editForm" label-width="100px">
        <el-form-item label="真实姓名">
          <el-input v-model="editForm.real_name" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="editForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="公司名称">
          <el-input v-model="editForm.company_name" placeholder="请输入公司名称" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { formatDate, formatDateTime, formatRole } from '@/utils/format'
import { getUserPoints, getUserRank, updateUserInfo } from '@/api'
import { ElMessage } from 'element-plus'
import { User, UserFilled, TrophyBase, Clock, Edit, Box, Upload } from '@element-plus/icons-vue'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const showEditDialog = ref(false)
const saving = ref(false)
const recentActivities = ref([])
const userRank = ref(0)

const editForm = ref({
  real_name: '',
  phone: '',
  email: '',
  company_name: ''
})

// 获取角色类型
const getRoleType = (role) => {
  const typeMap = {
    admin: 'danger',
    producer: 'success',
    logistics: 'warning',
    retailer: 'primary',
    consumer: 'info'
  }
  return typeMap[role] || 'info'
}

// 获取食品守护者等级
const getGuardianLevel = () => {
  const batches = onchainStats.value.totalBatches
  if (batches >= 100) return '传奇守护者 ⭐⭐⭐'
  if (batches >= 50) return '资深守护者 ⭐⭐'
  if (batches >= 10) return '认证守护者 ⭐'
  return '见习守护者'
}

// 链上统计数据
const onchainStats = ref({
  totalBatches: 0,
  uploadCount: 0,
  verifiedCount: 0
})

// 加载最近活动
const loadRecentActivities = async () => {
  if (!userInfo.value?.user_id) return
  
  try {
    const res = await getUserPoints(userInfo.value.user_id, { limit: 10 })
    if (res.data && Array.isArray(res.data)) {
      recentActivities.value = res.data.map(item => ({
        ...item,
        action_type_text: getActionTypeText(item.action_type)
      }))
    }
  } catch (error) {
    console.error('加载活动记录失败:', error)
    // 失败时使用空数组
    recentActivities.value = []
  }
}

// 获取操作类型文本
const getActionTypeText = (type) => {
  const typeMap = {
    'upload': '上传数据',
    'verify': '数据验证',
    'create_batch': '创建批次',
    'update_status': '更新状态'
  }
  return typeMap[type] || type
}

// 加载用户排名
const loadUserRank = async () => {
  if (!userInfo.value?.user_id) return
  
  try {
    const res = await getUserRank(userInfo.value.user_id)
    userRank.value = res.data?.rank || 0
  } catch (error) {
    // API暂未实现，静默使用默认值
    userRank.value = 1
  }
}

// 保存编辑
const handleSave = async () => {
  if (!userInfo.value?.user_id) {
    ElMessage.warning('用户信息不完整')
    return
  }
  
  saving.value = true
  try {
    // 调用API更新用户信息
    await updateUserInfo(userInfo.value.user_id, editForm.value)
    
    // 更新本地存储
    const updatedInfo = { ...userInfo.value, ...editForm.value }
    userStore.userInfo = updatedInfo
    localStorage.setItem('userInfo', JSON.stringify(updatedInfo))
    
    ElMessage.success('保存成功')
    showEditDialog.value = false
  } catch (error) {
    console.error('保存失败:', error)
    ElMessage.error(error.response?.data?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

// 初始化编辑表单
const initEditForm = () => {
  editForm.value = {
    real_name: userInfo.value?.real_name || '',
    phone: userInfo.value?.phone || '',
    email: userInfo.value?.email || '',
    company_name: userInfo.value?.company_name || ''
  }
}

onMounted(() => {
  initEditForm()
  loadRecentActivities()
  loadUserRank()
})
</script>

<style scoped>
.profile-page {
  padding: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.profile-card {
  margin-bottom: 20px;
}

.profile-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.avatar {
  margin-bottom: 16px;
}

.name {
  margin: 12px 0 8px 0;
  font-size: 24px;
  color: #303133;
}

.info-item {
  width: 100%;
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 14px;
}

.info-item .label {
  color: #909399;
}

.info-item .value {
  color: #303133;
  font-weight: 500;
}

/* 链上贡献卡片 */
.contribution-card :deep(.el-statistic__head) {
  font-size: 14px;
  color: #909399;
}

.contribution-card :deep(.el-statistic__content) {
  font-size: 28px;
  font-weight: bold;
  color: #D97706;
}

/* 食品守护者勋章 */
.badge-display {
  text-align: center;
  padding: 12px;
  background: linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%);
  border-radius: 12px;
  border: 2px solid #D97706;
}

.badge-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.badge-title {
  font-size: 14px;
  color: #059669;
  font-weight: 600;
  margin-bottom: 4px;
}

.badge-level {
  font-size: 16px;
  font-weight: bold;
  color: #D97706;
}

.activity-card .description {
  color: #909399;
  font-size: 13px;
  margin: 8px 0;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .profile-page {
    padding: 12px;
  }
  
  .name {
    font-size: 20px;
  }
  
  .points-card :deep(.el-statistic__content) {
    font-size: 24px;
  }
}
</style>
