<template>
  <div class="logs-page">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>日志管理</span>
          <div>
            <el-button @click="loadLogs(true)">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
            <el-button type="danger" @click="clearLogs">
              <el-icon><Delete /></el-icon>
              清空日志
            </el-button>
          </div>
        </div>
      </template>

      <!-- 筛选条件 -->
      <el-form :inline="true" class="search-form">
        <el-form-item label="日志类型">
          <el-select v-model="searchType" placeholder="全部" clearable style="width: 150px" @change="loadLogs">
            <el-option label="全部" value="" />
            <el-option label="用户操作" value="user_action" />
            <el-option label="数据上传" value="data_upload" />
            <el-option label="系统事件" value="system_event" />
          </el-select>
        </el-form-item>
        <el-form-item label="用户">
          <el-input
            v-model="searchUser"
            placeholder="用户名/姓名"
            clearable
            style="width: 200px"
            @input="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 300px"
            @change="loadLogs"
          />
        </el-form-item>
      </el-form>

      <!-- 统计卡片 -->
      <el-row :gutter="16" style="margin-bottom: 20px">
        <el-col :span="6">
          <el-statistic title="总日志数" :value="stats.total">
            <template #prefix>
              <el-icon><Document /></el-icon>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="今日日志" :value="stats.today">
            <template #prefix>
              <el-icon><Calendar /></el-icon>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="用户操作" :value="stats.userAction">
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="数据上传" :value="stats.dataUpload">
            <template #prefix>
              <el-icon><Upload /></el-icon>
            </template>
          </el-statistic>
        </el-col>
      </el-row>

      <!-- 日志列表 -->
      <el-table :data="filteredLogList" style="width: 100%" stripe max-height="600">
        <el-table-column prop="log_id" label="ID" width="60" />
        <el-table-column prop="log_type" label="类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getLogTypeColor(row.log_type)">{{ formatLogType(row.log_type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="user_name" label="用户" width="120" />
        <el-table-column label="详情" min-width="300" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatLogDetail(row) }}
          </template>
        </el-table-column>
        <el-table-column label="IP地址" width="140">
          <template #default="{ row }">
            {{ row.ip_address || '未知' }}
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="viewDetail(row)">
              <el-icon><View /></el-icon>
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="filteredLogList.length"
        layout="total, sizes, prev, pager, next, jumper"
        style="margin-top: 20px; justify-content: center"
      />
    </el-card>

    <!-- 日志详情对话框 -->
    <el-dialog v-model="detailVisible" title="日志详情" width="600px">
      <el-descriptions :column="1" border v-if="currentLog">
        <el-descriptions-item label="日志ID">{{ currentLog.log_id }}</el-descriptions-item>
        <el-descriptions-item label="日志类型">
          <el-tag :type="getLogTypeColor(currentLog.log_type)">{{ formatLogType(currentLog.log_type) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="用户">{{ currentLog.user_name }}</el-descriptions-item>
        <el-descriptions-item label="操作">{{ currentLog.action }}</el-descriptions-item>
        <el-descriptions-item label="详情">{{ currentLog.details }}</el-descriptions-item>
        <el-descriptions-item label="IP地址">{{ currentLog.ip_address }}</el-descriptions-item>
        <el-descriptions-item label="User Agent">{{ currentLog.user_agent || '-' }}</el-descriptions-item>
        <el-descriptions-item label="时间">{{ formatDateTime(currentLog.created_at) }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { formatDateTime } from '@/utils/format'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Delete, Search, Document, Calendar, User, Upload, View } from '@element-plus/icons-vue'
import axios from 'axios'

const logList = ref([])
const searchType = ref('')
const searchUser = ref('')
const dateRange = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const detailVisible = ref(false)
const currentLog = ref(null)

// 统计数据
const stats = computed(() => {
  const today = new Date().toDateString()
  return {
    total: logList.value.length,
    today: logList.value.filter(log => new Date(log.created_at).toDateString() === today).length,
    userAction: logList.value.filter(log => log.log_type === 'user_action').length,
    dataUpload: logList.value.filter(log => log.log_type === 'data_upload').length
  }
})

// 过滤后的日志列表
const filteredLogList = computed(() => {
  let list = logList.value
  
  // 类型筛选
  if (searchType.value) {
    list = list.filter(log => log.log_type === searchType.value)
  }
  
  // 用户搜索
  if (searchUser.value) {
    const keyword = searchUser.value.toLowerCase()
    list = list.filter(log => 
      (log.user_name && log.user_name.toLowerCase().includes(keyword))
    )
  }
  
  // 时间范围筛选
  if (dateRange.value && dateRange.value.length === 2) {
    const [start, end] = dateRange.value
    list = list.filter(log => {
      const logDate = new Date(log.created_at)
      return logDate >= start && logDate <= end
    })
  }
  
  return list
})

const loadLogs = async (showMessage = false) => {
  try {
    // 构建查询参数
    const params = {}
    if (searchType.value) params.log_type = searchType.value
    if (searchUser.value) params.user_name = searchUser.value
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0].toISOString()
      params.end_date = dateRange.value[1].toISOString()
    }
    
    // 调用真实API
    const res = await axios.get('/api/logs/list', { params })
    
    if (res.data.success) {
      logList.value = res.data.data
      if (showMessage) {
        ElMessage.success('日志加载成功')
      }
    } else {
      ElMessage.error(res.data.message || '日志加载失败')
    }
  } catch (error) {
    console.error('加载失败:', error)
    ElMessage.error('日志加载失败')
  }
}

const handleSearch = () => {
  // 搜索已通过 computed 自动处理
}

const formatLogType = (type) => {
  const typeMap = {
    user_action: '用户操作',
    data_upload: '数据上传',
    points_change: '积分变动',
    system_event: '系统事件'
  }
  return typeMap[type] || type
}

const getLogTypeColor = (type) => {
  const colorMap = {
    user_action: 'primary',
    data_upload: 'success',
    points_change: 'warning',
    system_event: 'info'
  }
  return colorMap[type] || 'info'
}

// 格式化日志详情
const formatLogDetail = (log) => {
  // 优先显示 action（操作描述），如果没有则显示 details
  if (log.action) {
    return log.action
  }
  if (log.details) {
    return log.details
  }
  return '无详情'
}

const viewDetail = (log) => {
  currentLog.value = log
  detailVisible.value = true
}

const clearLogs = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空所有日志吗？此操作不可恢复！',
      '警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    // 调用API清空日志
    const res = await axios.delete('/api/logs/clear')
    
    if (res.data.success) {
      ElMessage.success(res.data.message || '日志已清空')
      // 清空本地数据，统计信息会自动更新为0
      logList.value = []
      // 重新加载日志（如果保留了最近30天的日志）
      await loadLogs()
    } else {
      ElMessage.error(res.data.message || '清空失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清空失败:', error)
      ElMessage.error('清空失败')
    }
  }
}

onMounted(() => {
  loadLogs()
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
