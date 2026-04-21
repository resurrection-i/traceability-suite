<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <!-- 统计卡片 -->
      <el-col :span="6">
        <stat-card
          icon="Box"
          label="总批次数"
          :value="statistics.totalBatches || 0"
          color="#409EFF"
        />
      </el-col>
      <el-col :span="6">
        <stat-card
          icon="CircleCheck"
          label="本月已完成"
          :value="statistics.completedThisMonth || 0"
          color="#67C23A"
        />
      </el-col>
      <el-col :span="6">
        <stat-card
          icon="Upload"
          label="溯源记录"
          :value="statistics.totalRecords || 0"
          color="#E6A23C"
        />
      </el-col>
      <el-col :span="6">
        <stat-card
          icon="Link"
          label="区块高度"
          :value="blockNumber"
          color="#F56C6C"
        />
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <!-- 最近批次 -->
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>最近批次</span>
              <el-button text @click="$router.push('/batch')">查看更多</el-button>
            </div>
          </template>
          <el-table :data="recentBatches" style="width: 100%">
            <el-table-column prop="batch_no" label="批次号" width="150" />
            <el-table-column prop="product_name" label="产品名称" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" size="small">
                  {{ formatBatchStatus(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <!-- 积分排行 -->
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>积分排行榜 TOP5</span>
              <el-button text @click="$router.push('/points')">查看更多</el-button>
            </div>
          </template>
          <el-table :data="topUsers" style="width: 100%">
            <el-table-column type="index" label="排名" width="60" />
            <el-table-column prop="real_name" label="姓名" />
            <el-table-column prop="company_name" label="公司" />
            <el-table-column prop="total_points" label="积分" width="80">
              <template #default="{ row }">
                <el-tag type="warning">{{ row.total_points }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import StatCard from '@/components/StatCard.vue'
import { getBatchList, getUserList, getTraceStatistics, getBlockNumber } from '@/api'
import { formatBatchStatus, getStatusType } from '@/utils/format'

const statistics = ref({})
const recentBatches = ref([])
const topUsers = ref([])
const blockNumber = ref(0)

const loadData = async () => {
  try {
    const statsRes = await getTraceStatistics()
    statistics.value = statsRes.data

    const batchRes = await getBatchList({ limit: 5 })
    recentBatches.value = batchRes.data

    const userRes = await getUserList()
    topUsers.value = userRes.data
      .sort((a, b) => b.total_points - a.total_points)
      .slice(0, 5)

    const blockRes = await getBlockNumber()
    blockNumber.value = blockRes.data.blockNumber
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
