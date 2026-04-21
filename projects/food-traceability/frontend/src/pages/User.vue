<template>
  <div class="user-page">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>用户管理</span>
          <el-button type="primary" @click="loadUsers">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>

      <!-- 搜索和筛选 -->
      <el-form :inline="true" class="search-form">
        <el-form-item label="角色">
          <el-select v-model="searchRole" placeholder="全部" clearable style="width: 150px" @change="loadUsers">
            <el-option label="全部" value="" />
            <el-option label="管理员" value="admin" />
            <el-option label="生产商" value="producer" />
            <el-option label="物流商" value="logistics" />
            <el-option label="零售商" value="retailer" />
            <el-option label="消费者" value="consumer" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchStatus" placeholder="全部" clearable style="width: 150px" @change="loadUsers">
            <el-option label="全部" value="" />
            <el-option label="正常" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item label="搜索">
          <el-input
            v-model="searchKeyword"
            placeholder="姓名/公司"
            clearable
            style="width: 200px"
            @input="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-form-item>
      </el-form>

      <!-- 统计卡片 -->
      <el-row :gutter="16" style="margin-bottom: 20px">
        <el-col :span="6">
          <el-statistic title="总用户数" :value="stats.total">
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="生产商" :value="stats.producer">
            <template #prefix>
              <el-icon><Box /></el-icon>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="物流商" :value="stats.logistics">
            <template #prefix>
              <el-icon><Van /></el-icon>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="零售商" :value="stats.retailer">
            <template #prefix>
              <el-icon><Shop /></el-icon>
            </template>
          </el-statistic>
        </el-col>
      </el-row>

      <!-- 用户列表 -->
      <el-table :data="filteredUserList" style="width: 100%" stripe>
        <el-table-column prop="user_id" label="ID" width="60" />
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="real_name" label="真实姓名" width="100" />
        <el-table-column prop="role" label="角色" width="100">
          <template #default="{ row }">
            <el-tag :type="getRoleType(row.role)">{{ formatRole(row.role) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="company_name" label="公司" min-width="150" />
        <el-table-column prop="phone" label="电话" width="120" />
        <el-table-column prop="compliance_rate" label="合规率" width="100">
          <template #default="{ row }">
            <el-tag type="success">{{ row.compliance_rate || '100' }}%</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'">
              {{ row.status === 'active' ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="viewDetail(row)">
              <el-icon><View /></el-icon>
              详情
            </el-button>
            <el-button 
              :type="row.status === 'active' ? 'warning' : 'success'" 
              size="small" 
              @click="toggleStatus(row)"
            >
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 用户详情对话框 -->
    <el-dialog v-model="detailVisible" title="用户详情" width="600px">
      <el-descriptions :column="2" border v-if="currentUser">
        <el-descriptions-item label="用户ID">{{ currentUser.user_id }}</el-descriptions-item>
        <el-descriptions-item label="用户名">{{ currentUser.username }}</el-descriptions-item>
        <el-descriptions-item label="真实姓名">{{ currentUser.real_name }}</el-descriptions-item>
        <el-descriptions-item label="角色">
          <el-tag :type="getRoleType(currentUser.role)">{{ formatRole(currentUser.role) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="公司" :span="2">{{ currentUser.company_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="电话">{{ currentUser.phone || '-' }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ currentUser.email || '-' }}</el-descriptions-item>
        <el-descriptions-item label="钱包地址" :span="2">
          <el-text type="info" size="small">{{ currentUser.wallet_address || '-' }}</el-text>
        </el-descriptions-item>
        <el-descriptions-item label="合规评级">
          <el-tag type="success" size="large">{{ getComplianceLevel(currentUser) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="currentUser.status === 'active' ? 'success' : 'danger'">
            {{ currentUser.status === 'active' ? '正常' : '禁用' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="注册时间" :span="2">
          {{ formatDateTime(currentUser.created_at) }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getUserList } from '@/api'
import { formatRole, formatDateTime } from '@/utils/format'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Search, User, Box, Van, Shop, View, Coin, DocumentDelete } from '@element-plus/icons-vue'
import axios from 'axios'

const userList = ref([])
const searchRole = ref('')
const searchStatus = ref('')
const searchKeyword = ref('')
const detailVisible = ref(false)
const currentUser = ref(null)

// 统计数据
const stats = computed(() => {
  return {
    total: userList.value.length,
    producer: userList.value.filter(u => u.role === 'producer').length,
    logistics: userList.value.filter(u => u.role === 'logistics').length,
    retailer: userList.value.filter(u => u.role === 'retailer').length
  }
})

// 过滤后的用户列表
const filteredUserList = computed(() => {
  let list = userList.value
  
  // 角色筛选
  if (searchRole.value) {
    list = list.filter(u => u.role === searchRole.value)
  }
  
  // 状态筛选
  if (searchStatus.value) {
    list = list.filter(u => u.status === searchStatus.value)
  }
  
  // 关键词搜索
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    list = list.filter(u => 
      (u.real_name && u.real_name.toLowerCase().includes(keyword)) ||
      (u.company_name && u.company_name.toLowerCase().includes(keyword))
    )
  }
  
  return list
})

const loadUsers = async () => {
  try {
    const res = await getUserList()
    userList.value = res.data
    
    // 如果当前用户详情对话框打开，更新当前用户信息
    if (detailVisible.value && currentUser.value) {
      const updatedUser = res.data.find(u => u.user_id === currentUser.value.user_id)
      if (updatedUser) {
        currentUser.value = updatedUser
      }
    }
  } catch (error) {
    console.error('加载失败:', error)
  }
}

const handleSearch = () => {
  // 搜索已通过 computed 自动处理
}

const getRoleType = (role) => {
  const typeMap = {
    admin: 'danger',
    producer: 'primary',
    logistics: 'warning',
    retailer: 'success',
    consumer: 'info'
  }
  return typeMap[role] || 'info'
}

const viewDetail = (user) => {
  currentUser.value = user
  detailVisible.value = true
}

// 获取合规等级
const getComplianceLevel = (user) => {
  const rate = user?.compliance_rate || 100
  if (rate >= 95) return '优秀'
  if (rate >= 85) return '良好'
  if (rate >= 70) return '合格'
  return '待改进'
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

// 切换用户状态
const toggleStatus = async (user) => {
  const action = user.status === 'active' ? '禁用' : '启用'
  const newStatus = user.status === 'active' ? 'inactive' : 'active'
  
  try {
    await ElMessageBox.confirm(
      `确定要${action}用户 ${user.real_name}（${user.username}）吗？`,
      '确认操作',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // 调用API更新用户状态
    await axios.patch(`/api/user/${user.user_id}/status`, { status: newStatus })
    
    // 更新本地数据
    user.status = newStatus
    ElMessage.success(`${action}成功`)
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(`${action}失败`)
    }
  }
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
}

.search-form {
  margin-bottom: 20px;
}
</style>
