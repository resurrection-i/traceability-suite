<template>
  <div class="points-page">
    <!-- 积分统计 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="总积分" :value="stats.totalPoints">
            <template #prefix>
              <el-icon><TrophyBase /></el-icon>
            </template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="平均积分" :value="stats.avgPoints">
            <template #prefix>
              <el-icon><DataAnalysis /></el-icon>
            </template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="最高积分" :value="stats.maxPoints">
            <template #prefix>
              <el-icon><Star /></el-icon>
            </template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="参与人数" :value="stats.userCount">
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-statistic>
        </el-card>
      </el-col>
    </el-row>

    <!-- 排行榜 -->
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>🏆 积分排行榜</span>
          <el-button type="primary" @click="loadUsers">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>

      <!-- 筛选 -->
      <el-form :inline="true" style="margin-bottom: 20px">
        <el-form-item label="角色">
          <el-select v-model="filterRole" placeholder="全部" clearable style="width: 150px">
            <el-option label="全部" value="" />
            <el-option label="生产商" value="producer" />
            <el-option label="物流商" value="logistics" />
            <el-option label="零售商" value="retailer" />
          </el-select>
        </el-form-item>
      </el-form>

      <el-table :data="filteredList" style="width: 100%" stripe>
        <el-table-column type="index" label="排名" width="100">
          <template #default="{ $index }">
            <el-tag v-if="$index === 0" type="danger" effect="dark" size="large">
              🥇 冠军
            </el-tag>
            <el-tag v-else-if="$index === 1" type="warning" effect="dark" size="large">
              🥈 亚军
            </el-tag>
            <el-tag v-else-if="$index === 2" type="success" effect="dark" size="large">
              🥉 季军
            </el-tag>
            <span v-else style="font-size: 16px; font-weight: bold;">{{ $index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="real_name" label="姓名" width="120">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 8px;">
              <el-avatar :size="32">{{ row.real_name[0] }}</el-avatar>
              <span>{{ row.real_name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="getRoleType(row.role)">{{ formatRole(row.role) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="company_name" label="公司" min-width="200" />
        <el-table-column prop="total_points" label="总积分" width="150">
          <template #default="{ row }">
            <el-tag type="warning" size="large" effect="dark">
              <el-icon><TrophyBase /></el-icon>
              {{ row.total_points }} 分
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="等级" width="120">
          <template #default="{ row }">
            <el-tag :type="getLevelType(row.total_points)" effect="dark">
              {{ getLevel(row.total_points) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="进度" width="200">
          <template #default="{ row }">
            <el-progress 
              :percentage="getProgress(row.total_points)" 
              :color="getProgressColor(row.total_points)"
              :stroke-width="12"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="success" size="small" @click="viewPoints(row)">
              <el-icon><Coin /></el-icon>
              查看明细
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 积分明细对话框 -->
    <el-dialog v-model="pointsVisible" title="积分明细" width="900px">
      <div v-if="currentUser" style="margin-bottom: 16px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-statistic title="用户" :value="currentUser.real_name" />
          </el-col>
          <el-col :span="8">
            <el-statistic title="当前总积分" :value="currentUser.total_points">
              <template #prefix>
                <el-icon color="#f39c12"><Coin /></el-icon>
              </template>
            </el-statistic>
          </el-col>
          <el-col :span="8">
            <el-statistic title="等级" :value="getLevel(currentUser.total_points)" />
          </el-col>
        </el-row>
      </div>
      
      <el-table :data="pointsLog" style="width: 100%" max-height="500">
        <el-table-column prop="log_id" label="ID" width="60" />
        <el-table-column prop="batch_no" label="批次号" width="160" />
        <el-table-column prop="points_change" label="积分变化" width="100">
          <template #default="{ row }">
            <el-tag :type="row.points_change > 0 ? 'success' : 'danger'" effect="dark">
              {{ row.points_change > 0 ? '+' : '' }}{{ row.points_change }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="180" />
        <el-table-column prop="operation_type" label="操作类型" width="120">
          <template #default="{ row }">
            <el-tag>{{ formatOperationType(row.operation_type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
      </el-table>
      
      <div v-if="pointsLog.length === 0" style="text-align: center; padding: 60px; color: #909399">
        <el-icon size="64" color="#909399"><DocumentDelete /></el-icon>
        <p style="margin-top: 16px; font-size: 16px;">暂无积分记录</p>
      </div>
    </el-dialog>

    <!-- 积分说明 -->
    <el-card shadow="hover" style="margin-top: 20px">
      <template #header>
        <span>🎯 积分规则</span>
      </template>
      <el-row :gutter="20">
        <el-col :span="12">
          <h4>积分获取方式</h4>
          <el-timeline>
            <el-timeline-item timestamp="每次" color="#67c23a">
              上传生产/物流/零售数据：+10 积分
            </el-timeline-item>
            <el-timeline-item timestamp="每次" color="#409eff">
              数据上链成功：+5 积分
            </el-timeline-item>
            <el-timeline-item timestamp="奖励" color="#e6a23c">
              数据质量优秀：+20 积分
            </el-timeline-item>
          </el-timeline>
        </el-col>
        <el-col :span="12">
          <h4>企业等级体系</h4>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="🥉 铜牌企业">
              0-499 积分
            </el-descriptions-item>
            <el-descriptions-item label="🥈 银牌企业">
              500-1999 积分
            </el-descriptions-item>
            <el-descriptions-item label="🥇 金牌企业">
              2000-4999 积分
            </el-descriptions-item>
            <el-descriptions-item label="💎 钻石企业">
              5000+ 积分
            </el-descriptions-item>
          </el-descriptions>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getUserList } from '@/api'
import { formatRole, formatDateTime } from '@/utils/format'
import { TrophyBase, DataAnalysis, Star, User, Refresh, Coin, DocumentDelete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const userList = ref([])
const filterRole = ref('')
const pointsVisible = ref(false)
const currentUser = ref(null)
const pointsLog = ref([])

// 统计数据
const stats = computed(() => {
  const list = userList.value
  return {
    totalPoints: list.reduce((sum, u) => sum + u.total_points, 0),
    avgPoints: list.length > 0 ? Math.round(list.reduce((sum, u) => sum + u.total_points, 0) / list.length) : 0,
    maxPoints: list.length > 0 ? Math.max(...list.map(u => u.total_points)) : 0,
    userCount: list.length
  }
})

// 过滤后的列表
const filteredList = computed(() => {
  let list = userList.value
  if (filterRole.value) {
    list = list.filter(u => u.role === filterRole.value)
  }
  return list
})

const loadUsers = async () => {
  try {
    const res = await getUserList()
    userList.value = res.data
      .filter(u => u.role !== 'consumer' && u.role !== 'admin')
      .sort((a, b) => b.total_points - a.total_points)
  } catch (error) {
    console.error('加载失败:', error)
  }
}

const getRoleType = (role) => {
  const typeMap = {
    producer: 'primary',
    logistics: 'warning',
    retailer: 'success'
  }
  return typeMap[role] || 'info'
}

const getLevel = (points) => {
  if (points >= 5000) return '💎 钻石企业'
  if (points >= 2000) return '🥇 金牌企业'
  if (points >= 500) return '🥈 银牌企业'
  return '🥉 铜牌企业'
}

const getLevelType = (points) => {
  if (points >= 5000) return 'danger'
  if (points >= 2000) return 'warning'
  if (points >= 500) return 'success'
  return 'info'
}

const getProgress = (points) => {
  if (points >= 5000) return 100
  if (points >= 2000) return Math.min(100, (points / 5000) * 100)
  if (points >= 500) return Math.min(100, (points / 2000) * 100)
  return Math.min(100, (points / 500) * 100)
}

const getProgressColor = (points) => {
  if (points >= 5000) return '#f56c6c'
  if (points >= 2000) return '#e6a23c'
  if (points >= 500) return '#67c23a'
  return '#909399'
}

// 查看积分明细
const viewPoints = async (user) => {
  currentUser.value = user
  pointsVisible.value = true
  
  try {
    const res = await axios.get(`/api/user/${user.user_id}/points`)
    pointsLog.value = res.data.data || []
  } catch (error) {
    console.error('加载积分记录失败:', error)
    ElMessage.error('加载积分记录失败')
    pointsLog.value = []
  }
}

// 格式化操作类型
const formatOperationType = (type) => {
  const typeMap = {
    'create_batch': '创建批次',
    'upload': '上传数据',
    'verify': '验证数据',
    'query': '查询数据',
    'manual': '手动调整'
  }
  return typeMap[type] || type
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 16px;
}

h4 {
  margin-top: 0;
  margin-bottom: 16px;
  color: #303133;
}
</style>
