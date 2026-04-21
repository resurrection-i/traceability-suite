<template>
  <div class="blockchain-page">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>区块链记录</span>
          <el-tag type="primary">区块高度: {{ blockNumber }}</el-tag>
        </div>
      </template>

      <el-form :inline="true">
        <el-form-item label="批次号">
          <el-input v-model="batchNo" placeholder="请输入批次号" style="width: 300px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadRecords">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="records" style="width: 100%; margin-top: 20px">
        <el-table-column type="index" label="#" width="60" />
        <el-table-column prop="stage" label="阶段" width="100">
          <template #default="{ row }">
            <el-tag :type="getStageType(row.stage)">
              {{ formatStage(row.stage) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="dataHash" label="数据哈希" width="200">
          <template #default="{ row }">
            <el-text type="info" size="small">{{ formatHash(row.dataHash) }}</el-text>
          </template>
        </el-table-column>
        <el-table-column prop="uploader" label="上传者地址" width="150">
          <template #default="{ row }">
            <el-text type="info" size="small">{{ formatAddress(row.uploader) }}</el-text>
          </template>
        </el-table-column>
        <el-table-column prop="timestamp" label="上链时间">
          <template #default="{ row }">
            {{ formatDateTime(new Date(row.timestamp * 1000)) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getChainRecords, getBlockNumber } from '@/api'
import { formatHash, formatAddress, formatDateTime, formatStage } from '@/utils/format'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'

const batchNo = ref('')
const records = ref([])
const blockNumber = ref(0)

const getStageType = (stage) => {
  const typeMap = {
    production: 'primary',
    logistics: 'warning',
    retail: 'success'
  }
  return typeMap[stage] || 'info'
}

const loadRecords = async () => {
  if (!batchNo.value) {
    ElMessage.warning('请输入批次号')
    return
  }

  try {
    const res = await getChainRecords(batchNo.value)
    records.value = res.data
    ElMessage.success('查询成功')
  } catch (error) {
    console.error('查询失败:', error)
  }
}

const loadBlockNumber = async () => {
  try {
    const res = await getBlockNumber()
    blockNumber.value = res.data.blockNumber
  } catch (error) {
    console.error('获取区块高度失败:', error)
  }
}

onMounted(() => {
  loadBlockNumber()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
